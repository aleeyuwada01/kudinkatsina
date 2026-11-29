import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { FeynmanStation } from '../data/feynmanJourneyData';
import { KATSINA_GATES } from '../data/katsinaGatesData';

interface MoneyJourney3DProps {
  stations: FeynmanStation[];
  activeIndex: number;
  completedIds: string[];
  onSelectStation: (index: number) => void;
  isDark: boolean;
  /** Increment whenever a quiz is solved to trigger a 3D golden coin burst */
  celebrateTick?: number;
  /** Current landmark label shown subtly in the 3D HUD */
  landmarkLabel?: string;
  /** Optional spline target override when inspecting a specific Katsina Gate / LGA */
  focusGateT?: number | null;
}

type PerfTier = 'eco' | 'balanced' | 'high';

interface DeviceProfile {
  tier: PerfTier;
  maxDpr: number;
  minDpr: number;
  targetFps: number;
  antialias: boolean;
  shadows: boolean;
  roadSegments: number;
  radialSegments: number;
}

/**
 * Hardware Tier Classifier for budget Android phones (small CPU/GPU, 2–4GB RAM) vs desktop.
 */
function detectDeviceProfile(overrideMode: 'auto' | 'eco'): DeviceProfile {
  if (overrideMode === 'eco') {
    return {
      tier: 'eco',
      maxDpr: 1.0,
      minDpr: 0.72,
      targetFps: 36,
      antialias: false,
      shadows: false,
      roadSegments: 64,
      radialSegments: 18,
    };
  }

  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const mem =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as unknown as { deviceMemory?: number }).deviceMemory || 4)
      : 4;
  const isSmallScreen = typeof window !== 'undefined' ? window.innerWidth <= 540 : false;
  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion || cores <= 4 || mem <= 4 || isSmallScreen) {
    return {
      tier: 'eco',
      maxDpr: isSmallScreen ? 1.15 : 1.25,
      minDpr: 0.75,
      targetFps: 40,
      antialias: false,
      shadows: false,
      roadSegments: 72,
      radialSegments: 20,
    };
  }

  if (cores <= 6 || (typeof window !== 'undefined' && window.innerWidth <= 1024)) {
    return {
      tier: 'balanced',
      maxDpr: 1.5,
      minDpr: 0.9,
      targetFps: 60,
      antialias: true,
      shadows: false,
      roadSegments: 108,
      radialSegments: 28,
    };
  }

  return {
    tier: 'high',
    maxDpr: 1.75,
    minDpr: 1.0,
    targetFps: 60,
    antialias: true,
    shadows: true,
    roadSegments: 136,
    radialSegments: 36,
  };
}

/**
 * Katsina Cultural 3D "Money Road" World (Gobarau Minaret, Kofar Soro, Hausa Tubali & Durbar Flags)
 * Optimized for smooth mobile play on low-end Android devices:
 * - Closed-loop Adaptive DPR Governor (downscales DPR automatically if frame time > 34ms)
 * - InstancedMesh draw-call batching (56 road dashes, 13 acacia trees, 12 Durbar flags, 18 burst coins)
 * - Zero-allocation render loop & IntersectionObserver off-screen sleep
 */
export const MoneyJourney3D: React.FC<MoneyJourney3DProps> = ({
  stations,
  activeIndex,
  completedIds,
  onSelectStation,
  isDark,
  celebrateTick = 0,
  landmarkLabel,
  focusGateT = null,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [perfMode, setPerfMode] = useState<'auto' | 'eco'>('auto');
  const [camMode, setCamMode] = useState<'truck' | 'gobarau'>('truck');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTierLabel, setActiveTierLabel] = useState<string>('Auto 3D');

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => undefined);
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      wrapperRef.current?.requestFullscreen?.().catch(() => undefined);
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => undefined);
      }
    }
  };

  const targetIndexRef = useRef(activeIndex);
  const focusGateTRef = useRef<number | null>(focusGateT);
  const completedRef = useRef<Set<string>>(new Set(completedIds));
  const onSelectRef = useRef(onSelectStation);
  const isDarkRef = useRef(isDark);
  const camModeRef = useRef(camMode);
  const burstTriggerRef = useRef(0);

  useEffect(() => {
    targetIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    focusGateTRef.current = focusGateT;
  }, [focusGateT]);

  useEffect(() => {
    completedRef.current = new Set(completedIds);
  }, [completedIds]);

  useEffect(() => {
    onSelectRef.current = onSelectStation;
  }, [onSelectStation]);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    camModeRef.current = camMode;
  }, [camMode]);

  useEffect(() => {
    if (celebrateTick > 0) {
      burstTriggerRef.current = 1;
    }
  }, [celebrateTick]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    setSceneReady(false);
    let renderedFirstFrame = false;

    const profile = detectDeviceProfile(perfMode);
    setActiveTierLabel(profile.tier === 'eco' ? 'Eco Smooth' : profile.tier === 'balanced' ? 'Smooth 3D' : 'HD 3D');

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: profile.antialias,
        alpha: false,
        powerPreference: profile.tier === 'eco' ? 'low-power' : 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const scene = new THREE.Scene();
    const initialSkyHex = isDarkRef.current ? 0x0d1714 : 0xf4ede1;
    scene.background = new THREE.Color(initialSkyHex);
    scene.fog = new THREE.Fog(initialSkyHex, 28, 72);

    let viewW = container.clientWidth || 320;
    let viewH = container.clientHeight || 250;
    let currentDpr = Math.min(window.devicePixelRatio || 1, profile.maxDpr);
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(viewW, viewH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.shadowMap.enabled = profile.shadows;
    if (profile.shadows) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(42, viewW / viewH, 0.2, 120);

    // Fast Lambert material on low-end Android, Standard PBR on desktop
    const makeMat = (
      color: number,
      opts?: { emissive?: number; emissiveIntensity?: number; roughness?: number; metalness?: number; side?: THREE.Side }
    ) => {
      if (profile.tier === 'eco') {
        return new THREE.MeshLambertMaterial({
          color,
          emissive: opts?.emissive ?? 0x000000,
          emissiveIntensity: opts?.emissiveIntensity ?? 1,
          side: opts?.side ?? THREE.FrontSide,
        });
      }
      return new THREE.MeshStandardMaterial({
        color,
        emissive: opts?.emissive ?? 0x000000,
        emissiveIntensity: opts?.emissiveIntensity ?? 1,
        roughness: opts?.roughness ?? 0.68,
        metalness: opts?.metalness ?? 0.06,
        side: opts?.side ?? THREE.FrontSide,
      });
    };

    // Warm Sahel Harmattan Sunlight
    const hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x14532d, 1.15);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffedd5, 1.25);
    dirLight.position.set(16, 26, 14);
    if (profile.shadows) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      dirLight.shadow.camera.near = 2;
      dirLight.shadow.camera.far = 75;
      const d = 28;
      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;
    }
    scene.add(dirLight);

    // Katsina Sahel Island: lush green savannah top + warm terracotta laterite earth cliff
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(28.5, 25.5, 2.2, profile.radialSegments),
      makeMat(isDarkRef.current ? 0x113227 : 0x86efac, { roughness: 0.92 })
    );
    ground.position.set(0, -1.12, 0);
    ground.receiveShadow = profile.shadows;
    scene.add(ground);

    const lateriteRim = new THREE.Mesh(
      new THREE.CylinderGeometry(25.5, 21.5, 1.6, profile.radialSegments),
      makeMat(0xb45309, { roughness: 0.95 })
    );
    lateriteRim.position.set(0, -2.95, 0);
    scene.add(lateriteRim);

    // Subtle sandy Sahel dust ring around Gobarau Hill
    const sandPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 7.6, 0.28, profile.radialSegments),
      makeMat(0xe7c89b, { roughness: 0.95 })
    );
    sandPlinth.position.set(-0.5, 0.08, -11.2);
    scene.add(sandPlinth);

    // =========================================================================
    // HERO CULTURAL MONUMENT: GOBARAU MINARET (HASUMIYAR GOBARAU, EST. 1348)
    // =========================================================================
    const gobarauGroup = new THREE.Group();
    gobarauGroup.position.set(-0.5, 0.2, -11.2);

    const tubaliClay = makeMat(0xc88a55, { roughness: 0.92 });
    const tubaliDark = makeMat(0xa36838, { roughness: 0.94 });
    const azaraWood = makeMat(0x5c3a21, { roughness: 0.95 });
    const zankoCream = makeMat(0xfef3c7, { roughness: 0.8 });
    const goldMat = makeMat(0xfbbf24, { metalness: 0.6, emissive: 0x92400e, emissiveIntensity: 0.22 });

    // Courtyard perimeter low mud wall with corner zanko pinnacles
    const wallH = 0.65;
    const cw = 4.6;
    const wallF = new THREE.Mesh(new THREE.BoxGeometry(cw, wallH, 0.26), tubaliDark);
    wallF.position.set(0, wallH / 2, cw / 2);
    const wallB = wallF.clone();
    wallB.position.z = -cw / 2;
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.26, wallH, cw), tubaliDark);
    wallL.position.set(-cw / 2, wallH / 2, 0);
    const wallR = wallL.clone();
    wallR.position.x = cw / 2;
    gobarauGroup.add(wallF, wallB, wallL, wallR);

    // 4 Corner Zanko pinnacles on the courtyard wall
    const zankoGeo = new THREE.ConeGeometry(0.24, 0.58, 4);
    [
      [-cw / 2, cw / 2],
      [cw / 2, cw / 2],
      [-cw / 2, -cw / 2],
      [cw / 2, -cw / 2],
    ].forEach(([zx, zz]) => {
      const z = new THREE.Mesh(zankoGeo, zankoCream);
      z.position.set(zx, wallH + 0.24, zz);
      z.rotation.y = Math.PI / 4;
      gobarauGroup.add(z);
    });

    // Iconic Tapered 3-Tier Mud-Brick Gobarau Minaret Tower (15m cultural icon!)
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.85, 2.7, 4), tubaliClay);
    tier1.position.y = 1.35;
    tier1.rotation.y = Math.PI / 4;
    tier1.castShadow = profile.shadows;

    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.32, 2.5, 4), tubaliClay);
    tier2.position.y = 3.85;
    tier2.rotation.y = Math.PI / 4;
    tier2.castShadow = profile.shadows;

    const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.92, 2.0, 4), tubaliDark);
    tier3.position.y = 6.0;
    tier3.rotation.y = Math.PI / 4;
    tier3.castShadow = profile.shadows;

    const minaretCrown = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.35, 4), zankoCream);
    minaretCrown.position.y = 7.62;
    minaretCrown.rotation.y = Math.PI / 4;

    // Golden finial spire at the summit of Gobarau
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), goldMat);
    finial.position.y = 8.48;

    // Protruding traditional Azara palm-wood scaffolding beams (signature Sahel minaret look)
    const beamGeo = new THREE.BoxGeometry(2.65, 0.12, 0.12);
    [1.4, 2.2, 3.4, 4.3, 5.4, 6.2].forEach((by, i) => {
      const s = 1 - i * 0.1;
      const b1 = new THREE.Mesh(beamGeo, azaraWood);
      b1.position.y = by;
      b1.scale.set(s, 1, 1);
      const b2 = b1.clone();
      b2.rotation.y = Math.PI / 2;
      gobarauGroup.add(b1, b2);
    });

    // Dark recessed Hausa arched doorway at the base of Gobarau
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.05, 0.16), makeMat(0x29170b));
    door.position.set(0, 0.55, 1.26);

    gobarauGroup.add(tier1, tier2, tier3, minaretCrown, finial, door);
    scene.add(gobarauGroup);

    // =========================================================================
    // WINDING KATSINA MONEY ROAD SPLINE
    // =========================================================================
    const curvePoints = [
      new THREE.Vector3(-18, 0.08, 10),
      new THREE.Vector3(-13, 0.08, 2),
      new THREE.Vector3(-6, 0.08, 6),
      new THREE.Vector3(0, 0.08, -1.5),
      new THREE.Vector3(6, 0.08, 4),
      new THREE.Vector3(11, 0.08, -4.5),
      new THREE.Vector3(15, 0.08, 2),
      new THREE.Vector3(18, 0.08, -8),
    ];
    const roadCurve = new THREE.CatmullRomCurve3(curvePoints);

    // Asphalt Ribbon Geometry
    const roadSegs = profile.roadSegments;
    const roadHalfWidth = 1.08;
    const roadVerts: number[] = [];
    const roadIndices: number[] = [];
    for (let i = 0; i <= roadSegs; i++) {
      const t = i / roadSegs;
      const pt = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t).normalize();
      const px = -tan.z * roadHalfWidth;
      const pz = tan.x * roadHalfWidth;
      roadVerts.push(pt.x - px, 0.06, pt.z - pz);
      roadVerts.push(pt.x + px, 0.06, pt.z + pz);
      if (i < roadSegs) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const dIdx = a + 3;
        roadIndices.push(a, c, b, b, c, dIdx);
      }
    }
    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadVerts, 3));
    roadGeo.setIndex(roadIndices);
    roadGeo.computeVertexNormals();
    const roadMesh = new THREE.Mesh(roadGeo, makeMat(0x1e293b, { roughness: 0.85, side: THREE.DoubleSide }));
    roadMesh.receiveShadow = profile.shadows;
    scene.add(roadMesh);

    // BATCHED InstancedMesh: 56 Golden Road Dashes (1 draw call)
    const dashCount = 56;
    const dashInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.03, 0.52),
      makeMat(0xfbbf24, { emissive: 0x78350f, emissiveIntensity: 0.35 }),
      dashCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < dashCount; i++) {
      const t = (i + 2) / (dashCount + 4);
      const pt = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t);
      dummy.position.set(pt.x, 0.09, pt.z);
      dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dashInst.setMatrixAt(i, dummy.matrix);
    }
    dashInst.instanceMatrix.needsUpdate = true;
    scene.add(dashInst);

    // BATCHED InstancedMesh: 24 Flowing Golden Naira Pulses gliding continuously along the 3D road (1 draw call!)
    const FLOW_PULSE_COUNT = 24;
    const flowPulseInst = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.14, 0),
      makeMat(0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 0.75 }),
      FLOW_PULSE_COUNT
    );
    scene.add(flowPulseInst);
    const _flowPt = new THREE.Vector3();

    // =========================================================================
    // 4 HISTORIC KATSINA CITY GATES (ƘOFOFIN KATSINA) SPANNING OVER THE ROAD!
    // =========================================================================
    const gatePillarGeo = new THREE.BoxGeometry(0.46, 2.35, 0.56);
    const gateZankoGeo = new THREE.ConeGeometry(0.22, 0.52, 4);
    const gateLintelGeo = new THREE.BoxGeometry(3.45, 0.44, 0.6);
    const gateTrimGeo = new THREE.BoxGeometry(3.52, 0.1, 0.64);
    KATSINA_GATES.forEach((gate) => {
      const pt = roadCurve.getPointAt(gate.roadT);
      const tan = roadCurve.getTangentAt(gate.roadT).normalize();
      const arch = new THREE.Group();
      arch.position.set(pt.x, 0.06, pt.z);
      arch.rotation.y = Math.atan2(tan.x, tan.z);

      const leftP = new THREE.Mesh(gatePillarGeo, tubaliClay);
      leftP.position.set(-1.46, 1.18, 0);
      const rightP = new THREE.Mesh(gatePillarGeo, tubaliClay);
      rightP.position.set(1.46, 1.18, 0);

      const lintel = new THREE.Mesh(gateLintelGeo, makeMat(new THREE.Color(gate.accentHex).getHex()));
      lintel.position.set(0, 2.42, 0);
      const trim = new THREE.Mesh(gateTrimGeo, goldMat);
      trim.position.set(0, 2.66, 0);

      const hornL = new THREE.Mesh(gateZankoGeo, zankoCream);
      hornL.position.set(-1.46, 2.9, 0);
      hornL.rotation.y = Math.PI / 4;
      const hornR = hornL.clone();
      hornR.position.x = 1.46;

      arch.add(leftP, rightP, lintel, trim, hornL, hornR);
      scene.add(arch);
    });

    // BATCHED InstancedMesh: 12 Katsina Durbar Royal Flags along the road (2 draw calls)
    const flagCount = 12;
    const poleInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.04, 0.05, 2.2, 6),
      makeMat(0xd97706),
      flagCount
    );
    const pennantInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.7, 0.36, 0.04),
      makeMat(0x008751, { emissive: 0x064e3b, emissiveIntensity: 0.25 }),
      flagCount
    );
    const flagColors = [new THREE.Color(0x008751), new THREE.Color(0xfbbf24), new THREE.Color(0xdc2626)];
    for (let i = 0; i < flagCount; i++) {
      const t = 0.07 + (i / flagCount) * 0.86;
      const pt = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t).normalize();
      const side = i % 2 === 0 ? -1 : 1;
      const fx = pt.x - tan.z * 1.55 * side;
      const fz = pt.z + tan.x * 1.55 * side;
      dummy.position.set(fx, 1.1, fz);
      dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poleInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(fx + 0.32 * side, 1.92, fz);
      dummy.updateMatrix();
      pennantInst.setMatrixAt(i, dummy.matrix);
      pennantInst.setColorAt(i, flagColors[i % flagColors.length]);
    }
    poleInst.instanceMatrix.needsUpdate = true;
    pennantInst.instanceMatrix.needsUpdate = true;
    if (pennantInst.instanceColor) pennantInst.instanceColor.needsUpdate = true;
    scene.add(poleInst, pennantInst);

    // BATCHED InstancedMesh: 13 Katsina Sahel Acacia / Baobab Trees (2 draw calls)
    const treeCoords: [number, number][] = [
      [-20, -4], [-17, -11], [-11, -13], [8, -14], [15, -14],
      [-14, 15], [-4, 14], [4, 13], [12, 11], [20, 6], [-22, 4], [22, -2], [-9, -6],
    ];
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.16, 0.28, 1.35, 5),
      makeMat(0x78350f, { roughness: 0.9 }),
      treeCoords.length
    );
    const canopyInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1.22, 0.56, 0.56, 7),
      makeMat(0x059669, { roughness: 0.85 }),
      treeCoords.length
    );
    treeCoords.forEach(([tx, tz], idx) => {
      dummy.position.set(tx, 0.67, tz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      const s = 0.88 + (idx % 3) * 0.16;
      dummy.position.set(tx, 1.5, tz);
      dummy.scale.set(s, 1, s);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(idx, dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    scene.add(trunkInst, canopyInst);

    // Shared baked contact-shadow disc (zero-cost grounding on mobile!)
    const contactShadowGeo = new THREE.CircleGeometry(1.9, 16);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });

    // =========================================================================
    // 8 INTERACTIVE KATSINA CULTURAL STATION LANDMARKS
    // =========================================================================
    const stationBeacons: THREE.Mesh[] = [];
    const floatingProps: { mesh: THREE.Object3D; baseY: number; speed: number; phase: number }[] = [];
    const clickableMeshes: THREE.Object3D[] = [];
    const padSegs = profile.tier === 'eco' ? 14 : 22;

    stations.forEach((st, idx) => {
      const pt = roadCurve.getPointAt(st.roadT);
      const tan = roadCurve.getTangentAt(st.roadT).normalize();
      const side = idx % 2 === 0 ? 1 : -1;
      const group = new THREE.Group();
      group.position.set(pt.x - tan.z * 2.75 * side, 0, pt.z + tan.x * 2.75 * side);

      if (!profile.shadows) {
        const sh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
        sh.rotation.x = -Math.PI / 2;
        sh.position.y = 0.02;
        group.add(sh);
      }

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.78, 0.24, padSegs),
        makeMat(0xfef3c7, { roughness: 0.72 })
      );
      pad.position.y = 0.12;
      pad.receiveShadow = profile.shadows;
      pad.userData = { stationIndex: idx };
      group.add(pad);
      clickableMeshes.push(pad);

      const accentColor = new THREE.Color(st.accentHex).getHex();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.52, 0.08, 6, padSegs),
        makeMat(accentColor, { emissive: accentColor, emissiveIntensity: 0.42 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.26;
      group.add(ring);

      if (st.landmark === 'vault') {
        // KOFAR SORO — Katsina Emir's Palace Arch Gate + Spinning Naira Coin
        const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.5, 0.56), tubaliClay);
        leftPillar.position.set(-0.62, 0.95, 0);
        leftPillar.userData = { stationIndex: idx };
        const rightPillar = leftPillar.clone();
        rightPillar.position.x = 0.62;
        rightPillar.userData = { stationIndex: idx };

        const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.42, 0.62), makeMat(0x008751));
        lintel.position.y = 1.72;
        lintel.userData = { stationIndex: idx };

        // Twin Hausa Zanko roof horns on Kofar Soro
        const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 4), zankoCream);
        hornL.position.set(-0.68, 2.15, 0);
        const hornR = hornL.clone();
        hornR.position.x = 0.68;

        const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.14, 16), goldMat);
        coin.rotation.x = Math.PI / 2;
        coin.position.y = 2.68;
        group.add(leftPillar, rightPillar, lintel, hornL, hornR, coin);
        clickableMeshes.push(leftPillar, rightPillar, lintel);
        floatingProps.push({ mesh: coin, baseY: 2.68, speed: 2.0, phase: idx });
      } else if (st.landmark === 'pipes') {
        // 4 Water-of-Wealth Towers (Abuja + Zobe Heritage Collars)
        const heights = [2.15, 1.55, 1.38, 0.72];
        const colors = [0x008751, 0x10b981, 0x0ea5e9, 0xd97706];
        heights.forEach((h, pIdx) => {
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, h, 10), makeMat(colors[pIdx]));
          pipe.position.set(-0.75 + pIdx * 0.5, 0.24 + h / 2, 0);
          pipe.userData = { stationIndex: idx };
          const collar = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 5, 10), goldMat);
          collar.rotation.x = Math.PI / 2;
          collar.position.set(-0.75 + pIdx * 0.5, 0.24 + h - 0.15, 0);
          group.add(pipe, collar);
          clickableMeshes.push(pipe);
        });
      } else if (st.landmark === 'home') {
        // Authentic Hausa Tubali Family Compound with 4 Zanko Pinnacles + Rumbu Granary
        const walls = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.98, 1.15), tubaliClay);
        walls.position.set(-0.18, 0.72, 0);
        walls.userData = { stationIndex: idx };
        const doorway = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.12), zankoCream);
        doorway.position.set(-0.18, 0.52, 0.55);
        // 4 corner Zanko horns
        [
          [-0.74, 0.48],
          [0.38, 0.48],
          [-0.74, -0.48],
          [0.38, -0.48],
        ].forEach(([zx, zz]) => {
          const z = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), zankoCream);
          z.position.set(zx, 1.38, zz);
          group.add(z);
        });
        // Traditional Rumbu (woven mud & thatch granary)
        const rumbuBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.65, 10), tubaliDark);
        rumbuBody.position.set(0.84, 0.56, 0.22);
        const rumbuRoof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.45, 10), makeMat(0xeab308));
        rumbuRoof.position.set(0.84, 1.08, 0.22);
        group.add(walls, doorway, rumbuBody, rumbuRoof);
        clickableMeshes.push(walls);
      } else if (st.landmark === 'councils') {
        // 34-LGA Traditional Hausa Zaure Council Ring
        for (let r = 0; r < 6; r++) {
          const ang = (r / 6) * Math.PI * 2;
          const hut = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.32, 0.55 + (r % 2) * 0.16, 6),
            r % 2 === 0 ? tubaliClay : makeMat(0x8b5cf6)
          );
          hut.position.set(Math.cos(ang) * 0.82, 0.52, Math.sin(ang) * 0.82);
          hut.userData = { stationIndex: idx };
          const dome = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.32, 6), zankoCream);
          dome.position.set(Math.cos(ang) * 0.82, 0.92 + (r % 2) * 0.08, Math.sin(ang) * 0.82);
          group.add(hut, dome);
          clickableMeshes.push(hut);
        }
      } else if (st.landmark === 'builders') {
        // Zobe Water Tower + Katsina Green Farm Tractor
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.2, 8), makeMat(0x64748b));
        leg.position.set(-0.45, 0.82, 0);
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.72, 12), makeMat(0x0284c7));
        tank.position.set(-0.45, 1.66, 0);
        tank.userData = { stationIndex: idx };
        const tractor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.55), makeMat(0x16a34a));
        tractor.position.set(0.6, 0.48, 0.3);
        tractor.userData = { stationIndex: idx };
        const hood = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.32, 0.46), goldMat);
        hood.position.set(0.65, 0.86, 0.3);
        group.add(leg, tank, tractor, hood);
        clickableMeshes.push(tank, tractor);
      } else if (st.landmark === 'fog') {
        // Harmattan Golden Dust Cloud (?)
        const cloudGroup = new THREE.Group();
        const cloudMat = makeMat(0xf59e0b, { emissive: 0x92400e, emissiveIntensity: 0.32 });
        [
          [0, 1.5, 0, 0.64],
          [-0.52, 1.36, 0.2, 0.46],
          [0.54, 1.38, -0.15, 0.48],
        ].forEach(([cx, cy, cz, cr]) => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 10, 8), cloudMat);
          puff.position.set(cx, cy, cz);
          puff.userData = { stationIndex: idx };
          cloudGroup.add(puff);
          clickableMeshes.push(puff);
        });
        group.add(cloudGroup);
        floatingProps.push({ mesh: cloudGroup, baseY: 0.15, speed: 1.7, phase: idx });
      } else if (st.landmark === 'detour') {
        // Executive Travel Plane + SUV
        const plane = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.32, 8), makeMat(0xffffff));
        body.rotation.z = Math.PI / 2;
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 1.48), makeMat(0xf43f5e));
        plane.add(body, wing);
        plane.position.y = 1.95;
        const suv = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.55), makeMat(0x15803d));
        suv.position.y = 0.5;
        suv.userData = { stationIndex: idx };
        group.add(plane, suv);
        clickableMeshes.push(suv);
        floatingProps.push({ mesh: plane, baseY: 1.95, speed: 2.2, phase: idx });
      } else {
        // STOP 8 FINISH: Mini Gobarau Civic Crown + Kusugu Heritage Well
        const hall = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.88, 1.05, 8), makeMat(0x008751));
        hall.position.set(-0.22, 0.74, 0);
        hall.userData = { stationIndex: idx };
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.74, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          goldMat
        );
        dome.position.set(-0.22, 1.26, 0);
        // Kusugu Well curb beside the Civic Pavilion
        const wellCurb = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.48, 10), tubaliClay);
        wellCurb.position.set(0.86, 0.48, 0.25);
        const wellWater = new THREE.Mesh(new THREE.CircleGeometry(0.3, 10), makeMat(0x0ea5e9, { emissive: 0x0369a1, emissiveIntensity: 0.4 }));
        wellWater.rotation.x = -Math.PI / 2;
        wellWater.position.set(0.86, 0.73, 0.25);
        group.add(hall, dome, wellCurb, wellWater);
        clickableMeshes.push(hall);
      }

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        makeMat(0xfbbf24, { emissive: 0xd97706, emissiveIntensity: 0.45 })
      );
      beacon.position.y = 3.05;
      group.add(beacon);
      stationBeacons.push(beacon);

      scene.add(group);
    });

    // =========================================================================
    // KATSINA ROYAL EMERALD & GOLD NAIRA EXPLORER TRUCK
    // =========================================================================
    const truck = new THREE.Group();
    if (!profile.shadows) {
      const truckShadow = new THREE.Mesh(new THREE.CircleGeometry(0.98, 12), contactShadowMat);
      truckShadow.rotation.x = -Math.PI / 2;
      truckShadow.position.y = 0.04;
      truck.add(truckShadow);
    }
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 1.58), makeMat(0x008751));
    chassis.position.y = 0.44;
    chassis.castShadow = profile.shadows;
    const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 1.52), goldMat);
    goldStripe.position.y = 0.46;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.44, 0.68), zankoCream);
    cab.position.set(0, 0.85, 0.28);
    const cargoCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 14), goldMat);
    cargoCoin.rotation.z = Math.PI / 2;
    cargoCoin.position.set(0, 0.96, -0.35);

    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 10);
    const wheelMat = makeMat(0x0f172a);
    const wheels: THREE.Mesh[] = [];
    [
      [-0.5, 0.22, 0.46],
      [0.5, 0.22, 0.46],
      [-0.5, 0.22, -0.46],
      [0.5, 0.22, -0.46],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      truck.add(w);
      wheels.push(w);
    });
    truck.add(chassis, goldStripe, cab, cargoCoin);

    // Authentic Nigerian-Style Katsina Plate ("K-001" — K only without T) on Front & Rear Bumpers
    const plateCanvas = document.createElement('canvas');
    plateCanvas.width = 256;
    plateCanvas.height = 128;
    const pctx = plateCanvas.getContext('2d');
    if (pctx) {
      pctx.fillStyle = '#ffffff';
      pctx.fillRect(0, 0, 256, 128);
      pctx.strokeStyle = '#cbd5e1';
      pctx.lineWidth = 4;
      pctx.strokeRect(2, 2, 252, 124);
      // Top-left Nigerian Flag
      pctx.fillStyle = '#008751';
      pctx.fillRect(12, 10, 12, 22);
      pctx.fillStyle = '#ffffff';
      pctx.fillRect(24, 10, 12, 22);
      pctx.fillStyle = '#008751';
      pctx.fillRect(36, 10, 12, 22);
      // Soft green Nigeria map watermark circle
      pctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
      pctx.beginPath();
      pctx.ellipse(132, 72, 46, 36, 0, 0, Math.PI * 2);
      pctx.fill();
      // KATSINA · HOME OF HOSPITALITY header
      pctx.fillStyle = '#0f172a';
      pctx.textAlign = 'center';
      pctx.font = '900 18px system-ui, sans-serif';
      pctx.fillText('KATSINA', 136, 22);
      pctx.font = '700 9.5px system-ui, sans-serif';
      pctx.fillText('HOME OF HOSPITALITY', 136, 34);
      // Big bold Nigerian plate blue number: K-001 (K only)
      pctx.fillStyle = '#1d4ed8';
      pctx.font = '900 58px "Arial Narrow", system-ui, sans-serif';
      pctx.fillText('K-001', 128, 92);
      // Bottom green Federal Republic bar
      pctx.fillStyle = '#008751';
      pctx.fillRect(6, 108, 244, 14);
      pctx.fillStyle = '#ffffff';
      pctx.font = '700 8.5px system-ui, sans-serif';
      pctx.fillText('FEDERAL REPUBLIC OF NIGERIA', 128, 118);
    }
    const plateTex = new THREE.CanvasTexture(plateCanvas);
    plateTex.colorSpace = THREE.SRGBColorSpace;
    const plateGeo = new THREE.PlaneGeometry(0.56, 0.26);
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });

    const frontPlate = new THREE.Mesh(plateGeo, plateMat);
    frontPlate.position.set(0, 0.34, 0.805);
    const rearPlate = new THREE.Mesh(plateGeo, plateMat);
    rearPlate.position.set(0, 0.34, -0.805);
    rearPlate.rotation.y = Math.PI;
    truck.add(frontPlate, rearPlate);

    scene.add(truck);

    // =========================================================================
    // ZERO-ALLOCATION CELEBRATION COIN BURST (1 InstancedMesh = 1 draw call!)
    // =========================================================================
    const BURST_COUNT = 18;
    const burstInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10),
      goldMat,
      BURST_COUNT
    );
    burstInst.visible = false;
    scene.add(burstInst);
    const burstVel = Array.from({ length: BURST_COUNT }, (_, i) => {
      const ang = (i / BURST_COUNT) * Math.PI * 2;
      const spd = 2.2 + (i % 3) * 0.9;
      return { vx: Math.cos(ang) * spd, vy: 4.5 + (i % 4) * 0.8, vz: Math.sin(ang) * spd };
    });
    let burstAge = 99;
    const burstOrigin = new THREE.Vector3();

    // =========================================================================
    // INTERACTIVE DRAG ORBIT + TAP RAYCASTING
    // =========================================================================
    let orbitYaw = 0.42;
    let orbitPitch = 0.54;
    let isDragging = false;
    let dragMoved = false;
    let lastX = 0;
    let lastY = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 5) dragMoved = true;
      orbitYaw -= dx * 0.0075;
      orbitPitch = Math.max(0.26, Math.min(1.12, orbitPitch + dy * 0.005));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (!dragMoved) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          const idx = hits[0].object.userData?.stationIndex;
          if (typeof idx === 'number') onSelectRef.current(idx);
        }
      }
    };

    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    // Off-screen sleep & responsive resize
    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      viewW = container.clientWidth || 320;
      viewH = container.clientHeight || 250;
      camera.aspect = viewW / viewH;
      camera.updateProjectionMatrix();
      renderer.setSize(viewW, viewH, false);
    });
    ro.observe(container);

    // Pre-allocated scratch objects (ZERO per-frame heap allocations)
    const _truckPos = new THREE.Vector3();
    const _aheadPos = new THREE.Vector3();
    const _camGoal = new THREE.Vector3();
    const _lookGoal = new THREE.Vector3();
    const _lookTarget = new THREE.Vector3();
    const _skyTarget = new THREE.Color();

    let currentT = stations[targetIndexRef.current]?.roadT ?? 0.04;
    let rafId = 0;
    let lastFrameTs = performance.now();
    let elapsed = 0;
    const minFrameIntervalMs = 1000 / profile.targetFps;

    // Closed-Loop Adaptive DPR Governor
    let emaFrameMs = 16.6;
    let frameSampleCount = 0;

    const animate = (nowTs: number) => {
      rafId = requestAnimationFrame(animate);

      if (!isVisible || document.hidden) {
        lastFrameTs = nowTs;
        return;
      }

      const rawDeltaMs = nowTs - lastFrameTs;
      if (rawDeltaMs < minFrameIntervalMs - 1.5) return;
      lastFrameTs = nowTs;

      const dt = Math.min(0.05, Math.max(0.004, rawDeltaMs / 1000));
      elapsed += dt;

      // Adaptive DPR Governor
      emaFrameMs = emaFrameMs * 0.88 + rawDeltaMs * 0.12;
      frameSampleCount += 1;
      if (frameSampleCount >= 24) {
        frameSampleCount = 0;
        if (emaFrameMs > 34 && currentDpr > profile.minDpr) {
          currentDpr = Math.max(profile.minDpr, Number((currentDpr - 0.12).toFixed(2)));
          renderer.setPixelRatio(currentDpr);
          renderer.setSize(viewW, viewH, false);
        } else if (emaFrameMs < 18 && currentDpr < profile.maxDpr) {
          currentDpr = Math.min(profile.maxDpr, Number((currentDpr + 0.08).toFixed(2)));
          renderer.setPixelRatio(currentDpr);
          renderer.setSize(viewW, viewH, false);
        }
      }

      // Warm Katsina Sahel daytime sky / deep emerald night sky
      _skyTarget.setHex(isDarkRef.current ? 0x0d1714 : 0xf4ede1);
      (scene.background as THREE.Color).lerp(_skyTarget, Math.min(1, dt * 5));
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(scene.background as THREE.Color);

      // Rotate Gobarau Golden Finial softly
      finial.rotation.y = elapsed * 1.4;

      // Animate 24 Golden Naira Money-Flow Pulses gliding smoothly along the 3D Katsina Road (zero allocation)
      for (let i = 0; i < FLOW_PULSE_COUNT; i++) {
        const ft = (elapsed * 0.085 + i / FLOW_PULSE_COUNT) % 1;
        roadCurve.getPointAt(ft, _flowPt);
        const sideOffset = (i % 2 === 0 ? 1 : -1) * 0.42;
        dummy.position.set(
          _flowPt.x + sideOffset * 0.45,
          0.26 + Math.sin(elapsed * 4 + i) * 0.06,
          _flowPt.z - sideOffset * 0.45
        );
        dummy.rotation.set(0, elapsed * 3 + i, 0);
        const pulseScale = 0.8 + Math.sin(elapsed * 5 + i) * 0.2;
        dummy.scale.setScalar(pulseScale);
        dummy.updateMatrix();
        flowPulseInst.setMatrixAt(i, dummy.matrix);
      }
      flowPulseInst.instanceMatrix.needsUpdate = true;

      // Frame-rate-independent truck driving (supports both Station stops & Ancient Katsina Gates!)
      const targetT =
        focusGateTRef.current !== null
          ? focusGateTRef.current
          : (stations[targetIndexRef.current]?.roadT ?? 0.04);
      const diff = targetT - currentT;
      currentT += diff * (1 - Math.exp(-4.2 * dt));
      const clampedT = Math.max(0.01, Math.min(0.985, currentT));

      roadCurve.getPointAt(clampedT, _truckPos);
      roadCurve.getPointAt(Math.min(0.995, clampedT + 0.018), _aheadPos);
      truck.position.set(_truckPos.x, 0.06, _truckPos.z);
      truck.lookAt(_aheadPos.x, 0.06, _aheadPos.z);

      const wheelSpin = Math.abs(diff) * 28 + dt * 1.1;
      for (let i = 0; i < wheels.length; i++) wheels[i].rotation.x += wheelSpin;
      cargoCoin.rotation.y = elapsed * 2.2;

      // Celebration Coin Burst update (zero allocations)
      if (burstTriggerRef.current > 0) {
        burstTriggerRef.current = 0;
        burstAge = 0;
        burstOrigin.set(_truckPos.x, 1.35, _truckPos.z);
        burstInst.visible = true;
      }
      if (burstAge < 1.35) {
        burstAge += dt;
        const scale = Math.max(0.01, 1 - burstAge / 1.35);
        for (let i = 0; i < BURST_COUNT; i++) {
          const v = burstVel[i];
          dummy.position.set(
            burstOrigin.x + v.vx * burstAge,
            Math.max(0.25, burstOrigin.y + v.vy * burstAge - 4.8 * burstAge * burstAge),
            burstOrigin.z + v.vz * burstAge
          );
          dummy.rotation.set(Math.PI / 2, elapsed * 6 + i, 0);
          dummy.scale.setScalar(scale);
          dummy.updateMatrix();
          burstInst.setMatrixAt(i, dummy.matrix);
        }
        burstInst.instanceMatrix.needsUpdate = true;
        if (burstAge >= 1.35) burstInst.visible = false;
      }

      for (let i = 0; i < floatingProps.length; i++) {
        const fp = floatingProps[i];
        fp.mesh.position.y = fp.baseY + Math.sin(elapsed * fp.speed + fp.phase) * 0.16;
        fp.mesh.rotation.y = elapsed * 0.75 + fp.phase;
      }

      for (let i = 0; i < stationBeacons.length; i++) {
        const b = stationBeacons[i];
        const done = completedRef.current.has(stations[i].id);
        const isCurrent = i === targetIndexRef.current;
        b.rotation.y = elapsed * (isCurrent ? 3.0 : 1.3);
        b.position.y = 3.05 + Math.sin(elapsed * 2.4 + i) * 0.13;
        const mat = b.material as THREE.MeshLambertMaterial | THREE.MeshStandardMaterial;
        mat.color.setHex(done ? 0x10b981 : isCurrent ? 0xfbbf24 : 0x94a3b8);
        mat.emissive.setHex(done ? 0x059669 : isCurrent ? 0xd97706 : 0x334155);
        b.scale.setScalar(isCurrent ? 1.24 : 0.9);
      }

      // Camera: Follow Naira Truck OR Panoramic Gobarau Minaret Overview
      if (camModeRef.current === 'gobarau') {
        const dist = viewW < 480 ? 25.5 : 22.5;
        _camGoal.set(
          Math.sin(orbitYaw) * Math.cos(orbitPitch * 0.85) * dist,
          Math.max(7.5, Math.sin(orbitPitch) * dist * 0.75 + 4),
          Math.cos(orbitYaw) * Math.cos(orbitPitch * 0.85) * dist - 2
        );
        _lookGoal.set(-0.5, 2.4, -5.5);
      } else {
        const camDist = viewW < 480 ? 14.0 : 12.6;
        _camGoal.set(
          _truckPos.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * camDist,
          Math.max(3.4, Math.sin(orbitPitch) * camDist + 1.4),
          _truckPos.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * camDist
        );
        _lookGoal.set(_truckPos.x, 1.15, _truckPos.z);
      }

      const camAlpha = 1 - Math.exp(-5.0 * dt);
      camera.position.lerp(_camGoal, camAlpha);
      _lookTarget.lerp(_lookGoal, camAlpha);
      camera.lookAt(_lookTarget);

      renderer.render(scene, camera);
      if (!renderedFirstFrame) {
        renderedFirstFrame = true;
        setSceneReady(true);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      plateTex.dispose();
      renderer.dispose();
    };
  }, [stations, perfMode]);

  if (webglError) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-2xl border border-amber-500/30 bg-emerald-950/60 p-4 text-center text-xs text-emerald-100">
        3D WebGL is unavailable on this browser — use the interactive Katsina landmark buttons below to play!
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-[85] flex flex-col overflow-hidden bg-[#0d1714]'
          : 'relative overflow-hidden rounded-2xl border border-amber-600/30 bg-[#0d1714] shadow-md'
      }
    >
      <div
        ref={mountRef}
        className={
          isFullscreen
            ? 'h-full w-full flex-1 cursor-grab active:cursor-grabbing'
            : 'h-[250px] w-full cursor-grab active:cursor-grabbing sm:h-[360px]'
        }
      />

      {/* Smooth 3D WebGL Boot Shimmer Overlay (fades out on first rendered frame) */}
      <div
        aria-hidden={sceneReady}
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#0d1714]/95 transition-opacity duration-300 ${
          sceneReady ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-amber-400/30 border-t-amber-400" />
        <span className="text-[11px] font-bold tracking-wide text-amber-100">
          Loading Gobarau 3D World…
        </span>
      </div>

      {/* Top-Left: Landmark Culture Tag */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 flex max-w-[56%] items-center gap-1.5 rounded-full border border-amber-400/30 bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-amber-100 backdrop-blur-md">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
        <span className="truncate">{landmarkLabel || 'Gobarau Minaret · Katsina 3D'}</span>
      </div>

      {/* Top-Right: Camera View + Eco Mode + Desktop Fullscreen Toggle */}
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCamMode((m) => (m === 'truck' ? 'gobarau' : 'truck'))}
          title="Switch between Truck Chase and Gobarau Bird's-Eye View"
          className="touch-press rounded-full border border-amber-400/35 bg-black/65 px-2.5 py-1 text-[9.5px] font-bold text-amber-200 backdrop-blur-md hover:bg-black/85"
        >
          {camMode === 'truck' ? '🕌 Gobarau View' : '🚚 Follow Truck'}
        </button>

        <button
          type="button"
          onClick={() => setPerfMode((m) => (m === 'auto' ? 'eco' : 'auto'))}
          title="Toggle Eco Smooth mode for small Android phones"
          className="touch-press rounded-full border border-emerald-400/30 bg-black/65 px-2 py-1 font-mono-num text-[9.5px] font-bold text-emerald-200 backdrop-blur-md hover:bg-black/85"
        >
          ⚡ {activeTierLabel}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Expand 3D Game to Full Screen'}
          className="touch-press hidden items-center gap-1 rounded-full border border-white/20 bg-black/70 px-2.5 py-1 text-[9.5px] font-bold text-white backdrop-blur-md hover:bg-black/90 sm:inline-flex"
        >
          <span>{isFullscreen ? '✕ Exit' : '⛶ Full Screen'}</span>
        </button>
      </div>

      {/* Fullscreen Bottom Floating Drive Bar */}
      {isFullscreen && (
        <div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/15 bg-black/75 px-3 py-2 backdrop-blur-md">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => onSelectStation(Math.max(0, activeIndex - 1))}
            className="touch-press rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-35"
          >
            ← Prev Stop
          </button>
          <span className="font-mono-num px-2 text-xs font-bold text-amber-300">
            Stop {activeIndex + 1} / {stations.length}
          </span>
          <button
            type="button"
            disabled={activeIndex === stations.length - 1}
            onClick={() => onSelectStation(Math.min(stations.length - 1, activeIndex + 1))}
            className="touch-press rounded-xl bg-[#008751] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#006b3f] disabled:opacity-35"
          >
            Next Stop →
          </button>
        </div>
      )}

      {/* Bottom-Left subtle gesture hint */}
      <div className="pointer-events-none absolute bottom-2 left-2.5 rounded-full bg-black/45 px-2.5 py-0.5 text-[9.5px] font-medium text-white/80 backdrop-blur-xs">
        Drag to Orbit · Tap Any Landmark{isFullscreen ? ' · Esc to Exit' : ''}
      </div>

      {/* Bottom-Right Mini Katsina Plate Badge (K-001) */}
      <div
        title="Katsina Explorer Truck Plate: K-001"
        className="pointer-events-none absolute right-2.5 bottom-2 flex items-center gap-1.5 rounded-md border border-slate-300/90 bg-white/95 px-2 py-0.5 shadow-sm"
      >
        <span className="inline-flex h-2.5 w-3.5 overflow-hidden rounded-[1px]">
          <span className="w-1/3 bg-[#008751]" />
          <span className="w-1/3 bg-white" />
          <span className="w-1/3 bg-[#008751]" />
        </span>
        <span className="text-[8px] font-black tracking-tight text-slate-900">KATSINA</span>
        <span className="font-mono-num text-[10px] font-black tracking-wider text-blue-700">K-001</span>
      </div>
    </div>
  );
};

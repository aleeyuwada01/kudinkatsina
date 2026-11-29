import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { FeynmanStation } from '../data/feynmanJourneyData';

interface MoneyJourney3DProps {
  stations: FeynmanStation[];
  activeIndex: number;
  completedIds: string[];
  onSelectStation: (index: number) => void;
  isDark: boolean;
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
 * High-Performance Interactive Three.js 3D "Money Road" Game World
 * Optimized with:
 * - Adaptive Mobile GPU Governor (closed-loop dynamic DPR scaling on FPS drops)
 * - InstancedMesh draw-call batching (56 road dashes -> 1 draw call; 26 tree parts -> 2 draw calls)
 * - Zero-allocation render loop (pre-allocated scratch Vector3/Color objects -> zero GC stutter)
 * - Fast Lambert shading & baked contact shadows on low-end Android devices
 * - Delta-time frame-rate-independent physics & IntersectionObserver off-screen sleep
 */
export const MoneyJourney3D: React.FC<MoneyJourney3DProps> = ({
  stations,
  activeIndex,
  completedIds,
  onSelectStation,
  isDark,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [perfMode, setPerfMode] = useState<'auto' | 'eco'>('auto');
  const [activeTierLabel, setActiveTierLabel] = useState<string>('Auto 3D');

  // Refs synced into animation loop without rebuilding the WebGL scene
  const targetIndexRef = useRef(activeIndex);
  const completedRef = useRef<Set<string>>(new Set(completedIds));
  const onSelectRef = useRef(onSelectStation);
  const isDarkRef = useRef(isDark);

  useEffect(() => {
    targetIndexRef.current = activeIndex;
  }, [activeIndex]);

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
    const container = mountRef.current;
    if (!container) return;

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
    const initialSkyHex = isDarkRef.current ? 0x0b1613 : 0xdff5ec;
    scene.background = new THREE.Color(initialSkyHex);
    scene.fog = new THREE.Fog(initialSkyHex, 26, 66);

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

    const camera = new THREE.PerspectiveCamera(42, viewW / viewH, 0.2, 110);

    // Helper: fast Lambert material on low-end Android, Standard PBR on desktop
    const makeMat = (color: number, opts?: { emissive?: number; emissiveIntensity?: number; roughness?: number; metalness?: number; side?: THREE.Side }) => {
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
        roughness: opts?.roughness ?? 0.65,
        metalness: opts?.metalness ?? 0.08,
        side: opts?.side ?? THREE.FrontSide,
      });
    };

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xfef9c3, 0x064e3b, 1.1);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.2);
    dirLight.position.set(14, 24, 16);
    if (profile.shadows) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      dirLight.shadow.camera.near = 2;
      dirLight.shadow.camera.far = 70;
      const d = 28;
      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;
    }
    scene.add(dirLight);

    // Floating Savannah Island Base
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 25, 2.2, profile.radialSegments),
      makeMat(isDarkRef.current ? 0x0f2e24 : 0x6ee7b7, { roughness: 0.92 })
    );
    ground.position.set(0, -1.12, 0);
    ground.receiveShadow = profile.shadows;
    scene.add(ground);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(25, 21, 1.4, profile.radialSegments),
      makeMat(0x92400e, { roughness: 0.95 })
    );
    rim.position.set(0, -2.9, 0);
    scene.add(rim);

    // Winding 3D Money Road Curve
    const curvePoints = [
      new THREE.Vector3(-18, 0.08, 10),
      new THREE.Vector3(-13, 0.08, 2),
      new THREE.Vector3(-6, 0.08, 6),
      new THREE.Vector3(0, 0.08, -2),
      new THREE.Vector3(6, 0.08, 4),
      new THREE.Vector3(11, 0.08, -5),
      new THREE.Vector3(15, 0.08, 2),
      new THREE.Vector3(18, 0.08, -8),
    ];
    const roadCurve = new THREE.CatmullRomCurve3(curvePoints);

    // Asphalt Ribbon Geometry
    const roadSegs = profile.roadSegments;
    const roadHalfWidth = 1.05;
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

    // BATCHED InstancedMesh for ALL 56 Golden Road Dashes (1 single draw call!)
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

    // BATCHED InstancedMesh for ALL 13 Katsina Acacia Trees (2 draw calls total!)
    const treeCoords: [number, number][] = [
      [-20, -4], [-17, -11], [-10, -10], [-3, -12], [5, -13], [14, -14],
      [-14, 15], [-4, 14], [4, 13], [12, 11], [20, 6], [-22, 4], [22, -2],
    ];
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.22, 1.3, 5),
      makeMat(0x78350f, { roughness: 0.9 }),
      treeCoords.length
    );
    const canopyInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1.18, 0.55, 0.55, 7),
      makeMat(0x059669, { roughness: 0.85 }),
      treeCoords.length
    );
    treeCoords.forEach(([tx, tz], idx) => {
      dummy.position.set(tx, 0.65, tz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      const s = 0.9 + (idx % 3) * 0.14;
      dummy.position.set(tx, 1.45, tz);
      dummy.scale.set(s, 1, s);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(idx, dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    scene.add(trunkInst, canopyInst);

    // Shared baked contact-shadow disc material (zero-cost grounding on mobile!)
    const contactShadowGeo = new THREE.CircleGeometry(1.85, 16);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });

    // 8 Interactive Station Landmarks
    const stationBeacons: THREE.Mesh[] = [];
    const floatingProps: { mesh: THREE.Object3D; baseY: number; speed: number; phase: number }[] = [];
    const clickableMeshes: THREE.Object3D[] = [];
    const padSegs = profile.tier === 'eco' ? 14 : 22;

    stations.forEach((st, idx) => {
      const pt = roadCurve.getPointAt(st.roadT);
      const tan = roadCurve.getTangentAt(st.roadT).normalize();
      const side = idx % 2 === 0 ? 1 : -1;
      const group = new THREE.Group();
      group.position.set(pt.x - tan.z * 2.65 * side, 0, pt.z + tan.x * 2.65 * side);

      if (!profile.shadows) {
        const sh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
        sh.rotation.x = -Math.PI / 2;
        sh.position.y = 0.02;
        group.add(sh);
      }

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.7, 0.22, padSegs),
        makeMat(0xf8fafc, { roughness: 0.6 })
      );
      pad.position.y = 0.11;
      pad.receiveShadow = profile.shadows;
      pad.userData = { stationIndex: idx };
      group.add(pad);
      clickableMeshes.push(pad);

      const accentColor = new THREE.Color(st.accentHex).getHex();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.48, 0.08, 6, padSegs),
        makeMat(accentColor, { emissive: accentColor, emissiveIntensity: 0.4 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.24;
      group.add(ring);

      if (st.landmark === 'vault') {
        const vault = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 1.3), makeMat(0x065f46, { metalness: 0.3 }));
        vault.position.y = 0.86;
        vault.castShadow = profile.shadows;
        vault.userData = { stationIndex: idx };
        const coin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 0.65, 0.16, 16),
          makeMat(0xfbbf24, { metalness: 0.6 })
        );
        coin.rotation.x = Math.PI / 2;
        coin.position.y = 2.3;
        group.add(vault, coin);
        clickableMeshes.push(vault);
        floatingProps.push({ mesh: coin, baseY: 2.3, speed: 2.0, phase: idx });
      } else if (st.landmark === 'pipes') {
        const heights = [2.1, 1.5, 1.35, 0.65];
        const colors = [0x008751, 0x10b981, 0x0ea5e9, 0xf59e0b];
        heights.forEach((h, pIdx) => {
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, h, 10), makeMat(colors[pIdx]));
          pipe.position.set(-0.75 + pIdx * 0.5, 0.22 + h / 2, 0);
          pipe.userData = { stationIndex: idx };
          group.add(pipe);
          clickableMeshes.push(pipe);
        });
      } else if (st.landmark === 'home') {
        const walls = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.2), makeMat(0xfef3c7));
        walls.position.y = 0.72;
        walls.userData = { stationIndex: idx };
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.8, 4), makeMat(0x008751));
        roof.position.y = 1.62;
        roof.rotation.y = Math.PI / 4;
        group.add(walls, roof);
        clickableMeshes.push(walls);
      } else if (st.landmark === 'councils') {
        for (let r = 0; r < 6; r++) {
          const ang = (r / 6) * Math.PI * 2;
          const hut = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.45 + (r % 2) * 0.2, 0.42),
            makeMat(r % 2 === 0 ? 0x8b5cf6 : 0xa78bfa)
          );
          hut.position.set(Math.cos(ang) * 0.75, 0.45, Math.sin(ang) * 0.75);
          hut.userData = { stationIndex: idx };
          group.add(hut);
          clickableMeshes.push(hut);
        }
      } else if (st.landmark === 'builders') {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.2, 8), makeMat(0x64748b));
        leg.position.set(-0.4, 0.8, 0);
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.75, 12), makeMat(0x0284c7));
        tank.position.set(-0.4, 1.65, 0);
        tank.userData = { stationIndex: idx };
        const tractor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.55), makeMat(0x16a34a));
        tractor.position.set(0.6, 0.48, 0.3);
        group.add(leg, tank, tractor);
        clickableMeshes.push(tank);
      } else if (st.landmark === 'fog') {
        const cloudGroup = new THREE.Group();
        const cloudMat = makeMat(0xf59e0b, { emissive: 0x92400e, emissiveIntensity: 0.3 });
        [
          [0, 1.5, 0, 0.62],
          [-0.5, 1.35, 0.2, 0.45],
          [0.52, 1.38, -0.15, 0.48],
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
        const plane = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.3, 8), makeMat(0xffffff));
        body.rotation.z = Math.PI / 2;
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 1.45), makeMat(0xf43f5e));
        plane.add(body, wing);
        plane.position.y = 1.9;
        const suv = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.55), makeMat(0x15803d));
        suv.position.y = 0.5;
        suv.userData = { stationIndex: idx };
        group.add(plane, suv);
        clickableMeshes.push(suv);
        floatingProps.push({ mesh: plane, baseY: 1.9, speed: 2.2, phase: idx });
      } else {
        const hall = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.0, 8), makeMat(0x008751));
        hall.position.y = 0.72;
        hall.userData = { stationIndex: idx };
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.82, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          makeMat(0xfbbf24, { metalness: 0.4 })
        );
        dome.position.y = 1.22;
        group.add(hall, dome);
        clickableMeshes.push(hall);
      }

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        makeMat(0xfbbf24, { emissive: 0xd97706, emissiveIntensity: 0.45 })
      );
      beacon.position.y = 2.95;
      group.add(beacon);
      stationBeacons.push(beacon);

      scene.add(group);
    });

    // Cute 3D Emerald Naira Explorer Truck
    const truck = new THREE.Group();
    if (!profile.shadows) {
      const truckShadow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 12), contactShadowMat);
      truckShadow.rotation.x = -Math.PI / 2;
      truckShadow.position.y = 0.04;
      truck.add(truckShadow);
    }
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 1.55), makeMat(0x008751));
    chassis.position.y = 0.44;
    chassis.castShadow = profile.shadows;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.68), makeMat(0xffffff));
    cab.position.set(0, 0.84, 0.28);
    const cargoCoin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.14, 14),
      makeMat(0xfbbf24, { metalness: 0.65 })
    );
    cargoCoin.rotation.z = Math.PI / 2;
    cargoCoin.position.set(0, 0.94, -0.35);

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
    truck.add(chassis, cab, cargoCoin);
    scene.add(truck);

    // Interactive Drag Orbit + Tap Raycasting
    let orbitYaw = 0.42;
    let orbitPitch = 0.56;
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
      orbitPitch = Math.max(0.28, Math.min(1.08, orbitPitch + dy * 0.005));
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

    // ResizeObserver + Off-screen IntersectionObserver Sleep (0% GPU when scrolled away!)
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

    // Pre-allocated scratch objects (ZERO per-frame heap allocations -> zero GC jank!)
    const _truckPos = new THREE.Vector3();
    const _aheadPos = new THREE.Vector3();
    const _camGoal = new THREE.Vector3();
    const _lookTarget = new THREE.Vector3();
    const _skyTarget = new THREE.Color();

    let currentT = stations[targetIndexRef.current]?.roadT ?? 0.04;
    let rafId = 0;
    let lastFrameTs = performance.now();
    let elapsed = 0;
    const minFrameIntervalMs = 1000 / profile.targetFps;

    // Closed-Loop Adaptive DPR Governor state
    let emaFrameMs = 16.6;
    let frameSampleCount = 0;

    const animate = (nowTs: number) => {
      rafId = requestAnimationFrame(animate);

      // Pause rendering when scrolled off-screen or browser tab is backgrounded
      if (!isVisible || document.hidden) {
        lastFrameTs = nowTs;
        return;
      }

      const rawDeltaMs = nowTs - lastFrameTs;
      // Frame pacing on low-end Android prevents GPU thermal throttling & micro-stutter
      if (rawDeltaMs < minFrameIntervalMs - 1.5) return;
      lastFrameTs = nowTs;

      const dt = Math.min(0.05, Math.max(0.004, rawDeltaMs / 1000));
      elapsed += dt;

      // Adaptive Dynamic Resolution Governor (measures frame time every 24 frames)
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

      // Smooth sky color transition (zero allocation)
      _skyTarget.setHex(isDarkRef.current ? 0x0b1613 : 0xdff5ec);
      (scene.background as THREE.Color).lerp(_skyTarget, Math.min(1, dt * 5));
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(scene.background as THREE.Color);

      // Frame-rate-independent exponential smoothing for the driving truck
      const targetT = stations[targetIndexRef.current]?.roadT ?? 0.04;
      const diff = targetT - currentT;
      currentT += diff * (1 - Math.exp(-4.2 * dt));
      const clampedT = Math.max(0.01, Math.min(0.985, currentT));

      roadCurve.getPointAt(clampedT, _truckPos);
      roadCurve.getPointAt(Math.min(0.995, clampedT + 0.018), _aheadPos);
      truck.position.set(_truckPos.x, 0.06, _truckPos.z);
      truck.lookAt(_aheadPos.x, 0.06, _aheadPos.z);

      const wheelSpin = Math.abs(diff) * 28 + dt * 1.1;
      for (let i = 0; i < wheels.length; i++) wheels[i].rotation.x += wheelSpin;
      cargoCoin.rotation.y = elapsed * 2.1;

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
        b.position.y = 2.95 + Math.sin(elapsed * 2.4 + i) * 0.13;
        const mat = b.material as THREE.MeshLambertMaterial | THREE.MeshStandardMaterial;
        mat.color.setHex(done ? 0x10b981 : isCurrent ? 0xfbbf24 : 0x94a3b8);
        mat.emissive.setHex(done ? 0x059669 : isCurrent ? 0xd97706 : 0x334155);
        b.scale.setScalar(isCurrent ? 1.22 : 0.9);
      }

      // Smooth Isometric Camera Orbit
      const camDist = viewW < 480 ? 14.2 : 12.8;
      _camGoal.set(
        _truckPos.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * camDist,
        Math.max(3.4, Math.sin(orbitPitch) * camDist + 1.4),
        _truckPos.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * camDist
      );
      const camAlpha = 1 - Math.exp(-5.0 * dt);
      camera.position.lerp(_camGoal, camAlpha);
      _lookTarget.lerp(_truckPos.set(_truckPos.x, 1.05, _truckPos.z), camAlpha);
      camera.lookAt(_lookTarget);

      renderer.render(scene, camera);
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
      renderer.dispose();
    };
  }, [stations, perfMode]);

  if (webglError) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-950/60 p-4 text-center text-xs text-emerald-100">
        3D WebGL is unavailable on this browser — use the interactive station buttons below to play the A–Z Money Journey!
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-[#0b1613] shadow-sm">
      <div ref={mountRef} className="h-[240px] w-full cursor-grab active:cursor-grabbing sm:h-[340px]" />
      <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-emerald-200 backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        <span>Drag to Orbit · Tap Any Station</span>
      </div>
      <button
        type="button"
        onClick={() => setPerfMode((m) => (m === 'auto' ? 'eco' : 'auto'))}
        title="Toggle Eco Smooth mode for small Android phones"
        className="touch-press absolute top-2.5 right-2.5 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 font-mono-num text-[9.5px] font-bold text-emerald-200 backdrop-blur-md hover:bg-black/80"
      >
        ⚡ {activeTierLabel}
      </button>
    </div>
  );
};

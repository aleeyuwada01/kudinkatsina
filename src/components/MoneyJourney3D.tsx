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

/**
 * Interactive Three.js 3D Low-Poly "Money Road" Game World
 * A cute 3D Emerald Naira Explorer Truck drives along a winding golden-edged Katsina road
 * visiting 8 procedural 3D civic landmarks (Abuja Vault -> 4 Pipes -> Family Home -> 34 Councils ->
 * Builders' Yard -> Mystery Fog -> Planes & Patrols -> Citizen Power Hall).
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

  // Refs synced into the animation loop without rebuilding the WebGL scene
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

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      setWebglError(true);
      return;
    }

    const scene = new THREE.Scene();
    const skyColor = isDarkRef.current ? 0x0b1613 : 0xdff5ec;
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.Fog(skyColor, 26, 68);

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 300;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);

    // Lighting — warm sunlit savannah diorama
    const hemiLight = new THREE.HemisphereLight(0xfef9c3, 0x064e3b, 1.05);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
    dirLight.position.set(14, 24, 16);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 70;
    const d = 28;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // Stylized Floating Savannah Island Base
    const groundGeo = new THREE.CylinderGeometry(28, 25, 2.2, 48);
    const groundMat = new THREE.MeshStandardMaterial({
      color: isDarkRef.current ? 0x0f2e24 : 0x6ee7b7,
      roughness: 0.92,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.set(0, -1.12, 0);
    ground.receiveShadow = true;
    scene.add(ground);

    // Terracotta earthen rim under the island
    const rimGeo = new THREE.CylinderGeometry(25, 21, 1.4, 48);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.95 });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(0, -2.9, 0);
    scene.add(rim);

    // Winding 3D Money Road Curve (S-shaped journey from A -> Z)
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

    // Build smooth asphalt ribbon + golden curb rails along curve
    const roadSegments = 160;
    const roadHalfWidth = 1.05;
    const roadVerts: number[] = [];
    const roadIndices: number[] = [];
    for (let i = 0; i <= roadSegments; i++) {
      const t = i / roadSegments;
      const pt = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t).normalize();
      const perp = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar(roadHalfWidth);
      roadVerts.push(pt.x - perp.x, 0.06, pt.z - perp.z);
      roadVerts.push(pt.x + perp.x, 0.06, pt.z + perp.z);
      if (i < roadSegments) {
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
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, side: THREE.DoubleSide });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Dashed golden center markings along road
    const dashGeo = new THREE.BoxGeometry(0.14, 0.03, 0.55);
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0x78350f, emissiveIntensity: 0.35 });
    for (let i = 2; i < 62; i++) {
      const t = i / 64;
      const pt = roadCurve.getPointAt(t);
      const tan = roadCurve.getTangentAt(t);
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.position.set(pt.x, 0.09, pt.z);
      dash.rotation.y = Math.atan2(tan.x, tan.z);
      scene.add(dash);
    }

    // Charming Stylized Katsina Acacia Trees scattered neatly away from road
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.85 });
    const treeCoords: [number, number][] = [
      [-20, -4], [-17, -11], [-10, -10], [-3, -12], [5, -13], [14, -14],
      [-14, 15], [-4, 14], [4, 13], [12, 11], [20, 6], [-22, 4], [22, -2],
    ];
    treeCoords.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.3, 6), trunkMat);
      trunk.position.y = 0.65;
      trunk.castShadow = true;
      const canopy = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15 + (idx % 3) * 0.2, 0.55, 0.55, 8),
        canopyMat
      );
      canopy.position.y = 1.45;
      canopy.castShadow = true;
      tree.add(trunk, canopy);
      tree.position.set(tx, 0, tz);
      scene.add(tree);
    });

    // Build 8 Interactive 3D Station Landmarks + Clickable Hit Meshes
    const stationBeacons: THREE.Mesh[] = [];
    const floatingProps: { mesh: THREE.Object3D; baseY: number; speed: number; phase: number }[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    stations.forEach((st, idx) => {
      const pt = roadCurve.getPointAt(st.roadT);
      const tan = roadCurve.getTangentAt(st.roadT).normalize();
      const side = idx % 2 === 0 ? 1 : -1;
      const offset = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar(2.65 * side);
      const group = new THREE.Group();
      group.position.set(pt.x + offset.x, 0, pt.z + offset.z);

      // Station Pad
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.7, 0.22, 24),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
      );
      pad.position.y = 0.11;
      pad.receiveShadow = true;
      pad.userData = { stationIndex: idx };
      group.add(pad);
      clickableMeshes.push(pad);

      // Colored Accent Ring
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.48, 0.08, 10, 32),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(st.accentHex),
          emissive: new THREE.Color(st.accentHex),
          emissiveIntensity: 0.45,
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.24;
      group.add(ring);

      // Unique Low-Poly Landmark per Station!
      if (st.landmark === 'vault') {
        const vault = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 1.3, 1.3),
          new THREE.MeshStandardMaterial({ color: 0x065f46, metalness: 0.35, roughness: 0.4 })
        );
        vault.position.y = 0.86;
        vault.castShadow = true;
        vault.userData = { stationIndex: idx };
        const coin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 0.65, 0.16, 24),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.25 })
        );
        coin.rotation.x = Math.PI / 2;
        coin.position.y = 2.3;
        coin.castShadow = true;
        group.add(vault, coin);
        clickableMeshes.push(vault);
        floatingProps.push({ mesh: coin, baseY: 2.3, speed: 2.0, phase: idx });
      } else if (st.landmark === 'pipes') {
        const heights = [2.1, 1.5, 1.35, 0.65];
        const colors = [0x008751, 0x10b981, 0x0ea5e9, 0xf59e0b];
        heights.forEach((h, pIdx) => {
          const pipe = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.24, h, 14),
            new THREE.MeshStandardMaterial({ color: colors[pIdx], roughness: 0.4 })
          );
          pipe.position.set(-0.75 + pIdx * 0.5, 0.22 + h / 2, 0);
          pipe.castShadow = true;
          pipe.userData = { stationIndex: idx };
          group.add(pipe);
          clickableMeshes.push(pipe);
        });
      } else if (st.landmark === 'home') {
        const walls = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 1.0, 1.2),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 })
        );
        walls.position.y = 0.72;
        walls.castShadow = true;
        walls.userData = { stationIndex: idx };
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(1.18, 0.8, 4),
          new THREE.MeshStandardMaterial({ color: 0x008751, roughness: 0.6 })
        );
        roof.position.y = 1.62;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        group.add(walls, roof);
        clickableMeshes.push(walls);
      } else if (st.landmark === 'councils') {
        for (let r = 0; r < 6; r++) {
          const ang = (r / 6) * Math.PI * 2;
          const hut = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.45 + (r % 2) * 0.2, 0.42),
            new THREE.MeshStandardMaterial({ color: r % 2 === 0 ? 0x8b5cf6 : 0xa78bfa, roughness: 0.5 })
          );
          hut.position.set(Math.cos(ang) * 0.75, 0.45, Math.sin(ang) * 0.75);
          hut.castShadow = true;
          hut.userData = { stationIndex: idx };
          group.add(hut);
          clickableMeshes.push(hut);
        }
      } else if (st.landmark === 'builders') {
        // Blue Zobe Water Tank + Green Tractor
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.24, 1.2, 10),
          new THREE.MeshStandardMaterial({ color: 0x64748b })
        );
        leg.position.set(-0.4, 0.8, 0);
        const tank = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 0.65, 0.75, 16),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
        );
        tank.position.set(-0.4, 1.65, 0);
        tank.castShadow = true;
        tank.userData = { stationIndex: idx };
        const tractor = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.5, 0.55),
          new THREE.MeshStandardMaterial({ color: 0x16a34a })
        );
        tractor.position.set(0.6, 0.48, 0.3);
        tractor.castShadow = true;
        group.add(leg, tank, tractor);
        clickableMeshes.push(tank);
      } else if (st.landmark === 'fog') {
        const cloudGroup = new THREE.Group();
        const cloudMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0x92400e,
          emissiveIntensity: 0.35,
          roughness: 0.5,
        });
        [
          [0, 1.5, 0, 0.62],
          [-0.5, 1.35, 0.2, 0.45],
          [0.52, 1.38, -0.15, 0.48],
        ].forEach(([cx, cy, cz, cr]) => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 14, 12), cloudMat);
          puff.position.set(cx, cy, cz);
          puff.userData = { stationIndex: idx };
          cloudGroup.add(puff);
          clickableMeshes.push(puff);
        });
        group.add(cloudGroup);
        floatingProps.push({ mesh: cloudGroup, baseY: 0.15, speed: 1.7, phase: idx });
      } else if (st.landmark === 'detour') {
        // Stylized Mini Plane + Green Patrol Vehicle
        const plane = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 1.3, 10),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
        );
        body.rotation.z = Math.PI / 2;
        const wing = new THREE.Mesh(
          new THREE.BoxGeometry(0.35, 0.06, 1.45),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 })
        );
        plane.add(body, wing);
        plane.position.y = 1.9;
        plane.userData = { stationIndex: idx };
        const suv = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.5, 0.55),
          new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 })
        );
        suv.position.y = 0.5;
        suv.castShadow = true;
        suv.userData = { stationIndex: idx };
        group.add(plane, suv);
        clickableMeshes.push(suv);
        floatingProps.push({ mesh: plane, baseY: 1.9, speed: 2.2, phase: idx });
      } else {
        // Citizen Power Hall + Golden Ballot Box
        const hall = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85, 0.95, 1.0, 8),
          new THREE.MeshStandardMaterial({ color: 0x008751, roughness: 0.45 })
        );
        hall.position.y = 0.72;
        hall.castShadow = true;
        hall.userData = { stationIndex: idx };
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.82, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.45, roughness: 0.3 })
        );
        dome.position.y = 1.22;
        group.add(hall, dome);
        clickableMeshes.push(hall);
      }

      // Completion Flag Beacon above each station
      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.5,
        })
      );
      beacon.position.y = 2.95;
      group.add(beacon);
      stationBeacons.push(beacon);

      scene.add(group);
    });

    // Cute 3D Emerald Naira Explorer Truck (drives along road!)
    const truck = new THREE.Group();
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.46, 1.55),
      new THREE.MeshStandardMaterial({ color: 0x008751, roughness: 0.35 })
    );
    chassis.position.y = 0.44;
    chassis.castShadow = true;

    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.42, 0.68),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    cab.position.set(0, 0.84, 0.28);
    cab.castShadow = true;

    const cargoCoin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.14, 20),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.2 })
    );
    cargoCoin.rotation.z = Math.PI / 2;
    cargoCoin.position.set(0, 0.94, -0.35);

    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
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

    // Interactive Drag Orbit + Click Raycasting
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
      if (Math.abs(dx) + Math.abs(dy) > 4) dragMoved = true;
      orbitYaw -= dx * 0.007;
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
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Resize Observer
    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 300;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Smooth 60fps Animation Loop
    let currentT = stations[targetIndexRef.current]?.roadT ?? 0.04;
    const lookTarget = new THREE.Vector3();
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Update theme sky smoothly
      const desiredSky = isDarkRef.current ? 0x0b1613 : 0xdff5ec;
      (scene.background as THREE.Color).lerp(new THREE.Color(desiredSky), 0.08);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(scene.background as THREE.Color);

      // Drive Naira Explorer Truck smoothly toward active station along the 3D road
      const targetT = stations[targetIndexRef.current]?.roadT ?? 0.04;
      const diff = targetT - currentT;
      currentT += diff * 0.065;
      const clampedT = Math.max(0.01, Math.min(0.985, currentT));

      const truckPos = roadCurve.getPointAt(clampedT);
      const aheadPos = roadCurve.getPointAt(Math.min(0.995, clampedT + 0.018));
      truck.position.set(truckPos.x, 0.06, truckPos.z);
      truck.lookAt(aheadPos.x, 0.06, aheadPos.z);

      // Spin wheels & cargo coin
      const wheelSpin = Math.abs(diff) * 24 + 0.015;
      wheels.forEach((w) => {
        w.rotation.x += wheelSpin;
      });
      cargoCoin.rotation.y = elapsed * 2.2;

      // Animate floating landmarks & station completion beacons
      floatingProps.forEach((fp) => {
        fp.mesh.position.y = fp.baseY + Math.sin(elapsed * fp.speed + fp.phase) * 0.18;
        fp.mesh.rotation.y = elapsed * 0.8 + fp.phase;
      });

      stationBeacons.forEach((b, i) => {
        const done = completedRef.current.has(stations[i].id);
        const isCurrent = i === targetIndexRef.current;
        b.rotation.y = elapsed * (isCurrent ? 3.2 : 1.4);
        b.position.y = 2.95 + Math.sin(elapsed * 2.6 + i) * 0.14;
        const mat = b.material as THREE.MeshStandardMaterial;
        mat.color.setHex(done ? 0x10b981 : isCurrent ? 0xfbbf24 : 0x94a3b8);
        mat.emissive.setHex(done ? 0x059669 : isCurrent ? 0xd97706 : 0x334155);
        b.scale.setScalar(isCurrent ? 1.25 : 0.9);
      });

      // Smooth Isometric Camera Orbit following the Naira Truck
      const camDist = width < 480 ? 14.5 : 13.0;
      const desiredCamX = truckPos.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * camDist;
      const desiredCamY = Math.max(3.4, Math.sin(orbitPitch) * camDist + 1.4);
      const desiredCamZ = truckPos.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * camDist;

      camera.position.lerp(new THREE.Vector3(desiredCamX, desiredCamY, desiredCamZ), 0.07);
      lookTarget.lerp(new THREE.Vector3(truckPos.x, 1.05, truckPos.z), 0.09);
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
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
  }, [stations]);

  if (webglError) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-950/60 p-4 text-center text-xs text-emerald-100">
        3D WebGL is unavailable on this browser — use the interactive station buttons below to play the A–Z Money Journey!
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-[#0b1613] shadow-sm">
      <div ref={mountRef} className="h-[250px] w-full cursor-grab active:cursor-grabbing sm:h-[340px]" />
      <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-emerald-200 backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        <span>3D Money Road · Drag to Orbit · Tap Any Station</span>
      </div>
    </div>
  );
};

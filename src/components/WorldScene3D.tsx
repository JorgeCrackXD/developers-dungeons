import { useFrame } from '@react-three/fiber';
import { memo, MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { PoloDungeonEngine } from '../game/engine';
import { ThreeWorldTextures, toWorldX, toWorldY, WORLD_SCALE, ZONE_ATMOSPHERES } from '../game/threeAssets';
import { Hazard, MetroidWorldData, OfficeProp, Platform, SaveTerminal } from '../game/types';

interface WorldScene3DProps {
  engineRef: MutableRefObject<PoloDungeonEngine | null>;
  world: MetroidWorldData;
  textures: ThreeWorldTextures;
  isSoftwareGl: boolean;
}

const _tempMatrix = new THREE.Matrix4();
const _tempPos = new THREE.Vector3();
const _tempQuat = new THREE.Quaternion();
const _tempScale = new THREE.Vector3();
const _tempColor = new THREE.Color();

export const WorldScene3D = memo(function WorldScene3D({ engineRef, world, textures, isSoftwareGl }: WorldScene3DProps) {
  const platRefs = useRef<Record<string, THREE.Group | null>>({});
  const zoneWallRefs = useRef<Record<string, THREE.Group | null>>({});
  const zonePropRefs = useRef<Record<string, THREE.Group | null>>({});

  const chestGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const chestLidRefs = useRef<Record<string, THREE.Group | null>>({});
  const chestHaloMatRefs = useRef<Record<string, THREE.MeshBasicMaterial | null>>({});

  const termGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const termHaloMatRefs = useRef<Record<string, THREE.MeshBasicMaterial | null>>({});
  const termScreenRefs = useRef<Record<string, THREE.MeshBasicMaterial | null>>({});
  const termPromptRefs = useRef<Record<string, THREE.Mesh | null>>({});

  const hazGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const spillRefs = useRef<Record<string, THREE.Mesh | null>>({});

  const fanRefs = useRef<{ group: THREE.Group; zoneId: string }[]>([]);
  const motePointsRef = useRef<THREE.Points | null>(null);
  const moteMatRef = useRef<THREE.PointsMaterial | null>(null);

  // InstancedMesh refs for repeated static geometry
  const pillarBodyInstRef = useRef<THREE.InstancedMesh | null>(null);
  const pillarStripInstRef = useRef<THREE.InstancedMesh | null>(null);
  const fgBeamInstRef = useRef<THREE.InstancedMesh | null>(null);
  const winSkyInstRef = useRef<THREE.InstancedMesh | null>(null);
  const winGlassInstRef = useRef<THREE.InstancedMesh | null>(null);
  const winFrameInstRef = useRef<THREE.InstancedMesh | null>(null);
  const edgeTrimInstRef = useRef<THREE.InstancedMesh | null>(null);

  // Partition props by zone so faraway zone props can be culled with visible = false
  const propsByZone = useMemo(() => {
    const grouped: Record<string, { prop: OfficeProp; idx: number }[]> = {};
    for (const z of world.zones) {
      grouped[z.id] = [];
    }
    world.props.forEach((prop, idx) => {
      let targetZone = world.zones.find(
        (z) => prop.x >= z.x && prop.x <= z.x + z.w && prop.y >= z.y && prop.y <= z.y + z.h
      );
      if (!targetZone) {
        let bestDist = Infinity;
        for (const z of world.zones) {
          const d = Math.hypot(prop.x - (z.x + z.w / 2), prop.y - (z.y + z.h / 2));
          if (d < bestDist) {
            bestDist = d;
            targetZone = z;
          }
        }
      }
      if (targetZone) {
        grouped[targetZone.id].push({ prop, idx });
      }
    });
    return grouped;
  }, [world.props, world.zones]);

  // Reusable Neon Sign CanvasTextures (created once per sign)
  const neonTextures = useMemo(() => {
    const map = new Map<string, { texture: THREE.CanvasTexture; w: number; h: number }>();
    world.props.forEach((prop, idx) => {
      if (prop.kind !== 'neon_sign') return;
      const label = prop.label || 'POLO';
      const isBoss = label.includes('YELLOW BALL') || label.includes('PROD CORE');
      const accent = isBoss ? '#EF4444' : '#10B981';

      const canvas = document.createElement('canvas');
      canvas.width = 384;
      canvas.height = 72;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, 384, 72);
      ctx.fillStyle = 'rgba(6, 11, 22, 0.92)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(6, 6, 372, 60, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 24px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = accent;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
      ctx.fillText(label, 192, 37);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      map.set(`${idx}`, { texture: tex, w: 3.4, h: 0.64 });
    });
    return map;
  }, [world.props]);

  // Reusable "[E] SAVE & WARP" terminal prompt texture
  const promptTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 56;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0B1326';
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(4, 4, 248, 48, 10);
    ctx.fill();
    ctx.stroke();
    ctx.font = '700 21px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#A7F3D0';
    ctx.fillText('[E] SAVE & WARP', 128, 29);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Shared materials: PBR (envMapIntensity) restricted ONLY to main platforms & key metals;
  // MeshLambertMaterial & MeshBasicMaterial for backwalls, pillars, and matte props.
  const mats = useMemo(() => {
    const brickTex = textures.brick.clone();
    brickTex.repeat.set(10, 4);
    brickTex.needsUpdate = true;

    const srvWallTex = textures.server.clone();
    srvWallTex.repeat.set(12, 4);
    srvWallTex.needsUpdate = true;

    const floorTex = textures.steel.clone();
    floorTex.repeat.set(18, 1.5);
    floorTex.needsUpdate = true;

    const srvBlockTex = textures.server.clone();
    srvBlockTex.repeat.set(1, 2);
    srvBlockTex.needsUpdate = true;

    const oneWayTex = textures.steel.clone();
    oneWayTex.repeat.set(3, 0.4);
    oneWayTex.needsUpdate = true;

    return {
      // Matte backwalls (MeshLambertMaterial — no PBR envMap cost)
      brickWall: new THREE.MeshLambertMaterial({ map: brickTex, color: '#64748B' }),
      serverWall: new THREE.MeshLambertMaterial({ map: srvWallTex, color: '#475569' }),
      wainscot: new THREE.MeshLambertMaterial({ color: '#0F172A' }),
      parapet: new THREE.MeshLambertMaterial({ color: '#1E293B' }),
      truss: new THREE.MeshLambertMaterial({ color: '#172033' }),
      pillarBody: new THREE.MeshLambertMaterial({ color: '#0A1224' }),
      winFrame: new THREE.MeshLambertMaterial({ color: '#ffffff' }),

      // Main walkable platforms & metallic accents (PBR with RoomEnvironment reflections)
      floorTile: new THREE.MeshStandardMaterial({
        map: floorTex,
        color: '#94A3B8',
        roughness: 0.5,
        metalness: 0.5,
        envMapIntensity: 0.85,
      }),
      floorDeck: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.36,
        metalness: 0.74,
        envMapIntensity: 0.9,
      }),
      serverBlock: new THREE.MeshStandardMaterial({
        map: srvBlockTex,
        color: '#94A3B8',
        roughness: 0.4,
        metalness: 0.65,
        envMapIntensity: 0.85,
      }),
      serverCap: new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.35,
        metalness: 0.76,
        envMapIntensity: 0.85,
      }),
      oneWay: new THREE.MeshStandardMaterial({
        map: oneWayTex,
        color: '#CBD5E1',
        roughness: 0.44,
        metalness: 0.56,
        envMapIntensity: 0.8,
      }),
      steelDark: new THREE.MeshStandardMaterial({
        color: '#1E293B',
        roughness: 0.38,
        metalness: 0.78,
        envMapIntensity: 0.85,
      }),
      steelMid: new THREE.MeshStandardMaterial({
        color: '#334155',
        roughness: 0.38,
        metalness: 0.74,
        envMapIntensity: 0.85,
      }),

      // Non-metallic platforms (cheap Lambert)
      deskWood: new THREE.MeshLambertMaterial({ color: '#7C3F17' }),
      cubicleBody: new THREE.MeshLambertMaterial({ color: '#1E293B' }),
    };
  }, [textures]);

  // Deep 3D Parallax Server Pillars behind gameplay plane
  const serverPillars = useMemo(() => {
    const list: { x: number; y: number; z: number; h: number; w: number; accent: string }[] = [];
    for (let x = -4; x <= 104; x += 6.5) {
      const idx = Math.round(x / 6.5);
      const z = idx % 2 === 0 ? -5.4 : -9.8;
      const h = idx % 3 === 0 ? 58 : 54;
      const accent =
        x > 60
          ? '#EF4444'
          : x > 45
            ? '#EC4899'
            : idx % 2 === 0
              ? '#10B981'
              : '#38BDF8';
      list.push({ x, y: -22, z, h, w: idx % 2 === 0 ? 1.5 : 2.1, accent });
    }
    return list;
  }, []);

  // Foreground dark structural silhouettes (z = +2.75)
  const foregroundBeams = useMemo(() => {
    const items: { x: number; y: number; w: number; h: number }[] = [];
    for (let x = 2; x <= 96; x += 11) {
      items.push({ x, y: toWorldY(15), w: 0.6, h: 1.0 });
      items.push({ x: x + 4.5, y: toWorldY(585), w: 0.55, h: 1.1 });
      items.push({ x: x + 2.2, y: toWorldY(1205), w: 0.65, h: 1.2 });
      items.push({ x: x + 5.8, y: toWorldY(1825), w: 0.65, h: 1.2 });
    }
    return items;
  }, []);

  // All mullioned office windows across zones (batched into 3 InstancedMeshes)
  const windowsData = useMemo(() => {
    const list: { x: number; y: number }[] = [];
    for (const zone of world.zones) {
      const hasWindows = zone.id === 'lobby' || zone.id === 'west_wing' || zone.id === 'qa_lab';
      if (!hasWindows) continue;
      const winCount = Math.max(0, Math.floor((zone.w - 300) / 480));
      for (let wi = 0; wi < winCount; wi++) {
        list.push({
          x: toWorldX(zone.x + 270 + wi * 480),
          y: toWorldY(zone.y + 225),
        });
      }
    }
    return list;
  }, [world.zones]);

  // Luminous Ori edge trims for all static platforms (batched into 1 InstancedMesh)
  const edgeTrimsData = useMemo(() => {
    const trims: { x: number; y: number; z: number; w: number; h: number; d: number; color: string }[] = [];
    for (const plat of world.platforms) {
      if (plat.kind === 'moving' || plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') {
        continue;
      }
      const cx = toWorldX(plat.x + plat.w / 2);
      const cy = toWorldY(plat.y + plat.h / 2);
      const w = plat.w * WORLD_SCALE;
      const h = plat.h * WORLD_SCALE;

      if (plat.kind === 'floor') {
        trims.push({ x: cx, y: cy + h / 2 - 0.02, z: 2.8 / 2 + 0.045, w, h: 0.04, d: 0.03, color: '#38BDF8' });
      } else if (plat.kind === 'server') {
        trims.push({
          x: cx,
          y: cy,
          z: 2.6 / 2 + 0.02,
          w: Math.max(0.2, w - 0.3),
          h: 0.06,
          d: 0.02,
          color: '#10B981',
        });
      } else if (plat.kind === 'desk') {
        trims.push({
          x: cx,
          y: cy + h / 2 - 0.03,
          z: 2.0 / 2 + 0.015,
          w: Math.max(0.1, w - 0.1),
          h: 0.04,
          d: 0.02,
          color: '#38BDF8',
        });
      } else if (plat.kind === 'cubicle') {
        trims.push({
          x: cx,
          y: cy + h / 2 - 0.02,
          z: 2.0 / 2 + 0.015,
          w: Math.max(0.1, w - 0.08),
          h: 0.05,
          d: 0.02,
          color: '#38BDF8',
        });
      } else if (plat.kind === 'oneway') {
        trims.push({
          x: cx,
          y: cy + h / 2 - 0.015,
          z: 2.0 / 2 + 0.015,
          w,
          h: 0.05,
          d: 0.025,
          color: '#10B981',
        });
      } else if (plat.kind === 'bounce') {
        trims.push({
          x: cx,
          y: cy + h / 2 - 0.02,
          z: 2.2 / 2 + 0.02,
          w,
          h: 0.07,
          d: 0.03,
          color: '#34D399',
        });
      }
    }
    return trims;
  }, [world.platforms]);

  // Populate static InstancedMeshes once on mount
  useLayoutEffect(() => {
    // 1. Server Pillars + Emissive Strips
    const bodyInst = pillarBodyInstRef.current;
    const stripInst = pillarStripInstRef.current;
    if (bodyInst && stripInst) {
      serverPillars.forEach((p, idx) => {
        _tempPos.set(p.x, p.y, p.z);
        _tempScale.set(p.w, p.h, p.w);
        _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
        bodyInst.setMatrixAt(idx, _tempMatrix);

        _tempPos.set(p.x, p.y, p.z + p.w / 2 + 0.02);
        _tempScale.set(0.09, p.h - 2, 0.05);
        _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
        stripInst.setMatrixAt(idx, _tempMatrix);

        _tempColor.set(p.accent).multiplyScalar(1.35);
        stripInst.setColorAt(idx, _tempColor);
      });
      bodyInst.instanceMatrix.needsUpdate = true;
      stripInst.instanceMatrix.needsUpdate = true;
      if (stripInst.instanceColor) stripInst.instanceColor.needsUpdate = true;
      bodyInst.computeBoundingSphere();
      stripInst.computeBoundingSphere();
    }

    // 2. Foreground Silhouette Beams
    const fgInst = fgBeamInstRef.current;
    if (fgInst) {
      foregroundBeams.forEach((b, idx) => {
        _tempPos.set(b.x, b.y, 2.75);
        _tempScale.set(b.w, b.h, 0.35);
        _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
        fgInst.setMatrixAt(idx, _tempMatrix);
      });
      fgInst.instanceMatrix.needsUpdate = true;
      fgInst.computeBoundingSphere();
    }

    // 3. Mullioned Office Windows (sky backdrop + glass sheen + 6 frame/mullion bars per window)
    const skyInst = winSkyInstRef.current;
    const glassInst = winGlassInstRef.current;
    const frameInst = winFrameInstRef.current;
    if (skyInst && glassInst && frameInst) {
      windowsData.forEach((win, wi) => {
        _tempPos.set(win.x, win.y, -1.56);
        _tempScale.set(1, 1, 1);
        _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
        skyInst.setMatrixAt(wi, _tempMatrix);

        _tempPos.set(win.x, win.y, -1.5);
        _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
        glassInst.setMatrixAt(wi, _tempMatrix);

        const bars: [number, number, number, number, number, number, string][] = [
          [0, 1.92, -1.47, 4.4, 0.14, 0.16, '#334155'],
          [0, -1.92, -1.47, 4.5, 0.18, 0.22, '#475569'],
          [-2.14, 0, -1.47, 0.14, 3.9, 0.16, '#334155'],
          [2.14, 0, -1.47, 0.14, 3.9, 0.16, '#334155'],
          [0, 0, -1.47, 0.09, 3.8, 0.12, '#1E293B'],
          [0, -0.2, -1.47, 4.2, 0.09, 0.12, '#1E293B'],
        ];
        bars.forEach(([ox, oy, z, sx, sy, sz, col], bi) => {
          const idx = wi * 6 + bi;
          _tempPos.set(win.x + ox, win.y + oy, z);
          _tempScale.set(sx, sy, sz);
          _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
          frameInst.setMatrixAt(idx, _tempMatrix);
          _tempColor.set(col);
          frameInst.setColorAt(idx, _tempColor);
        });
      });
      skyInst.instanceMatrix.needsUpdate = true;
      glassInst.instanceMatrix.needsUpdate = true;
      frameInst.instanceMatrix.needsUpdate = true;
      if (frameInst.instanceColor) frameInst.instanceColor.needsUpdate = true;
      skyInst.computeBoundingSphere();
      glassInst.computeBoundingSphere();
      frameInst.computeBoundingSphere();
    }

    // 4. Static Platform Emissive Edge Trims
    const trimInst = edgeTrimInstRef.current;
    if (trimInst) {
      edgeTrimsData.forEach((tr, idx) => {
        _tempPos.set(tr.x, tr.y, tr.z);
        _tempScale.set(tr.w, tr.h, tr.d);
        _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
        trimInst.setMatrixAt(idx, _tempMatrix);
        _tempColor.set(tr.color).multiplyScalar(1.35);
        trimInst.setColorAt(idx, _tempColor);
      });
      trimInst.instanceMatrix.needsUpdate = true;
      if (trimInst.instanceColor) trimInst.instanceColor.needsUpdate = true;
      trimInst.computeBoundingSphere();
    }
  }, [serverPillars, foregroundBeams, windowsData, edgeTrimsData]);

  // Floating Ori bioluminescent spirit motes
  const moteData = useMemo(() => {
    const count = 200;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = Math.random() * 44;
      positions[i * 3 + 1] = -Math.random() * 34;
      positions[i * 3 + 2] = -3.8 + Math.random() * 5.8;
      speeds[i * 3] = (Math.random() - 0.5) * 0.45;
      speeds[i * 3 + 1] = 0.25 + Math.random() * 0.55;
      speeds[i * 3 + 2] = Math.random() * Math.PI * 2;
    }
    return { count, positions, speeds };
  }, []);

  // Cleanup materials & textures on unmount
  useEffect(() => {
    return () => {
      mats.brickWall.map?.dispose();
      mats.serverWall.map?.dispose();
      mats.floorTile.map?.dispose();
      mats.serverBlock.map?.dispose();
      mats.oneWay.map?.dispose();
      Object.values(mats).forEach((m) => m.dispose());
      promptTexture.dispose();
      neonTextures.forEach((n) => n.texture.dispose());
    };
  }, [mats, promptTexture, neonTextures]);

  // Per-frame zone culling + animated props/platforms/motes
  useFrame((state, rawDelta) => {
    const engine = engineRef.current;
    if (!engine) return;
    const dt = Math.min(rawDelta, 0.05);
    const rs = engine.getRenderState();
    const t = rs.simTime;
    const camX = state.camera.position.x;
    const camY = state.camera.position.y;

    // 1. Zone-based Culling for backwalls and office props
    const visibleZones = new Set<string>();
    for (const zone of rs.world.zones) {
      const zcx = toWorldX(zone.x + zone.w / 2);
      const zcy = toWorldY(zone.y + zone.h / 2);
      const zhw = zone.w * WORLD_SCALE * 0.5;
      const zhh = zone.h * WORLD_SCALE * 0.5;
      const isVisible = Math.abs(camX - zcx) < zhw + 22 && Math.abs(camY - zcy) < zhh + 15;
      if (isVisible) visibleZones.add(zone.id);

      const wallGrp = zoneWallRefs.current[zone.id];
      if (wallGrp) wallGrp.visible = isVisible;

      const propGrp = zonePropRefs.current[zone.id];
      if (propGrp) propGrp.visible = isVisible;
    }

    // 2. Platforms (cull far platforms + animate moving platforms & gates)
    for (const plat of rs.world.platforms) {
      const grp = platRefs.current[plat.id];
      if (!grp) continue;

      if (plat.kind === 'moving') {
        grp.position.set(toWorldX(plat.x + plat.w / 2), toWorldY(plat.y + plat.h / 2), 0);
      } else if (plat.kind === 'bounce') {
        const bounceTimer = plat.bounceAnimTimer ?? 0;
        const springStretch = bounceTimer > 0 ? 1 + Math.sin(bounceTimer * 26) * 0.45 : 1;
        grp.scale.set(1, springStretch, 1);
      }

      const pcx = toWorldX(plat.x + plat.w / 2);
      const pcy = toWorldY(plat.y + plat.h / 2);
      const phw = plat.w * WORLD_SCALE * 0.5;
      const phh = plat.h * WORLD_SCALE * 0.5;
      const inView = Math.abs(camX - pcx) < phw + 22 && Math.abs(camY - pcy) < phh + 15;

      if (plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') {
        grp.visible = Boolean(plat.active) && inView;
      } else {
        grp.visible = inView;
      }
    }

    // 3. Chests (cull + lid hinge + cheap additive halo instead of PointLight)
    for (const chest of rs.world.chests) {
      const cx = toWorldX(chest.x);
      const cy = toWorldY(chest.y);
      const inView = Math.abs(camX - cx) < 22 && Math.abs(camY - cy) < 15;
      const grp = chestGroupRefs.current[chest.id];
      if (grp) grp.visible = inView;
      if (!inView) continue;

      const lid = chestLidRefs.current[chest.id];
      if (lid) {
        const targetRot = chest.opened ? -0.95 : 0;
        lid.rotation.x = THREE.MathUtils.damp(lid.rotation.x, targetRot, 10, dt);
      }
      const haloMat = chestHaloMatRefs.current[chest.id];
      if (haloMat) {
        haloMat.opacity = chest.opened ? 0.04 : 0.34 + Math.sin(t * 4) * 0.1;
      }
    }

    // 4. Git Save Terminals (cull + emissive screen + cheap additive halo + [E] prompt)
    for (const term of rs.world.terminals) {
      const tx = toWorldX(term.x);
      const ty = toWorldY(term.y);
      const inView = Math.abs(camX - tx) < 22 && Math.abs(camY - ty) < 15;
      const grp = termGroupRefs.current[term.id];
      if (grp) grp.visible = inView;
      if (!inView) continue;

      const discovered = rs.discoveredTerminals.has(term.id);
      const isActive = rs.activeTerminalId === term.id;
      const isNear = rs.nearTerminalId === term.id;

      const screenMat = termScreenRefs.current[term.id];
      if (screenMat) {
        screenMat.color.set(isActive ? '#6EE7B7' : discovered ? '#10B981' : '#475569');
      }

      const haloMat = termHaloMatRefs.current[term.id];
      if (haloMat) {
        haloMat.color.set(isActive ? '#34D399' : discovered ? '#10B981' : '#334155');
        haloMat.opacity = isActive ? 0.42 + Math.sin(t * 5) * 0.1 : discovered ? 0.28 : 0.08;
      }

      const prompt = termPromptRefs.current[term.id];
      if (prompt) {
        prompt.visible = isNear;
        if (isNear) {
          prompt.position.y = 2.08 + Math.sin(t * 4.5) * 0.06;
        }
      }
    }

    // 5. Hazards (cull + glowing acid spills)
    for (const haz of rs.world.hazards) {
      const hx = toWorldX(haz.x + haz.w / 2);
      const hy = toWorldY(haz.y + haz.h / 2);
      const inView = Math.abs(camX - hx) < 22 && Math.abs(camY - hy) < 15;
      const grp = hazGroupRefs.current[haz.id];
      if (grp) grp.visible = inView;
      if (!inView) continue;

      if (haz.kind === 'spill') {
        const spill = spillRefs.current[haz.id];
        if (spill) {
          spill.position.y = hy + Math.sin(t * 4.2) * 0.025;
        }
      }
    }

    // 6. HVAC spinning exhaust fans (only in visible zones)
    for (const fan of fanRefs.current) {
      if (fan.group && visibleZones.has(fan.zoneId)) {
        fan.group.rotation.z = t * 4.5;
      }
    }

    // 7. Floating Ori spirit motes drifting near camera
    const pts = motePointsRef.current;
    if (pts) {
      const posAttr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < moteData.count; i++) {
        const ix = i * 3;
        let x = arr[ix] + moteData.speeds[ix] * dt + Math.sin(t * 0.9 + moteData.speeds[ix + 2]) * 0.12 * dt;
        let y = arr[ix + 1] + moteData.speeds[ix + 1] * dt;

        if (x < camX - 22) x += 44;
        else if (x > camX + 22) x -= 44;

        if (y > camY + 13) y -= 26;
        else if (y < camY - 13) y += 26;

        arr[ix] = x;
        arr[ix + 1] = y;
      }
      posAttr.needsUpdate = true;
    }

    if (moteMatRef.current) {
      const zoneColor = ZONE_ATMOSPHERES[rs.currentZoneId]?.particleColor ?? '#34D399';
      _tempColor.set(zoneColor);
      moteMatRef.current.color.lerp(_tempColor, Math.min(1, dt * 3));
    }
  });

  // Reset fanRefs before collecting during render
  fanRefs.current = [];

  return (
    <group>
      {/* 1. Deep Night Skyline Parallax Layer (z = -19, cheap MeshBasicMaterial) */}
      <mesh position={[48, -20, -19]}>
        <planeGeometry args={[140, 68]} />
        <meshBasicMaterial map={textures.skyline} color="#94A3B8" fog />
      </mesh>

      {/* 2. Deep 3D Server Pillars in Parallax Depth (2 InstancedMeshes, Lambert + Basic) */}
      <instancedMesh
        ref={pillarBodyInstRef}
        args={[undefined, mats.pillarBody, serverPillars.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      <instancedMesh
        ref={pillarStripInstRef}
        args={[undefined, undefined, serverPillars.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* 3. Batched Mullioned Office Windows (3 InstancedMeshes across entire tower) */}
      {windowsData.length > 0 && (
        <>
          <instancedMesh
            ref={winSkyInstRef}
            args={[undefined, undefined, windowsData.length]}
            frustumCulled={false}
          >
            <planeGeometry args={[4.2, 3.8]} />
            <meshBasicMaterial map={textures.skyline} color="#CBD5E1" />
          </instancedMesh>
          <instancedMesh
            ref={winGlassInstRef}
            args={[undefined, undefined, windowsData.length]}
            frustumCulled={false}
          >
            <planeGeometry args={[4.2, 3.8]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.14} depthWrite={false} />
          </instancedMesh>
          <instancedMesh
            ref={winFrameInstRef}
            args={[undefined, mats.winFrame, windowsData.length * 6]}
            frustumCulled={false}
          >
            <boxGeometry args={[1, 1, 1]} />
          </instancedMesh>
        </>
      )}

      {/* 4. Zone Backwalls (culled per zone, MeshLambertMaterial — no shadows or PBR) */}
      {world.zones.map((zone) => {
        const cx = toWorldX(zone.x + zone.w / 2);
        const cy = toWorldY(zone.y + zone.h / 2);
        const zw = zone.w * WORLD_SCALE;
        const zh = zone.h * WORLD_SCALE;

        if (zone.id === 'rooftop') {
          return (
            <group
              key={zone.id}
              ref={(el) => {
                zoneWallRefs.current[zone.id] = el;
              }}
            >
              <mesh position={[cx, toWorldY(zone.y + zone.h - 55), -1.5]} material={mats.parapet}>
                <boxGeometry args={[zw, 110 * WORLD_SCALE, 0.4]} />
              </mesh>
              {Array.from({ length: 12 }).map((_, i) => {
                const tx = toWorldX(zone.x + 120 + i * 220);
                return (
                  <mesh key={i} position={[tx, cy, -1.6]} material={mats.truss}>
                    <boxGeometry args={[0.25, zh, 0.3]} />
                  </mesh>
                );
              })}
            </group>
          );
        }

        const isBrick = zone.id === 'lobby' || zone.id === 'west_wing';
        return (
          <group
            key={zone.id}
            ref={(el) => {
              zoneWallRefs.current[zone.id] = el;
            }}
          >
            <mesh
              position={[cx, cy, -1.75]}
              material={isBrick ? mats.brickWall : mats.serverWall}
            >
              <boxGeometry args={[zw, zh, 0.35]} />
            </mesh>
            <mesh position={[cx, toWorldY(zone.y + zone.h - 32), -1.52]} material={mats.wainscot}>
              <boxGeometry args={[zw, 64 * WORLD_SCALE, 0.18]} />
            </mesh>
            {(zone.id === 'prod_core' ||
              zone.id === 'basement' ||
              zone.id === 'cryo_trench' ||
              zone.id === 'print_foundry' ||
              zone.id === 'quantum_uplink' ||
              zone.id === 'cable_chasm') && (
              <mesh position={[cx, toWorldY(zone.y + zone.h - 68), -1.4]}>
                <boxGeometry args={[zw, 0.08, 0.08]} />
                <meshBasicMaterial
                  color={
                    zone.id === 'prod_core'
                      ? '#FF5555'
                      : zone.id === 'cryo_trench'
                        ? '#22D3EE'
                        : zone.id === 'print_foundry'
                          ? '#E879F9'
                          : zone.id === 'quantum_uplink'
                            ? '#A78BFA'
                            : zone.id === 'cable_chasm'
                              ? '#FBBF24'
                              : '#55CCFF'
                  }
                  toneMapped={false}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* 5. Real 3D Platforms, Desks, Server Blocks, Gates & Cracked Firewalls (z = 0) */}
      {world.platforms.map((plat) => (
        <PlatformBlock3D
          key={plat.id}
          plat={plat}
          groupRef={(el) => {
            platRefs.current[plat.id] = el;
          }}
          mats={mats}
          isSoftwareGl={isSoftwareGl}
        />
      ))}

      {/* Batched Luminous Ori Top Edge Trims for Static Platforms (1 InstancedMesh) */}
      {edgeTrimsData.length > 0 && (
        <instancedMesh
          ref={edgeTrimInstRef}
          args={[undefined, undefined, edgeTrimsData.length]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      )}

      {/* 6. 3D Office Props & Neon Signs Grouped by Zone for Distance Culling */}
      {world.zones.map((zone) => (
        <group
          key={`props-${zone.id}`}
          ref={(el) => {
            zonePropRefs.current[zone.id] = el;
          }}
        >
          {(propsByZone[zone.id] || []).map(({ prop, idx }) => (
            <OfficeProp3D
              key={`${prop.kind}-${idx}`}
              prop={prop}
              mats={mats}
              neon={neonTextures.get(`${idx}`)}
              registerFan={(grp) => {
                if (grp) fanRefs.current.push({ group: grp, zoneId: zone.id });
              }}
            />
          ))}
        </group>
      ))}

      {/* 7. Git Save Terminals (Emissive Screen + Additive Mote Halo, NO PointLight) */}
      {world.terminals.map((term) => (
        <Terminal3D
          key={term.id}
          term={term}
          mats={mats}
          moteTexture={textures.mote}
          promptTexture={promptTexture}
          groupRef={(el) => {
            termGroupRefs.current[term.id] = el;
          }}
          haloMatRef={(el) => {
            termHaloMatRefs.current[term.id] = el;
          }}
          screenMatRef={(el) => {
            termScreenRefs.current[term.id] = el;
          }}
          promptRef={(el) => {
            termPromptRefs.current[term.id] = el;
          }}
        />
      ))}

      {/* 8. 3D Treasure Chests with Hinged Lids & Cheap Additive Gold Halo (NO PointLight) */}
      {world.chests.map((chest) => (
        <group
          key={chest.id}
          ref={(el) => {
            chestGroupRefs.current[chest.id] = el;
          }}
          position={[toWorldX(chest.x), toWorldY(chest.y), -0.15]}
        >
          <mesh position={[0, 0.22, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[0.74, 0.44, 0.56]} />
            <meshStandardMaterial color="#78350F" roughness={0.55} metalness={0.25} envMapIntensity={0.6} />
          </mesh>
          <mesh position={[0, 0.36, 0.29]}>
            <boxGeometry args={[0.14, 0.16, 0.05]} />
            <meshBasicMaterial color="#FFE066" toneMapped={false} />
          </mesh>
          <group
            ref={(el) => {
              chestLidRefs.current[chest.id] = el;
            }}
            position={[0, 0.44, -0.26]}
          >
            <mesh position={[0, 0.1, 0.26]}>
              <boxGeometry args={[0.78, 0.2, 0.6]} />
              <meshStandardMaterial color="#92400E" roughness={0.45} metalness={0.35} envMapIntensity={0.6} />
            </mesh>
          </group>
          <mesh position={[0, 0.48, 0.32]}>
            <planeGeometry args={[1.9, 1.9]} />
            <meshBasicMaterial
              ref={(el) => {
                chestHaloMatRefs.current[chest.id] = el;
              }}
              map={textures.mote}
              color="#FACC15"
              transparent
              opacity={0.35}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* 9. Hazards (Glowing Acid Spills) */}
      {world.hazards.map((haz) => (
        <Hazard3D
          key={haz.id}
          haz={haz}
          moteTexture={textures.mote}
          groupRef={(el) => {
            hazGroupRefs.current[haz.id] = el;
          }}
          spillRef={(el) => {
            spillRefs.current[haz.id] = el;
          }}
        />
      ))}

      {/* 10. Foreground Depth Silhouettes (z = +2.75, 1 InstancedMesh, MeshBasicMaterial) */}
      <instancedMesh
        ref={fgBeamInstRef}
        args={[undefined, undefined, foregroundBeams.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#050811" />
      </instancedMesh>

      {/* 11. Ori-Style Floating Bioluminescent Motes */}
      <points ref={motePointsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[moteData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={moteMatRef}
          map={textures.mote}
          color="#34D399"
          size={0.26}
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          fog={false}
        />
      </points>
    </group>
  );
});

interface SharedWorldMats {
  brickWall: THREE.MeshLambertMaterial;
  serverWall: THREE.MeshLambertMaterial;
  wainscot: THREE.MeshLambertMaterial;
  parapet: THREE.MeshLambertMaterial;
  truss: THREE.MeshLambertMaterial;
  pillarBody: THREE.MeshLambertMaterial;
  winFrame: THREE.MeshLambertMaterial;
  floorTile: THREE.MeshStandardMaterial;
  floorDeck: THREE.MeshStandardMaterial;
  serverBlock: THREE.MeshStandardMaterial;
  serverCap: THREE.MeshStandardMaterial;
  oneWay: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  steelMid: THREE.MeshStandardMaterial;
  deskWood: THREE.MeshLambertMaterial;
  cubicleBody: THREE.MeshLambertMaterial;
}

function PlatformBlock3D({
  plat,
  groupRef,
  mats,
  isSoftwareGl,
}: {
  plat: Platform;
  groupRef: (el: THREE.Group | null) => void;
  mats: SharedWorldMats;
  isSoftwareGl: boolean;
}) {
  const cx = toWorldX(plat.x + plat.w / 2);
  const cy = toWorldY(plat.y + plat.h / 2);
  const w = plat.w * WORLD_SCALE;
  const h = plat.h * WORLD_SCALE;

  const depth =
    plat.kind === 'floor'
      ? 2.8
      : plat.kind === 'server'
        ? 2.6
        : plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall'
          ? 2.4
          : 2.0;

  return (
    <group ref={groupRef} position={[cx, cy, 0]} visible={plat.active !== false}>
      {plat.kind === 'floor' && (
        <>
          <mesh material={mats.floorTile} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[w, h, depth]} />
          </mesh>
          <mesh position={[0, h / 2 - 0.05, 0]} material={mats.floorDeck} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[w + 0.02, 0.1, depth + 0.08]} />
          </mesh>
        </>
      )}

      {plat.kind === 'server' && (
        <>
          <mesh material={mats.serverBlock} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[w, h, depth]} />
          </mesh>
          <mesh position={[0, h / 2 - 0.06, 0]} material={mats.serverCap}>
            <boxGeometry args={[w + 0.03, 0.12, depth + 0.08]} />
          </mesh>
        </>
      )}

      {plat.kind === 'desk' && (
        <>
          <mesh material={mats.deskWood} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[w, h, depth]} />
          </mesh>
          <mesh position={[-w / 2 + 0.25, -h / 2 - 0.34, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.1, 0.68, depth * 0.78]} />
          </mesh>
          <mesh position={[w / 2 - 0.25, -h / 2 - 0.34, 0]} material={mats.steelDark}>
            <boxGeometry args={[0.1, 0.68, depth * 0.78]} />
          </mesh>
        </>
      )}

      {plat.kind === 'cubicle' && (
        <mesh material={mats.cubicleBody} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
          <boxGeometry args={[w, h, depth]} />
        </mesh>
      )}

      {plat.kind === 'oneway' && (
        <mesh material={mats.oneWay} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
          <boxGeometry args={[w, h, depth]} />
        </mesh>
      )}

      {plat.kind === 'bounce' && (
        <>
          <mesh position={[0, -h * 0.25, 0]} material={mats.steelDark}>
            <boxGeometry args={[w * 0.9, h * 0.45, depth * 0.9]} />
          </mesh>
          <mesh position={[-w * 0.28, 0, 0]} material={mats.steelMid}>
            <boxGeometry args={[0.14, h * 0.7, depth * 0.5]} />
          </mesh>
          <mesh position={[w * 0.28, 0, 0]} material={mats.steelMid}>
            <boxGeometry args={[0.14, h * 0.7, depth * 0.5]} />
          </mesh>
          <mesh position={[0, h * 0.25, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[w, h * 0.48, depth + 0.15]} />
            <meshBasicMaterial color="#10B981" toneMapped={false} />
          </mesh>
        </>
      )}

      {plat.kind === 'moving' && (
        <>
          <mesh material={mats.steelDark} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[w, h, depth]} />
          </mesh>
          <mesh position={[0, 0, depth / 2 + 0.015]}>
            <boxGeometry args={[w - 0.3, 0.07, 0.03]} />
            <meshBasicMaterial color="#FFB830" toneMapped={false} />
          </mesh>
          <mesh position={[-w * 0.28, -h / 2 - 0.06, 0]}>
            <boxGeometry args={[0.28, 0.12, 0.45]} />
            <meshBasicMaterial color="#FFD15C" toneMapped={false} />
          </mesh>
          <mesh position={[w * 0.28, -h / 2 - 0.06, 0]}>
            <boxGeometry args={[0.28, 0.12, 0.45]} />
            <meshBasicMaterial color="#FFD15C" toneMapped={false} />
          </mesh>
        </>
      )}

      {(plat.kind === 'gate' || plat.kind === 'miniboss_gate') && (
        <>
          <mesh castShadow={!isSoftwareGl}>
            <boxGeometry args={[w, h, depth]} />
            <meshLambertMaterial color={plat.kind === 'miniboss_gate' ? '#831843' : '#7F1D1D'} />
          </mesh>
          <mesh position={[0, 0, depth / 2 + 0.02]}>
            <boxGeometry args={[w * 0.65, h - 0.3, 0.04]} />
            <meshBasicMaterial
              color={plat.kind === 'miniboss_gate' ? '#FF66B3' : '#FF5555'}
              toneMapped={false}
            />
          </mesh>
        </>
      )}

      {plat.kind === 'cracked_firewall' && (
        <>
          <mesh castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl}>
            <boxGeometry args={[w, h, depth]} />
            <meshLambertMaterial color="#451A03" />
          </mesh>
          <mesh position={[0, h * 0.18, depth / 2 + 0.02]} rotation={[0, 0, -0.35]}>
            <boxGeometry args={[w * 0.9, 0.08, 0.04]} />
            <meshBasicMaterial color="#FFE066" toneMapped={false} />
          </mesh>
          <mesh position={[0, -h * 0.14, depth / 2 + 0.02]} rotation={[0, 0, 0.42]}>
            <boxGeometry args={[w * 0.9, 0.08, 0.04]} />
            <meshBasicMaterial color="#FF9E44" toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  );
}

function Terminal3D({
  term,
  mats,
  moteTexture,
  promptTexture,
  groupRef,
  haloMatRef,
  screenMatRef,
  promptRef,
}: {
  term: SaveTerminal;
  mats: SharedWorldMats;
  moteTexture: THREE.CanvasTexture;
  promptTexture: THREE.CanvasTexture;
  groupRef: (el: THREE.Group | null) => void;
  haloMatRef: (el: THREE.MeshBasicMaterial | null) => void;
  screenMatRef: (el: THREE.MeshBasicMaterial | null) => void;
  promptRef: (el: THREE.Mesh | null) => void;
}) {
  return (
    <group ref={groupRef} position={[toWorldX(term.x), toWorldY(term.y), -0.35]}>
      <mesh position={[0, 0.43, 0]} material={mats.steelMid}>
        <boxGeometry args={[0.24, 0.86, 0.24]} />
      </mesh>
      <mesh position={[0, 1.15, 0]} material={mats.steelDark}>
        <boxGeometry args={[0.96, 0.72, 0.28]} />
      </mesh>
      <mesh position={[0, 1.15, 0.15]}>
        <planeGeometry args={[0.78, 0.54]} />
        <meshBasicMaterial ref={screenMatRef} color="#10B981" toneMapped={false} />
      </mesh>
      {/* Cheap additive halo replacing PointLight */}
      <mesh position={[0, 1.2, 0.22]}>
        <planeGeometry args={[2.8, 2.8]} />
        <meshBasicMaterial
          ref={haloMatRef}
          map={moteTexture}
          color="#10B981"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={promptRef} position={[0, 2.08, 0.35]} visible={false}>
        <planeGeometry args={[2.0, 0.44]} />
        <meshBasicMaterial map={promptTexture} transparent alphaTest={0.08} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

function Hazard3D({
  haz,
  moteTexture,
  groupRef,
  spillRef,
}: {
  haz: Hazard;
  moteTexture: THREE.CanvasTexture;
  groupRef: (el: THREE.Group | null) => void;
  spillRef: (el: THREE.Mesh | null) => void;
}) {
  const cx = toWorldX(haz.x + haz.w / 2);
  const cy = toWorldY(haz.y + haz.h / 2);
  const w = haz.w * WORLD_SCALE;
  const h = haz.h * WORLD_SCALE;

  return (
    <group ref={groupRef}>
      <mesh ref={spillRef} position={[cx, cy, 0]}>
        <boxGeometry args={[w, h + 0.15, 1.8]} />
        <meshBasicMaterial color="#FF4444" toneMapped={false} />
      </mesh>
      <mesh position={[cx, cy + 0.28, 0.92]}>
        <planeGeometry args={[w * 1.25, 1.6]} />
        <meshBasicMaterial
          map={moteTexture}
          color="#EF4444"
          transparent
          opacity={0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function OfficeProp3D({
  prop,
  mats,
  neon,
  registerFan,
}: {
  prop: OfficeProp;
  mats: SharedWorldMats;
  neon?: { texture: THREE.CanvasTexture; w: number; h: number };
  registerFan: (grp: THREE.Group | null) => void;
}) {
  const x = toWorldX(prop.x);
  const y = toWorldY(prop.y);
  const z = -0.82;

  if (prop.kind === 'neon_sign' && neon) {
    return (
      <mesh position={[x + neon.w * 0.35, y + 2.65, -1.25]}>
        <planeGeometry args={[neon.w, neon.h]} />
        <meshBasicMaterial map={neon.texture} transparent alphaTest={0.08} depthWrite={false} toneMapped={false} />
      </mesh>
    );
  }

  if (prop.kind === 'rack') {
    return (
      <group position={[x + 0.5, y + 1.2, z]}>
        <mesh material={mats.steelDark}>
          <boxGeometry args={[1.0, 2.4, 0.85]} />
        </mesh>
        {[0.7, 0.25, -0.2, -0.65].map((ly, i) => (
          <mesh key={i} position={[0, ly, 0.44]}>
            <boxGeometry args={[0.72, 0.07, 0.04]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#34D399' : '#38BDF8'} toneMapped={false} />
          </mesh>
        ))}
      </group>
    );
  }

  if (prop.kind === 'dual_monitor' || prop.kind === 'monitor') {
    const dual = prop.kind === 'dual_monitor';
    return (
      <group position={[x, y + 0.45, -0.58]}>
        <mesh position={[0, -0.35, 0]} material={mats.steelMid}>
          <boxGeometry args={[dual ? 1.1 : 0.45, 0.1, 0.28]} />
        </mesh>
        {dual ? (
          <>
            <mesh position={[-0.38, 0.05, 0]} material={mats.wainscot}>
              <boxGeometry args={[0.68, 0.5, 0.08]} />
            </mesh>
            <mesh position={[-0.38, 0.05, 0.048]}>
              <planeGeometry args={[0.58, 0.4]} />
              <meshBasicMaterial color="#38BDF8" toneMapped={false} />
            </mesh>
            <mesh position={[0.38, 0.05, 0]} material={mats.wainscot}>
              <boxGeometry args={[0.68, 0.5, 0.08]} />
            </mesh>
            <mesh position={[0.38, 0.05, 0.048]}>
              <planeGeometry args={[0.58, 0.4]} />
              <meshBasicMaterial color="#10B981" toneMapped={false} />
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[0, 0.05, 0]} material={mats.wainscot}>
              <boxGeometry args={[0.84, 0.54, 0.08]} />
            </mesh>
            <mesh position={[0, 0.05, 0.048]}>
              <planeGeometry args={[0.74, 0.44]} />
              <meshBasicMaterial color="#10B981" toneMapped={false} />
            </mesh>
          </>
        )}
      </group>
    );
  }

  if (prop.kind === 'containment_pod') {
    return (
      <group position={[x, y + 1.05, z]}>
        <mesh position={[0, -0.9, 0]} material={mats.steelDark}>
          <cylinderGeometry args={[0.48, 0.52, 0.28, 12]} />
        </mesh>
        <mesh position={[0, 0.9, 0]} material={mats.steelDark}>
          <cylinderGeometry args={[0.5, 0.48, 0.25, 12]} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.42, 0.42, 1.56, 12]} />
          <meshBasicMaterial color="#EC4899" transparent opacity={0.3} depthWrite={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.34, 0.34, 0.34]} />
          <meshBasicMaterial color="#FF77BB" toneMapped={false} />
        </mesh>
      </group>
    );
  }

  if (prop.kind === 'hvac_unit') {
    return (
      <group position={[x + 0.65, y + 0.55, z]}>
        <mesh material={mats.steelDark}>
          <boxGeometry args={[1.3, 1.1, 0.7]} />
        </mesh>
        <group ref={registerFan} position={[-0.16, 0, 0.37]}>
          <mesh material={mats.steelMid}>
            <boxGeometry args={[0.56, 0.1, 0.04]} />
          </mesh>
          <mesh material={mats.steelMid}>
            <boxGeometry args={[0.1, 0.56, 0.04]} />
          </mesh>
        </group>
      </group>
    );
  }

  if (prop.kind === 'coffee_bar') {
    return (
      <group position={[x + 0.64, y + 0.36, z]}>
        <mesh>
          <boxGeometry args={[1.32, 0.72, 0.72]} />
          <meshLambertMaterial color="#451A03" />
        </mesh>
        <mesh position={[-0.22, 0.58, 0]} material={mats.steelMid}>
          <boxGeometry args={[0.52, 0.44, 0.42]} />
        </mesh>
        <mesh position={[-0.22, 0.66, 0.22]}>
          <boxGeometry args={[0.34, 0.06, 0.02]} />
          <meshBasicMaterial color="#FFAA22" toneMapped={false} />
        </mesh>
      </group>
    );
  }

  if (prop.kind === 'water_cooler') {
    return (
      <group position={[x, y + 0.42, z]}>
        <mesh>
          <boxGeometry args={[0.48, 0.84, 0.48]} />
          <meshLambertMaterial color="#CBD5E1" />
        </mesh>
        <mesh position={[0, 0.64, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.46, 10]} />
          <meshBasicMaterial color="#0EA5E9" transparent opacity={0.7} />
        </mesh>
      </group>
    );
  }

  if (prop.kind === 'plant') {
    return (
      <group position={[x, y + 0.2, z]}>
        <mesh>
          <cylinderGeometry args={[0.22, 0.16, 0.4, 8]} />
          <meshLambertMaterial color="#92400E" />
        </mesh>
        <mesh position={[0, 0.42, 0]}>
          <dodecahedronGeometry args={[0.32, 0]} />
          <meshLambertMaterial color="#10B981" />
        </mesh>
      </group>
    );
  }

  if (prop.kind === 'cable_spool') {
    return (
      <group position={[x, y + 0.36, z]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.36, 0.36, 0.42, 10]} />
          <meshLambertMaterial color="#78350F" />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.26, 0.26, 0.46, 10]} />
          <meshLambertMaterial color="#EA580C" />
        </mesh>
      </group>
    );
  }

  if (prop.kind === 'printer') {
    return (
      <group position={[x + 0.5, y + 0.42, z]}>
        <mesh>
          <boxGeometry args={[0.98, 0.82, 0.65]} />
          <meshLambertMaterial color="#334155" />
        </mesh>
        <mesh position={[0.25, 0.18, 0.34]}>
          <boxGeometry args={[0.14, 0.08, 0.02]} />
          <meshBasicMaterial color="#FF4444" toneMapped={false} />
        </mesh>
      </group>
    );
  }

  // Whiteboard fallback
  return (
    <group position={[x + 1.15, y + 1.25, -1.35]}>
      <mesh material={mats.truss}>
        <boxGeometry args={[2.3, 1.3, 0.1]} />
      </mesh>
      <mesh position={[-0.25, 0.15, 0.06]}>
        <boxGeometry args={[1.3, 0.06, 0.02]} />
        <meshBasicMaterial color="#34D399" toneMapped={false} />
      </mesh>
      <mesh position={[-0.35, -0.05, 0.06]}>
        <boxGeometry args={[0.95, 0.06, 0.02]} />
        <meshBasicMaterial color="#FBBF24" toneMapped={false} />
      </mesh>
    </group>
  );
}

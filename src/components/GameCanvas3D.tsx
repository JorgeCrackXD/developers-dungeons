import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { memo, MutableRefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CHARACTERS } from '../game/characters';
import { PoloDungeonEngine } from '../game/engine';
import {
  drawBoss,
  drawEnemy,
  drawHotfixMinion,
  drawLootDrop,
  drawMiniBoss,
  drawMiniBossBeam,
  drawPet,
  drawPickup,
  drawPlayer,
  drawProjectile,
} from '../game/sprites';
import {
  createThreeWorldTextures,
  detectMobileDevice,
  detectSoftwareWebGL,
  disposeThreeWorldTextures,
  toWorldX,
  toWorldY,
  WORLD_SCALE,
  ZONE_ATMOSPHERES,
} from '../game/threeAssets';
import { Particle } from '../game/types';
import { createMetroidWorld } from '../game/world';
import { WorldScene3D } from './WorldScene3D';

interface GameCanvas3DProps {
  engineRef: MutableRefObject<PoloDungeonEngine | null>;
}

interface SpriteSlot {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  w: number;
  h: number;
  lastKey: string;
  lastHp: number;
  lastDrawTime: number;
  lastRot: number;
  lastAlphaStep: number;
  lastPausedDrawn: boolean;
}

function createSpriteSlot(w: number, h: number): SpriteSlot {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return {
    canvas,
    ctx,
    texture,
    w,
    h,
    lastKey: '',
    lastHp: -1,
    lastDrawTime: -10,
    lastRot: 0,
    lastAlphaStep: -1,
    lastPausedDrawn: false,
  };
}

function disposeSpriteSlot(slot: SpriteSlot): void {
  slot.texture.dispose();
}

const ENEMY_POOL_SIZE = 28;
const PICKUP_POOL_SIZE = 24;
const PROJ_POOL_SIZE = 48;
const HOTFIX_POOL_SIZE = 4;
const TEXT_PARTICLE_POOL_SIZE = 12;
const SPARK_PARTICLE_POOL_SIZE = 140;
const ENEMY_TEX_INTERVAL = 1 / 24;
const PICKUP_TEX_INTERVAL = 1 / 24;
const PET_TEX_INTERVAL = 1 / 24;
const CULL_HALF_W = 16.5;
const CULL_HALF_H = 11.5;

const _tmpColorA = new THREE.Color();
const _tmpColorB = new THREE.Color();
const _tmpColorC = new THREE.Color();
const _tmpMatrix = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();

const CANVAS_DPR_RANGE: [number, number] = [1, 1.5];
const MOBILE_DPR_RANGE: [number, number] = [1, 1.2];
const CANVAS_GL_CONFIG: THREE.WebGLRendererParameters & Record<string, unknown> = {
  antialias: false,
  powerPreference: 'high-performance',
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.12,
};
const CANVAS_CAMERA_CONFIG = {
  fov: 42,
  near: 0.2,
  far: 160,
  position: [41.4, -17.5, 14.2] as [number, number, number],
};
const FOG_ARGS: [string, number] = ['#07121E', 0.022];
const HEMI_ARGS: [string, string, number] = ['#38BDF8', '#064E3B', 1.15];
const SPARK_SPHERE_ARGS: [number, number, number] = [0.1, 6, 6];

export const GameCanvas3D = memo(function GameCanvas3D({ engineRef }: GameCanvas3DProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const isMobile = useMemo(() => detectMobileDevice(), []);
  const [contextLost, setContextLost] = useState(false);
  const glDomRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const dom = glDomRef.current;
    if (!dom) return;

    const handleLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleRestored = () => {
      setContextLost(false);
    };

    dom.addEventListener('webglcontextlost', handleLost);
    dom.addEventListener('webglcontextrestored', handleRestored);
    return () => {
      dom.removeEventListener('webglcontextlost', handleLost);
      dom.removeEventListener('webglcontextrestored', handleRestored);
    };
  }, []);

  const handleCreated = useMemo(
    () =>
      ({ gl }: { gl: THREE.WebGLRenderer }) => {
        glDomRef.current = gl.domElement;
      },
    []
  );

  return (
    <div className="relative w-full h-full select-none touch-control-surface">
      <Canvas
        shadows={!isSoftwareGl && !isMobile}
        dpr={isSoftwareGl ? 1 : isMobile ? MOBILE_DPR_RANGE : CANVAS_DPR_RANGE}
        gl={CANVAS_GL_CONFIG}
        camera={CANVAS_CAMERA_CONFIG}
        onCreated={handleCreated}
      >
        <SceneContent engineRef={engineRef} isSoftwareGl={isSoftwareGl} isMobile={isMobile} />
      </Canvas>

      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/90 text-emerald-300 font-mono text-sm">
          Restoring 2.5D WebGL rendering context...
        </div>
      )}
    </div>
  );
});

const SceneContent = memo(function SceneContent({
  engineRef,
  isSoftwareGl,
  isMobile,
}: {
  engineRef: MutableRefObject<PoloDungeonEngine | null>;
  isSoftwareGl: boolean;
  isMobile: boolean;
}) {
  const { gl, scene } = useThree();
  const initialWorld = useMemo(
    () => engineRef.current?.getRenderState().world ?? createMetroidWorld(),
    [engineRef]
  );

  const textures = useMemo(
    () => createThreeWorldTextures(Math.min(4, gl.capabilities.getMaxAnisotropy())),
    [gl]
  );

  useEffect(() => {
    return () => {
      disposeThreeWorldTextures(textures);
    };
  }, [textures]);

  // Ori-style soft specular environment reflections via PMREM + RoomEnvironment (used only by metallic/platform PBR mats)
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;
    scene.background = new THREE.Color('#060C18');

    return () => {
      scene.environment = null;
      envTarget.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  const lowShadowMode = isSoftwareGl || isMobile;

  return (
    <>
      <GameplayStage3D engineRef={engineRef} isSoftwareGl={lowShadowMode} />
      <WorldScene3D
        engineRef={engineRef}
        world={initialWorld}
        textures={textures}
        isSoftwareGl={lowShadowMode}
      />

      {!isSoftwareGl && (
        <EffectComposer multisampling={0} resolutionScale={isMobile ? 0.65 : 1}>
          <Bloom
            mipmapBlur
            levels={isMobile ? 4 : 6}
            luminanceThreshold={0.92}
            luminanceSmoothing={0.28}
            intensity={isMobile ? 0.65 : 0.78}
          />
          <Vignette eskil={false} offset={0.22} darkness={0.44} />
        </EffectComposer>
      )}
    </>
  );
});

const GameplayStage3D = memo(function GameplayStage3D({
  engineRef,
  isSoftwareGl,
}: {
  engineRef: MutableRefObject<PoloDungeonEngine | null>;
  isSoftwareGl: boolean;
}) {
  const { scene } = useThree();
  const fogRef = useRef<THREE.FogExp2 | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const keyTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const playerLightRef = useRef<THREE.PointLight | null>(null);
  const bossLightRef = useRef<THREE.PointLight | null>(null);

  const playerMeshRef = useRef<THREE.Mesh | null>(null);
  const petMeshRef = useRef<THREE.Mesh | null>(null);
  const miniBossMeshRef = useRef<THREE.Mesh | null>(null);
  const miniBossBeamMeshRef = useRef<THREE.Mesh | null>(null);
  const bossMeshRef = useRef<THREE.Mesh | null>(null);
  const bossShadowMeshRef = useRef<THREE.Mesh | null>(null);
  const enemyMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const hotfixMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const pickupMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const projMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const textParticleMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const sparkInstancedRef = useRef<THREE.InstancedMesh | null>(null);

  const camState = useRef({
    lookX: toWorldX(2320),
    lookY: toWorldY(1020),
    offsetX: -0.68,
    offsetY: 1.12,
    camZ: 14.2,
  });

  // Persistent reusable offscreen canvases & CanvasTextures (zero per-frame allocations)
  const spritePool = useMemo(() => {
    const player = createSpriteSlot(420, 420);
    const pet = createSpriteSlot(160, 160);
    const boss = createSpriteSlot(320, 320);
    const miniBoss = createSpriteSlot(260, 260);
    const miniBossBeam = createSpriteSlot(700, 120);
    const enemies = Array.from({ length: ENEMY_POOL_SIZE }, (_, i) => {
      const slot = createSpriteSlot(200, 200);
      slot.lastDrawTime = -10 + i * 0.004;
      return slot;
    });
    const hotfixes = Array.from({ length: HOTFIX_POOL_SIZE }, (_, i) => {
      const slot = createSpriteSlot(120, 120);
      slot.lastDrawTime = -10 + i * 0.004;
      return slot;
    });
    const pickups = Array.from({ length: PICKUP_POOL_SIZE }, (_, i) => {
      const slot = createSpriteSlot(180, 140);
      slot.lastDrawTime = -10 + i * 0.004;
      return slot;
    });
    const projectiles = Array.from({ length: PROJ_POOL_SIZE }, () => createSpriteSlot(160, 160));
    const textParticles = Array.from({ length: TEXT_PARTICLE_POOL_SIZE }, () => createSpriteSlot(240, 56));
    return { player, pet, boss, miniBoss, miniBossBeam, enemies, hotfixes, pickups, projectiles, textParticles };
  }, []);

  // Initialize imperative visibility & starting positions once (never via JSX props so re-renders cannot snap meshes)
  useLayoutEffect(() => {
    if (keyLightRef.current) keyLightRef.current.position.set(47, -6, 10);
    if (playerLightRef.current) playerLightRef.current.position.set(41.4, -18, 1.35);
    if (bossLightRef.current) bossLightRef.current.position.set(89, -18, 1.5);
    if (playerMeshRef.current) {
      playerMeshRef.current.position.set(41.4, -18.5, 0.08);
      playerMeshRef.current.visible = false;
    }
    if (petMeshRef.current) petMeshRef.current.visible = false;
    if (miniBossMeshRef.current) miniBossMeshRef.current.visible = false;
    if (miniBossBeamMeshRef.current) miniBossBeamMeshRef.current.visible = false;
    if (bossMeshRef.current) bossMeshRef.current.visible = false;
    if (bossShadowMeshRef.current) bossShadowMeshRef.current.visible = false;
    for (const m of enemyMeshRefs.current) if (m) m.visible = false;
    for (const m of hotfixMeshRefs.current) if (m) m.visible = false;
    for (const m of pickupMeshRefs.current) if (m) m.visible = false;
    for (const m of projMeshRefs.current) if (m) m.visible = false;
    for (const m of textParticleMeshRefs.current) if (m) m.visible = false;
  }, []);

  useEffect(() => {
    const keyTarget = keyTargetRef.current;
    scene.add(keyTarget);
    if (keyLightRef.current) {
      keyLightRef.current.target = keyTarget;
    }

    return () => {
      scene.remove(keyTarget);
      disposeSpriteSlot(spritePool.player);
      disposeSpriteSlot(spritePool.pet);
      disposeSpriteSlot(spritePool.boss);
      disposeSpriteSlot(spritePool.miniBoss);
      disposeSpriteSlot(spritePool.miniBossBeam);
      spritePool.enemies.forEach(disposeSpriteSlot);
      spritePool.hotfixes.forEach(disposeSpriteSlot);
      spritePool.pickups.forEach(disposeSpriteSlot);
      spritePool.projectiles.forEach(disposeSpriteSlot);
      spritePool.textParticles.forEach(disposeSpriteSlot);
    };
  }, [scene, spritePool]);

  useFrame((state, rawDelta) => {
    const engine = engineRef.current;
    if (!engine) return;

    // Critical constraint #1: clamp delta so tab switches never break 2D platform collisions
    const dt = Math.min(Math.max(rawDelta, 0), 0.05);
    engine.stepFrame(dt);

    const rs = engine.getRenderState();
    const t = rs.simTime;
    const p = rs.player;
    const atmo = ZONE_ATMOSPHERES[rs.currentZoneId] ?? ZONE_ATMOSPHERES.lobby;

    // 1. Dynamic 2.5D Perspective Camera Follow + Boss Zoom-Out
    let targetLookX = toWorldX(p.x + p.w / 2);
    let targetLookY = toWorldY(p.y + p.h * 0.55) + 0.55;
    let targetCamZ = 14.0;
    let targetOffsetX = -p.facing * 0.68;
    let targetOffsetY = 1.12;

    if (rs.phase === 'TITLE_MENU') {
      targetLookX = toWorldX(rs.camX + rs.viewW * 0.5);
      targetLookY = toWorldY(rs.camY + 340);
      targetCamZ = 15.4;
      targetOffsetX = Math.sin(t * 0.25) * 0.9;
      targetOffsetY = 1.1;
    } else {
      const lookAheadX = p.facing * 1.1 + Math.max(-1.8, Math.min(1.8, p.vx * 0.0028));
      targetLookX += lookAheadX;

      if (rs.boss.awakened && !rs.boss.defeated) {
        const bx = toWorldX(rs.boss.x + rs.boss.w / 2);
        const by = toWorldY(rs.boss.y + rs.boss.h / 2);
        const px = toWorldX(p.x + p.w / 2);
        const py = toWorldY(p.y + p.h * 0.55);
        targetLookX = px * 0.48 + bx * 0.52;
        targetLookY = Math.max(py, by) * 0.35 + toWorldY(1020) * 0.65;
        targetCamZ = 17.6;
        targetOffsetX = 0;
        targetOffsetY = 1.25;
      } else if (rs.miniBoss.awakened && !rs.miniBoss.defeated) {
        const mx = toWorldX(rs.miniBoss.x + rs.miniBoss.w / 2);
        const my = toWorldY(rs.miniBoss.y + rs.miniBoss.h / 2);
        const px = toWorldX(p.x + p.w / 2);
        const py = toWorldY(p.y + p.h * 0.55);
        targetLookX = px * 0.54 + mx * 0.46;
        targetLookY = (py + my) * 0.5 + 0.5;
        targetCamZ = 16.0;
        targetOffsetX = 0;
      }
    }

    // Adapt camera Z smoothly for portrait phones or compact landscape screens
    const aspect = state.size.width / Math.max(1, state.size.height);
    if (aspect < 1.35) {
      targetCamZ += Math.min(8.5, (1.35 - aspect) * 9.5);
    } else if (state.size.height < 500) {
      targetCamZ += 0.9;
    }

    const cs = camState.current;
    const dist = Math.hypot(targetLookX - cs.lookX, targetLookY - cs.lookY);
    if (dist > 14) {
      cs.lookX = targetLookX;
      cs.lookY = targetLookY;
      cs.offsetX = targetOffsetX;
      cs.offsetY = targetOffsetY;
      cs.camZ = targetCamZ;
    } else {
      cs.lookX = THREE.MathUtils.damp(cs.lookX, targetLookX, 9.5, dt);
      cs.lookY = THREE.MathUtils.damp(cs.lookY, targetLookY, 8.0, dt);
      cs.offsetX = THREE.MathUtils.damp(cs.offsetX, targetOffsetX, 4.5, dt);
      cs.offsetY = THREE.MathUtils.damp(cs.offsetY, targetOffsetY, 4.5, dt);
      cs.camZ = THREE.MathUtils.damp(cs.camZ, targetCamZ, 3.6, dt);
    }

    const camX = cs.lookX + cs.offsetX;
    const camY = cs.lookY + cs.offsetY;

    let shakeX = 0;
    let shakeY = 0;
    if (rs.shakeTimer > 0) {
      shakeX = (Math.random() - 0.5) * rs.shakeIntensity * 0.032;
      shakeY = (Math.random() - 0.5) * rs.shakeIntensity * 0.032;
    }

    state.camera.position.set(camX + shakeX, camY + shakeY, cs.camZ);
    state.camera.lookAt(cs.lookX + shakeX * 0.5, cs.lookY + shakeY * 0.5, 0);

    // 2. Smooth Per-Zone Atmospheric Fog & Ori Lighting Transitions
    const colorLerp = Math.min(1, dt * 3.2);
    if (fogRef.current) {
      _tmpColorA.set(atmo.fogColor);
      fogRef.current.color.lerp(_tmpColorA, colorLerp);
      fogRef.current.density = THREE.MathUtils.damp(fogRef.current.density, atmo.fogDensity, 3.2, dt);
    }
    if (scene.background instanceof THREE.Color) {
      _tmpColorA.set(atmo.fogColor);
      scene.background.lerp(_tmpColorA, colorLerp);
    }
    if (hemiLightRef.current) {
      _tmpColorA.set(atmo.skyColor);
      _tmpColorB.set(atmo.groundColor);
      hemiLightRef.current.color.lerp(_tmpColorA, colorLerp);
      hemiLightRef.current.groundColor.lerp(_tmpColorB, colorLerp);
    }

    const pWorldX = toWorldX(p.x + p.w / 2);
    const pWorldY = toWorldY(p.y + p.h * 0.5);
    const shadowAnchorX = rs.phase === 'TITLE_MENU' ? cs.lookX : pWorldX;
    const shadowAnchorY = rs.phase === 'TITLE_MENU' ? cs.lookY : pWorldY;
    if (keyLightRef.current) {
      _tmpColorC.set(atmo.keyColor);
      keyLightRef.current.color.lerp(_tmpColorC, colorLerp);
      keyLightRef.current.position.set(shadowAnchorX + 5, shadowAnchorY + 10, 10);
      keyTargetRef.current.position.set(shadowAnchorX, shadowAnchorY, 0);
      keyTargetRef.current.updateMatrixWorld();
    }

    // Only 2 PointLights in the entire scene (Player + Active Boss) with short distance
    if (playerLightRef.current) {
      playerLightRef.current.position.set(pWorldX, pWorldY + 0.35, 1.35);
      const glowHex =
        p.titanTimer > 0
          ? '#FBBF24'
          : p.invincibleTimer > 0
            ? '#38BDF8'
            : CHARACTERS[p.characterId].accentColor;
      _tmpColorA.set(glowHex);
      playerLightRef.current.color.lerp(_tmpColorA, Math.min(1, dt * 10));
      playerLightRef.current.intensity = rs.phase === 'TITLE_MENU' ? 0 : p.titanTimer > 0 ? 3.0 : 1.85;
    }

    if (bossLightRef.current) {
      if (rs.boss.awakened && !rs.boss.defeated && rs.phase !== 'TITLE_MENU') {
        const bx = toWorldX(rs.boss.x + rs.boss.w / 2);
        const by = toWorldY(rs.boss.y + rs.boss.h / 2);
        bossLightRef.current.position.set(bx, by, 1.5);
        const isSpin = rs.boss.action === 'ASCEND_SPIN' || rs.boss.action === 'SPIN_SPIRAL';
        bossLightRef.current.color.set(isSpin || !rs.boss.phase2 ? '#FACC15' : '#EF4444');
        bossLightRef.current.intensity = isSpin ? 4.0 : 2.6;
      } else if (rs.miniBoss.awakened && !rs.miniBoss.defeated && rs.phase !== 'TITLE_MENU') {
        const mx = toWorldX(rs.miniBoss.x + rs.miniBoss.w / 2);
        const my = toWorldY(rs.miniBoss.y + rs.miniBoss.h / 2);
        const isBeam = rs.miniBoss.action === 'BEAM_CHARGE' || rs.miniBoss.action === 'BINARY_BEAM';
        bossLightRef.current.position.set(mx, my, 1.4);
        bossLightRef.current.color.set(isBeam ? '#22D3EE' : '#EC4899');
        bossLightRef.current.intensity = isBeam ? 3.6 : 2.4;
      } else {
        bossLightRef.current.intensity = 0;
      }
    }

    const isPlaying = rs.phase === 'PLAYING';

    // 3. Player Offscreen Sprite Plane (skip redundant redraws while paused/modal open)
    const playerMesh = playerMeshRef.current;
    if (playerMesh) {
      if (rs.phase === 'TITLE_MENU') {
        playerMesh.visible = false;
      } else {
        playerMesh.visible = true;
        const slot = spritePool.player;
        const playerKey = `${p.characterId}-${p.equippedWeaponId}-${p.equippedArmorId}`;
        if (isPlaying || !slot.lastPausedDrawn || slot.lastKey !== playerKey) {
          const feetX = slot.w / 2;
          const feetY = 345;
          slot.ctx.clearRect(0, 0, slot.w, slot.h);
          slot.ctx.save();
          slot.ctx.translate(feetX - (p.x + p.w / 2), feetY - (p.y + p.h));
          drawPlayer(slot.ctx, p);
          slot.ctx.restore();
          slot.texture.needsUpdate = true;
          slot.lastKey = playerKey;
          slot.lastPausedDrawn = !isPlaying;
        }

        playerMesh.position.set(
          toWorldX(p.x + p.w / 2),
          toWorldY(p.y + p.h) + (345 - slot.h / 2) * WORLD_SCALE,
          0.08
        );
      }
    }

    // 3b. Companion Pet Sprite Plane (if equipped)
    const petMesh = petMeshRef.current;
    if (petMesh) {
      const pet = rs.pet;
      if (!pet || rs.phase === 'TITLE_MENU') {
        petMesh.visible = false;
      } else {
        const pcx = pet.x + pet.w / 2;
        const pcy = pet.y + pet.h / 2;
        const pwx = toWorldX(pcx);
        const pwy = toWorldY(pcy);
        if (Math.abs(pwx - cs.lookX) > CULL_HALF_W + 1 || Math.abs(pwy - cs.lookY) > CULL_HALF_H + 1) {
          petMesh.visible = false;
        } else {
          petMesh.visible = true;
          petMesh.position.set(pwx, pwy, 0.11);
          const slot = spritePool.pet;
          const petKey = `${pet.id}:${pet.action}:${pet.facing}`;
          const due = isPlaying && (t - slot.lastDrawTime >= PET_TEX_INTERVAL || pet.action === 'SPECIAL_MISSILE');
          if (slot.lastKey !== petKey || !slot.lastPausedDrawn && !isPlaying || due) {
            slot.ctx.clearRect(0, 0, slot.w, slot.h);
            slot.ctx.save();
            slot.ctx.translate(slot.w / 2 - pcx, slot.h / 2 - pcy);
            drawPet(slot.ctx, pet, t);
            slot.ctx.restore();
            slot.texture.needsUpdate = true;
            slot.lastKey = petKey;
            slot.lastDrawTime = t;
            slot.lastPausedDrawn = !isPlaying;
          }
        }
      }
    }

    // 3c. AI Hotfix Minions Pool
    let hfIdx = 0;
    if (rs.phase !== 'TITLE_MENU') {
      for (const hf of rs.hotfixes) {
        if (!hf.alive || hfIdx >= HOTFIX_POOL_SIZE) continue;
        const hcx = hf.x + hf.w / 2;
        const hcy = hf.y + hf.h / 2;
        const hwx = toWorldX(hcx);
        const hwy = toWorldY(hcy);
        if (Math.abs(hwx - cs.lookX) > CULL_HALF_W || Math.abs(hwy - cs.lookY) > CULL_HALF_H) continue;

        const mesh = hotfixMeshRefs.current[hfIdx];
        const slot = spritePool.hotfixes[hfIdx];
        if (mesh && slot) {
          mesh.position.set(hwx, hwy, 0.1);
          mesh.visible = true;
          const key = `hf:${hf.id}`;
          if (
            slot.lastKey !== key ||
            slot.lastHp !== hf.hp ||
            hf.hitFlash > 0 ||
            (isPlaying && t - slot.lastDrawTime >= PET_TEX_INTERVAL)
          ) {
            slot.ctx.clearRect(0, 0, slot.w, slot.h);
            slot.ctx.save();
            slot.ctx.translate(slot.w / 2 - hcx, slot.h / 2 - hcy);
            drawHotfixMinion(slot.ctx, hf, t);
            slot.ctx.restore();
            slot.texture.needsUpdate = true;
            slot.lastKey = key;
            slot.lastHp = hf.hp;
            slot.lastDrawTime = t;
          }
        }
        hfIdx++;
      }
    }
    for (let i = hfIdx; i < HOTFIX_POOL_SIZE; i++) {
      const m = hotfixMeshRefs.current[i];
      if (m) m.visible = false;
    }

    // 4. Mini-Boss Sprite Plane (Living Laptop + Binary Code Kamehameha Beam)
    const mbMesh = miniBossMeshRef.current;
    const mbBeamMesh = miniBossBeamMeshRef.current;
    if (mbMesh) {
      const mb = rs.miniBoss;
      const mwx = toWorldX(mb.x + mb.w / 2);
      const mwy = toWorldY(mb.y + mb.h / 2);
      const mbVisible =
        mb.active &&
        !mb.defeated &&
        rs.phase !== 'TITLE_MENU' &&
        Math.abs(mwx - cs.lookX) <= CULL_HALF_W &&
        Math.abs(mwy - cs.lookY) <= CULL_HALF_H;

      if (!mbVisible) {
        mbMesh.visible = false;
        if (mbBeamMesh) mbBeamMesh.visible = false;
      } else {
        mbMesh.visible = true;
        const slot = spritePool.miniBoss;
        if (isPlaying || !slot.lastPausedDrawn) {
          const cx = mb.x + mb.w / 2;
          const cy = mb.y + mb.h / 2;
          slot.ctx.clearRect(0, 0, slot.w, slot.h);
          slot.ctx.save();
          slot.ctx.translate(slot.w / 2 - cx, slot.h / 2 - cy);
          drawMiniBoss(slot.ctx, mb);
          slot.ctx.restore();
          slot.texture.needsUpdate = true;
          slot.lastPausedDrawn = !isPlaying;
        }
        mbMesh.position.set(mwx, mwy, 0.06);

        if (mbBeamMesh) {
          if (mb.action === 'BINARY_BEAM') {
            mbBeamMesh.visible = true;
            const beamSlot = spritePool.miniBossBeam;
            const dir = mb.beamDir ?? mb.facing;
            const startX = dir === 1 ? mb.x + mb.w - 6 : mb.x + 6;
            const beamCenterX = startX + dir * 320;
            const beamCenterY = mb.y + mb.h * 0.44;
            if (isPlaying || !beamSlot.lastPausedDrawn) {
              beamSlot.ctx.clearRect(0, 0, beamSlot.w, beamSlot.h);
              beamSlot.ctx.save();
              beamSlot.ctx.translate(beamSlot.w / 2 - beamCenterX, beamSlot.h / 2 - beamCenterY);
              drawMiniBossBeam(beamSlot.ctx, mb, t);
              beamSlot.ctx.restore();
              beamSlot.texture.needsUpdate = true;
              beamSlot.lastPausedDrawn = !isPlaying;
            }
            mbBeamMesh.position.set(toWorldX(beamCenterX), toWorldY(beamCenterY), 0.13);
          } else {
            mbBeamMesh.visible = false;
          }
        }
      }
    }

    // 5. Final Boss Sprite Plane (Angry Yellow Ball + 3D Floor Shadow)
    const bMesh = bossMeshRef.current;
    const bShadow = bossShadowMeshRef.current;
    const boss = rs.boss;
    const bwx = toWorldX(boss.x + boss.w / 2);
    const bwy = toWorldY(boss.y + boss.h / 2);
    const showBoss =
      boss.active &&
      !boss.defeated &&
      rs.phase !== 'TITLE_MENU' &&
      Math.abs(bwx - cs.lookX) <= CULL_HALF_W &&
      Math.abs(bwy - cs.lookY) <= CULL_HALF_H;

    if (bMesh) {
      if (!showBoss) {
        bMesh.visible = false;
      } else {
        bMesh.visible = true;
        const slot = spritePool.boss;
        if (isPlaying || !slot.lastPausedDrawn) {
          const cx = boss.x + boss.w / 2;
          const cy = boss.y + boss.h / 2;
          slot.ctx.clearRect(0, 0, slot.w, slot.h);
          slot.ctx.save();
          slot.ctx.translate(slot.w / 2 - cx, slot.h / 2 - cy);
          drawBoss(slot.ctx, boss);
          slot.ctx.restore();
          slot.texture.needsUpdate = true;
          slot.lastPausedDrawn = !isPlaying;
        }
        bMesh.position.set(bwx, bwy, 0.09);
      }
    }
    if (bShadow) {
      if (!showBoss) {
        bShadow.visible = false;
      } else {
        bShadow.visible = true;
        const distFromFloor = Math.max(0, 1180 - (boss.y + boss.h));
        const shadowScale = Math.max(0.35, 1 - distFromFloor / 360);
        bShadow.position.set(bwx, toWorldY(1179), 0.04);
        bShadow.scale.set(shadowScale, shadowScale * 0.65, 1);
      }
    }

    // 6. Enemies Pool (off-screen culled + ~24 FPS CanvasTexture throttling + immediate state-change redraw)
    let enemyIdx = 0;
    for (const enemy of rs.world.enemies) {
      if (!enemy.alive || enemyIdx >= ENEMY_POOL_SIZE) continue;
      const ex = toWorldX(enemy.x + enemy.w / 2);
      const ey = toWorldY(enemy.y + enemy.h / 2);
      if (Math.abs(ex - cs.lookX) > CULL_HALF_W || Math.abs(ey - cs.lookY) > CULL_HALF_H) continue;

      const mesh = enemyMeshRefs.current[enemyIdx];
      const slot = spritePool.enemies[enemyIdx];
      if (mesh && slot) {
        mesh.position.set(ex, ey, 0.05);
        mesh.visible = true;

        const enemyKey = `${enemy.id}:${enemy.facing ?? 1}:${(enemy.meleeSwingTimer ?? 0) > 0 ? 1 : 0}:${(enemy.bugThrowAnimTimer ?? 0) > 0 ? 1 : 0}`;
        const stateChanged =
          slot.lastKey !== enemyKey ||
          slot.lastHp !== enemy.hp ||
          enemy.hitFlash > 0 ||
          (enemy.telegraphTimer ?? 0) > 0;
        const dueForRefresh = isPlaying && t - slot.lastDrawTime >= ENEMY_TEX_INTERVAL;

        if (stateChanged || dueForRefresh) {
          slot.ctx.clearRect(0, 0, slot.w, slot.h);
          slot.ctx.save();
          slot.ctx.translate(slot.w / 2 - (enemy.x + enemy.w / 2), slot.h / 2 - (enemy.y + enemy.h / 2));
          drawEnemy(slot.ctx, enemy, t);
          slot.ctx.restore();
          slot.texture.needsUpdate = true;
          slot.lastKey = enemyKey;
          slot.lastHp = enemy.hp;
          slot.lastDrawTime = t;
        }
      }
      enemyIdx++;
    }
    for (let i = enemyIdx; i < ENEMY_POOL_SIZE; i++) {
      const m = enemyMeshRefs.current[i];
      if (m) m.visible = false;
    }

    // 7. Pickups + Loot Drops Pool (off-screen culled + ~24 FPS CanvasTexture throttling)
    let pickIdx = 0;
    for (const pickup of rs.world.pickups) {
      if (pickup.collected || pickIdx >= PICKUP_POOL_SIZE) continue;
      const px = toWorldX(pickup.x);
      const py = toWorldY(pickup.y);
      if (Math.abs(px - cs.lookX) > CULL_HALF_W || Math.abs(py - cs.lookY) > CULL_HALF_H) continue;

      const mesh = pickupMeshRefs.current[pickIdx];
      const slot = spritePool.pickups[pickIdx];
      if (mesh && slot) {
        mesh.position.set(px, py, 0.04);
        mesh.visible = true;

        const key = `p:${pickup.id}`;
        if (slot.lastKey !== key || (isPlaying && t - slot.lastDrawTime >= PICKUP_TEX_INTERVAL)) {
          slot.ctx.clearRect(0, 0, slot.w, slot.h);
          slot.ctx.save();
          slot.ctx.translate(slot.w / 2 - pickup.x, slot.h / 2 - pickup.y);
          drawPickup(slot.ctx, pickup, t);
          slot.ctx.restore();
          slot.texture.needsUpdate = true;
          slot.lastKey = key;
          slot.lastDrawTime = t;
        }
      }
      pickIdx++;
    }
    for (const drop of rs.lootDrops) {
      if (drop.collected || pickIdx >= PICKUP_POOL_SIZE) continue;
      const dx = toWorldX(drop.x);
      const dy = toWorldY(drop.y);
      if (Math.abs(dx - cs.lookX) > CULL_HALF_W || Math.abs(dy - cs.lookY) > CULL_HALF_H) continue;

      const mesh = pickupMeshRefs.current[pickIdx];
      const slot = spritePool.pickups[pickIdx];
      if (mesh && slot) {
        mesh.position.set(dx, dy, 0.06);
        mesh.visible = true;

        const key = `d:${drop.id}`;
        if (slot.lastKey !== key || (isPlaying && t - slot.lastDrawTime >= PICKUP_TEX_INTERVAL)) {
          slot.ctx.clearRect(0, 0, slot.w, slot.h);
          slot.ctx.save();
          slot.ctx.translate(slot.w / 2 - drop.x, slot.h / 2 - drop.y);
          drawLootDrop(slot.ctx, drop, t);
          slot.ctx.restore();
          slot.texture.needsUpdate = true;
          slot.lastKey = key;
          slot.lastDrawTime = t;
        }
      }
      pickIdx++;
    }
    for (let i = pickIdx; i < PICKUP_POOL_SIZE; i++) {
      const m = pickupMeshRefs.current[i];
      if (m) m.visible = false;
    }

    // 8. Projectiles Pool (off-screen culled + skip redundant redraws for non-rotating bolts)
    let projIdx = 0;
    for (const proj of rs.projectiles) {
      if (!proj.active || projIdx >= PROJ_POOL_SIZE) continue;
      const cx = proj.x + proj.w / 2;
      const cy = proj.y + proj.h / 2;
      const wx = toWorldX(cx);
      const wy = toWorldY(cy);
      if (Math.abs(wx - cs.lookX) > CULL_HALF_W + 1 || Math.abs(wy - cs.lookY) > CULL_HALF_H + 1) continue;

      const mesh = projMeshRefs.current[projIdx];
      const slot = spritePool.projectiles[projIdx];
      if (mesh && slot) {
        mesh.position.set(wx, wy, 0.14);
        mesh.visible = true;

        const key = `${proj.id}:${proj.style}`;
        const rotChanged = Math.abs(proj.rotation - slot.lastRot) > 0.035;
        if (slot.lastKey !== key || rotChanged) {
          slot.ctx.clearRect(0, 0, slot.w, slot.h);
          slot.ctx.save();
          slot.ctx.translate(slot.w / 2 - cx, slot.h / 2 - cy);
          drawProjectile(slot.ctx, proj);
          slot.ctx.restore();
          slot.texture.needsUpdate = true;
          slot.lastKey = key;
          slot.lastRot = proj.rotation;
        }
      }
      projIdx++;
    }
    for (let i = projIdx; i < PROJ_POOL_SIZE; i++) {
      const m = projMeshRefs.current[i];
      if (m) m.visible = false;
    }

    // 9. Particles: Split between InstancedMesh Sparks & Throttled Text Callouts
    let sparkCount = 0;
    let textIdx = 0;
    const inst = sparkInstancedRef.current;

    for (const pt of rs.particles) {
      if (pt.life <= 0) continue;
      if (pt.text) {
        if (textIdx >= TEXT_PARTICLE_POOL_SIZE) continue;
        const pwx = toWorldX(pt.x);
        const pwy = toWorldY(pt.y);
        if (Math.abs(pwx - cs.lookX) > CULL_HALF_W || Math.abs(pwy - cs.lookY) > CULL_HALF_H) continue;

        const mesh = textParticleMeshRefs.current[textIdx];
        const slot = spritePool.textParticles[textIdx];
        if (mesh && slot) {
          const alpha = Math.max(0, Math.min(1, (pt.life / Math.max(0.01, pt.maxLife)) * pt.alpha));
          const alphaStep = Math.round(alpha * 20);
          const key = `${pt.text}:${pt.color}`;
          if (slot.lastKey !== key || slot.lastAlphaStep !== alphaStep) {
            drawTextParticleToSlot(slot, pt, alpha);
            slot.lastKey = key;
            slot.lastAlphaStep = alphaStep;
          }
          mesh.position.set(pwx, pwy, 0.28);
          mesh.visible = true;
        }
        textIdx++;
      } else if (inst && sparkCount < SPARK_PARTICLE_POOL_SIZE) {
        const lifeAlpha = Math.max(0, pt.life / Math.max(0.01, pt.maxLife)) * pt.alpha;
        const s = Math.max(0.25, pt.size * 0.25 * (0.4 + lifeAlpha * 0.8));
        _tmpPos.set(toWorldX(pt.x), toWorldY(pt.y), 0.16);
        _tmpScale.set(s, s, s);
        _tmpMatrix.compose(_tmpPos, _tmpQuat, _tmpScale);
        inst.setMatrixAt(sparkCount, _tmpMatrix);
        _tmpColorA.set(pt.color);
        inst.setColorAt(sparkCount, _tmpColorA);
        sparkCount++;
      }
    }

    if (inst) {
      inst.count = sparkCount;
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }

    for (let i = textIdx; i < TEXT_PARTICLE_POOL_SIZE; i++) {
      const m = textParticleMeshRefs.current[i];
      if (m) m.visible = false;
    }
  });

  return (
    <>
      <fogExp2 ref={fogRef} attach="fog" args={FOG_ARGS} />

      {/* Atmospheric Ori Lighting Rig (Strictly <= 2 PointLights + 1 small-frustum shadow caster) */}
      <hemisphereLight ref={hemiLightRef} args={HEMI_ARGS} />
      <directionalLight
        ref={keyLightRef}
        intensity={1.75}
        color="#E0F2FE"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[512, 512]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={38}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-12, 8, -10]} intensity={0.75} color="#38BDF8" />

      {/* Max 2 Dynamic PointLights (short distance) */}
      <pointLight ref={playerLightRef} color="#10B981" distance={6.5} decay={2} intensity={1.85} />
      <pointLight ref={bossLightRef} color="#FACC15" distance={9} decay={2} intensity={0} />

      {/* Hero Sprite Plane (Reusable Offscreen CanvasTexture + alphaTest) */}
      <mesh ref={playerMeshRef} renderOrder={4}>
        <planeGeometry args={[spritePool.player.w * WORLD_SCALE, spritePool.player.h * WORLD_SCALE]} />
        <meshBasicMaterial
          map={spritePool.player.texture}
          transparent
          alphaTest={0.08}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {/* Companion Pet Plane */}
      <mesh ref={petMeshRef} renderOrder={4}>
        <planeGeometry args={[spritePool.pet.w * WORLD_SCALE, spritePool.pet.h * WORLD_SCALE]} />
        <meshBasicMaterial
          map={spritePool.pet.texture}
          transparent
          alphaTest={0.08}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {/* AI Hotfix Minions Pool */}
      {spritePool.hotfixes.map((slot, i) => (
        <mesh
          key={`hotfix-slot-${i}`}
          ref={(el) => {
            hotfixMeshRefs.current[i] = el;
          }}
          renderOrder={4}
        >
          <planeGeometry args={[slot.w * WORLD_SCALE, slot.h * WORLD_SCALE]} />
          <meshBasicMaterial
            map={slot.texture}
            transparent
            alphaTest={0.08}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      ))}

      {/* Mini-Boss Plane + Binary Code Beam Plane */}
      <mesh ref={miniBossMeshRef} renderOrder={3}>
        <planeGeometry args={[spritePool.miniBoss.w * WORLD_SCALE, spritePool.miniBoss.h * WORLD_SCALE]} />
        <meshBasicMaterial
          map={spritePool.miniBoss.texture}
          transparent
          alphaTest={0.08}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
          fog={false}
        />
      </mesh>
      <mesh ref={miniBossBeamMeshRef} renderOrder={6}>
        <planeGeometry args={[spritePool.miniBossBeam.w * WORLD_SCALE, spritePool.miniBossBeam.h * WORLD_SCALE]} />
        <meshBasicMaterial
          map={spritePool.miniBossBeam.texture}
          transparent
          alphaTest={0.05}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {/* Final Boss Angry Yellow Ball Plane + 3D Floor Shadow */}
      <mesh ref={bossMeshRef} renderOrder={5}>
        <planeGeometry args={[spritePool.boss.w * WORLD_SCALE, spritePool.boss.h * WORLD_SCALE]} />
        <meshBasicMaterial
          map={spritePool.boss.texture}
          transparent
          alphaTest={0.08}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
          fog={false}
        />
      </mesh>
      <mesh ref={bossShadowMeshRef} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.05, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* Enemy Sprite Pool */}
      {spritePool.enemies.map((slot, i) => (
        <mesh
          key={`enemy-slot-${i}`}
          ref={(el) => {
            enemyMeshRefs.current[i] = el;
          }}
          renderOrder={2}
        >
          <planeGeometry args={[slot.w * WORLD_SCALE, slot.h * WORLD_SCALE]} />
          <meshBasicMaterial
            map={slot.texture}
            transparent
            alphaTest={0.08}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      ))}

      {/* Pickups & Loot Drops Pool */}
      {spritePool.pickups.map((slot, i) => (
        <mesh
          key={`pickup-slot-${i}`}
          ref={(el) => {
            pickupMeshRefs.current[i] = el;
          }}
          renderOrder={2}
        >
          <planeGeometry args={[slot.w * WORLD_SCALE, slot.h * WORLD_SCALE]} />
          <meshBasicMaterial
            map={slot.texture}
            transparent
            alphaTest={0.08}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      ))}

      {/* Projectiles Pool */}
      {spritePool.projectiles.map((slot, i) => (
        <mesh
          key={`proj-slot-${i}`}
          ref={(el) => {
            projMeshRefs.current[i] = el;
          }}
          renderOrder={6}
        >
          <planeGeometry args={[slot.w * WORLD_SCALE, slot.h * WORLD_SCALE]} />
          <meshBasicMaterial
            map={slot.texture}
            transparent
            alphaTest={0.08}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      ))}

      {/* Text Callouts Pool */}
      {spritePool.textParticles.map((slot, i) => (
        <mesh
          key={`text-slot-${i}`}
          ref={(el) => {
            textParticleMeshRefs.current[i] = el;
          }}
          renderOrder={7}
        >
          <planeGeometry args={[slot.w * WORLD_SCALE, slot.h * WORLD_SCALE]} />
          <meshBasicMaterial
            map={slot.texture}
            transparent
            alphaTest={0.08}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      ))}

      {/* Instanced Spark / Dust Particles */}
      <instancedMesh
        ref={sparkInstancedRef}
        args={[undefined, undefined, SPARK_PARTICLE_POOL_SIZE]}
        frustumCulled={false}
        renderOrder={6}
      >
        <sphereGeometry args={SPARK_SPHERE_ARGS} />
        <meshBasicMaterial toneMapped={false} fog={false} />
      </instancedMesh>
    </>
  );
});

function drawTextParticleToSlot(slot: SpriteSlot, pt: Particle, alpha: number): void {
  const ctx = slot.ctx;
  ctx.clearRect(0, 0, slot.w, slot.h);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#040814';
  ctx.strokeText(pt.text || '', slot.w / 2, slot.h / 2);
  ctx.fillStyle = pt.color;
  ctx.fillText(pt.text || '', slot.w / 2, slot.h / 2);
  ctx.restore();
  slot.texture.needsUpdate = true;
}

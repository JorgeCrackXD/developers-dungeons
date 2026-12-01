import * as THREE from 'three';
import brickWallUrl from '../assets/images/cyber_office_brick_wall_1795718349493.jpg';
import steelFloorUrl from '../assets/images/cyber_steel_floor_tile_1795718350057.jpg';
import serverPanelUrl from '../assets/images/cyber_server_panel_tile_1795718350611.jpg';
import nightSkylineUrl from '../assets/images/cyber_night_skyline_backdrop_1795718350992.jpg';

export const PIXELS_PER_UNIT = 56;
export const WORLD_SCALE = 1 / PIXELS_PER_UNIT;

export function toWorldX(px: number): number {
  return px * WORLD_SCALE;
}

export function toWorldY(py: number): number {
  return -py * WORLD_SCALE;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

export function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent);
  const smallTouchScreen =
    (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) &&
    Math.min(window.innerWidth, window.innerHeight) <= 900;
  return coarse || uaMobile || smallTouchScreen;
}

export interface ZoneAtmosphere {
  fogColor: string;
  fogDensity: number;
  skyColor: string;
  groundColor: string;
  keyColor: string;
  accentColor: string;
  particleColor: string;
}

export const ZONE_ATMOSPHERES: Record<string, ZoneAtmosphere> = {
  lobby: {
    fogColor: '#07121E',
    fogDensity: 0.022,
    skyColor: '#38BDF8',
    groundColor: '#064E3B',
    keyColor: '#E0F2FE',
    accentColor: '#10B981',
    particleColor: '#34D399',
  },
  west_wing: {
    fogColor: '#081326',
    fogDensity: 0.023,
    skyColor: '#7DD3FC',
    groundColor: '#0F172A',
    keyColor: '#BAE6FD',
    accentColor: '#38BDF8',
    particleColor: '#7DD3FC',
  },
  basement: {
    fogColor: '#06091B',
    fogDensity: 0.028,
    skyColor: '#818CF8',
    groundColor: '#1E1B4B',
    keyColor: '#C7D2FE',
    accentColor: '#6366F1',
    particleColor: '#A5B4FC',
  },
  rooftop: {
    fogColor: '#0C142B',
    fogDensity: 0.014,
    skyColor: '#FDE68A',
    groundColor: '#1E293B',
    keyColor: '#FDE047',
    accentColor: '#F59E0B',
    particleColor: '#FBBF24',
  },
  qa_lab: {
    fogColor: '#140822',
    fogDensity: 0.024,
    skyColor: '#F472B6',
    groundColor: '#3B0764',
    keyColor: '#FCE7F3',
    accentColor: '#EC4899',
    particleColor: '#F472B6',
  },
  cable_chasm: {
    fogColor: '#130E05',
    fogDensity: 0.025,
    skyColor: '#FBBF24',
    groundColor: '#451A03',
    keyColor: '#FDE68A',
    accentColor: '#F59E0B',
    particleColor: '#FBBF24',
  },
  cryo_trench: {
    fogColor: '#041621',
    fogDensity: 0.023,
    skyColor: '#22D3EE',
    groundColor: '#083344',
    keyColor: '#CFFAFE',
    accentColor: '#06B6D4',
    particleColor: '#67E8F9',
  },
  print_foundry: {
    fogColor: '#19081A',
    fogDensity: 0.025,
    skyColor: '#E879F9',
    groundColor: '#3B0764',
    keyColor: '#F5D0FE',
    accentColor: '#D946EF',
    particleColor: '#F0ABFC',
  },
  quantum_uplink: {
    fogColor: '#0B0B24',
    fogDensity: 0.023,
    skyColor: '#A78BFA',
    groundColor: '#2E1065',
    keyColor: '#DDD6FE',
    accentColor: '#8B5CF6',
    particleColor: '#C4B5FD',
  },
  prod_core: {
    fogColor: '#180710',
    fogDensity: 0.024,
    skyColor: '#FCA5A5',
    groundColor: '#450A0A',
    keyColor: '#FECACA',
    accentColor: '#EF4444',
    particleColor: '#FB7185',
  },
};

export interface ThreeWorldTextures {
  brick: THREE.Texture;
  steel: THREE.Texture;
  server: THREE.Texture;
  skyline: THREE.Texture;
  mote: THREE.CanvasTexture;
}

export function createThreeWorldTextures(maxAnisotropy = 4): ThreeWorldTextures {
  const loader = new THREE.TextureLoader();

  const configureTile = (url: string, repeatX = 1, repeatY = 1) => {
    const tex = loader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    return tex;
  };

  const brick = configureTile(brickWallUrl, 4, 2);
  const steel = configureTile(steelFloorUrl, 2, 1);
  const server = configureTile(serverPanelUrl, 2, 2);
  const skyline = configureTile(nightSkylineUrl, 6, 1);

  // Soft radial Ori-style bioluminescent mote texture
  const moteCanvas = document.createElement('canvas');
  moteCanvas.width = 64;
  moteCanvas.height = 64;
  const mctx = moteCanvas.getContext('2d')!;
  const grad = mctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  mctx.fillStyle = grad;
  mctx.fillRect(0, 0, 64, 64);

  const mote = new THREE.CanvasTexture(moteCanvas);
  mote.colorSpace = THREE.SRGBColorSpace;
  mote.needsUpdate = true;

  return { brick, steel, server, skyline, mote };
}

export function disposeThreeWorldTextures(textures: ThreeWorldTextures): void {
  textures.brick.dispose();
  textures.steel.dispose();
  textures.server.dispose();
  textures.skyline.dispose();
  textures.mote.dispose();
}

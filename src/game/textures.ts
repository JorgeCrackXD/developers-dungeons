import brickWallUrl from '../assets/images/cyber_office_brick_wall_1795718349493.jpg';
import steelFloorUrl from '../assets/images/cyber_steel_floor_tile_1795718350057.jpg';
import serverPanelUrl from '../assets/images/cyber_server_panel_tile_1795718350611.jpg';
import nightSkylineUrl from '../assets/images/cyber_night_skyline_backdrop_1795718350992.jpg';

export interface WorldTexturePatterns {
  brickPattern: CanvasPattern | null;
  steelPattern: CanvasPattern | null;
  serverPattern: CanvasPattern | null;
  skylineImg: HTMLImageElement | null;
}

interface TextureSlot {
  img: HTMLImageElement;
  loaded: boolean;
  tileSize: number;
  tintOverlay?: string;
  pattern: CanvasPattern | null;
}

const slots: {
  brick?: TextureSlot;
  steel?: TextureSlot;
  server?: TextureSlot;
  skyline?: { img: HTMLImageElement; loaded: boolean };
} = {};

let startedPreload = false;

function loadTileSlot(url: string, tileSize: number, tintOverlay?: string): TextureSlot {
  const img = new Image();
  const slot: TextureSlot = {
    img,
    loaded: false,
    tileSize,
    tintOverlay,
    pattern: null,
  };
  img.onload = () => {
    slot.loaded = true;
    slot.pattern = null; // trigger build on next render with valid ctx
  };
  img.src = url;
  return slot;
}

export function preloadWorldTextures(): void {
  if (startedPreload) return;
  startedPreload = true;

  slots.brick = loadTileSlot(brickWallUrl, 224, 'rgba(6, 10, 20, 0.56)');
  slots.steel = loadTileSlot(steelFloorUrl, 160, 'rgba(8, 13, 24, 0.42)');
  slots.server = loadTileSlot(serverPanelUrl, 224, 'rgba(4, 8, 18, 0.52)');

  const skylineImg = new Image();
  const skyEntry = { img: skylineImg, loaded: false };
  skylineImg.onload = () => {
    skyEntry.loaded = true;
  };
  skylineImg.src = nightSkylineUrl;
  slots.skyline = skyEntry;
}

function resolvePattern(ctx: CanvasRenderingContext2D, slot?: TextureSlot): CanvasPattern | null {
  if (!slot || !slot.loaded) return null;
  if (slot.pattern) return slot.pattern;

  const off = document.createElement('canvas');
  off.width = slot.tileSize;
  off.height = slot.tileSize;
  const octx = off.getContext('2d');
  if (!octx) return null;

  octx.drawImage(slot.img, 0, 0, slot.tileSize, slot.tileSize);
  if (slot.tintOverlay) {
    octx.fillStyle = slot.tintOverlay;
    octx.fillRect(0, 0, slot.tileSize, slot.tileSize);
  }
  slot.pattern = ctx.createPattern(off, 'repeat');
  return slot.pattern;
}

export function getWorldTextures(ctx: CanvasRenderingContext2D): WorldTexturePatterns {
  if (!startedPreload) {
    preloadWorldTextures();
  }
  return {
    brickPattern: resolvePattern(ctx, slots.brick),
    steelPattern: resolvePattern(ctx, slots.steel),
    serverPattern: resolvePattern(ctx, slots.server),
    skylineImg: slots.skyline?.loaded ? slots.skyline.img : null,
  };
}

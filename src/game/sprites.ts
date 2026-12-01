import { CHARACTERS } from './characters';
import { ARMORS, ArmorId, WEAPONS, WeaponId } from './equipment';
import { getWorldTextures } from './textures';
import {
  BossState,
  CharacterId,
  Chest,
  Enemy,
  Hazard,
  HotfixMinion,
  LootDrop,
  MetroidZone,
  MiniBossState,
  OfficeProp,
  Particle,
  PetActionState,
  PetId,
  PetState,
  Pickup,
  Platform,
  PlayerState,
  Projectile,
  SaveTerminal,
} from './types';

const faceImages: Partial<Record<CharacterId, HTMLImageElement>> = {};
const faceLoaded: Partial<Record<CharacterId, boolean>> = {};

type CompanyLogoId = 'ntt' | 'scm';
const companyLogoUrls: Record<CompanyLogoId, string> = {
  ntt: '/assets/aistudio/ntt-perfil_835a2aaf.png',
  scm: '/assets/aistudio/scm-perfil_b2f7c168.png',
};
const companyLogoImages: Partial<Record<CompanyLogoId, HTMLImageElement>> = {};
const companyLogoLoaded: Partial<Record<CompanyLogoId, boolean>> = {};

export function preloadCompanyLogos(): void {
  (Object.keys(companyLogoUrls) as CompanyLogoId[]).forEach((id) => {
    if (companyLogoImages[id]) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      companyLogoLoaded[id] = true;
    };
    img.onerror = () => {
      companyLogoLoaded[id] = false;
    };
    img.src = companyLogoUrls[id];
    companyLogoImages[id] = img;
  });
}

export function preloadCharacterFaces(): void {
  preloadCompanyLogos();
  (Object.keys(CHARACTERS) as CharacterId[]).forEach((id) => {
    if (faceImages[id]) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      faceLoaded[id] = true;
    };
    img.onerror = () => {
      faceLoaded[id] = false;
    };
    img.src = CHARACTERS[id].faceUrl;
    faceImages[id] = img;
  });
}

export interface CharacterRenderParams {
  id: CharacterId;
  x: number;
  y: number;
  facing: 1 | -1;
  vx: number;
  vy: number;
  grounded: boolean;
  crouching: boolean;
  sprinting: boolean;
  throwAnimTimer: number;
  hitFlash: number;
  invulnTimer: number;
  squashX: number;
  squashY: number;
  animTime: number;
  scaleMultiplier?: number;
  isInvincibleShield?: boolean;
  isAirDashing?: boolean;
  isBossPhase2?: boolean;
  isCloneHologram?: boolean;
  weaponId?: WeaponId;
  armorId?: ArmorId;
  meleeSwingTimer?: number;
}

export function drawCharacterSprite(ctx: CanvasRenderingContext2D, p: CharacterRenderParams): void {
  const def = CHARACTERS[p.id];
  const mult = p.scaleMultiplier ?? 1;
  const baseH = def.heightPx;
  const baseW = def.widthPx;
  const scaledW = baseW * mult;
  const scaledH = baseH * mult;

  ctx.save();
  if (p.isCloneHologram) {
    ctx.globalAlpha = 0.7 + Math.sin(p.animTime * 22) * 0.14;
  } else if (!p.isInvincibleShield && p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0 && p.hitFlash <= 0) {
    ctx.globalAlpha = 0.45;
  }

  const anchorX = p.x + scaledW / 2;
  const anchorY = p.y + scaledH;

  ctx.translate(anchorX, anchorY);

  const crouchScaleY = p.crouching ? 0.78 : 1;
  const crouchScaleX = p.crouching ? 1.14 : 1;
  ctx.scale(p.squashX * crouchScaleX * mult, p.squashY * crouchScaleY * mult);

  const moving = Math.abs(p.vx) > 20;
  const runCycle = moving ? p.animTime * (p.sprinting ? 15 : 10) : p.animTime * 2.5;
  const leanAngle = p.isAirDashing ? p.facing * 0.24 : p.sprinting && moving ? p.facing * 0.11 : 0;
  ctx.rotate(leanAngle);

  const headRadius = p.id === 'cantu' ? 19 : 17;
  const legH = Math.round(baseH * 0.31);
  const torsoH = Math.round(baseH * 0.34);
  const torsoW = p.id === 'cantu' ? 28 : p.id === 'mayorga' ? 22 : 24;
  const torsoTop = -legH - torsoH;

  const legSwing = !p.grounded ? 0.45 : moving ? Math.sin(runCycle) * (p.sprinting ? 0.65 : 0.45) : 0;
  const swingProg = p.meleeSwingTimer && p.meleeSwingTimer > 0 ? Math.min(1, p.meleeSwingTimer / 0.18) : 0;
  const armSwing =
    swingProg > 0
      ? p.facing * (-1.35 + (1 - swingProg) * 2.3)
      : p.throwAnimTimer > 0
        ? -1.1 * p.facing
        : !p.grounded
          ? -0.6
          : moving
            ? -Math.sin(runCycle) * 0.55
            : Math.sin(p.animTime * 2) * 0.06;

  const outfit = getOutfitPalette(p.id);
  const armor = p.armorId ? ARMORS[p.armorId] : null;

  if (p.grounded) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, baseW * 0.48, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flowing royal cape behind body if wearing Golden Architect Mantle (or high armor cape)
  if (armor?.hasCape) {
    const wave = Math.sin(p.animTime * 8) * 5 + (moving ? p.facing * -8 : 0);
    ctx.fillStyle = armor.primaryColor;
    ctx.strokeStyle = armor.trimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-p.facing * (torsoW * 0.4), torsoTop + 3);
    ctx.quadraticCurveTo(-p.facing * (torsoW * 0.95) + wave, torsoTop + torsoH * 0.65, -p.facing * (torsoW * 1.1) + wave, -4);
    ctx.lineTo(-p.facing * 2, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (p.isAirDashing) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-p.facing * 12, -baseH * 0.5, baseW * 0.95, baseH * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (p.isInvincibleShield) {
    const pulse = 0.25 + Math.sin(p.animTime * 16) * 0.12;
    ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, -baseH * 0.5, baseW * 1.1, baseH * 0.64, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  if (p.isCloneHologram) {
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -baseH * 0.5, baseW * 0.8, baseH * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (p.id === 'isaac' && p.isBossPhase2 && !p.isCloneHologram) {
    const pulse = 0.28 + Math.sin(p.animTime * 10) * 0.12;
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, -baseH * 0.5, baseW * 0.9, baseH * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawArm(ctx, -p.facing * (torsoW * 0.42), torsoTop + 6, -armSwing * 0.75, torsoH * 0.72, outfit.sleeveBack, outfit.skin);
  drawLeg(ctx, -p.facing * 5, -legH, -legSwing, legH, outfit.pantsBack, outfit.shoe);
  drawLeg(ctx, p.facing * 5, -legH, legSwing, legH, outfit.pantsFront, outfit.shoe);

  ctx.fillStyle = p.isCloneHologram ? '#164E63' : outfit.torso;
  ctx.strokeStyle = p.isCloneHologram ? '#22D3EE' : '#090D16';
  ctx.lineWidth = 2;
  roundRect(ctx, -torsoW / 2, torsoTop, torsoW, torsoH + 2, 6);
  ctx.fill();
  ctx.stroke();

  if (p.id === 'mayorga') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-5, torsoTop + 1);
    ctx.lineTo(5, torsoTop + 1);
    ctx.lineTo(p.facing * 2, torsoTop + 16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.moveTo(-2 + p.facing * 1, torsoTop + 3);
    ctx.lineTo(2 + p.facing * 1, torsoTop + 3);
    ctx.lineTo(3 + p.facing * 2, torsoTop + 18);
    ctx.lineTo(p.facing * 2, torsoTop + 22);
    ctx.lineTo(-1 + p.facing * 2, torsoTop + 18);
    ctx.closePath();
    ctx.fill();
  } else if (p.id === 'efrain') {
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(-5, torsoTop + 2, 10, torsoH - 2);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, torsoTop + 2);
    ctx.lineTo(-5, torsoTop + torsoH);
    ctx.moveTo(5, torsoTop + 2);
    ctx.lineTo(5, torsoTop + torsoH);
    ctx.stroke();
  } else if (p.id === 'cantu') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-6, torsoTop + 1);
    ctx.lineTo(6, torsoTop + 1);
    ctx.lineTo(p.facing * 2, torsoTop + 20);
    ctx.closePath();
    ctx.fill();
  } else if (p.id === 'isaac') {
    ctx.fillStyle = p.isCloneHologram ? '#0E7490' : '#64748B';
    ctx.fillRect(-5, torsoTop + 2, 10, torsoH - 2);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.facing * 4, torsoTop + 3);
    ctx.lineTo(p.facing * 4, torsoTop + torsoH - 2);
    ctx.stroke();
  }

  // Visible Equipped Armor Overlay (Chest Plate, Pauldrons, Crest)
  if (p.armorId && p.armorId !== 'dev_hoodie') {
    drawArmorOverlay(ctx, p.armorId, torsoW, torsoH, torsoTop, p.facing, p.animTime);
  }

  const headCenterY = torsoTop - headRadius + 3;
  const img = faceImages[p.id];
  const isReady = faceLoaded[p.id] && img && img.complete && img.naturalWidth > 0;

  ctx.save();
  ctx.translate(p.facing * 1.5, headCenterY);
  const headBob = moving ? Math.abs(Math.sin(runCycle)) * -2 : Math.sin(p.animTime * 2.5) * 1;
  ctx.translate(0, headBob);

  ctx.beginPath();
  ctx.arc(0, 0, headRadius + 2, 0, Math.PI * 2);
  ctx.fillStyle = p.isCloneHologram ? '#22D3EE' : p.id === 'isaac' ? '#EF4444' : def.accentColor;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
  ctx.clip();

  if (isReady && img) {
    const sw = img.naturalWidth;
    const sh = img.naturalHeight;
    const cropSize = Math.min(sw, sh) * 0.86;
    const sx = (sw - cropSize) / 2;
    const sy = (sh - cropSize) * (p.id === 'mayorga' ? 0.34 : p.id === 'cantu' ? 0.3 : 0.25);

    ctx.save();
    if (p.facing === -1) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(
      img,
      sx,
      sy,
      cropSize,
      cropSize,
      -headRadius,
      -headRadius,
      headRadius * 2,
      headRadius * 2
    );
    if (p.isCloneHologram) {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.fillRect(-headRadius, -headRadius, headRadius * 2, headRadius * 2);
    }
    ctx.restore();
  } else {
    ctx.fillStyle = outfit.skin;
    ctx.fillRect(-headRadius, -headRadius, headRadius * 2, headRadius * 2);
  }
  ctx.restore();

  if (p.id === 'cantu') {
    ctx.save();
    ctx.translate(p.facing * 1.5, headCenterY + headBob - headRadius + 4);
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.quadraticCurveTo(0, -18, 16 * p.facing, -8);
    ctx.lineTo(13, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    roundRect(ctx, -16, -2, 32, 6, 3);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(16 * p.facing, -8, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Front arm + Held Weapon
  drawArmWithWeapon(
    ctx,
    p.facing * (torsoW * 0.42),
    torsoTop + 6,
    armSwing,
    torsoH * 0.72,
    armor && p.armorId !== 'dev_hoodie' ? armor.primaryColor : outfit.sleeveFront,
    outfit.skin,
    p.facing,
    p.weaponId,
    p.meleeSwingTimer ?? 0
  );

  // Sweeping Melee Slash Arc
  if (p.meleeSwingTimer && p.meleeSwingTimer > 0 && p.weaponId) {
    const weapon = WEAPONS[p.weaponId];
    const progress = 1 - Math.min(1, p.meleeSwingTimer / 0.18);
    ctx.save();
    ctx.translate(p.facing * 10, torsoTop + torsoH * 0.45);
    ctx.scale(p.facing, 1);
    ctx.strokeStyle = weapon.glowColor;
    ctx.shadowColor = weapon.glowColor;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 5 - progress * 2.5;
    ctx.globalAlpha = Math.max(0.15, 1 - progress * 0.75);
    const radius = Math.max(36, weapon.rangePx * 0.78);
    ctx.beginPath();
    ctx.arc(0, 0, radius, -1.1 + progress * 0.4, 0.9 + progress * 0.35);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 4, -0.9 + progress * 0.4, 0.7 + progress * 0.35);
    ctx.stroke();
    ctx.restore();
  }

  if (p.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    roundRect(ctx, -baseW / 2, -baseH, baseW, baseH, 10);
    ctx.fill();
  }

  ctx.restore();
}

function drawArmorOverlay(
  ctx: CanvasRenderingContext2D,
  armorId: ArmorId,
  torsoW: number,
  torsoH: number,
  torsoTop: number,
  facing: 1 | -1,
  time: number
): void {
  const armor = ARMORS[armorId];
  ctx.save();

  // Breastplate body covering
  ctx.fillStyle = armor.primaryColor;
  ctx.strokeStyle = armor.trimColor;
  ctx.lineWidth = 1.8;
  roundRect(ctx, -torsoW / 2 - 2, torsoTop + 1, torsoW + 4, torsoH * 0.86, 5);
  ctx.fill();
  ctx.stroke();

  // Shoulder Pauldrons (always visible!)
  ctx.fillStyle = armor.primaryColor;
  ctx.strokeStyle = armor.trimColor;
  ctx.lineWidth = 1.6;
  roundRect(ctx, -torsoW / 2 - 6, torsoTop - 2, 10, 10, 4);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, torsoW / 2 - 4, torsoTop - 2, 10, 10, 4);
  ctx.fill();
  ctx.stroke();

  // Distinct per-armor chest crest / detail
  if (armorId === 'kevlar_vest') {
    ctx.fillStyle = '#064E3B';
    ctx.fillRect(-torsoW / 2 + 2, torsoTop + 8, torsoW - 4, 6);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(-3, torsoTop + 10, 6, 3);
  } else if (armorId === 'mirror_cuirass') {
    // Diagonal metallic highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-torsoW / 2 + 3, torsoTop + 4);
    ctx.lineTo(0, torsoTop + 4);
    ctx.lineTo(-torsoW / 2 + 8, torsoTop + torsoH * 0.72);
    ctx.lineTo(-torsoW / 2 + 3, torsoTop + torsoH * 0.72);
    ctx.closePath();
    ctx.fill();
  } else if (armorId === 'rack_plate') {
    // Server rack LEDs on chest
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = Math.sin(time * 7 + i * 1.4) > 0 ? '#F59E0B' : '#78350F';
      ctx.fillRect(-6 + i * 5, torsoTop + 8, 3, 4);
    }
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(facing * 3 - 2, torsoTop + 16, 5, 3);
  } else if (armorId === 'architect_mantle') {
    // Golden royal crest emblem
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(0, torsoTop + 5);
    ctx.lineTo(6, torsoTop + 12);
    ctx.lineTo(0, torsoTop + 20);
    ctx.lineTo(-6, torsoTop + 12);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawArmWithWeapon(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  angle: number,
  length: number,
  sleeveColor: string,
  handColor: string,
  facing: 1 | -1,
  weaponId?: WeaponId,
  meleeSwingTimer = 0
): void {
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(angle);
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.6;

  ctx.fillStyle = sleeveColor;
  roundRect(ctx, -3.5, 0, 7, length - 4, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = handColor;
  ctx.beginPath();
  ctx.arc(0, length - 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (weaponId) {
    const weapon = WEAPONS[weaponId];
    ctx.save();
    ctx.translate(0, length - 2);
    ctx.rotate(facing * (meleeSwingTimer > 0 ? 0.15 : -0.75));
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.4;

    if (weaponId === 'stock_keyboard') {
      ctx.fillStyle = weapon.color;
      roundRect(ctx, -3, -2, 7, 22, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-1, 2, 3, 14);
    } else if (weaponId === 'mechanical_blade' || weaponId === 'crissae_katana') {
      const bladeLen = weaponId === 'crissae_katana' ? 38 : 30;
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-5, -2, 10, 4);
      ctx.fillStyle = weapon.color;
      ctx.beginPath();
      ctx.moveTo(-2.5, 2);
      ctx.lineTo(2.5, 2);
      ctx.lineTo(0, bladeLen);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (weaponId === 'syntax_halberd') {
      ctx.fillStyle = '#64748B';
      ctx.fillRect(-1.8, -6, 3.6, 46);
      ctx.fillStyle = weapon.color;
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.lineTo(12 * facing, 32);
      ctx.lineTo(0, 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (weaponId === 'espresso_crusher') {
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-2, -2, 4, 28);
      ctx.fillStyle = weapon.color;
      roundRect(ctx, -9, 20, 18, 12, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

function getOutfitPalette(id: CharacterId) {
  switch (id) {
    case 'mayorga':
      return {
        torso: '#1E293B',
        sleeveFront: '#334155',
        sleeveBack: '#0F172A',
        pantsFront: '#1E293B',
        pantsBack: '#0F172A',
        shoe: '#020617',
        skin: '#D9A78B',
      };
    case 'efrain':
      return {
        torso: '#1E293B',
        sleeveFront: '#334155',
        sleeveBack: '#0F172A',
        pantsFront: '#1D4ED8',
        pantsBack: '#1E3A8A',
        shoe: '#F1F5F9',
        skin: '#D6A384',
      };
    case 'cantu':
      return {
        torso: '#18181B',
        sleeveFront: '#27272A',
        sleeveBack: '#09090B',
        pantsFront: '#18181B',
        pantsBack: '#09090B',
        shoe: '#451A03',
        skin: '#DFB296',
      };
    case 'isaac':
      return {
        torso: '#111827',
        sleeveFront: '#1F2937',
        sleeveBack: '#030712',
        pantsFront: '#1F2937',
        pantsBack: '#111827',
        shoe: '#09090B',
        skin: '#D6A384',
      };
  }
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  angle: number,
  length: number,
  pantColor: string,
  shoeColor: string
): void {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(angle);
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.8;

  ctx.fillStyle = pantColor;
  roundRect(ctx, -4.5, 0, 9, length - 4, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = shoeColor;
  roundRect(ctx, -5, length - 6, 12, 6, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  angle: number,
  length: number,
  sleeveColor: string,
  handColor: string
): void {
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate(angle);
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.6;

  ctx.fillStyle = sleeveColor;
  roundRect(ctx, -3.5, 0, 7, length - 4, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = handColor;
  ctx.beginPath();
  ctx.arc(0, length - 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawPlayer(ctx: CanvasRenderingContext2D, player: PlayerState): void {
  drawCharacterSprite(ctx, {
    id: player.characterId,
    x: player.x,
    y: player.y,
    facing: player.facing,
    vx: player.vx,
    vy: player.vy,
    grounded: player.grounded,
    crouching: player.crouching,
    sprinting: player.sprinting,
    throwAnimTimer: player.throwAnimTimer,
    hitFlash: player.hitFlash,
    invulnTimer: player.invulnTimer,
    squashX: player.squashX,
    squashY: player.squashY,
    animTime: player.animTime,
    scaleMultiplier: player.scaleMultiplier,
    isInvincibleShield: player.invincibleTimer > 0,
    isAirDashing: player.airDashTimer > 0,
    weaponId: player.equippedWeaponId,
    armorId: player.equippedArmorId,
    meleeSwingTimer: player.meleeSwingTimer,
  });

  if (player.titanTimer > 0 || player.invincibleTimer > 0) {
    ctx.save();
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    if (player.titanTimer > 0) {
      ctx.fillStyle = '#FBBF24';
      ctx.fillText(`TITAN 4.00m · ${player.titanTimer.toFixed(1)}s`, player.x + player.w / 2, player.y - 10);
    } else if (player.invincibleTimer > 0) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(`AEGIS SHIELD · ${player.invincibleTimer.toFixed(1)}s`, player.x + player.w / 2, player.y - 10);
    }
    ctx.restore();
  }
}

export function drawMiniBoss(ctx: CanvasRenderingContext2D, mb: MiniBossState): void {
  if (!mb.active || mb.defeated) return;
  ctx.save();
  const cx = mb.x + mb.w / 2;
  const cy = mb.y + mb.h / 2;
  const action = mb.action ?? 'IDLE';
  const isBeamCharge = action === 'BEAM_CHARGE';
  const isBeamFire = action === 'BINARY_BEAM';
  const isVolley = action === 'KEYCAP_VOLLEY';
  const isJumpWindup = action === 'JUMP_SLAM_WINDUP';
  const isJumpAir = action === 'JUMP_SLAM_AIR';
  const isMoving = Math.abs(mb.vx) > 20 && mb.grounded;
  const t = mb.animTime;
  const dir = isBeamCharge || isBeamFire ? (mb.beamDir ?? mb.facing) : mb.facing;

  ctx.translate(cx, mb.y + mb.h);

  // Ground shadow
  const airDist = Math.max(0, 560 - (mb.y + mb.h));
  const shadowScale = Math.max(0.35, 1 - airDist / 260);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.38 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 32 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing cyber aura
  const auraColor =
    isBeamCharge || isBeamFire
      ? 'rgba(34, 211, 238, 0.34)'
      : isJumpWindup || isJumpAir
        ? 'rgba(244, 63, 94, 0.28)'
        : 'rgba(236, 72, 153, 0.2)';
  ctx.fillStyle = auraColor;
  ctx.beginPath();
  ctx.ellipse(0, -mb.h * 0.5, 48, 46, 0, 0, Math.PI * 2);
  ctx.fill();

  // Squash & stretch for Jump Slam
  const sx = isJumpWindup ? 1.18 : isJumpAir ? 0.88 : 1;
  const sy = isJumpWindup ? 0.82 : isJumpAir ? 1.14 : 1;
  ctx.scale(sx, sy);

  const legCycle = isMoving ? Math.sin(t * 14) : 0;
  const bounceY = isMoving ? Math.abs(Math.sin(t * 14)) * -3 : Math.sin(t * 4) * 1.5;

  // Articulated Robotic Legs & Sneakers/Boots
  const legLeftAngle = isJumpAir ? -0.45 : isJumpWindup ? 0.35 : legCycle * 0.45;
  const legRightAngle = isJumpAir ? 0.45 : isJumpWindup ? -0.35 : -legCycle * 0.45;
  for (const [lx, ang] of [
    [-14, legLeftAngle],
    [14, legRightAngle],
  ] as const) {
    ctx.save();
    ctx.translate(lx, -24 + bounceY * 0.3);
    ctx.rotate(ang);
    ctx.fillStyle = mb.hitFlash > 0 ? '#FFFFFF' : '#334155';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    roundRect(ctx, -4.5, 0, 9, 19, 3);
    ctx.fill();
    ctx.stroke();
    // Glowing cyan knee joint
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(0, 9, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Robotic foot
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, -6 + dir * 2, 17, 15, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Body Anchor (shifted by bounceY)
  ctx.translate(0, bounceY);

  // Back Arm
  const backArmX = -dir * 29;
  const backArmY = -36;
  ctx.save();
  ctx.translate(backArmX, backArmY);
  if (isBeamCharge) {
    // Cupped Kamehameha charge pose behind hip!
    ctx.rotate(dir * -0.95);
  } else if (isBeamFire) {
    // Both palms thrust forward firing binary beam!
    ctx.rotate(dir * 1.45);
  } else if (isVolley) {
    ctx.rotate(dir * 0.65 + Math.sin(t * 24) * 0.35);
  } else {
    ctx.rotate(dir * 0.35 - legCycle * 0.35);
  }
  ctx.fillStyle = mb.hitFlash > 0 ? '#FFFFFF' : '#475569';
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 2;
  roundRect(ctx, -4, 0, 8, 22, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isBeamCharge || isBeamFire ? '#22D3EE' : '#EC4899';
  ctx.beginPath();
  ctx.arc(0, 23, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Keyboard Base Deck (tilted open cyberpunk laptop chassis)
  ctx.fillStyle = mb.hitFlash > 0 ? '#FFFFFF' : '#1E293B';
  ctx.strokeStyle = isBeamCharge || isBeamFire ? '#22D3EE' : '#EC4899';
  ctx.lineWidth = 2.4;
  roundRect(ctx, -33, -34, 66, 15, 4);
  ctx.fill();
  ctx.stroke();

  // Glowing RGB keyboard key rows + trackpad
  ctx.fillStyle = '#090D16';
  ctx.fillRect(-27, -31, 54, 7);
  for (let kx = -25; kx <= 21; kx += 7) {
    ctx.fillStyle = Math.sin(t * 8 + kx) > 0 ? '#38BDF8' : '#F472B6';
    ctx.fillRect(kx, -30, 5, 2.5);
    ctx.fillRect(kx, -26.5, 5, 2);
  }
  ctx.fillStyle = '#334155';
  ctx.fillRect(-8, -22, 16, 2);

  // Hinged Screen Lid (Upper Body + Animated Face!)
  const screenTop = -80;
  const screenH = 47;
  const screenW = 62;
  ctx.fillStyle = mb.hitFlash > 0 ? '#FFFFFF' : '#0F172A';
  ctx.strokeStyle = isBeamCharge || isBeamFire ? '#22D3EE' : '#EC4899';
  ctx.lineWidth = 2.6;
  roundRect(ctx, -screenW / 2, screenTop, screenW, screenH, 6);
  ctx.fill();
  ctx.stroke();

  // Inner LCD Display Bezel
  ctx.fillStyle = isBeamCharge || isBeamFire ? '#082F49' : '#180B24';
  roundRect(ctx, -screenW / 2 + 5, screenTop + 5, screenW - 10, screenH - 10, 4);
  ctx.fill();

  // Subtle scrolling binary scanlines inside screen
  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.fillStyle = isBeamCharge || isBeamFire ? 'rgba(34, 211, 238, 0.35)' : 'rgba(244, 114, 182, 0.28)';
  ctx.textAlign = 'left';
  ctx.fillText(Math.sin(t * 10) > 0 ? '010110' : '101001', -23, screenTop + 14);
  ctx.fillText(Math.cos(t * 9) > 0 ? '110010' : '001101', -23, screenTop + 37);

  // Expressive Living Laptop Eyes!
  const blink = !isBeamCharge && !isBeamFire && !isJumpAir && Math.sin(t * 2.1) > 0.96;
  const eyeOffsetX = dir * 3;
  const eyeY = screenTop + 23;
  for (const ex of [-11 + eyeOffsetX, 11 + eyeOffsetX]) {
    if (blink) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(ex - 6, eyeY - 1, 12, 2.5);
    } else {
      ctx.save();
      const eyeColor =
        isBeamCharge || isBeamFire
          ? '#67E8F9'
          : isJumpWindup || isJumpAir
            ? '#FB7185'
            : '#F472B6';
      ctx.shadowColor = eyeColor;
      ctx.shadowBlur = 10;
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 6.2, isBeamFire ? 7.5 : 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // White cyber pupil glint
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + dir * 2, eyeY - 1, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Furrowed Angry Brows (or wide energy-charged arc)
  if (!blink) {
    ctx.strokeStyle = isBeamCharge || isBeamFire ? '#A5F3FC' : '#FBCFE8';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18 + eyeOffsetX, eyeY - 9);
    ctx.lineTo(-5 + eyeOffsetX, eyeY - 5.5);
    ctx.moveTo(18 + eyeOffsetX, eyeY - 9);
    ctx.lineTo(5 + eyeOffsetX, eyeY - 5.5);
    ctx.stroke();
  }

  // Front Arm + Kamehameha Energy Orb
  const frontArmX = dir * 29;
  const frontArmY = -36;
  ctx.save();
  ctx.translate(frontArmX, frontArmY);
  if (isBeamCharge) {
    // Pulled back cupping the glowing binary orb!
    ctx.rotate(dir * -1.15);
  } else if (isBeamFire) {
    ctx.rotate(dir * 1.55);
  } else if (isVolley) {
    ctx.rotate(dir * -0.8 - Math.sin(t * 24) * 0.45);
  } else if (isJumpAir) {
    ctx.rotate(dir * -2.2);
  } else {
    ctx.rotate(dir * -0.45 + legCycle * 0.35);
  }
  ctx.fillStyle = mb.hitFlash > 0 ? '#FFFFFF' : '#64748B';
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 2;
  roundRect(ctx, -4, 0, 8, 22, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isBeamCharge || isBeamFire ? '#67E8F9' : '#F472B6';
  ctx.beginPath();
  ctx.arc(0, 23, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Pulsing Binary Kamehameha Charge Sphere held in cupped palms
  if (isBeamCharge) {
    const chargeR = 13 + Math.sin(t * 32) * 4;
    const orbX = -dir * 26;
    const orbY = -28;
    ctx.save();
    ctx.shadowColor = '#22D3EE';
    ctx.shadowBlur = 20;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.beginPath();
    ctx.arc(orbX, orbY, chargeR * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ECFEFF';
    ctx.beginPath();
    ctx.arc(orbX, orbY, chargeR * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '800 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#083344';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('01', orbX, orbY + 0.5);
    ctx.restore();
  }

  // Nameplate
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isBeamCharge || isBeamFire ? '#67E8F9' : '#F9A8D4';
  ctx.fillText(
    isBeamCharge ? 'CHARGING 01 BEAM!' : isBeamFire ? 'BINARY KAMEHAMEHA!' : 'LIVING LAPTOP',
    0,
    -mb.h - 10
  );
  ctx.restore();
}

export function drawMiniBossBeam(
  ctx: CanvasRenderingContext2D,
  mb: MiniBossState,
  time: number
): void {
  if (!mb.active || mb.defeated || mb.action !== 'BINARY_BEAM') return;
  const dir: 1 | -1 = mb.beamDir ?? mb.facing;
  const beamLen = 640;
  const startX = dir === 1 ? mb.x + mb.w - 6 : mb.x + 6;
  const centerY = mb.y + mb.h * 0.44;
  const pulse = 1 + Math.sin(time * 42) * 0.14;

  ctx.save();
  ctx.translate(startX, centerY);
  ctx.scale(dir, 1);

  // Outer emerald-cyan glow stream
  ctx.shadowColor = '#22D3EE';
  ctx.shadowBlur = 22;
  ctx.fillStyle = 'rgba(6, 182, 212, 0.34)';
  roundRect(ctx, -8, -26 * pulse, beamLen + 16, 52 * pulse, 24);
  ctx.fill();

  // Mid cyan plasma body
  ctx.fillStyle = 'rgba(34, 211, 238, 0.78)';
  roundRect(ctx, -4, -15 * pulse, beamLen + 8, 30 * pulse, 14);
  ctx.fill();

  // Bright white-hot inner core
  ctx.fillStyle = '#ECFEFF';
  roundRect(ctx, 0, -6.5 * pulse, beamLen, 13 * pulse, 6);
  ctx.fill();

  // Muzzle flare rings at laptop palms
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(4, 0, 14, 26 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  // Scrolling binary "01011001" code stream blasting along the Kamehameha beam
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const scroll = (time * 540) % 44;
  for (let bx = scroll; bx < beamLen - 14; bx += 44) {
    const bit = Math.floor((bx - scroll) / 44) % 2 === 0 ? '010' : '101';
    ctx.fillStyle = '#083344';
    ctx.fillText(bit, bx, 0.5);
    ctx.fillStyle = '#A7F3D0';
    ctx.fillText(bit === '010' ? '1' : '0', bx + 20, Math.sin(bx * 0.05 + time * 18) * 16);
  }

  ctx.restore();
}

export function drawBoss(ctx: CanvasRenderingContext2D, boss: BossState): void {
  if (!boss.active || boss.defeated) return;

  const cx = boss.x + boss.w / 2;
  const cy = boss.y + boss.h / 2;
  const r = boss.w * 0.48;
  const isSpinning = boss.action === 'ASCEND_SPIN' || boss.action === 'SPIN_SPIRAL';
  const isAiming = boss.action === 'TELEGRAPH_SHOT' || boss.action === 'PISTOL_BURST';
  const isCharging = boss.action === 'TELEGRAPH_CHARGE' || boss.action === 'CHARGE';

  // Ground shadow below floating yellow ball
  const distFromFloor = Math.max(0, 1180 - (boss.y + boss.h));
  const shadowScale = Math.max(0.35, 1 - distFromFloor / 360);
  ctx.save();
  ctx.fillStyle = `rgba(0, 0, 0, ${0.38 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(cx, 1178, r * 0.9 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Telegraph ring / spin cyclone aura
  if (boss.action === 'TELEGRAPH_SHOT' || boss.action === 'TELEGRAPH_CHARGE' || isSpinning) {
    ctx.save();
    ctx.strokeStyle = isSpinning ? '#FACC15' : '#EF4444';
    ctx.lineWidth = isSpinning ? 3.5 : 2.5;
    if (!isSpinning) ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, r + 14 + Math.sin(boss.animTime * 22) * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Phase 2 fiery aura
  if (boss.phase2) {
    ctx.save();
    ctx.fillStyle = `rgba(239, 68, 68, ${0.2 + Math.sin(boss.animTime * 12) * 0.08})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(boss.squashX, boss.squashY);

  if (boss.invulnTimer > 0 && Math.floor(boss.invulnTimer * 18) % 2 === 0 && boss.hitFlash <= 0) {
    ctx.globalAlpha = 0.65;
  }

  if (isSpinning) {
    // High-speed 360-degree spinning yellow ball + twin extended pistols
    ctx.save();
    ctx.rotate(boss.spinAngle);

    // Radial motion blur streaks
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.7)' : 'rgba(239, 68, 68, 0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, a, a + 0.55);
      ctx.stroke();
    }

    drawYellowBallSphere(ctx, r, boss.hitFlash > 0);
    drawYellowBallFace(ctx, r, 1, true, boss.phase2);

    // Twin spinning white cartoon gloves + dark handguns on opposite sides
    drawGlovedHandgun(ctx, r + 6, 4, 1, boss.recoilTimer, boss.muzzleFlashTimer);
    drawGlovedHandgun(ctx, -r - 6, 4, -1, boss.recoilTimer, boss.muzzleFlashTimer);
    ctx.restore();
  } else {
    // Standard animated pose matching the video (hover bob + angry glare + gun aim)
    const bob = Math.sin(boss.animTime * 5) * 3;
    ctx.translate(0, bob);

    // Back white-gloved clenched fist
    drawGlovedFist(ctx, -boss.facing * (r * 0.88), r * 0.25 + Math.sin(boss.animTime * 6) * 2);

    // 3D Yellow Sphere Body
    drawYellowBallSphere(ctx, r, boss.hitFlash > 0);

    // Furrowed brown eyebrows, glaring eyes, clenched white teeth
    drawYellowBallFace(ctx, r, boss.facing, isCharging || isAiming, boss.phase2);

    // Front white-gloved hand holding the dark metallic pistol aimed at player
    const gunX = boss.facing * (isAiming ? r * 0.92 : r * 0.78);
    const gunY = isAiming ? r * 0.08 : r * 0.22;
    drawGlovedHandgun(ctx, gunX, gunY, boss.facing, boss.recoilTimer, boss.muzzleFlashTimer);
  }

  ctx.restore();

  // Boss Nameplate above sprite
  ctx.save();
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isSpinning ? '#FEF08A' : boss.phase2 ? '#FCA5A5' : '#FDE047';
  const label = isSpinning
    ? 'YELLOW BALL [360° SPIN]'
    : boss.phase2
      ? 'ANGRY YELLOW BALL [ENRAGED]'
      : 'ANGRY YELLOW BALL';
  ctx.fillText(label, cx, boss.y - 14);
  ctx.restore();
}

function drawYellowBallSphere(ctx: CanvasRenderingContext2D, r: number, hitFlash: boolean): void {
  if (hitFlash) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.12, 0, 0, r);
  grad.addColorStop(0, '#FEF9C3');
  grad.addColorStop(0.28, '#FACC15');
  grad.addColorStop(0.75, '#EAB308');
  grad.addColorStop(1, '#A16207');

  ctx.fillStyle = grad;
  ctx.strokeStyle = '#713F12';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawYellowBallFace(
  ctx: CanvasRenderingContext2D,
  r: number,
  facing: 1 | -1,
  extraAngry: boolean,
  enraged: boolean
): void {
  ctx.save();
  ctx.translate(facing * r * 0.14, 0);

  // White eyeballs
  const eyeY = -r * 0.16;
  const eyeSep = r * 0.25;
  for (const side of [-1, 1] as const) {
    const ex = side * eyeSep;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#713F12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, r * 0.19, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glaring pupils looking toward facing
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(ex + facing * r * 0.06, eyeY + r * 0.02, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex + facing * r * 0.04, eyeY - r * 0.02, r * 0.025, 0, Math.PI * 2);
    ctx.fill();
  }

  // Thick furrowed brown eyebrows (signature angry look from video)
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = r * 0.15;
  ctx.lineCap = 'round';
  const browDrop = extraAngry ? r * 0.05 : 0;
  ctx.beginPath();
  ctx.moveTo(-eyeSep - r * 0.2, eyeY - r * 0.34);
  ctx.lineTo(-r * 0.05, eyeY - r * 0.14 + browDrop);
  ctx.moveTo(eyeSep + r * 0.2, eyeY - r * 0.34);
  ctx.lineTo(r * 0.05, eyeY - r * 0.14 + browDrop);
  ctx.stroke();

  // Wide clenched white teeth grimace
  const mouthY = r * 0.3;
  const mouthW = r * 0.88;
  const mouthH = extraAngry ? r * 0.32 : r * 0.27;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 2.2;
  roundRect(ctx, -mouthW / 2, mouthY - mouthH / 2, mouthW, mouthH, r * 0.11);
  ctx.fill();
  ctx.stroke();

  // Horizontal bite line & vertical teeth dividers
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-mouthW / 2 + 2, mouthY);
  ctx.lineTo(mouthW / 2 - 2, mouthY);
  for (let tx = -mouthW * 0.32; tx <= mouthW * 0.32; tx += mouthW * 0.16) {
    ctx.moveTo(tx, mouthY - mouthH / 2 + 1);
    ctx.lineTo(tx, mouthY + mouthH / 2 - 1);
  }
  ctx.stroke();

  if (enraged) {
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r * 0.42, -r * 0.46);
    ctx.lineTo(r * 0.52, -r * 0.36);
    ctx.moveTo(r * 0.52, -r * 0.46);
    ctx.lineTo(r * 0.42, -r * 0.36);
    ctx.stroke();
  }

  ctx.restore();
}

function drawGlovedFist(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glove wrist cuff
  ctx.fillStyle = '#E2E8F0';
  roundRect(ctx, -9, -14, 18, 6, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGlovedHandgun(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  recoilTimer: number,
  muzzleFlashTimer: number
): void {
  const kick = recoilTimer > 0 ? -facing * 7 * Math.min(1, recoilTimer / 0.12) : 0;
  ctx.save();
  ctx.translate(x + kick, y);
  ctx.scale(facing, 1);
  if (recoilTimer > 0) {
    ctx.rotate(-0.22);
  }

  // Dark metallic handgun barrel & grip
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 1.8;
  roundRect(ctx, -2, 0, 12, 16, 2); // grip
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#475569';
  roundRect(ctx, -4, -10, 32, 12, 2); // slide
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(0, -8, 24, 3); // top metallic shine

  // White cartoon glove gripping gun
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.8;
  roundRect(ctx, -10, -2, 18, 16, 6);
  ctx.fill();
  ctx.stroke();

  // Muzzle flash on shot
  if (muzzleFlashTimer > 0) {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(28, -4);
    ctx.lineTo(48, -12);
    ctx.lineTo(41, -4);
    ctx.lineTo(52, 0);
    ctx.lineTo(40, 4);
    ctx.lineTo(46, 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(32, -3, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number): void {
  if (!enemy.alive) return;
  ctx.save();
  const cx = enemy.x + enemy.w / 2;
  const cy = enemy.y + enemy.h / 2;

  if (enemy.kind === 'syntax_bug') {
    const scuttle = Math.sin(time * 16 + enemy.phase) * 2.2;
    ctx.translate(cx, cy + (enemy.grounded === false ? 0 : scuttle * 0.4));

    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      const legOff = Math.sin(time * 18 + i + enemy.phase) * 3.5;
      ctx.beginPath();
      ctx.moveTo(-13, i * 5.5);
      ctx.lineTo(-20, i * 6.5 + legOff);
      ctx.moveTo(13, i * 5.5);
      ctx.lineTo(20, i * 6.5 - legOff);
      ctx.stroke();
    }

    ctx.fillStyle = enemy.hitFlash > 0 ? '#FFFFFF' : '#991B1B';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    roundRect(ctx, -15, -13, 30, 24, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FCA5A5';
    ctx.fillRect(-8, -5, 5, 4);
    ctx.fillRect(3, -5, 5, 4);

    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FECACA';
    ctx.textAlign = 'center';
    ctx.fillText('BUG', 0, 7);

    if (enemy.hp < enemy.maxHp) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-13, -22, 26, 4);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-13, -22, 26 * Math.max(0, enemy.hp / enemy.maxHp), 4);
    }

    ctx.restore();
    return;
  }

  if (enemy.kind === 'glitch_printer') {
    const facing: 1 | -1 = enemy.facing ?? (enemy.vx >= 0 ? 1 : -1);
    const rattle = Math.abs(enemy.vx) > 5 ? Math.sin(time * 24 + enemy.phase) * 1.4 : 0;
    const glitchJitter = Math.sin(time * 32 + enemy.phase) > 0.72 ? (Math.sin(time * 70) > 0 ? 2 : -2) : 0;
    const isWarn = (enemy.telegraphTimer ?? 0) > 0;

    ctx.translate(cx + glitchJitter, enemy.y + enemy.h);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rolling caster wheels
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-16, -4, 4, 0, Math.PI * 2);
    ctx.arc(16, -4, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, rattle - 6);

    // Wobbling top paper feeder sheets
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.4;
    ctx.save();
    ctx.rotate(Math.sin(time * 10 + enemy.phase) * 0.08);
    roundRect(ctx, -14, -52, 28, 14, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Main Glitch Printer Chassis
    ctx.fillStyle = enemy.hitFlash > 0 ? '#FFFFFF' : '#334155';
    ctx.strokeStyle = isWarn ? '#EF4444' : '#D946EF';
    ctx.lineWidth = 2.2;
    roundRect(ctx, -25, -42, 50, 38, 6);
    ctx.fill();
    ctx.stroke();

    // RGB glitch horizontal streak bars
    ctx.fillStyle = 'rgba(217, 70, 239, 0.55)';
    ctx.fillRect(-23 + glitchJitter, -34, 46, 3);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.55)';
    ctx.fillRect(-23 - glitchJitter, -18, 46, 2.5);

    // Angry crimson scanner eye slit
    ctx.fillStyle = '#020617';
    roundRect(ctx, -18, -30, 36, 9, 3);
    ctx.fill();
    const scanX = Math.sin(time * 8 + enemy.phase) * 9 + facing * 4;
    ctx.fillStyle = isWarn ? '#FEF08A' : '#EF4444';
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 8;
    ctx.fillRect(scanX - 5, -28, 10, 5);
    ctx.shadowBlur = 0;

    // Front paper output slot + jammed sheet tongue
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-16, -13, 32, 6);
    ctx.fillStyle = isWarn ? '#FCA5A5' : '#F8FAFC';
    ctx.fillRect(facing > 0 ? 4 : -18, -11, 14, 4);

    // Warning "JAM!" indicator during telegraph
    if (isWarn) {
      ctx.font = '800 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F0ABFC';
      ctx.fillText('JAM!', 0, -58);
    }

    // HP bar when damaged
    if (enemy.hp < enemy.maxHp) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-19, -62, 38, 4.5);
      ctx.fillStyle = '#D946EF';
      ctx.fillRect(-19, -62, 38 * Math.max(0, enemy.hp / enemy.maxHp), 4.5);
    }

    ctx.restore();
    return;
  }

  // Armed Corporate NPCs (NTT & SCM): white polo shirt, large chest logo, dark visor, sword/keyboard + rapid shots
  const isNtt = enemy.kind === 'npc_ntt';
  const logoId: CompanyLogoId = isNtt ? 'ntt' : 'scm';
  const facing: 1 | -1 = enemy.facing ?? (enemy.vx >= 0 ? 1 : -1);
  const moving = Math.abs(enemy.vx) > 10;
  const walkCycle = moving ? time * 10 + enemy.phase : time * 2.5 + enemy.phase;
  const legSwing = moving ? Math.sin(walkCycle) * 0.45 : 0;
  const swingTotal = 0.34;
  const swingRem = enemy.meleeSwingTimer ?? 0;
  const isSwinging = swingRem > 0;
  const swingWindup = swingRem > 0.2;
  const swingActive = swingRem > 0 && swingRem <= 0.2;
  const telegraphing = (enemy.telegraphTimer ?? 0) > 0 || swingWindup;
  const throwingBug = (enemy.bugThrowAnimTimer ?? 0) > 0;

  const baseH = enemy.h;
  const legH = 25;
  const torsoH = 34;
  const torsoW = 34;
  const torsoTop = -legH - torsoH;
  const headRadius = 13.5;

  // Anchor at feet center
  ctx.translate(cx, enemy.y + baseH);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const swingProg = isSwinging ? 1 - Math.min(1, swingRem / swingTotal) : 0;
  const armAngle = swingWindup
    ? -facing * 1.45
    : swingActive
      ? facing * (-1.1 + ((swingProg - 0.4) / 0.6) * 2.15)
      : telegraphing
        ? facing * -0.95
        : moving
          ? -Math.sin(walkCycle) * 0.45
          : Math.sin(time * 2.2 + enemy.phase) * 0.08;

  // Back arm (short white polo sleeve + skin forearm; raised when NTT throws a red crab-bug)
  const backArmAngle = throwingBug ? -facing * 2.3 : -armAngle * 0.65;
  drawArm(ctx, -facing * (torsoW * 0.44), torsoTop + 5, backArmAngle, 21, '#E2E8F0', '#D6A384');

  // If NTT NPC is throwing a live red crab-bug, show tiny bug in raised hand
  if (isNtt && throwingBug) {
    ctx.save();
    ctx.translate(-facing * 10, torsoTop - 16);
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.5;
    roundRect(ctx, -9, -7, 18, 13, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Legs (dark tactical slacks & dark shoes)
  drawLeg(ctx, -facing * 5.5, -legH, -legSwing, legH, '#0F172A', '#020617');
  drawLeg(ctx, facing * 5.5, -legH, legSwing, legH, '#1E293B', '#020617');

  // Crisp White Polo Shirt Torso (un-mirrored so chest logo is always crystal clear!)
  ctx.fillStyle = enemy.hitFlash > 0 ? '#FFFFFF' : '#F8FAFC';
  ctx.strokeStyle = enemy.dropItem ? '#FACC15' : '#0F172A';
  ctx.lineWidth = enemy.dropItem ? 2.4 : 2;
  roundRect(ctx, -torsoW / 2, torsoTop, torsoW, torsoH + 2, 7);
  ctx.fill();
  ctx.stroke();

  // Subtle polo side shading & collar placket
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-torsoW / 2 + 2, torsoTop + torsoH - 5, torsoW - 4, 4);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-7, torsoTop + 1);
  ctx.lineTo(0, torsoTop + 8);
  ctx.lineTo(7, torsoTop + 1);
  ctx.stroke();

  // Large Company Logo on Chest
  const logoImg = companyLogoImages[logoId];
  const logoReady = companyLogoLoaded[logoId] && logoImg && logoImg.complete && logoImg.naturalWidth > 0;
  if (logoReady && logoImg) {
    if (isNtt) {
      // Wide NTT mark: crisp blue loop + bold black NTT across chest
      const targetW = 30;
      const aspect = logoImg.naturalHeight / Math.max(1, logoImg.naturalWidth);
      const targetH = Math.min(20, targetW * aspect * 1.45);
      ctx.drawImage(logoImg, -targetW / 2, torsoTop + 10, targetW, targetH);
    } else {
      // Circular SCM emblem centered on white polo chest
      const emblemSize = 23;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, torsoTop + 19, emblemSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logoImg, -emblemSize / 2, torsoTop + 19 - emblemSize / 2, emblemSize, emblemSize);
      ctx.restore();
      ctx.strokeStyle = '#1D4ED8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, torsoTop + 19, emblemSize / 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Crisp vector fallback while image finishes loading
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isNtt) {
      ctx.fillStyle = '#0284C7';
      ctx.font = '800 9px "JetBrains Mono", monospace';
      ctx.fillText('NTT', 0, torsoTop + 18);
    } else {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, torsoTop + 18, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1D4ED8';
      ctx.font = '800 7px "JetBrains Mono", monospace';
      ctx.fillText('SCM', 0, torsoTop + 18.5);
    }
  }

  // Head + Dark Cyber Visor
  const headBob = moving ? Math.abs(Math.sin(walkCycle)) * -1.8 : Math.sin(time * 2.5 + enemy.phase) * 0.8;
  const headY = torsoTop - headRadius + 2 + headBob;
  ctx.save();
  ctx.translate(facing * 1.5, headY);

  // Head base + tactical dark cap/hair
  ctx.fillStyle = enemy.hitFlash > 0 ? '#FFFFFF' : '#E2B49A';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, -2, headRadius + 0.5, Math.PI * 0.92, Math.PI * 2.08);
  ctx.closePath();
  ctx.fill();

  // Dark Tactical Visor across eyes
  const visorX = facing > 0 ? -4 : -13;
  ctx.fillStyle = '#020617';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.4;
  roundRect(ctx, visorX, -4, 17, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Subtle glowing optic slit inside dark visor
  const opticColor = telegraphing ? '#EF4444' : isNtt ? '#38BDF8' : '#FACC15';
  ctx.fillStyle = opticColor;
  ctx.fillRect(visorX + (facing > 0 ? 5 : 2), -1.5, 10, 3);

  ctx.restore();

  // Front Arm (white polo sleeve) + Held Weapon (Sword or Keyboard)
  const npcWeapon: WeaponId = enemy.weaponKind === 'keyboard' ? 'stock_keyboard' : 'mechanical_blade';
  drawArmWithWeapon(
    ctx,
    facing * (torsoW * 0.44),
    torsoTop + 5,
    armAngle,
    22,
    '#FFFFFF',
    '#D6A384',
    facing,
    npcWeapon,
    swingActive ? swingRem : 0
  );

  // Sweeping Melee Slash Arc when swinging
  if (swingActive) {
    const arcProg = 1 - Math.min(1, swingRem / 0.2);
    const arcColor = isNtt ? '#38BDF8' : '#FACC15';
    ctx.save();
    ctx.translate(facing * 12, torsoTop + torsoH * 0.45);
    ctx.scale(facing, 1);
    ctx.strokeStyle = arcColor;
    ctx.shadowColor = arcColor;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 4.5 - arcProg * 2;
    ctx.globalAlpha = Math.max(0.2, 1 - arcProg * 0.7);
    ctx.beginPath();
    ctx.arc(0, 0, 40, -1.0 + arcProg * 0.4, 0.9 + arcProg * 0.3);
    ctx.stroke();
    ctx.restore();
  }

  // Telegraph flash glint on weapon/visor before rapid shot
  if (telegraphing && !isSwinging) {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(facing * 24, torsoTop + 12, 4.5 + Math.sin(time * 30) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Elite Loot Marker & Health Bar above head
  const overheadY = torsoTop - headRadius * 2 - 6;
  if (enemy.dropItem) {
    ctx.fillStyle = '#FACC15';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('★ ELITE', 0, overheadY - 6);
  }

  if (enemy.hp < enemy.maxHp) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-17, overheadY, 34, 5);
    ctx.fillStyle = isNtt ? '#0EA5E9' : '#F59E0B';
    ctx.fillRect(-17, overheadY, 34 * Math.max(0, enemy.hp / enemy.maxHp), 5);
  }

  ctx.restore();
}

export function drawProjectile(ctx: CanvasRenderingContext2D, proj: Projectile): void {
  if (!proj.active) return;
  ctx.save();
  ctx.translate(proj.x + proj.w / 2, proj.y + proj.h / 2);
  const sc = proj.scale ?? 1;
  ctx.scale(sc, sc);
  ctx.rotate(proj.rotation);

  if (proj.style === 'nova_wave') {
    ctx.shadowColor = '#10B981';
    ctx.shadowBlur = 16;
    const dir = proj.vx >= 0 ? 1 : -1;
    ctx.scale(dir, 1);
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-6, 0, 20, -1.0, 1.0);
    ctx.stroke();
    ctx.strokeStyle = '#ECFDF5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-4, 0, 16, -0.8, 0.8);
    ctx.stroke();
  } else if (proj.style === 'holy_cross') {
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
    ctx.fillRect(-4, -36, 8, 30);

    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -4, -18, 8, 36, 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -12, -10, 24, 7, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(-1.5, -15, 3, 30);
    ctx.fillRect(-9, -8, 18, 3);
  } else if (proj.style === 'coffee') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.8;
    roundRect(ctx, -8, -8, 16, 16, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-6, -6, 12, 4);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(9, 0, 4, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else if (proj.style === 'semicolon') {
    ctx.fillStyle = '#38BDF8';
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 8;
    ctx.font = '800 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(';', 0, 0);
  } else if (proj.style === 'bracket') {
    ctx.fillStyle = '#10B981';
    ctx.shadowColor = '#10B981';
    ctx.shadowBlur = 10;
    ctx.font = '800 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('{}', 0, 0);
  } else if (proj.style === 'turret_bolt') {
    ctx.fillStyle = '#EF4444';
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 10;
    roundRect(ctx, -10, -4, 20, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#FEF2F2';
    ctx.fillRect(-6, -1.5, 12, 3);
  } else if (proj.style === 'npc_ntt_shot' || proj.style === 'npc_scm_shot') {
    const isNtt = proj.style === 'npc_ntt_shot';
    const boltColor = isNtt ? '#38BDF8' : '#FACC15';
    ctx.fillStyle = boltColor;
    ctx.shadowColor = boltColor;
    ctx.shadowBlur = 10;
    roundRect(ctx, -11, -3.5, 22, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-6, -1.5, 12, 3);
  } else if (proj.style === 'error_404') {
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#FECACA';
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 1.5;
    roundRect(ctx, -15, -9, 30, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.font = '800 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('404', 0, 1);
  } else if (proj.style === 'boss_bullet') {
    const angle = Math.atan2(proj.vy, proj.vx);
    ctx.rotate(-proj.rotation + angle);
    ctx.fillStyle = '#EF4444';
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 12;
    roundRect(ctx, -11, -5, 22, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    roundRect(ctx, -4, -3, 13, 6, 3);
    ctx.fill();
  } else if (proj.style === 'banana') {
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(0, -13, 11, -3);
    ctx.quadraticCurveTo(2, -3, -10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Banana highlight + brown tips
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.quadraticCurveTo(1, -10, 7, -5);
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-11, -5, 3, 3);
    ctx.fillRect(9, -4, 3, 3);
  } else if (proj.style === 'keycap') {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#EC4899';
    ctx.shadowColor = '#EC4899';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2;
    roundRect(ctx, -14, -11, 28, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, -10, -8, 20, 14, 2);
    ctx.fill();
    ctx.fillStyle = '#FBCFE8';
    ctx.font = '800 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(proj.label || 'ESC', 0, -1);
  } else if (proj.style === 'paper_jam') {
    ctx.shadowColor = '#D946EF';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#D946EF';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -11, -8, 22, 16, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-7, -3, 14, 2.5);
    ctx.fillStyle = '#D946EF';
    ctx.fillRect(-7, 2, 10, 2);
  } else if (proj.style === 'shockwave') {
    const dir = proj.vx >= 0 ? 1 : -1;
    ctx.scale(dir, 1);
    ctx.shadowColor = '#22D3EE';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.moveTo(-12, 9);
    ctx.quadraticCurveTo(6, -12, 14, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ECFEFF';
    ctx.beginPath();
    ctx.moveTo(-6, 9);
    ctx.quadraticCurveTo(4, -5, 9, 9);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#F97316';
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF2F2';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 1);
  }

  ctx.restore();
}

export function drawChest(ctx: CanvasRenderingContext2D, chest: Chest, time: number): void {
  ctx.save();
  ctx.translate(chest.x, chest.y);

  if (!chest.opened) {
    const glow = 0.2 + Math.sin(time * 4) * 0.08;
    ctx.fillStyle = `rgba(250, 204, 21, ${glow})`;
    ctx.beginPath();
    ctx.arc(0, -18, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Chest base
  ctx.fillStyle = chest.opened ? '#334155' : '#78350F';
  ctx.strokeStyle = chest.opened ? '#64748B' : '#FACC15';
  ctx.lineWidth = 2;
  roundRect(ctx, -20, -24, 40, 24, 4);
  ctx.fill();
  ctx.stroke();

  // Lid
  ctx.fillStyle = chest.opened ? '#1E293B' : '#92400E';
  roundRect(ctx, -22, chest.opened ? -34 : -32, 44, 11, 4);
  ctx.fill();
  ctx.stroke();

  // Latch
  if (!chest.opened) {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-4, -24, 8, 8);
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FEF08A';
    ctx.fillText('CHEST', 0, -40);
  }

  ctx.restore();
}

export function drawLootDrop(ctx: CanvasRenderingContext2D, drop: LootDrop, time: number): void {
  if (drop.collected) return;
  const bob = Math.sin(time * 5) * 4;
  ctx.save();
  ctx.translate(drop.x, drop.y + bob);

  const isWeapon = drop.loot.type === 'weapon';
  const color = isWeapon ? '#38BDF8' : '#FACC15';
  const label = drop.loot.type === 'weapon' ? WEAPONS[drop.loot.id].name : ARMORS[drop.loot.id].name;

  ctx.fillStyle = isWeapon ? 'rgba(56, 189, 248, 0.25)' : 'rgba(250, 204, 21, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  roundRect(ctx, -14, -14, 28, 28, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = '800 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isWeapon ? '⚔' : '🛡', 0, 1);

  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.fillText(label, 0, -24);
  ctx.restore();
}

export function drawPickup(ctx: CanvasRenderingContext2D, pickup: Pickup, time: number): void {
  if (pickup.collected) return;
  const bob = Math.sin(time * 4 + pickup.bobPhase) * 4;
  ctx.save();
  ctx.translate(pickup.x, pickup.y + bob);

  if (pickup.kind === 'double_jump' || pickup.kind === 'air_dash') {
    const isDash = pickup.kind === 'air_dash';
    const accent = isDash ? '#EC4899' : '#38BDF8';
    const pulse = 24 + Math.sin(time * 5) * 4;
    ctx.fillStyle = isDash ? 'rgba(236, 72, 153, 0.25)' : 'rgba(56, 189, 248, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    roundRect(ctx, -18, -18, 36, 36, 9);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (isDash) {
      ctx.moveTo(-10, -7);
      ctx.lineTo(-1, 0);
      ctx.lineTo(-10, 7);
      ctx.moveTo(1, -7);
      ctx.lineTo(10, 0);
      ctx.lineTo(1, 7);
    } else {
      ctx.moveTo(-8, 8);
      ctx.lineTo(0, 1);
      ctx.lineTo(8, 8);
      ctx.moveTo(-8, -1);
      ctx.lineTo(0, -8);
      ctx.lineTo(8, -1);
    }
    ctx.stroke();

    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillStyle = isDash ? '#FBCFE8' : '#BAE6FD';
    ctx.textAlign = 'center';
    ctx.fillText(isDash ? 'AIR DASH' : '2x JUMP', 0, -26);

    ctx.restore();
    return;
  }

  ctx.fillStyle = pickup.kind === 'coffee' ? 'rgba(245, 158, 11, 0.22)' : 'rgba(16, 185, 129, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();

  if (pickup.kind === 'coffee') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.8;
    roundRect(ctx, -9, -7, 18, 16, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-6, -5, 12, 4);
    ctx.strokeStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(10, 0, 4, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#10B981';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.8;
    roundRect(ctx, -9, -9, 18, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#052E16';
    ctx.font = '800 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', 0, 1);
  }

  ctx.restore();
}

export function drawSaveTerminal(
  ctx: CanvasRenderingContext2D,
  term: SaveTerminal,
  discovered: boolean,
  isActive: boolean,
  isNear: boolean,
  time: number
): void {
  ctx.save();
  const x = term.x;
  const y = term.y;

  ctx.fillStyle = '#334155';
  ctx.fillRect(x - 6, y - 48, 12, 48);
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = isActive ? '#34D399' : discovered ? '#10B981' : '#64748B';
  ctx.lineWidth = 2.5;
  roundRect(ctx, x - 26, y - 86, 52, 40, 6);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = isActive ? '#34D399' : discovered ? '#10B981' : '#94A3B8';
  ctx.fillText(isActive ? 'ACTIVE' : discovered ? 'SAVED' : 'GIT', x, y - 62);

  if (discovered) {
    ctx.fillStyle = `rgba(16, 185, 129, ${0.22 + Math.sin(time * 5) * 0.1})`;
    ctx.beginPath();
    ctx.arc(x, y - 66, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isNear) {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x - 52, y - 118, 104, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillText('[E] SAVE & WARP', x, y - 103);
  }
  ctx.restore();
}

export function drawPlatform(ctx: CanvasRenderingContext2D, plat: Platform, time: number): void {
  if ((plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') && !plat.active) {
    return;
  }

  const textures = getWorldTextures(ctx);
  ctx.save();
  if (plat.kind === 'floor') {
    ctx.fillStyle = textures.steelPattern ?? '#1E293B';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

    // Subtle dark recessed lower shadow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.36)';
    ctx.fillRect(plat.x, plat.y + 12, plat.w, Math.max(0, plat.h - 12));

    // Brushed steel catwalk top cap & edge highlight
    ctx.fillStyle = '#334155';
    ctx.fillRect(plat.x, plat.y, plat.w, 10);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(plat.x, plat.y, plat.w, 2);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(plat.x, plat.y + 10, plat.w, 2);

    // Steel plate seam lines & micro rivets
    for (let tx = plat.x + 24; tx < plat.x + plat.w - 8; tx += 64) {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(tx, plat.y + 10, 2, Math.min(22, plat.h - 12));
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(tx - 10, plat.y + 4, 2, 2);
      ctx.fillRect(tx + 10, plat.y + 4, 2, 2);
    }
  } else if (plat.kind === 'desk') {
    // Steel support frame & under-desk cable tray
    ctx.fillStyle = '#334155';
    ctx.fillRect(plat.x + 12, plat.y + plat.h, 6, 38);
    ctx.fillRect(plat.x + plat.w - 18, plat.y + plat.h, 6, 38);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(plat.x + 18, plat.y + plat.h, plat.w - 36, 5);

    // Walnut cyber-desk slab
    ctx.fillStyle = '#6D3410';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#9A4B1B';
    ctx.fillRect(plat.x + 4, plat.y + 3, plat.w - 8, 4);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(plat.x + 14, plat.y + plat.h - 4, 24, 2);
  } else if (plat.kind === 'cubicle') {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 3);
    ctx.fill();
    ctx.stroke();

    // Fabric panel ribs
    ctx.fillStyle = '#334155';
    for (let cx = plat.x + 12; cx < plat.x + plat.w - 12; cx += 18) {
      ctx.fillRect(cx, plat.y + 8, 8, Math.max(2, plat.h - 11));
    }

    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(plat.x + 4, plat.y + 2, plat.w - 8, 3);
  } else if (plat.kind === 'server') {
    ctx.fillStyle = textures.serverPattern ?? '#0F172A';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

    // Top steel bulkhead cap
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(plat.x, plat.y, plat.w, 10);
    ctx.fillStyle = '#475569';
    ctx.fillRect(plat.x, plat.y, plat.w, 2);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);

    for (let lx = plat.x + 14; lx < plat.x + plat.w - 14; lx += 34) {
      for (let ly = plat.y + 24; ly < plat.y + plat.h - 14; ly += 32) {
        const blink = Math.sin(time * 4 + lx * 0.1 + ly) > 0.1;
        ctx.fillStyle = blink ? '#10B981' : '#064E3B';
        ctx.fillRect(lx, ly, 6, 3);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(lx + 10, ly, 4, 3);
      }
    }
  } else if (plat.kind === 'moving') {
    // Under-platform hover thrusters
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.fillRect(plat.x + 18, plat.y + plat.h, 16, 8);
    ctx.fillRect(plat.x + plat.w - 34, plat.y + plat.h, 16, 8);

    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(plat.x + 14, plat.y + 6, plat.w - 28, 3);
  } else if (plat.kind === 'bounce') {
    const bounceLift = (plat.bounceAnimTimer ?? 0) > 0 ? Math.sin((plat.bounceAnimTimer ?? 0) * 28) * 5 : 0;
    // Steel baseplate
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(plat.x + 6, plat.y + plat.h - 6, plat.w - 12, 6);

    // Coiled glowing spring ribs
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let sx = plat.x + 18; sx <= plat.x + plat.w - 18; sx += 18) {
      ctx.moveTo(sx, plat.y + plat.h - 6);
      ctx.lineTo(sx + 6, plat.y + 8 - bounceLift);
    }
    ctx.stroke();

    // Glowing emerald top launch pad
    ctx.fillStyle = '#065F46';
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2;
    roundRect(ctx, plat.x, plat.y - bounceLift, plat.w, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '800 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▲ SPRING ▲', plat.x + plat.w / 2, plat.y + 8 - bounceLift);
  } else if (plat.kind === 'oneway') {
    ctx.fillStyle = textures.steelPattern ?? '#1E293B';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(plat.x, plat.y, plat.w, 4);
    // Catwalk underside truss notches
    ctx.fillStyle = '#0F172A';
    for (let gx = plat.x + 10; gx < plat.x + plat.w - 10; gx += 22) {
      ctx.fillRect(gx, plat.y + 8, 10, Math.max(2, plat.h - 10));
    }
  } else if (plat.kind === 'gate' || plat.kind === 'miniboss_gate') {
    ctx.fillStyle = plat.kind === 'miniboss_gate' ? '#831843' : '#991B1B';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    ctx.strokeStyle = plat.kind === 'miniboss_gate' ? '#EC4899' : '#EF4444';
    ctx.lineWidth = 2;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
    for (let gy = plat.y + 18; gy < plat.y + plat.h - 12; gy += 28) {
      ctx.fillStyle = Math.sin(time * 8 + gy) > 0 ? '#FBCFE8' : '#7F1D1D';
      ctx.fillRect(plat.x + 6, gy, plat.w - 12, 6);
    }
  } else if (plat.kind === 'cracked_firewall') {
    ctx.fillStyle = '#451A03';
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);

    ctx.strokeStyle = Math.sin(time * 6) > 0 ? '#FACC15' : '#FB923C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(plat.x + 6, plat.y + 18);
    ctx.lineTo(plat.x + plat.w - 6, plat.y + 65);
    ctx.lineTo(plat.x + 8, plat.y + 115);
    ctx.lineTo(plat.x + plat.w - 8, plat.y + 170);
    ctx.stroke();

    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FDE68A';
    ctx.fillText('AIR DASH', plat.x + plat.w / 2, plat.y - 10);
  }
  ctx.restore();
}

export function drawHazard(ctx: CanvasRenderingContext2D, hazard: Hazard, time: number): void {
  ctx.save();
  if (hazard.kind === 'spill') {
    const wave = Math.sin(time * 5) * 2;
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(hazard.x, hazard.y + wave * 0.4, hazard.w, hazard.h + 16);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(hazard.x, hazard.y + wave * 0.4, hazard.w, 5);
  }
  ctx.restore();
}

export function drawOfficeProp(ctx: CanvasRenderingContext2D, prop: OfficeProp, time: number): void {
  ctx.save();
  if (prop.kind === 'monitor') {
    // Soft ambient monitor glow
    ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
    ctx.beginPath();
    ctx.arc(prop.x, prop.y - 26, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(prop.x - 4, prop.y - 10, 8, 10);
    ctx.fillRect(prop.x - 12, prop.y - 3, 24, 3);
    ctx.fillStyle = '#0B1120';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    roundRect(ctx, prop.x - 24, prop.y - 40, 48, 30, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#10B981';
    ctx.fillRect(prop.x - 18, prop.y - 34, 22, 3);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(prop.x - 18, prop.y - 27, 30, 3);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(prop.x - 12, prop.y - 20, 18, 3);
  } else if (prop.kind === 'dual_monitor') {
    // Dual developer workstation monitors + desk tower
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.beginPath();
    ctx.ellipse(prop.x, prop.y - 24, 52, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stands
    ctx.fillStyle = '#334155';
    ctx.fillRect(prop.x - 24, prop.y - 10, 6, 10);
    ctx.fillRect(prop.x + 18, prop.y - 10, 6, 10);
    ctx.fillRect(prop.x - 32, prop.y - 3, 64, 3);

    // Left screen
    ctx.fillStyle = '#090F1E';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    roundRect(ctx, prop.x - 42, prop.y - 40, 38, 28, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(prop.x - 37, prop.y - 34, 20, 3);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(prop.x - 37, prop.y - 27, 26, 3);
    ctx.fillStyle = '#818CF8';
    ctx.fillRect(prop.x - 37, prop.y - 20, 14, 3);

    // Right screen
    ctx.fillStyle = '#090F1E';
    roundRect(ctx, prop.x + 4, prop.y - 40, 38, 28, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(prop.x + 9, prop.y - 34, 18, 3);
    ctx.fillStyle = '#34D399';
    ctx.fillRect(prop.x + 9, prop.y - 27, 26, 3);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(prop.x + 9, prop.y - 20, 15, 3);

    // Mechanical keyboard silhouette on surface
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(prop.x - 16, prop.y - 5, 32, 4);
  } else if (prop.kind === 'rack') {
    ctx.fillStyle = '#090E1C';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.fillRect(prop.x, prop.y - 134, 56, 134);
    ctx.strokeRect(prop.x, prop.y - 134, 56, 134);

    // Top conduit bundle pipe
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(prop.x + 18, prop.y - 154, 20, 20);

    for (let y = prop.y - 120; y < prop.y - 15; y += 22) {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(prop.x + 6, y, 44, 15);
      const on = Math.sin(time * 5 + prop.x + y) > 0;
      ctx.fillStyle = on ? '#10B981' : '#064E3B';
      ctx.fillRect(prop.x + 10, y + 5, 5, 4);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(prop.x + 19, y + 5, 5, 4);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(prop.x + 40, y + 5, 4, 4);
    }
  } else if (prop.kind === 'whiteboard') {
    // Wall shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(prop.x + 4, prop.y - 101, 132, 74);

    ctx.fillStyle = '#172033';
    ctx.fillRect(prop.x, prop.y - 105, 132, 74);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 3;
    ctx.strokeRect(prop.x, prop.y - 105, 132, 74);

    // Marker tray
    ctx.fillStyle = '#475569';
    ctx.fillRect(prop.x + 12, prop.y - 31, 108, 4);

    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(prop.label || 'TODO', prop.x + 10, prop.y - 80);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(prop.x + 10, prop.y - 66, 72, 3);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(prop.x + 10, prop.y - 56, 52, 3);
    // Sticky notes
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(prop.x + 96, prop.y - 68, 12, 12);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(prop.x + 111, prop.y - 66, 11, 11);
  } else if (prop.kind === 'plant') {
    // Ceramic pot
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.5;
    roundRect(ctx, prop.x - 11, prop.y - 22, 22, 22, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#92400E';
    ctx.fillRect(prop.x - 13, prop.y - 24, 26, 5);

    // Layered leaves
    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.arc(prop.x - 8, prop.y - 32, 11, 0, Math.PI * 2);
    ctx.arc(prop.x + 8, prop.y - 32, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(prop.x, prop.y - 40, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'printer') {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    roundRect(ctx, prop.x, prop.y - 46, 56, 46, 4);
    ctx.fill();
    ctx.stroke();
    // Paper tray
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(prop.x + 8, prop.y - 52, 26, 6);
    ctx.fillRect(prop.x + 10, prop.y - 24, 28, 8);
    // Jammed red LED
    ctx.fillStyle = Math.sin(time * 8) > 0 ? '#EF4444' : '#7F1D1D';
    ctx.fillRect(prop.x + 40, prop.y - 38, 8, 5);
  } else if (prop.kind === 'water_cooler') {
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    roundRect(ctx, prop.x - 13, prop.y - 46, 26, 46, 3);
    ctx.fill();
    ctx.stroke();
    // Blue water jug
    ctx.fillStyle = '#0EA5E9';
    roundRect(ctx, prop.x - 11, prop.y - 72, 22, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.5)';
    ctx.fillRect(prop.x - 6, prop.y - 67, 4, 16);
    // Tap spouts
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(prop.x - 6, prop.y - 34, 4, 5);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(prop.x + 2, prop.y - 34, 4, 5);
  } else if (prop.kind === 'coffee_bar') {
    // Espresso counter + warm lamp glow
    ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
    ctx.beginPath();
    ctx.arc(prop.x + 36, prop.y - 45, 50, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#451A03';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    roundRect(ctx, prop.x, prop.y - 38, 72, 38, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    ctx.fillRect(prop.x - 3, prop.y - 42, 78, 6);

    // Espresso machine
    ctx.fillStyle = '#334155';
    roundRect(ctx, prop.x + 10, prop.y - 68, 30, 26, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(prop.x + 15, prop.y - 62, 20, 4);
    // Mugs
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(prop.x + 50, prop.y - 50, 8, 8);
    ctx.fillRect(prop.x + 60, prop.y - 50, 8, 8);
  } else if (prop.kind === 'hvac_unit') {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    roundRect(ctx, prop.x, prop.y - 62, 74, 62, 4);
    ctx.fill();
    ctx.stroke();

    // Spinning exhaust fan
    const cx = prop.x + 28;
    const cy = prop.y - 31;
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 4.5);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(-16, -3, 32, 6);
    ctx.fillRect(-3, -16, 6, 32);
    ctx.restore();

    // Status vents
    ctx.fillStyle = '#334155';
    for (let vy = prop.y - 50; vy < prop.y - 12; vy += 9) {
      ctx.fillRect(prop.x + 52, vy, 14, 4);
    }
  } else if (prop.kind === 'cable_spool') {
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(prop.x, prop.y - 20, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.arc(prop.x, prop.y - 20, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(prop.x, prop.y - 20, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'containment_pod') {
    // Glowing QA glass bio-chamber
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(prop.x - 24, prop.y - 16, 48, 16);
    ctx.fillRect(prop.x - 24, prop.y - 118, 48, 14);

    ctx.fillStyle = 'rgba(236, 72, 153, 0.14)';
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 2;
    ctx.fillRect(prop.x - 20, prop.y - 104, 40, 88);
    ctx.strokeRect(prop.x - 20, prop.y - 104, 40, 88);

    // Floating bug silhouette inside pod
    const bob = Math.sin(time * 3 + prop.x * 0.02) * 6;
    ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
    roundRect(ctx, prop.x - 10, prop.y - 70 + bob, 20, 18, 6);
    ctx.fill();
  } else if (prop.kind === 'neon_sign') {
    const label = prop.label || 'POLO';
    const isBoss = label.includes('ISAAC');
    const accent = isBoss ? '#EF4444' : '#10B981';

    ctx.font = '800 16px "Outfit", sans-serif';
    const textW = Math.max(110, ctx.measureText(label).width + 24);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    roundRect(ctx, prop.x - 12, prop.y - 164, textW, 30, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 10;
    ctx.fillText(label, prop.x, prop.y - 143);
  }
  ctx.restore();
}

export function drawZoneArchitecture(
  ctx: CanvasRenderingContext2D,
  zones: MetroidZone[],
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  time: number
): void {
  const textures = getWorldTextures(ctx);

  for (const z of zones) {
    if (z.x + z.w < camX - 60 || z.x > camX + viewW + 60) continue;
    if (z.y + z.h < camY - 60 || z.y > camY + viewH + 60) continue;

    ctx.save();

    if (z.id === 'rooftop') {
      // Open-air skybridge parapet wall + steel trusses so night skyline shines openly
      const parapetY = z.y + z.h - 110;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.fillRect(z.x, parapetY, z.w, 110);
      if (textures.brickPattern) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = textures.brickPattern;
        ctx.fillRect(z.x, parapetY, z.w, 110);
        ctx.restore();
      }
      ctx.fillStyle = '#334155';
      ctx.fillRect(z.x, parapetY, z.w, 6);
      for (let rx = z.x + 80; rx < z.x + z.w - 40; rx += 220) {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(rx, z.y + 40, 12, z.h - 40);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
        ctx.beginPath();
        ctx.moveTo(rx + 6, z.y + 50);
        ctx.lineTo(rx - 54, z.y + 240);
        ctx.lineTo(rx + 66, z.y + 240);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    // 1. Interior Wall Texture Layer (Brick for Lobby/West Wing, Server Paneling for Vault/QA/Core)
    const isBrickZone = z.id === 'lobby' || z.id === 'west_wing';
    const wallPattern = isBrickZone ? textures.brickPattern : textures.serverPattern;

    if (wallPattern) {
      ctx.save();
      ctx.globalAlpha = isBrickZone ? 0.56 : 0.62;
      ctx.fillStyle = wallPattern;
      ctx.fillRect(z.x, z.y, z.w, z.h);
      ctx.restore();
    } else {
      ctx.fillStyle = isBrickZone ? 'rgba(15, 23, 42, 0.55)' : 'rgba(9, 14, 28, 0.65)';
      ctx.fillRect(z.x, z.y, z.w, z.h);
    }

    // Zone floor wainscoting & ceiling beam trim
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(z.x, z.y + z.h - 68, z.w, 68);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(z.x, z.y + z.h - 70, z.w, 4);
    ctx.fillRect(z.x, z.y, z.w, 26);

    // 2. Tall Mullioned Office Windows revealing the Parallax Night Skyline
    if (z.id === 'lobby' || z.id === 'west_wing' || z.id === 'qa_lab') {
      const winW = 240;
      const winH = 220;
      const winY = z.y + 115;
      for (let wx = z.x + 150; wx < z.x + z.w - 280; wx += 480) {
        if (wx + winW < camX - 40 || wx > camX + viewW + 40) continue;

        ctx.save();
        ctx.beginPath();
        ctx.rect(wx, winY, winW, winH);
        ctx.clip();

        // Dark night sky inside window
        ctx.fillStyle = '#060B18';
        ctx.fillRect(wx, winY, winW, winH);

        if (textures.skylineImg) {
          const tileW = 640;
          const parallaxShift = ((camX * 0.12) % tileW + tileW) % tileW;
          const startDrawX = wx - (wx % tileW) - parallaxShift;
          for (let dx = startDrawX - tileW; dx < wx + winW + tileW; dx += tileW) {
            ctx.drawImage(textures.skylineImg, dx, winY - 25, tileW, 290);
          }
        }

        // Diagonal subtle glass reflection sheen
        ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.beginPath();
        ctx.moveTo(wx + 20, winY);
        ctx.lineTo(wx + 85, winY);
        ctx.lineTo(wx + 25, winY + winH);
        ctx.lineTo(wx - 20, winY + winH);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Mullion frame & crossbars
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.strokeRect(wx, winY, winW, winH);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(wx + winW / 2 - 2, winY, 4, winH);
        ctx.fillRect(wx, winY + winH * 0.55, winW, 4);
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx - 6, winY + winH, winW + 12, 8);
      }
    }

    // 3. Structural Vertical Steel Columns + Hanging Overhead Cable Bundles + Pendant Lamps
    for (let colX = z.x + 90; colX < z.x + z.w - 90; colX += 420) {
      if (colX < camX - 280 || colX > camX + viewW + 280) continue;

      // Vertical I-Beam pillar
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(colX, z.y + 26, 20, z.h - 26);
      ctx.fillStyle = 'rgba(51, 65, 85, 0.55)';
      ctx.fillRect(colX + 6, z.y + 26, 8, z.h - 26);

      // Overhead catenary cable bundle spanning toward next pillar
      const nextX = Math.min(z.x + z.w - 40, colX + 420);
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(colX + 10, z.y + 34);
      ctx.quadraticCurveTo((colX + nextX) / 2, z.y + 84, nextX, z.y + 34);
      ctx.stroke();

      ctx.strokeStyle = z.id === 'prod_core' ? 'rgba(239, 68, 68, 0.38)' : 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(colX + 10, z.y + 40);
      ctx.quadraticCurveTo((colX + nextX) / 2, z.y + 96, nextX, z.y + 40);
      ctx.stroke();

      // Ceiling pendant lamp + soft light cone midway between pillars
      const lampX = (colX + nextX) / 2;
      const lampY = z.y + 62;
      ctx.fillStyle = '#334155';
      ctx.fillRect(lampX - 1.5, z.y + 24, 3, lampY - (z.y + 24));
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(lampX - 14, lampY + 8);
      ctx.lineTo(lampX + 14, lampY + 8);
      ctx.lineTo(lampX + 6, lampY);
      ctx.lineTo(lampX - 6, lampY);
      ctx.closePath();
      ctx.fill();

      const coneGrad = ctx.createLinearGradient(lampX, lampY + 8, lampX, lampY + 230);
      if (z.id === 'prod_core') {
        coneGrad.addColorStop(0, 'rgba(239, 68, 68, 0.12)');
        coneGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      } else if (z.id === 'basement') {
        coneGrad.addColorStop(0, 'rgba(99, 102, 241, 0.11)');
        coneGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');
      } else {
        coneGrad.addColorStop(0, 'rgba(251, 191, 36, 0.09)');
        coneGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      }
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(lampX - 10, lampY + 8);
      ctx.lineTo(lampX + 10, lampY + 8);
      ctx.lineTo(lampX + 95, lampY + 230);
      ctx.lineTo(lampX - 95, lampY + 230);
      ctx.closePath();
      ctx.fill();

      // Warm/cool bulb dot
      ctx.fillStyle = z.id === 'prod_core' ? '#FCA5A5' : z.id === 'basement' ? '#A5B4FC' : '#FDE68A';
      ctx.fillRect(lampX - 4, lampY + 7, 8, 3);
    }

    // 4. QA Lab top hazard stripe frieze
    if (z.id === 'qa_lab') {
      ctx.fillStyle = 'rgba(236, 72, 153, 0.22)';
      for (let hx = z.x; hx < z.x + z.w; hx += 40) {
        ctx.fillRect(hx, z.y + 26, 20, 6);
      }
    }

    // Subtle animated fiber pulse along lower / core zone floor conduits
    if (
      z.id === 'prod_core' ||
      z.id === 'basement' ||
      z.id === 'cryo_trench' ||
      z.id === 'print_foundry' ||
      z.id === 'quantum_uplink' ||
      z.id === 'cable_chasm'
    ) {
      const pulseX = z.x + ((time * 180) % z.w);
      ctx.fillStyle =
        z.id === 'prod_core'
          ? 'rgba(239, 68, 68, 0.4)'
          : z.id === 'cryo_trench'
            ? 'rgba(6, 182, 212, 0.42)'
            : z.id === 'print_foundry'
              ? 'rgba(217, 70, 239, 0.4)'
              : z.id === 'quantum_uplink'
                ? 'rgba(139, 92, 246, 0.42)'
                : z.id === 'cable_chasm'
                  ? 'rgba(245, 158, 11, 0.38)'
                  : 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(pulseX, z.y + z.h - 70, 56, 3);
    }

    ctx.restore();
  }
}

export function drawParticle(ctx: CanvasRenderingContext2D, pt: Particle): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, pt.alpha * (pt.life / pt.maxLife));
  if (pt.text) {
    ctx.font = `700 ${pt.size}px "JetBrains Mono", monospace`;
    ctx.fillStyle = pt.color;
    ctx.textAlign = 'center';
    ctx.fillText(pt.text, pt.x, pt.y);
  } else {
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.restore();
}

export function drawOfficeBackdrop(
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  time: number,
  zoneId: string
): void {
  const textures = getWorldTextures(ctx);
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  if (zoneId === 'prod_core') {
    grad.addColorStop(0, '#0D0614');
    grad.addColorStop(0.6, '#170B1E');
    grad.addColorStop(1, '#1D1027');
  } else if (zoneId === 'cryo_trench') {
    grad.addColorStop(0, '#03121E');
    grad.addColorStop(0.6, '#072236');
    grad.addColorStop(1, '#0A2C42');
  } else if (zoneId === 'print_foundry') {
    grad.addColorStop(0, '#14061E');
    grad.addColorStop(0.6, '#230C33');
    grad.addColorStop(1, '#2D103D');
  } else if (zoneId === 'quantum_uplink') {
    grad.addColorStop(0, '#0B0820');
    grad.addColorStop(0.6, '#15103A');
    grad.addColorStop(1, '#1D154B');
  } else if (zoneId === 'basement' || zoneId === 'cable_chasm') {
    grad.addColorStop(0, '#050812');
    grad.addColorStop(0.65, '#091024');
    grad.addColorStop(1, '#0F1730');
  } else if (zoneId === 'rooftop' || zoneId === 'qa_lab') {
    grad.addColorStop(0, '#070D20');
    grad.addColorStop(0.6, '#0F1834');
    grad.addColorStop(1, '#171B38');
  } else {
    grad.addColorStop(0, '#060A14');
    grad.addColorStop(0.65, '#0A101E');
    grad.addColorStop(1, '#0F172A');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Parallax night city skyline texture
  if (textures.skylineImg) {
    ctx.save();
    ctx.globalAlpha = zoneId === 'rooftop' ? 0.52 : zoneId === 'basement' ? 0.14 : 0.28;
    const skyW = 1024;
    const skyH = 576;
    const shiftX = -((camX * 0.14) % skyW);
    const shiftY = -((camY * 0.06) % 120) + 40;
    for (let sx = shiftX - skyW; sx < viewW + skyW; sx += skyW) {
      ctx.drawImage(textures.skylineImg, sx, shiftY, skyW, skyH);
    }
    ctx.restore();
  }

  // Subtle architectural grid overlay
  const gridOffset = -((camX * 0.35) % 180);
  const gridOffsetY = -((camY * 0.35) % 180);
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.28)';
  ctx.lineWidth = 1;
  for (let gx = gridOffset; gx < viewW; gx += 180) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, viewH);
    ctx.stroke();
  }
  for (let gy = gridOffsetY; gy < viewH; gy += 180) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(viewW, gy);
    ctx.stroke();
  }

  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(16, 185, 129, 0.1)';
  for (let i = 0; i < 8; i++) {
    const bx = (((i * 230 - camX * 0.22) % (viewW + 120)) + (viewW + 120)) % (viewW + 120) - 60;
    const by = ((i * 103 + time * 16) % 440) + 40;
    ctx.fillText(i % 2 === 0 ? '01' : '{}', bx, by);
  }
}

export interface PetRenderParams {
  id: PetId;
  cx: number;
  cy: number;
  facing: 1 | -1;
  action: PetActionState;
  animTime: number;
  vx?: number;
  vy?: number;
  scale?: number;
}

export function drawPetSprite(ctx: CanvasRenderingContext2D, params: PetRenderParams): void {
  const { id, cx, cy, facing, action, animTime, vx = 0, vy = 0, scale = 1 } = params;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (id === 'kitten') {
    const isMissile = action === 'SPECIAL_MISSILE';
    const isCharge = action === 'SPECIAL_CHARGE';
    const isAttack = action === 'ATTACK';
    const bob = isMissile ? 0 : Math.sin(animTime * 8) * 2.2;

    if (isMissile) {
      const diveAngle = Math.atan2(vy, vx);
      ctx.rotate(diveAngle);
      // Missile flame wake behind kitten
      ctx.save();
      ctx.shadowColor = '#FB923C';
      ctx.shadowBlur = 14;
      ctx.fillStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.lineTo(-34 - Math.sin(animTime * 40) * 5, 0);
      ctx.lineTo(-14, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(-12, -3.5);
      ctx.lineTo(-24, 0);
      ctx.lineTo(-12, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.translate(0, bob);
      ctx.scale(facing, 1);
    }

    if (isCharge) {
      ctx.save();
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = '#FB923C';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, -2, 22 + Math.sin(animTime * 22) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Swishing white & orange tail
    const tailWag = isMissile ? 0 : Math.sin(animTime * 9) * 5;
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.quadraticCurveTo(-20, -4 + tailWag, -18, -12 + tailWag);
    ctx.stroke();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(-18, -12 + tailWag, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Cute white body with orange back spot
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    roundRect(ctx, -13, -3, 24, 16, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.ellipse(-4, 1, 6, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Paws
    const stride = Math.abs(vx) > 20 && !isMissile ? Math.sin(animTime * 16) * 3 : 0;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -10 - stride, 10, 6, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 4 + stride, 10, 6, 5, 2.5);
    ctx.fill();
    ctx.stroke();

    // Ears (one orange, one white with pink inner)
    ctx.fillStyle = '#F97316';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3, -10);
    ctx.lineTo(-7, -21);
    ctx.lineTo(3, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(6, -13);
    ctx.lineTo(13, -21);
    ctx.lineTo(14, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDA4AF';
    ctx.beginPath();
    ctx.moveTo(8, -13);
    ctx.lineTo(12, -18);
    ctx.lineTo(12.5, -11);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(6, -6, 11.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Orange forehead & eye patch
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.ellipse(2, -10, 5.5, 4.5, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Eyes & pink nose
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.arc(4, -7, 1.8, 0, Math.PI * 2);
    ctx.arc(11.5, -7, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(3.4, -8, 1, 1);
    ctx.fillRect(10.9, -8, 1, 1);

    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(8.5, -4, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Whiskers
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(14, -5);
    ctx.lineTo(20, -6);
    ctx.moveTo(14, -3);
    ctx.lineTo(20, -2);
    ctx.stroke();

    // Claw scratch arc during ATTACK
    if (isAttack) {
      ctx.strokeStyle = '#FDBA74';
      ctx.shadowColor = '#FB923C';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.4;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(15, i * 4, 11, -0.7, 0.7);
        ctx.stroke();
      }
    }
  } else if (id === 'monkey') {
    const isAttack = action === 'ATTACK';
    const isBarrage = action === 'SPECIAL_BARRAGE';
    const bob = Math.sin(animTime * 7.5) * 2.4;
    ctx.translate(0, bob);
    ctx.scale(facing, 1);

    // Curled agile tail
    const tailCurl = Math.sin(animTime * 8) * 4;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, 6);
    ctx.bezierCurveTo(-22, 4, -23, -12 + tailCurl, -14, -14 + tailCurl);
    ctx.stroke();

    // Round ears
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-7, -10, 5.2, 0, Math.PI * 2);
    ctx.arc(12, -10, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(-7, -10, 2.8, 0, Math.PI * 2);
    ctx.arc(12, -10, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    roundRect(ctx, -11, -2, 22, 18, 7);
    ctx.fill();
    ctx.stroke();

    // Tan belly patch
    ctx.fillStyle = '#FCD34D';
    ctx.beginPath();
    ctx.ellipse(2, 6, 6.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Feet
    const stride = Math.abs(vx) > 20 ? Math.sin(animTime * 15) * 3 : 0;
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -9 - stride, 13, 7, 5, 2);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 3 + stride, 13, 7, 5, 2);
    ctx.fill();
    ctx.stroke();

    // Head + tan muzzle mask
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#090D16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2.5, -10, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.ellipse(4.5, -7, 7.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, -11.5, 3.2, 0, Math.PI * 2);
    ctx.arc(7, -11.5, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Expressive eyes + grin
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.arc(2.2, -11.5, 1.5, 0, Math.PI * 2);
    ctx.arc(7.2, -11.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(5, -6.5, 3.2, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Punching arm / Banana barrage pose
    if (isAttack) {
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 1.8;
      roundRect(ctx, 7, -1, 13, 6, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(21, 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#FACC15';
      ctx.shadowColor = '#FACC15';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(22, 2, 9, -0.9, 0.9);
      ctx.stroke();
    } else if (isBarrage) {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.quadraticCurveTo(19, -12, 24, -2);
      ctx.quadraticCurveTo(17, -2, 10, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // AI Holographic Floating Drone with Glowing Visor
    const isAttack = action === 'ATTACK';
    const isSummon = action === 'SPECIAL_SUMMON';
    const hover = Math.sin(animTime * 5.2) * 3.5;
    ctx.translate(0, hover);

    // Holographic projection aura ring beneath drone
    ctx.save();
    ctx.strokeStyle = isSummon ? 'rgba(16, 185, 129, 0.78)' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = isSummon ? 2.5 : 1.5;
    ctx.shadowColor = isSummon ? '#10B981' : '#38BDF8';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(0, 16, 14 + Math.sin(animTime * 10) * 1.5, 4.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.scale(facing, 1);

    // Floating side thruster fins
    const wingBob = Math.sin(animTime * 8) * 1.5;
    ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -20, -6 + wingBob, 6, 13, 3);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 14, -6 - wingBob, 6, 13, 3);
    ctx.fill();
    ctx.stroke();

    // Hexagonal holographic chassis
    ctx.save();
    ctx.shadowColor = isSummon ? '#34D399' : '#38BDF8';
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = isSummon ? '#34D399' : '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, -13);
    ctx.lineTo(10, -13);
    ctx.lineTo(15, -3);
    ctx.lineTo(12, 10);
    ctx.lineTo(-12, 10);
    ctx.lineTo(-15, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Subtle holographic inner sheen + antenna
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(0, -20);
    ctx.stroke();
    ctx.fillStyle = isSummon ? '#FACC15' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -21, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Dark recessed visor glass
    ctx.fillStyle = '#020617';
    roundRect(ctx, -10, -8, 22, 11, 4);
    ctx.fill();

    // Glowing optic visor readout
    ctx.save();
    const visorColor = isSummon ? '#FACC15' : isAttack ? '#F43F5E' : '#38BDF8';
    ctx.fillStyle = visorColor;
    ctx.strokeStyle = visorColor;
    ctx.shadowColor = visorColor;
    ctx.shadowBlur = 10;
    if (isAttack) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(0, -2.5);
      ctx.lineTo(-4, 0);
      ctx.moveTo(8, -5);
      ctx.lineTo(4, -2.5);
      ctx.lineTo(8, 0);
      ctx.stroke();
    } else if (isSummon) {
      ctx.fillRect(-6, -4, 15, 3);
    } else {
      ctx.beginPath();
      ctx.arc(-1, -2.5, 2.3, 0, Math.PI * 2);
      ctx.arc(7, -2.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (isAttack) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(16, -2, 10, -0.8, 0.8);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawPet(ctx: CanvasRenderingContext2D, pet: PetState, time: number): void {
  drawPetSprite(ctx, {
    id: pet.id,
    cx: pet.x + pet.w / 2,
    cy: pet.y + pet.h / 2,
    facing: pet.facing,
    action: pet.action,
    animTime: pet.animTime || time,
    vx: pet.vx,
    vy: pet.vy,
  });
}

export function drawHotfixMinion(ctx: CanvasRenderingContext2D, hf: HotfixMinion, time: number): void {
  if (!hf.alive) return;
  const cx = hf.x + hf.w / 2;
  const cy = hf.y + hf.h / 2 + Math.sin(time * 9 + hf.id) * 2;
  const alpha = hf.life < 1.2 ? Math.max(0.3, hf.life / 1.2) : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);

  // Compact low-HP bar pips right above the patch unit
  const pipW = 7;
  const gap = 2;
  const totalW = hf.maxHp * pipW + (hf.maxHp - 1) * gap;
  for (let i = 0; i < hf.maxHp; i++) {
    const px = -totalW / 2 + i * (pipW + gap);
    ctx.fillStyle = i < hf.hp ? '#34D399' : 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1;
    ctx.fillRect(px, -17, pipW, 3.5);
    ctx.strokeRect(px, -17, pipW, 3.5);
  }

  // Glowing patch-chip micro-drone body
  ctx.shadowColor = hf.hitFlash > 0 ? '#FFFFFF' : '#10B981';
  ctx.shadowBlur = 10;
  ctx.fillStyle = hf.hitFlash > 0 ? '#FFFFFF' : '#064E3B';
  ctx.strokeStyle = hf.hitFlash > 0 ? '#FFFFFF' : '#34D399';
  ctx.lineWidth = 1.8;
  roundRect(ctx, -11, -9, 22, 18, 5);
  ctx.fill();
  ctx.stroke();

  // Inner bandage-patch cross / FIX glow
  ctx.fillStyle = '#A7F3D0';
  ctx.fillRect(-5, -1.5, 10, 3);
  ctx.fillRect(-1.5, -5, 3, 10);

  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

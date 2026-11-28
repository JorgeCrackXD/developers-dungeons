import { useEffect, useRef } from 'react';
import { CHARACTERS } from '../game/characters';
import { ArmorId, WeaponId } from '../game/equipment';
import { drawCharacterSprite, preloadCharacterFaces } from '../game/sprites';
import { PlayableCharacterId } from '../game/types';

interface CharacterPreviewCanvasProps {
  characterId: PlayableCharacterId;
  selected: boolean;
  weaponId?: WeaponId;
  armorId?: ArmorId;
}

export function CharacterPreviewCanvas({
  characterId,
  selected,
  weaponId = 'stock_keyboard',
  armorId = 'dev_hoodie',
}: CharacterPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    preloadCharacterFaces();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = 136;
      const h = 148;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const def = CHARACTERS[characterId];
      const floorY = 136;

      ctx.strokeStyle = selected ? def.accentColor : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(14, floorY);
      ctx.lineTo(w - 14, floorY);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(16, floorY);
      ctx.lineTo(16, floorY - def.heightPx);
      ctx.lineTo(22, floorY - def.heightPx);
      ctx.stroke();

      drawCharacterSprite(ctx, {
        id: characterId,
        x: w / 2 - def.widthPx / 2,
        y: floorY - def.heightPx,
        facing: 1,
        vx: selected ? 95 : 0,
        vy: 0,
        grounded: true,
        crouching: false,
        sprinting: false,
        throwAnimTimer: 0,
        hitFlash: 0,
        invulnTimer: 0,
        squashX: 1,
        squashY: 1,
        animTime: t,
        weaponId,
        armorId,
      });

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [characterId, selected, weaponId, armorId]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 136, height: 148 }}
      className="block mx-auto pointer-events-none"
      aria-hidden="true"
    />
  );
}

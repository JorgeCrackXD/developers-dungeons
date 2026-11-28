import { useEffect, useRef } from 'react';
import { PETS } from '../game/pets';
import { drawPetSprite } from '../game/sprites';
import { PetActionState, PetId } from '../game/types';

interface PetPreviewCanvasProps {
  petId: PetId | null;
  selected: boolean;
}

export function PetPreviewCanvas({ petId, selected }: PetPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = 104;
      const h = 76;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (!petId) {
        // Minimal clean emblem for Solo Run (no pet)
        ctx.strokeStyle = selected ? '#10B981' : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(w / 2 - 12, h / 2 + 12);
        ctx.lineTo(w / 2 + 12, h / 2 - 12);
        ctx.stroke();
      } else {
        const def = PETS[petId];
        ctx.strokeStyle = selected ? def.accentColor : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(14, h - 10);
        ctx.lineTo(w - 14, h - 10);
        ctx.stroke();

        const cycle = t % 3.2;
        let action: PetActionState = 'FOLLOW';
        if (selected) {
          if (cycle > 2.2) {
            action =
              petId === 'kitten'
                ? 'SPECIAL_CHARGE'
                : petId === 'monkey'
                  ? 'SPECIAL_BARRAGE'
                  : 'SPECIAL_SUMMON';
          } else if (cycle > 1.3 && cycle < 1.8) {
            action = 'ATTACK';
          }
        }

        drawPetSprite(ctx, {
          id: petId,
          cx: w / 2,
          cy: h / 2 + 2,
          facing: 1,
          action,
          animTime: t,
          vx: selected ? 45 : 0,
          vy: 0,
          scale: 1.45,
        });
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [petId, selected]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 104, height: 76 }}
      className="block mx-auto pointer-events-none"
      aria-hidden="true"
    />
  );
}

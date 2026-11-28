import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Flame,
  Save,
  Sparkles,
  Sword,
  Wind,
  Zap,
} from 'lucide-react';
import { PointerEvent as ReactPointerEvent, MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import { PoloDungeonEngine } from '../game/engine';
import { SPELLS, SpellId } from '../game/equipment';
import { HudSnapshot } from '../game/types';

interface TouchControlsProps {
  engineRef: MutableRefObject<PoloDungeonEngine | null>;
  hud: HudSnapshot;
}

interface DirState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

const NEUTRAL_DIRS: DirState = { left: false, right: false, up: false, down: false };

export function TouchControls({ engineRef, hud }: TouchControlsProps) {
  const [dirs, setDirs] = useState<DirState>(NEUTRAL_DIRS);
  const [sprintLocked, setSprintLocked] = useState(false);
  const [spellsOpen, setSpellsOpen] = useState(false);
  const [quickSpellId, setQuickSpellId] = useState<SpellId>(() => {
    const last = hud.memorizedSpells[hud.memorizedSpells.length - 1];
    return last ?? 'holy_cross_rain';
  });

  const [pressedAction, setPressedAction] = useState<Record<string, boolean>>({});

  const dpadRef = useRef<HTMLDivElement | null>(null);
  const dpadPointerIdRef = useRef<number | null>(null);
  const dirsRef = useRef<DirState>(NEUTRAL_DIRS);

  const applyDirs = useCallback(
    (next: DirState) => {
      const prev = dirsRef.current;
      if (
        prev.left === next.left &&
        prev.right === next.right &&
        prev.up === next.up &&
        prev.down === next.down
      ) {
        return;
      }
      dirsRef.current = next;
      setDirs(next);

      const engine = engineRef.current;
      if (!engine) return;
      if (prev.left !== next.left) engine.setVirtualDirection('left', next.left);
      if (prev.right !== next.right) engine.setVirtualDirection('right', next.right);
      if (prev.up !== next.up) engine.setVirtualDirection('up', next.up);
      if (prev.down !== next.down) engine.setVirtualDirection('down', next.down);
    },
    [engineRef]
  );

  // Clean up virtual inputs if phase changes away from PLAYING or component unmounts
  useEffect(() => {
    if (hud.phase !== 'PLAYING') {
      dpadPointerIdRef.current = null;
      applyDirs(NEUTRAL_DIRS);
      setSpellsOpen(false);
      setPressedAction({});
      engineRef.current?.clearVirtualInputs();
    } else if (sprintLocked) {
      engineRef.current?.setVirtualSprint(true);
    }
  }, [hud.phase, sprintLocked, applyDirs, engineRef]);

  useEffect(() => {
    return () => {
      engineRef.current?.clearVirtualInputs();
    };
  }, [engineRef]);

  const computeDirectionsFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = dpadRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < 13) {
        applyDirs(NEUTRAL_DIRS);
        return;
      }

      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      const left = dx < -14 && absX >= absY * 0.45;
      const right = dx > 14 && absX >= absY * 0.45;
      const up = dy < -16 && absY >= absX * 0.65;
      const down = dy > 16 && absY >= absX * 0.65;

      applyDirs({ left, right, up, down });
    },
    [applyDirs]
  );

  const handleDpadPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dpadPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    computeDirectionsFromPointer(e.clientX, e.clientY);
  };

  const handleDpadPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dpadPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    computeDirectionsFromPointer(e.clientX, e.clientY);
  };

  const handleDpadPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dpadPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    dpadPointerIdRef.current = null;
    applyDirs(NEUTRAL_DIRS);
  };

  const toggleSprintLock = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !sprintLocked;
    setSprintLocked(next);
    engineRef.current?.setVirtualSprint(next);
  };

  const markPressed = (key: string, val: boolean) => {
    setPressedAction((prev) => (prev[key] === val ? prev : { ...prev, [key]: val }));
  };

  const handleJumpDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    markPressed('jump', true);
    engineRef.current?.triggerJump(true);
  };

  const handleJumpUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    markPressed('jump', false);
    engineRef.current?.triggerJump(false);
  };

  const handleActionTap = (
    key: string,
    action: () => void,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    markPressed(key, true);
    action();
  };

  const handleActionRelease = (key: string, e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    markPressed(key, false);
  };

  const handleCastSpell = (spellId: SpellId, e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickSpellId(spellId);
    engineRef.current?.castSpell(spellId);
    setSpellsOpen(false);
  };

  if (hud.phase !== 'PLAYING') return null;

  const quickSpell = SPELLS.find((s) => s.id === quickSpellId) ?? SPELLS[1];
  const canCastQuick = hud.mp >= quickSpell.mpCost;

  return (
    <div
      data-touch-control="true"
      className="fixed inset-0 z-20 pointer-events-none select-none touch-control-surface"
    >
      {/* Bottom-Left Thumb Zone: Multi-Touch Sliding D-Pad + Sprint Toggle */}
      <div
        data-touch-control="true"
        className="absolute pointer-events-auto flex items-end gap-2.5"
        style={{
          left: 'max(0.75rem, env(safe-area-inset-left))',
          bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        }}
      >
        <div
          ref={dpadRef}
          data-touch-control="true"
          role="group"
          aria-label="Directional D-Pad"
          onPointerDown={handleDpadPointerDown}
          onPointerMove={handleDpadPointerMove}
          onPointerUp={handleDpadPointerEnd}
          onPointerCancel={handleDpadPointerEnd}
          onLostPointerCapture={handleDpadPointerEnd}
          onContextMenu={(e) => e.preventDefault()}
          className="relative w-[136px] h-[136px] sm:w-[152px] sm:h-[152px] rounded-full bg-slate-950/60 border border-slate-500/45 backdrop-blur-sm shadow-lg touch-control-surface flex items-center justify-center"
        >
          {/* Crosshair guide */}
          <div className="absolute inset-4 rounded-full border border-slate-700/50 pointer-events-none" />

          {/* Up */}
          <div
            className={`absolute top-1.5 left-1/2 -translate-x-1/2 w-10 h-10 rounded-xl flex items-center justify-center transition-transform ${
              dirs.up
                ? 'bg-emerald-500/85 text-slate-950 scale-95 shadow-[0_0_12px_rgba(16,185,129,0.55)]'
                : 'bg-slate-800/75 text-slate-200 border border-slate-600/50'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
          </div>

          {/* Down */}
          <div
            className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 w-10 h-10 rounded-xl flex items-center justify-center transition-transform ${
              dirs.down
                ? 'bg-emerald-500/85 text-slate-950 scale-95 shadow-[0_0_12px_rgba(16,185,129,0.55)]'
                : 'bg-slate-800/75 text-slate-200 border border-slate-600/50'
            }`}
          >
            <ArrowDown className="w-5 h-5" />
          </div>

          {/* Left */}
          <div
            className={`absolute left-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl flex items-center justify-center transition-transform ${
              dirs.left
                ? 'bg-emerald-500/85 text-slate-950 scale-95 shadow-[0_0_12px_rgba(16,185,129,0.55)]'
                : 'bg-slate-800/75 text-slate-200 border border-slate-600/50'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </div>

          {/* Right */}
          <div
            className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl flex items-center justify-center transition-transform ${
              dirs.right
                ? 'bg-emerald-500/85 text-slate-950 scale-95 shadow-[0_0_12px_rgba(16,185,129,0.55)]'
                : 'bg-slate-800/75 text-slate-200 border border-slate-600/50'
            }`}
          >
            <ArrowRight className="w-5 h-5" />
          </div>

          {/* Center hub */}
          <div className="w-4 h-4 rounded-full bg-slate-700/80 border border-slate-500/60 pointer-events-none" />
        </div>

        {/* Sprint / Run Toggle beside D-Pad */}
        <button
          type="button"
          data-touch-control="true"
          onPointerDown={toggleSprintLock}
          onContextMenu={(e) => e.preventDefault()}
          aria-pressed={sprintLocked}
          aria-label="Toggle Run Sprint"
          className={`min-w-[48px] min-h-[46px] px-2.5 py-2 rounded-xl border font-mono-tabular text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-95 touch-control-surface ${
            sprintLocked
              ? 'bg-amber-500/85 border-amber-200 text-slate-950 shadow-[0_0_14px_rgba(245,158,11,0.45)]'
              : 'bg-slate-900/75 border-slate-600/70 text-slate-200'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>{sprintLocked ? 'RUN ON' : 'RUN'}</span>
        </button>
      </div>

      {/* Bottom-Right Thumb Zone: Quick Spells + Contextual Save + Action Arc */}
      <div
        data-touch-control="true"
        className="absolute pointer-events-auto flex flex-col items-end gap-2.5"
        style={{
          right: 'max(0.75rem, env(safe-area-inset-right))',
          bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* Expandable Quick Spells Tray */}
        {spellsOpen && (
          <div
            data-touch-control="true"
            className="w-[238px] sm:w-[260px] rounded-2xl bg-slate-950/92 border border-sky-400/60 p-2 shadow-2xl backdrop-blur-md flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between px-1.5 pb-1 border-b border-slate-800 text-[11px] font-mono-tabular text-slate-300">
              <span>Quick Spells</span>
              <span className="text-sky-300 font-bold">MP {Math.floor(hud.mp)}</span>
            </div>
            {SPELLS.map((spell) => {
              const ready = hud.mp >= spell.mpCost;
              return (
                <button
                  key={spell.id}
                  type="button"
                  data-touch-control="true"
                  disabled={!ready}
                  onPointerDown={(e) => ready && handleCastSpell(spell.id, e)}
                  className={`min-h-[42px] px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-left text-xs transition-transform active:scale-95 touch-control-surface ${
                    ready
                      ? 'bg-slate-900/95 border-slate-600 text-white hover:border-sky-300'
                      : 'bg-slate-950/60 border-slate-800/80 text-slate-500 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: spell.accentColor }}
                    />
                    <span className="font-semibold truncate">{spell.name}</span>
                  </div>
                  <span
                    className={`font-mono-tabular text-[11px] font-bold shrink-0 ${
                      ready ? 'text-sky-300' : 'text-slate-500'
                    }`}
                  >
                    {spell.mpCost} MP
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Contextual Git Terminal Save / Warp Button */}
        {hud.nearTerminalId && (
          <button
            type="button"
            data-touch-control="true"
            onPointerDown={(e) => handleActionTap('interact', () => engineRef.current?.triggerInteract(), e)}
            onPointerUp={(e) => handleActionRelease('interact', e)}
            onPointerCancel={(e) => handleActionRelease('interact', e)}
            onContextMenu={(e) => e.preventDefault()}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border font-mono-tabular text-xs font-bold flex items-center gap-1.5 transition-transform touch-control-surface shadow-lg ${
              pressedAction.interact
                ? 'bg-emerald-400 border-white text-slate-950 scale-95'
                : 'bg-emerald-500/90 border-emerald-200 text-slate-950'
            }`}
          >
            <Save className="w-4 h-4" />
            <span>Save & Heal</span>
          </button>
        )}

        {/* Top Row: Quick-Cast Pinned Spell + Spells Drawer Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-touch-control="true"
            disabled={!canCastQuick}
            onPointerDown={(e) => canCastQuick && handleCastSpell(quickSpell.id, e)}
            onContextMenu={(e) => e.preventDefault()}
            aria-label={`Quick cast ${quickSpell.name}`}
            className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 text-[11px] font-mono-tabular font-bold transition-transform active:scale-95 touch-control-surface ${
              canCastQuick
                ? 'bg-slate-900/85 border-sky-400/75 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.28)]'
                : 'bg-slate-950/65 border-slate-700/70 text-slate-500'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: canCastQuick ? quickSpell.accentColor : undefined }} />
            <span className="max-w-[82px] truncate">{quickSpell.name.split(' ')[0]}</span>
            <span className="text-[10px] text-sky-300">{quickSpell.mpCost}</span>
          </button>

          <button
            type="button"
            data-touch-control="true"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setSpellsOpen((v) => !v);
            }}
            onContextMenu={(e) => e.preventDefault()}
            aria-expanded={spellsOpen}
            aria-label="Open Spells Tray"
            className={`min-h-[44px] min-w-[48px] px-2.5 py-1.5 rounded-xl border flex items-center gap-1 text-[11px] font-mono-tabular font-bold transition-transform active:scale-95 touch-control-surface ${
              spellsOpen
                ? 'bg-sky-500/85 border-white text-slate-950'
                : 'bg-slate-900/80 border-slate-600/70 text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Spells</span>
          </button>
        </div>

        {/* Ergonomic Action Arc: Throw, Dash (if unlocked), Melee, Jump */}
        <div className="flex items-end gap-2">
          {/* Left column of arc: Throw above Melee */}
          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              data-touch-control="true"
              onPointerDown={(e) => handleActionTap('throw', () => engineRef.current?.triggerThrow(), e)}
              onPointerUp={(e) => handleActionRelease('throw', e)}
              onPointerCancel={(e) => handleActionRelease('throw', e)}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Throw Projectile"
              className={`w-[50px] h-[50px] rounded-full border flex flex-col items-center justify-center transition-transform touch-control-surface ${
                pressedAction.throw
                  ? 'bg-amber-400 border-white text-slate-950 scale-90'
                  : 'bg-slate-900/80 border-amber-400/70 text-amber-200'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span className="text-[9px] font-mono-tabular font-bold leading-none mt-0.5">THROW</span>
            </button>

            <button
              type="button"
              data-touch-control="true"
              onPointerDown={(e) => handleActionTap('melee', () => engineRef.current?.triggerMelee(), e)}
              onPointerUp={(e) => handleActionRelease('melee', e)}
              onPointerCancel={(e) => handleActionRelease('melee', e)}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Melee Attack"
              className={`w-[54px] h-[54px] rounded-full border flex flex-col items-center justify-center transition-transform touch-control-surface ${
                pressedAction.melee
                  ? 'bg-emerald-400 border-white text-slate-950 scale-90'
                  : 'bg-slate-900/82 border-emerald-400/80 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.22)]'
              }`}
            >
              <Sword className="w-5 h-5" />
              <span className="text-[9px] font-mono-tabular font-bold leading-none mt-0.5">ATK</span>
            </button>
          </div>

          {/* Right column of arc: Dash (when unlocked) above Primary Jump */}
          <div className="flex flex-col items-center gap-2">
            {hud.airDashUnlocked && (
              <button
                type="button"
                data-touch-control="true"
                onPointerDown={(e) => handleActionTap('dash', () => engineRef.current?.triggerDash(), e)}
                onPointerUp={(e) => handleActionRelease('dash', e)}
                onPointerCancel={(e) => handleActionRelease('dash', e)}
                onContextMenu={(e) => e.preventDefault()}
                aria-label="Air Dash"
                className={`w-[50px] h-[50px] rounded-full border flex flex-col items-center justify-center transition-transform touch-control-surface ${
                  pressedAction.dash
                    ? 'bg-pink-400 border-white text-slate-950 scale-90'
                    : hud.airDashCooldown <= 0
                      ? 'bg-slate-900/80 border-pink-400/75 text-pink-200'
                      : 'bg-slate-950/75 border-slate-700 text-slate-400'
                }`}
              >
                <Wind className="w-4 h-4" />
                <span className="text-[9px] font-mono-tabular font-bold leading-none mt-0.5">
                  {hud.airDashCooldown <= 0 ? 'DASH' : `${hud.airDashCooldown.toFixed(1)}`}
                </span>
              </button>
            )}

            <button
              type="button"
              data-touch-control="true"
              onPointerDown={handleJumpDown}
              onPointerUp={handleJumpUp}
              onPointerCancel={handleJumpUp}
              onLostPointerCapture={handleJumpUp}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Jump"
              className={`w-[62px] h-[62px] rounded-full border-2 flex flex-col items-center justify-center transition-transform touch-control-surface ${
                pressedAction.jump
                  ? 'bg-sky-400 border-white text-slate-950 scale-92'
                  : 'bg-sky-950/85 border-sky-400 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.3)]'
              }`}
            >
              <ArrowUp className="w-6 h-6" />
              <span className="text-[10px] font-mono-tabular font-bold leading-none mt-0.5">
                {hud.doubleJumpUnlocked ? 'JUMP 2x' : 'JUMP'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

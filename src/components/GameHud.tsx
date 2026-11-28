import { Backpack, Compass, Gamepad2, Heart, Pause, RotateCw, Sparkles, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { CHARACTERS } from '../game/characters';
import { ARMORS, WEAPONS } from '../game/equipment';
import { PETS } from '../game/pets';
import { HudSnapshot } from '../game/types';
import { TouchControlMode } from '../hooks/useMobileControls';

interface GameHudProps {
  hud: HudSnapshot;
  showTouchControls: boolean;
  touchMode: TouchControlMode;
  showRotateHint: boolean;
  onOpenMap: () => void;
  onOpenInventory: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleTouchControls: () => void;
  onDismissRotateHint: () => void;
}

export function GameHud({
  hud,
  showTouchControls,
  touchMode,
  showRotateHint,
  onOpenMap,
  onOpenInventory,
  onTogglePause,
  onToggleMute,
  onToggleTouchControls,
  onDismissRotateHint,
}: GameHudProps) {
  const char = CHARACTERS[hud.characterId];
  const weapon = WEAPONS[hud.equippedWeaponId];
  const armor = ARMORS[hud.equippedArmorId];
  const pet = hud.selectedPetId ? PETS[hud.selectedPetId] : null;

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 md:p-5"
      style={{
        paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
        paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
        paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top Perimeter HUD Clusters */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Character, HP, MP, Stamina, Zone & Map/Inventory Buttons */}
        <div className="flex flex-col gap-1.5 sm:gap-2 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 bg-slate-900/90 border border-slate-700/80 rounded-xl px-2.5 py-2 sm:px-3.5 sm:py-2.5">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg overflow-hidden bg-slate-800 border border-slate-600 shrink-0 flex items-center justify-center">
              <img
                src={char.faceUrl}
                alt={char.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col gap-1 min-w-[148px] sm:min-w-[205px]">
              <div className="flex items-center justify-between gap-2 sm:gap-3 text-[11px] sm:text-xs">
                <span className="font-display font-bold text-slate-100 truncate">
                  {char.name} · {char.heightMeters.toFixed(2)}m
                </span>
                <span className="font-mono-tabular text-slate-300 flex items-center gap-1 shrink-0">
                  <Heart className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-400 fill-rose-400" />
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>

              {/* HP Bar */}
              <div className="h-1.5 sm:h-2 w-full bg-slate-800 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-rose-500 transition-[width] duration-150"
                  style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
                />
              </div>

              {/* MP Bar */}
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 bg-slate-800 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-[width] duration-100"
                    style={{ width: `${Math.max(0, (hud.mp / hud.maxMp) * 100)}%` }}
                  />
                </div>
                <span className="font-mono-tabular text-[10px] text-sky-300 shrink-0">
                  MP {Math.floor(hud.mp)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-400">
                <span className="flex items-center gap-1 font-mono-tabular">
                  <Zap className="w-3 h-3 text-amber-400" />
                  {Math.round(hud.stamina)}%
                </span>
                <span className="truncate max-w-[110px] sm:max-w-[165px] text-emerald-300 font-medium">
                  {hud.zoneName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <button
              type="button"
              onClick={onOpenMap}
              className="pointer-events-auto min-h-[36px] sm:min-h-[34px] flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-900/95 border border-emerald-500/60 hover:border-emerald-400 text-emerald-300 text-[11px] sm:text-xs font-mono-tabular transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{showTouchControls ? 'Map' : 'Map [M]'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenInventory}
              className="pointer-events-auto min-h-[36px] sm:min-h-[34px] flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#0A1236]/95 border border-sky-400/70 hover:border-sky-300 text-sky-200 text-[11px] sm:text-xs font-mono-tabular transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Backpack className="w-3.5 h-3.5" />
              <span>{showTouchControls ? 'Equip' : 'Equip & Spells [I]'}</span>
            </button>

            {hud.doubleJumpUnlocked && (
              <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-sky-500/50 text-sky-300 text-[11px] font-mono-tabular whitespace-nowrap shrink-0">
                2x Jump
              </div>
            )}

            {hud.airDashUnlocked && (
              <div
                className={`px-2.5 py-1.5 rounded-lg bg-slate-900/90 border text-[11px] font-mono-tabular whitespace-nowrap shrink-0 ${
                  hud.airDashCooldown <= 0
                    ? 'border-pink-400/70 text-pink-300'
                    : 'border-slate-700 text-slate-400'
                }`}
              >
                Air Dash {hud.airDashCooldown <= 0 ? 'READY' : `${hud.airDashCooldown.toFixed(1)}s`}
              </div>
            )}

            {hud.invincibleRemaining > 0 && (
              <div className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400 text-sky-200 text-[11px] font-mono-tabular whitespace-nowrap shrink-0 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Aegis {hud.invincibleRemaining.toFixed(1)}s</span>
              </div>
            )}

            {hud.titanRemaining > 0 && (
              <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-200 text-[11px] font-mono-tabular whitespace-nowrap shrink-0 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Titan 4m {hud.titanRemaining.toFixed(1)}s</span>
              </div>
            )}
          </div>
        </div>

        {/* Top-Right: Gear readout, Touch Toggle & Audio/Pause Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="hidden lg:flex items-center gap-3 bg-slate-900/90 border border-slate-700/80 rounded-xl px-3.5 py-2 text-xs font-mono-tabular text-slate-200">
            <span className="text-sky-300">{weapon.name}</span>
            <span className="text-slate-600" aria-hidden="true">|</span>
            <span className="text-amber-300">{armor.name}</span>
            {pet && (
              <>
                <span className="text-slate-600" aria-hidden="true">|</span>
                <span style={{ color: pet.accentColor }}>{pet.name}</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTouchControls}
            title={`Touch Controls: ${showTouchControls ? 'ON' : 'OFF'} (${touchMode})`}
            aria-label={showTouchControls ? 'Hide touch controls' : 'Show touch controls'}
            className={`pointer-events-auto min-h-[40px] min-w-[40px] flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border transition-colors text-xs font-mono-tabular cursor-pointer whitespace-nowrap shrink-0 ${
              showTouchControls
                ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-300 hover:border-emerald-300'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            <span className="hidden sm:inline">{showTouchControls ? 'Touch On' : 'Touch'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="pointer-events-auto min-h-[40px] min-w-[40px] flex items-center justify-center p-2 sm:p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500 transition-colors cursor-pointer"
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {hud.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            className="pointer-events-auto min-h-[40px] flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500 transition-colors text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </div>

      {/* Dismissible Landscape Suggestion for Portrait Mobile Screens */}
      {showRotateHint && (
        <div className="pointer-events-auto self-center flex items-center gap-2 rounded-xl bg-slate-900/92 border border-sky-400/50 px-3 py-1.5 text-[11px] font-mono-tabular text-sky-200 shadow-lg">
          <RotateCw className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>Rotate phone horizontally for best 2.5D view</span>
          <button
            type="button"
            onClick={onDismissRotateHint}
            aria-label="Dismiss rotation tip"
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Transient Zone / Boss / Loot Banner */}
      {hud.bannerText && (
        <div className="self-center bg-slate-900/95 border border-emerald-500/60 rounded-lg px-4 sm:px-5 py-1.5 sm:py-2 text-xs md:text-sm font-mono-tabular font-bold tracking-wider text-emerald-300 shadow-lg text-center max-w-[92vw]">
          {hud.bannerText}
        </div>
      )}

      {/* Bottom Area: Mini-Boss / Final Boss Health Bar or desktop control hint */}
      <div
        className={`flex flex-col items-center gap-2 ${
          showTouchControls ? 'mb-36 sm:mb-32 md:mb-4' : ''
        }`}
      >
        {hud.miniBossAwakened ? (
          <div className="w-full max-w-md sm:max-w-xl bg-slate-900/95 border border-pink-500/70 rounded-xl px-3.5 sm:px-4 py-2 sm:py-2.5">
            <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
              <span className="font-display font-bold text-pink-300 truncate">
                Mini-Boss · Firewall Warden
              </span>
              <span className="font-mono-tabular text-slate-200 shrink-0">
                {Math.ceil(hud.miniBossHp)}/{hud.miniBossMaxHp} HP
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-800 rounded-sm overflow-hidden">
              <div
                className="h-full bg-pink-500 transition-[width] duration-150"
                style={{ width: `${Math.max(0, (hud.miniBossHp / hud.miniBossMaxHp) * 100)}%` }}
              />
            </div>
          </div>
        ) : hud.bossAwakened ? (
          <div className="w-full max-w-md sm:max-w-xl bg-slate-900/95 border border-rose-500/70 rounded-xl px-3.5 sm:px-4 py-2 sm:py-2.5">
            <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
              <span className="font-display font-bold text-rose-300 truncate">
                Angry Yellow Ball · Production Core{hud.bossPhase2 ? ' — Enraged' : ''}
                {hud.bossSpinRemaining > 0 ? ` · 360° Spin (${hud.bossSpinRemaining.toFixed(1)}s)` : ''}
              </span>
              <span className="font-mono-tabular text-slate-200 shrink-0">
                {Math.ceil(hud.bossHp)}/{hud.bossMaxHp} HP
              </span>
            </div>
            <div className="h-2.5 w-full bg-slate-800 rounded-sm overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-[width] duration-150"
                style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
              />
            </div>
          </div>
        ) : (
          !showTouchControls && (
            <div className="text-[11px] font-mono-tabular text-slate-400/85 text-center">
              J / Click Melee · F Throw · M Map · I Equip & Spells · Combos: S·D+F / D·D·S·A{hud.airDashUnlocked ? ' · Shift Air Dash' : ''}
            </div>
          )
        )}
      </div>
    </div>
  );
}

import { CHARACTERS } from '../game/characters';
import { HudSnapshot } from '../game/types';

interface GameModalsProps {
  hud: HudSnapshot;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onResume: () => void;
  onRestart: () => void;
  onRespawnTerminal: () => void;
  onChangeCharacter: () => void;
}

export function GameModals({
  hud,
  showTouchControls,
  onToggleTouchControls,
  onResume,
  onRestart,
  onRespawnTerminal,
  onChangeCharacter,
}: GameModalsProps) {
  if (hud.phase !== 'PAUSED' && hud.phase !== 'GAME_OVER' && hud.phase !== 'VICTORY') {
    return null;
  }

  const char = CHARACTERS[hud.characterId];
  const mins = Math.floor(hud.elapsedSeconds / 60);
  const secs = (hud.elapsedSeconds % 60).toFixed(1).padStart(4, '0');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070B14]/82">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-center">
        {hud.phase === 'PAUSED' && (
          <>
            <h2 className="font-display text-2xl font-bold text-white">Shift Paused</h2>
            <p className="text-sm text-slate-400 mt-1.5">
              Playing as {char.name} ({char.heightMeters.toFixed(2)}m) in {hud.zoneName}.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onToggleTouchControls}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-medium text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Touch Controls: {showTouchControls ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Restart New Run
              </button>
              <button
                type="button"
                onClick={onChangeCharacter}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-transparent border border-slate-700 hover:border-slate-500 text-slate-300 font-medium text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Change Character
              </button>
            </div>
          </>
        )}

        {hud.phase === 'GAME_OVER' && (
          <>
            <div className="w-16 h-16 mx-auto rounded-full overflow-hidden border-2 border-rose-500 bg-slate-800 mb-3 flex items-center justify-center">
              <YellowBallIcon className="w-full h-full" />
            </div>
            <h2 className="font-display text-2xl font-bold text-rose-400">Build Failed</h2>
            <p className="text-sm text-slate-300 mt-1.5">
              Production went down in {hud.zoneName}. Keep your unlocked gear & abilities at your last Git Terminal.
            </p>
            <div className="mt-4 flex items-center justify-center gap-4 text-xs font-mono-tabular text-slate-400">
              <span>Time: {mins}:{secs}</span>
              <span aria-hidden="true">·</span>
              <span>Zones: {hud.visitedZones.length}/10</span>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRespawnTerminal}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Respawn at Git Terminal
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Restart New Run
              </button>
              <button
                type="button"
                onClick={onChangeCharacter}
                className="w-full py-2.5 px-4 rounded-xl bg-transparent border border-slate-700 hover:border-slate-500 text-slate-300 font-medium text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Change Character
              </button>
            </div>
          </>
        )}

        {hud.phase === 'VICTORY' && (
          <>
            <div className="flex items-center justify-center gap-3 mb-3">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-emerald-400 bg-slate-800">
                <img
                  src={char.faceUrl}
                  alt={char.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-rose-500/60 bg-slate-800 opacity-65 grayscale flex items-center justify-center">
                <YellowBallIcon className="w-full h-full" />
              </div>
            </div>
            <h2 className="font-display text-2xl font-bold text-emerald-400">Production Saved!</h2>
            <p className="text-sm text-slate-300 mt-1.5">
              {char.name} conquered the 10-zone Polo Tower, defeated the Angry Yellow Ball, and rolled back the deploy.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-950/70 border border-slate-800 p-3 text-xs font-mono-tabular">
              <div>
                <div className="text-slate-400">Clear Time</div>
                <div className="text-base font-bold text-white mt-0.5">{mins}:{secs}</div>
              </div>
              <div>
                <div className="text-slate-400">Zones · Spells</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5">
                  {hud.visitedZones.length}/10 · {hud.memorizedSpells.length}/5
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onChangeCharacter}
                className="w-full py-2.5 px-4 rounded-xl bg-transparent border border-slate-700 hover:border-slate-500 text-slate-300 font-medium text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                Change Character
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function YellowBallIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Angry Yellow Ball">
      <defs>
        <radialGradient id="ybGrad" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="24" fill="url(#ybGrad)" stroke="#713F12" strokeWidth="2" />
      {/* Glaring Eyes */}
      <ellipse cx="23" cy="28" rx="4.2" ry="3.8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.2" />
      <ellipse cx="40" cy="28" rx="4.2" ry="3.8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.2" />
      <circle cx="24" cy="28.5" r="1.8" fill="#0F172A" />
      <circle cx="39" cy="28.5" r="1.8" fill="#0F172A" />
      {/* Furrowed Brown Eyebrows */}
      <path d="M16 22 L28 26.5" stroke="#5C2D0C" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M47 22 L35 26.5" stroke="#5C2D0C" strokeWidth="3.6" strokeLinecap="round" />
      {/* Clenched White Teeth */}
      <rect x="20" y="37" width="24" height="9" rx="3" fill="#FFFFFF" stroke="#451A03" strokeWidth="1.6" />
      <line x1="20" y1="41.5" x2="44" y2="41.5" stroke="#94A3B8" strokeWidth="1" />
      <line x1="26" y1="37" x2="26" y2="46" stroke="#94A3B8" strokeWidth="1" />
      <line x1="32" y1="37" x2="32" y2="46" stroke="#94A3B8" strokeWidth="1" />
      <line x1="38" y1="37" x2="38" y2="46" stroke="#94A3B8" strokeWidth="1" />
      {/* White Glove & Dark Handgun */}
      <g transform="translate(36, 38)">
        <rect x="8" y="4" width="16" height="5" rx="1.5" fill="#334155" stroke="#0F172A" strokeWidth="1" />
        <rect x="9" y="8" width="5" height="7" rx="1" fill="#1E293B" />
        <circle cx="9" cy="10" r="5.5" fill="#F8FAFC" stroke="#475569" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

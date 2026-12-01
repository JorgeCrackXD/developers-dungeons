import { Gamepad2, Volume2, VolumeX } from 'lucide-react';
import { useEffect } from 'react';
import { CHARACTERS, PLAYABLE_IDS } from '../game/characters';
import { PET_IDS, PETS } from '../game/pets';
import { PetId, PlayableCharacterId } from '../game/types';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';
import { PetPreviewCanvas } from './PetPreviewCanvas';

interface TitleScreenProps {
  selectedId: PlayableCharacterId;
  onSelect: (id: PlayableCharacterId) => void;
  selectedPetId: PetId | null;
  onSelectPet: (id: PetId | null) => void;
  onStart: () => void;
  muted: boolean;
  onToggleMute: () => void;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
}

export function TitleScreen({
  selectedId,
  onSelect,
  selectedPetId,
  onSelectPet,
  onStart,
  muted,
  onToggleMute,
  showTouchControls,
  onToggleTouchControls,
}: TitleScreenProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        const idx = PLAYABLE_IDS.indexOf(selectedId);
        onSelect(PLAYABLE_IDS[(idx + 1) % PLAYABLE_IDS.length]);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        const idx = PLAYABLE_IDS.indexOf(selectedId);
        onSelect(PLAYABLE_IDS[(idx - 1 + PLAYABLE_IDS.length) % PLAYABLE_IDS.length]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedId, onSelect, onStart]);

  const activeChar = CHARACTERS[selectedId];
  const activePet = selectedPetId ? PETS[selectedPetId] : null;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5 md:p-7 bg-gradient-to-b from-[#070B14]/75 via-[#0B1120]/70 to-[#070B14]/90 overflow-y-auto">
      {/* Top quiet utility bar */}
      <div className="flex items-center justify-between max-w-6xl w-full mx-auto gap-3 flex-wrap">
        <div className="text-xs font-medium text-slate-400 tracking-wide">
          10-Zone Metroidvania · Weapons, Visible Armors & 5 Combo Spells
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTouchControls}
            className={`min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-lg border transition-colors text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              showTouchControls
                ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-300'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500'
            }`}
            aria-label={showTouchControls ? 'Disable on-screen touch controls' : 'Enable on-screen touch controls'}
          >
            <Gamepad2 className="w-4 h-4" />
            <span>{showTouchControls ? 'Touch Controls: On' : 'Touch Controls: Off'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[40px] flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-700/80 text-slate-200 hover:text-white hover:border-slate-500 transition-colors text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            <span>{muted ? 'Muted' : 'Audio On'}</span>
          </button>
        </div>
      </div>

      {/* Center hero lockup + 4 character cards + optional companion pet selector */}
      <div className="max-w-6xl w-full mx-auto flex flex-col items-center gap-4 my-auto py-3">
        <div className="flex flex-col items-center text-center gap-1.5">
          <svg
            viewBox="0 0 560 74"
            className="w-full max-w-[420px] h-auto drop-shadow-[0_6px_24px_rgba(16,185,129,0.18)]"
            role="img"
            aria-label="POLO DUNGEONS"
          >
            <g transform="translate(8, 12)">
              <rect x="0" y="0" width="50" height="50" rx="10" fill="#0F172A" stroke="#10B981" strokeWidth="2.5" />
              <path d="M19 15 L11 25 L19 35" fill="none" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M31 15 L39 25 L31 35" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="27" y1="14" x2="23" y2="36" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <text
              x="76"
              y="49"
              fill="#F8FAFC"
              fontFamily="Outfit, system-ui, sans-serif"
              fontWeight="800"
              fontSize="44"
              letterSpacing="1.5"
            >
              POLO DUNGEONS
            </text>
          </svg>
          <p className="text-sm text-slate-300 max-w-xl">
            Explore 10 interconnected tower zones, unlock Double Jump & Air Dash, gear up from chests, and defeat the Angry Yellow Ball.
          </p>
        </div>

        {/* Character Selection Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 w-full">
          {PLAYABLE_IDS.map((id) => {
            const c = CHARACTERS[id];
            const isSelected = id === selectedId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className={`group text-left rounded-xl p-3.5 transition-all duration-150 cursor-pointer border ${
                  isSelected
                    ? 'bg-slate-900/95 border-emerald-400 shadow-[0_0_0_1px_rgba(16,185,129,0.4)] -translate-y-0.5'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div>
                    <div className="font-display text-lg font-bold text-slate-50 leading-tight">
                      {c.name}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                      <span className="font-mono-tabular text-slate-200">{c.heightMeters.toFixed(2)}m</span>
                      <span aria-hidden="true">·</span>
                      <span>{c.title}</span>
                    </div>
                  </div>
                  <div className="font-mono-tabular text-xs font-semibold text-slate-300">
                    {c.maxHp} HP
                  </div>
                </div>

                <div className="my-1 rounded-lg bg-[#070B14]/85 border border-slate-800/80 py-1">
                  <CharacterPreviewCanvas characterId={id} selected={isSelected} />
                </div>

                <p className="text-xs text-slate-400 leading-relaxed mt-2 min-h-[34px]">
                  {c.bio}
                </p>

                <div className="mt-2 space-y-1.5">
                  <StatRow label="Speed" value={c.statBars.speed} accent={c.accentColor} />
                  <StatRow label="Jump" value={c.statBars.jump} accent={c.accentColor} />
                  <StatRow label="Power" value={c.statBars.power} accent={c.accentColor} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Optional Companion Pet Selector (Title Screen only) */}
        <div className="w-full flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="text-xs font-display font-bold tracking-wide text-slate-200">
              Mascota acompañante (Opcional)
            </span>
            <span className="text-[11px] font-mono-tabular text-slate-400">
              Inmortales · Atacan bugs y jefes
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 w-full">
            <button
              type="button"
              onClick={() => onSelectPet(null)}
              className={`min-h-[44px] text-left rounded-xl p-3 transition-all duration-150 cursor-pointer border flex flex-col justify-between ${
                selectedPetId === null
                  ? 'bg-slate-900/95 border-emerald-400 shadow-[0_0_0_1px_rgba(16,185,129,0.35)]'
                  : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-slate-100">Sin mascota</span>
                <span className="text-[11px] font-mono-tabular text-slate-400">Solo</span>
              </div>
              <div className="my-1.5 rounded-lg bg-[#070B14]/80 border border-slate-800/80 py-0.5">
                <PetPreviewCanvas petId={null} selected={selectedPetId === null} />
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Aventura clásica en solitario sin acompañante.
              </p>
            </button>

            {PET_IDS.map((petId) => {
              const pet = PETS[petId];
              const isSelected = selectedPetId === petId;
              return (
                <button
                  key={petId}
                  type="button"
                  onClick={() => onSelectPet(petId)}
                  className={`min-h-[44px] text-left rounded-xl p-3 transition-all duration-150 cursor-pointer border flex flex-col justify-between ${
                    isSelected
                      ? 'bg-slate-900/95 -translate-y-0.5'
                      : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                  }`}
                  style={
                    isSelected
                      ? {
                          borderColor: pet.accentColor,
                          boxShadow: `0 0 0 1px ${pet.accentColor}66`,
                        }
                      : undefined
                  }
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-slate-50 truncate">
                        {pet.name}
                      </span>
                      <span
                        className="text-[11px] font-mono-tabular shrink-0"
                        style={{ color: pet.accentColor }}
                      >
                        {pet.id === 'kitten' ? 'Gatito' : pet.id === 'monkey' ? 'Chango' : 'IA'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{pet.subtitle}</div>
                  </div>

                  <div className="my-1.5 rounded-lg bg-[#070B14]/80 border border-slate-800/80 py-0.5">
                    <PetPreviewCanvas petId={petId} selected={isSelected} />
                  </div>

                  <div className="space-y-0.5 text-[11px] leading-snug">
                    <div className="text-slate-300 truncate">
                      <span className="text-slate-500">Ataque:</span> {pet.normalLabel}
                    </div>
                    <div className="truncate" style={{ color: pet.accentColor }}>
                      <span className="text-slate-500">Especial:</span> {pet.specialLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Start CTA */}
        <button
          type="button"
          onClick={onStart}
          className="min-h-[48px] px-8 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:translate-y-px text-slate-950 font-display font-bold text-base tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-emerald-950/50"
        >
          {activePet
            ? `Enter Polo Tower as ${activeChar.name} + ${activePet.name}`
            : `Enter Polo Tower as ${activeChar.name}`}
        </button>
      </div>

      {/* Single flat control-hint line */}
      <div className="text-center text-xs font-mono-tabular text-slate-400 tracking-wide">
        {showTouchControls
          ? 'Touch D-Pad Move · Run Toggle · Jump / 2x Jump · ATK Melee · Throw · Quick Spells Tray'
          : 'WASD Move · Space Jump / 2x Jump · J / Click Melee · F Throw · M Map · I Equip & Combo Spells · Esc Pause'}
      </div>
    </div>
  );
}

function StatRow({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-12 text-slate-400 font-medium">{label}</span>
      <div className="flex-1 grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((pip) => (
          <div
            key={pip}
            className="h-1.5 rounded-xs transition-colors"
            style={{
              backgroundColor: pip <= value ? accent : 'rgba(51, 65, 85, 0.6)',
            }}
          />
        ))}
      </div>
    </div>
  );
}

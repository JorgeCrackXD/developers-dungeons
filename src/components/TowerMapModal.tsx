import { Compass, MapPin, ShieldAlert, Skull, Sparkles, X } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { createMetroidWorld } from '../game/world';

interface TowerMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onWarp: (terminalId: string) => void;
}

const WORLD_REF = createMetroidWorld();

export function TowerMapModal({ hud, onClose, onWarp }: TowerMapModalProps) {
  if (hud.phase !== 'MAP_VIEW') return null;

  const bossLockdown = hud.bossAwakened || hud.miniBossAwakened;
  const pctX = (x: number) => `${(x / hud.worldWidth) * 100}%`;
  const pctY = (y: number) => `${(y / hud.worldHeight) * 100}%`;
  const pctW = (w: number) => `${(w / hud.worldWidth) * 100}%`;
  const pctH = (h: number) => `${(h / hud.worldHeight) * 100}%`;

  const remainingChests = WORLD_REF.chests.filter((c) => !hud.openedChests.includes(c.id));

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070B14]/88">
      <div className="w-full max-w-5xl rounded-2xl bg-[#0B1228] border-2 border-slate-500/80 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0A1236] border-b border-slate-600/80">
          <div className="flex items-center gap-3">
            <Compass className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">
                POLO TOWER MAP
              </h2>
              <p className="text-xs font-mono-tabular text-slate-300">
                Current Zone: <span className="text-emerald-300">{hud.zoneName}</span> · Explored{' '}
                {hud.visitedZones.length}/{WORLD_REF.zones.length} Zones
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-mono-tabular text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Close [M]</span>
          </button>
        </div>

        {/* Body: Proportional 10-Zone Tower Grid + Fast Travel Sidebar */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto">
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div
              className="relative w-full aspect-[15/7] rounded-xl bg-[#050816] border border-slate-700 overflow-hidden"
              aria-label="10-Zone Interconnected Tower Map"
            >
              {/* Subtle architectural grid */}
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)',
                  backgroundSize: '8% 16%',
                }}
              />

              {/* 6 Metroidvania Zones */}
              {WORLD_REF.zones.map((zone) => {
                const visited = hud.visitedZones.includes(zone.id);
                const isCurrent = hud.currentZoneId === zone.id;
                return (
                  <div
                    key={zone.id}
                    className="absolute border transition-colors flex flex-col justify-between p-2"
                    style={{
                      left: pctX(zone.x),
                      top: pctY(zone.y),
                      width: pctW(zone.w),
                      height: pctH(zone.h),
                      backgroundColor: visited ? `${zone.color}1E` : 'rgba(15, 23, 42, 0.72)',
                      borderColor: isCurrent ? '#34D399' : visited ? `${zone.color}88` : '#1E293B',
                      boxShadow: isCurrent ? 'inset 0 0 0 1px rgba(52,211,153,0.45)' : undefined,
                    }}
                  >
                    <span
                      className="text-[10px] md:text-[11px] font-mono-tabular font-bold leading-tight truncate"
                      style={{ color: visited ? '#F8FAFC' : '#475569' }}
                    >
                      {visited ? zone.name : '??? UNEXPLORED'}
                    </span>
                  </div>
                );
              })}

              {/* Cracked Firewalls */}
              {[
                { id: 'wall_lobby_prod', x: 3360, y: 1075 },
                { id: 'wall_vault_east', x: 2600, y: 1675 },
                { id: 'wall_qa_east', x: 4950, y: 455 },
              ].map((wall) => {
                const broken = hud.brokenWalls.includes(wall.id);
                return (
                  <div
                    key={wall.id}
                    title={broken ? 'Shattered Firewall' : 'Cracked Firewall (Needs Air Dash)'}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: pctX(wall.x), top: pctY(wall.y) }}
                  >
                    <div
                      className={`w-2.5 h-6 rounded-xs border ${
                        broken
                          ? 'bg-slate-800/40 border-slate-600/40'
                          : 'bg-amber-500 border-amber-200 animate-pulse'
                      }`}
                    />
                  </div>
                );
              })}

              {/* Unopened Chest Markers (in visited zones) */}
              {remainingChests.map((c) => {
                if (!hud.visitedZones.includes(c.zoneId)) return null;
                return (
                  <div
                    key={c.id}
                    title="Unopened Treasure Chest"
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-xs bg-yellow-400 border border-yellow-100"
                    style={{ left: pctX(c.x), top: pctY(c.y) }}
                  />
                );
              })}

              {/* Git Terminals */}
              {WORLD_REF.terminals.map((term) => {
                const discovered = hud.discoveredTerminals.includes(term.id);
                const isActive = hud.activeTerminalId === term.id;
                return (
                  <button
                    key={term.id}
                    type="button"
                    disabled={!discovered || bossLockdown}
                    onClick={() => onWarp(term.id)}
                    title={discovered ? `Warp to ${term.name}` : 'Undiscovered Git Terminal'}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-sm border flex items-center justify-center transition-transform ${
                      discovered
                        ? 'bg-emerald-500 border-white text-slate-950 hover:scale-125 cursor-pointer'
                        : 'bg-slate-800 border-slate-600 text-slate-500 cursor-default'
                    } ${isActive ? 'ring-2 ring-emerald-300' : ''}`}
                    style={{ left: pctX(term.x), top: pctY(term.y - 40) }}
                  >
                    <span className="text-[8px] font-bold">G</span>
                  </button>
                );
              })}

              {/* Mini-Boss & Final Boss Markers */}
              {!hud.miniBossDefeated && (
                <div
                  title="Mini-Boss: Living Laptop"
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-pink-400"
                  style={{ left: pctX(4550), top: pctY(460) }}
                >
                  <ShieldAlert className="w-4 h-4" />
                </div>
              )}

              <div
                title="Final Boss: Angry Yellow Ball"
                className="absolute -translate-x-1/2 -translate-y-1/2 text-rose-400"
                style={{ left: pctX(4980), top: pctY(1040) }}
              >
                <Skull className="w-4 h-4" />
              </div>

              {/* Player Marker */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-white shadow-[0_0_10px_#38BDF8]"
                style={{ left: pctX(hud.playerX), top: pctY(hud.playerY) }}
              />
            </div>

            {/* Map Legend */}
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono-tabular text-slate-300 px-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400 border border-white inline-block" />
                You
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-emerald-500 border border-white inline-block" />
                Git Terminal
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-yellow-400 inline-block" />
                Chest ({WORLD_REF.chests.length - hud.openedChests.length} left)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-3.5 rounded-xs bg-amber-500 inline-block" />
                Cracked Firewall
              </span>
              <span className="flex items-center gap-1.5 text-rose-300">
                <Skull className="w-3.5 h-3.5" />
                Angry Yellow Ball
              </span>
            </div>
          </div>

          {/* Right Panel: Git Fast Travel & Traversal Abilities */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="rounded-xl bg-[#0A1236] border border-slate-600/80 p-4">
              <div className="flex items-center gap-2 text-xs font-mono-tabular font-bold text-emerald-300 uppercase tracking-wider mb-3">
                <MapPin className="w-4 h-4" />
                <span>Git Terminal Fast Travel</span>
              </div>

              <div className="flex flex-col gap-2">
                {WORLD_REF.terminals.map((term) => {
                  const discovered = hud.discoveredTerminals.includes(term.id);
                  const isActive = hud.activeTerminalId === term.id;
                  return (
                    <button
                      key={term.id}
                      type="button"
                      disabled={!discovered || bossLockdown}
                      onClick={() => onWarp(term.id)}
                      className={`w-full px-3 py-2.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-2 ${
                        discovered && !bossLockdown
                          ? 'bg-slate-900/90 border-emerald-500/50 hover:border-emerald-400 text-slate-100 cursor-pointer'
                          : 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">
                          {discovered ? term.name : 'Undiscovered Terminal'}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-slate-400">
                          {isActive ? 'Active Respawn' : discovered ? 'Heals HP & MP' : 'Explore zone to unlock'}
                        </div>
                      </div>
                      {discovered && !bossLockdown && (
                        <span className="text-[11px] font-mono-tabular font-bold text-emerald-400 shrink-0">
                          WARP
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {bossLockdown && (
                <p className="text-[11px] text-rose-300 font-mono-tabular mt-2.5">
                  Fast travel disabled during boss lockdown.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#0A1236] border border-slate-600/80 p-4">
              <div className="flex items-center gap-2 text-xs font-mono-tabular font-bold text-sky-300 uppercase tracking-wider mb-2.5">
                <Sparkles className="w-4 h-4" />
                <span>Traversal Relics</span>
              </div>
              <div className="space-y-2 text-xs font-mono-tabular">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Double Jump</span>
                  <span className={hud.doubleJumpUnlocked ? 'text-sky-400 font-bold' : 'text-slate-500'}>
                    {hud.doubleJumpUnlocked ? 'UNLOCKED' : 'Basement Vault'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Air Dash</span>
                  <span className={hud.airDashUnlocked ? 'text-pink-400 font-bold' : 'text-slate-500'}>
                    {hud.airDashUnlocked ? 'UNLOCKED' : 'QA Containment'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

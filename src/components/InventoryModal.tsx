import { BookOpen, Shield, Sword, X } from 'lucide-react';
import { useState } from 'react';
import { CHARACTERS } from '../game/characters';
import { ARMORS, ArmorId, SPELLS, WEAPONS, WeaponId } from '../game/equipment';
import { HudSnapshot } from '../game/types';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface InventoryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onEquipWeapon: (id: WeaponId) => void;
  onEquipArmor: (id: ArmorId) => void;
}

type InventoryTab = 'weapons' | 'armors' | 'spells';

const WEAPON_LIST = Object.values(WEAPONS);
const ARMOR_LIST = Object.values(ARMORS);

export function InventoryModal({
  hud,
  onClose,
  onEquipWeapon,
  onEquipArmor,
}: InventoryModalProps) {
  const [tab, setTab] = useState<InventoryTab>('weapons');
  const [hoverDesc, setHoverDesc] = useState<string | null>(null);

  if (hud.phase !== 'INVENTORY') return null;

  const char = CHARACTERS[hud.characterId];
  const equippedWeapon = WEAPONS[hud.equippedWeaponId];
  const equippedArmor = ARMORS[hud.equippedArmorId];

  const totalAtk = Math.round(char.projectileDamage * 5 + equippedWeapon.atkBonus * 4);
  const totalDef = 4 + equippedArmor.defBonus * 3;
  const activeDescription =
    hoverDesc ??
    (tab === 'weapons'
      ? `${equippedWeapon.name} — ${equippedWeapon.description}`
      : tab === 'armors'
        ? `${equippedArmor.name} — ${equippedArmor.description}`
        : 'Perform directional combos in combat to cast spells and record them in memory.');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#050814]/88">
      <div className="w-full max-w-4xl bg-[#0A1236] border-2 border-slate-300 shadow-[0_0_0_3px_#1E293B,0_20px_60px_rgba(0,0,0,0.85)] text-slate-100 flex flex-col max-h-[92vh] font-mono-tabular">
        {/* Top SotN Header & Equipped Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 border-b-2 border-slate-300">
          {/* Left: Character Preview & Core Stats */}
          <div className="md:col-span-5 p-4 border-b-2 md:border-b-0 md:border-r-2 border-slate-300 flex items-center gap-4 bg-[#070E2B]">
            <div className="w-[120px] shrink-0 rounded bg-[#050817] border border-slate-500 py-1">
              <CharacterPreviewCanvas
                characterId={hud.characterId}
                selected
                weaponId={hud.equippedWeaponId}
                armorId={hud.equippedArmorId}
              />
            </div>

            <div className="flex-1 space-y-1.5 text-xs">
              <div className="font-display text-base font-bold text-white tracking-wide">
                {char.name}
              </div>
              <div className="text-[11px] text-sky-300">{char.heightMeters.toFixed(2)}m · {char.title}</div>
              <div className="pt-1 border-t border-slate-600/70 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">HP</span>
                  <span className="text-white font-bold">{hud.hp}/{hud.maxHp}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">MP</span>
                  <span className="text-sky-300 font-bold">{Math.floor(hud.mp)}/{hud.maxMp}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">ATT</span>
                  <span className="text-emerald-300 font-bold">{totalAtk}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">DEF</span>
                  <span className="text-amber-300 font-bold">{totalDef}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Equipped Slots & Close */}
          <div className="md:col-span-7 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs uppercase tracking-widest text-slate-300 font-bold">
                Equipment & Spell Memory
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-400 text-xs text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close [I]</span>
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between px-3 py-2 bg-[#991B1B]/85 border border-rose-300/60">
                <span className="text-rose-200 uppercase">Right Hand</span>
                <span className="font-bold text-white">{equippedWeapon.name} (+{equippedWeapon.atkBonus} ATK)</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-[#1E3A8A]/70 border border-sky-300/60">
                <span className="text-sky-200 uppercase">Body Armor</span>
                <span className="font-bold text-white">
                  {equippedArmor.name} (+{equippedArmor.hpBonus} HP · +{equippedArmor.defBonus} DEF)
                </span>
              </div>
            </div>

            {/* Category Tabs */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTab('weapons');
                  setHoverDesc(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 border text-xs font-bold cursor-pointer transition-colors ${
                  tab === 'weapons'
                    ? 'bg-[#991B1B] border-white text-white'
                    : 'bg-[#070E2B] border-slate-500 text-slate-300 hover:border-slate-300'
                }`}
              >
                <Sword className="w-3.5 h-3.5" />
                <span>Weapons ({hud.ownedWeapons.length}/5)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('armors');
                  setHoverDesc(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 border text-xs font-bold cursor-pointer transition-colors ${
                  tab === 'armors'
                    ? 'bg-[#991B1B] border-white text-white'
                    : 'bg-[#070E2B] border-slate-500 text-slate-300 hover:border-slate-300'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Armors ({hud.ownedArmors.length}/5)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('spells');
                  setHoverDesc(null);
                }}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 border text-xs font-bold cursor-pointer transition-colors ${
                  tab === 'spells'
                    ? 'bg-[#991B1B] border-white text-white'
                    : 'bg-[#070E2B] border-slate-500 text-slate-300 hover:border-slate-300'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Spells ({hud.memorizedSpells.length}/5)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Middle Selection List */}
        <div className="p-4 flex-1 overflow-y-auto space-y-2 bg-[#091032]">
          {tab === 'weapons' &&
            WEAPON_LIST.map((weapon) => {
              const owned = hud.ownedWeapons.includes(weapon.id);
              const equipped = hud.equippedWeaponId === weapon.id;
              return (
                <button
                  key={weapon.id}
                  type="button"
                  disabled={!owned}
                  onMouseEnter={() => owned && setHoverDesc(`${weapon.name} — ${weapon.description}`)}
                  onClick={() => owned && onEquipWeapon(weapon.id)}
                  className={`w-full px-3.5 py-2.5 border flex items-center justify-between gap-3 text-left text-xs transition-colors ${
                    equipped
                      ? 'bg-[#991B1B] border-white text-white cursor-pointer'
                      : owned
                        ? 'bg-[#0D1744] border-slate-500 hover:border-white text-slate-100 cursor-pointer'
                        : 'bg-[#060B22] border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3 h-3 rounded-xs border border-white/60 shrink-0"
                      style={{ backgroundColor: owned ? weapon.color : '#1E293B' }}
                    />
                    <span className="font-bold">{owned ? weapon.name : '??? Undiscovered Weapon'}</span>
                    <span className="text-[11px] text-slate-300">{owned ? `[${weapon.category}]` : ''}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {owned ? (
                      <>
                        <span className="text-emerald-300">+{weapon.atkBonus} ATK</span>
                        <span className="text-slate-300">{weapon.rangePx}px</span>
                        {equipped && <span className="px-1.5 py-0.5 bg-white text-slate-950 font-bold text-[10px]">EQUIPPED</span>}
                      </>
                    ) : (
                      <span>Chest / Drop</span>
                    )}
                  </div>
                </button>
              );
            })}

          {tab === 'armors' &&
            ARMOR_LIST.map((armor) => {
              const owned = hud.ownedArmors.includes(armor.id);
              const equipped = hud.equippedArmorId === armor.id;
              return (
                <button
                  key={armor.id}
                  type="button"
                  disabled={!owned}
                  onMouseEnter={() => owned && setHoverDesc(`${armor.name} — ${armor.description}`)}
                  onClick={() => owned && onEquipArmor(armor.id)}
                  className={`w-full px-3.5 py-2.5 border flex items-center justify-between gap-3 text-left text-xs transition-colors ${
                    equipped
                      ? 'bg-[#991B1B] border-white text-white cursor-pointer'
                      : owned
                        ? 'bg-[#0D1744] border-slate-500 hover:border-white text-slate-100 cursor-pointer'
                        : 'bg-[#060B22] border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3.5 h-3.5 rounded-xs border shrink-0"
                      style={{
                        backgroundColor: owned ? armor.primaryColor : '#1E293B',
                        borderColor: owned ? armor.trimColor : '#334155',
                      }}
                    />
                    <span className="font-bold">{owned ? armor.name : '??? Undiscovered Armor'}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {owned ? (
                      <>
                        <span className="text-rose-300">+{armor.hpBonus} HP</span>
                        <span className="text-amber-300">+{armor.defBonus} DEF</span>
                        {equipped && <span className="px-1.5 py-0.5 bg-white text-slate-950 font-bold text-[10px]">EQUIPPED</span>}
                      </>
                    ) : (
                      <span>Hidden Chest</span>
                    )}
                  </div>
                </button>
              );
            })}

          {tab === 'spells' &&
            SPELLS.map((spell) => {
              const memorized = hud.memorizedSpells.includes(spell.id);
              return (
                <button
                  key={spell.id}
                  type="button"
                  onMouseEnter={() => setHoverDesc(`${spell.name} (${spell.mpCost} MP) — ${spell.description}`)}
                  onClick={() => setHoverDesc(`${spell.name} (${spell.mpCost} MP) — ${spell.description}`)}
                  className={`w-full px-3.5 py-2.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left text-xs cursor-pointer ${
                    memorized
                      ? 'bg-[#0F1E57] border-sky-400 text-white'
                      : 'bg-[#0A133A] border-slate-600 text-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: spell.accentColor }}
                      />
                      <span className="font-bold">{spell.name}</span>
                      <span className="text-sky-300">({spell.mpCost} MP)</span>
                      {memorized && (
                        <span className="px-1.5 py-0.5 bg-emerald-400 text-slate-950 font-bold text-[10px]">
                          MEMORIZED
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1">{spell.description}</div>
                  </div>
                  <div className="px-2.5 py-1.5 bg-[#050817] border border-slate-500 text-amber-300 font-bold text-[11px] shrink-0">
                    {spell.comboDisplay}
                  </div>
                </button>
              );
            })}
        </div>

        {/* Bottom SotN Description Strip */}
        <div className="px-4 py-3 bg-[#070E2B] border-t-2 border-slate-300 text-xs text-amber-200 truncate">
          {activeDescription}
        </div>
      </div>
    </div>
  );
}

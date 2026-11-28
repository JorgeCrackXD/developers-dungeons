export type WeaponId =
  | 'stock_keyboard'
  | 'mechanical_blade'
  | 'syntax_halberd'
  | 'espresso_crusher'
  | 'crissae_katana';

export type ArmorId =
  | 'dev_hoodie'
  | 'kevlar_vest'
  | 'mirror_cuirass'
  | 'rack_plate'
  | 'architect_mantle';

export type SpellId =
  | 'syntax_nova'
  | 'holy_cross_rain'
  | 'espresso_heal'
  | 'aegis_shield'
  | 'titan_surge';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  category: string;
  atkBonus: number;
  rangePx: number;
  swingCooldown: number;
  color: string;
  glowColor: string;
  description: string;
}

export interface ArmorDef {
  id: ArmorId;
  name: string;
  hpBonus: number;
  defBonus: number;
  primaryColor: string;
  trimColor: string;
  hasCape?: boolean;
  description: string;
}

export type ComboToken = 'U' | 'D' | 'F' | 'B' | 'CAST';

export interface SpellDef {
  id: SpellId;
  name: string;
  mpCost: number;
  comboDisplay: string;
  comboTokens: ComboToken[];
  accentColor: string;
  description: string;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  stock_keyboard: {
    id: 'stock_keyboard',
    name: 'Stock Keyboard',
    category: 'Club',
    atkBonus: 1,
    rangePx: 54,
    swingCooldown: 0.3,
    color: '#94A3B8',
    glowColor: '#38BDF8',
    description: 'Standard-issue membrane keyboard. Reliable office bash.',
  },
  mechanical_blade: {
    id: 'mechanical_blade',
    name: 'Mech Switch Blade',
    category: 'S. Sword',
    atkBonus: 2,
    rangePx: 66,
    swingCooldown: 0.23,
    color: '#38BDF8',
    glowColor: '#7DD3FC',
    description: 'Tactile blue-switch edge forged from aluminum keycaps.',
  },
  syntax_halberd: {
    id: 'syntax_halberd',
    name: 'Syntax Halberd',
    category: 'Two-Hand',
    atkBonus: 3,
    rangePx: 88,
    swingCooldown: 0.36,
    color: '#10B981',
    glowColor: '#34D399',
    description: 'Long-reach compiler polearm that cleaves airborne drones.',
  },
  espresso_crusher: {
    id: 'espresso_crusher',
    name: 'Espresso Crusher',
    category: 'Heavy',
    atkBonus: 4,
    rangePx: 72,
    swingCooldown: 0.34,
    color: '#F59E0B',
    glowColor: '#FBBF24',
    description: 'Pressurized dark-roast warhammer with crushing knockback.',
  },
  crissae_katana: {
    id: 'crissae_katana',
    name: 'Crissae-Katana',
    category: 'Legend',
    atkBonus: 5,
    rangePx: 82,
    swingCooldown: 0.14,
    color: '#E2E8F0',
    glowColor: '#60A5FA',
    description: 'Countless spectral keystrokes dice enemies in a flash.',
  },
};

export const ARMORS: Record<ArmorId, ArmorDef> = {
  dev_hoodie: {
    id: 'dev_hoodie',
    name: 'Standard Dev Wear',
    hpBonus: 0,
    defBonus: 0,
    primaryColor: '#334155',
    trimColor: '#64748B',
    description: 'Comfortable late-night office attire. Zero extra plating.',
  },
  kevlar_vest: {
    id: 'kevlar_vest',
    name: 'Kevlar Dev Vest',
    hpBonus: 2,
    defBonus: 1,
    primaryColor: '#065F46',
    trimColor: '#10B981',
    description: 'Reinforced tactical vest. Adds +2 Max HP & visible chest rig.',
  },
  mirror_cuirass: {
    id: 'mirror_cuirass',
    name: 'Mirror Cuirass',
    hpBonus: 3,
    defBonus: 2,
    primaryColor: '#CBD5E1',
    trimColor: '#38BDF8',
    description: 'Polished chrome breastplate & pauldrons. Adds +3 Max HP.',
  },
  rack_plate: {
    id: 'rack_plate',
    name: 'Server-Rack Plate',
    hpBonus: 4,
    defBonus: 3,
    primaryColor: '#1E293B',
    trimColor: '#F59E0B',
    description: 'LED-core obsidian armor forged from blade servers. +4 Max HP.',
  },
  architect_mantle: {
    id: 'architect_mantle',
    name: 'Golden Architect Mantle',
    hpBonus: 5,
    defBonus: 4,
    primaryColor: '#991B1B',
    trimColor: '#FACC15',
    hasCape: true,
    description: 'Royal crimson cloak & golden crest. Adds +5 Max HP.',
  },
};

export const SPELLS: SpellDef[] = [
  {
    id: 'syntax_nova',
    name: 'Syntax Nova',
    mpCost: 30,
    comboDisplay: 'Down -> Back -> Forward + Cast (S · A · D + F)',
    comboTokens: ['D', 'B', 'F', 'CAST'],
    accentColor: '#10B981',
    description: 'Launches twin piercing { } energy blades across the room.',
  },
  {
    id: 'holy_cross_rain',
    name: 'Holy Cross Rain',
    mpCost: 35,
    comboDisplay: 'Down -> Forward + Cast (S · D + F)',
    comboTokens: ['D', 'F', 'CAST'],
    accentColor: '#FACC15',
    description: 'Summons 14 radiant church crosses raining down from the sky.',
  },
  {
    id: 'espresso_heal',
    name: 'Espresso Heal',
    mpCost: 40,
    comboDisplay: 'Down -> Up -> Down + Cast (S · W · S + F)',
    comboTokens: ['D', 'U', 'D', 'CAST'],
    accentColor: '#F59E0B',
    description: 'Channels warm espresso light to restore +2 HP immediately.',
  },
  {
    id: 'aegis_shield',
    name: 'Aegis Invincibility',
    mpCost: 45,
    comboDisplay: 'Up -> Down -> Up + Cast (W · S · W + F)',
    comboTokens: ['U', 'D', 'U', 'CAST'],
    accentColor: '#38BDF8',
    description: 'Surrounds you with a 4-second unbreakable shield that bashes bugs.',
  },
  {
    id: 'titan_surge',
    name: 'Titan 4m Surge',
    mpCost: 50,
    comboDisplay: 'Forward -> Forward -> Down -> Back (D · D · S · A)',
    comboTokens: ['F', 'F', 'D', 'B'],
    accentColor: '#FB923C',
    description: 'Expands your stature to 4.00m for 6s with massive melee & stomp power.',
  },
];

const SPELL_MEMORY_KEY = 'polo_dungeons_memorized_spells_v1';

export function loadMemorizedSpells(): SpellId[] {
  try {
    const raw = localStorage.getItem(SPELL_MEMORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is SpellId => SPELLS.some((s) => s.id === id));
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function saveMemorizedSpell(id: SpellId): SpellId[] {
  const existing = loadMemorizedSpells();
  if (!existing.includes(id)) {
    const updated = [...existing, id];
    try {
      localStorage.setItem(SPELL_MEMORY_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    return updated;
  }
  return existing;
}

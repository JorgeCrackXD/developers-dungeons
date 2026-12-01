import { ArmorId, SpellId, WeaponId } from './equipment';

export type GamePhase =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'MAP_VIEW'
  | 'INVENTORY'
  | 'QUIZ_REVIVE'
  | 'VICTORY'
  | 'GAME_OVER';

export type PlayableCharacterId = 'efrain' | 'mayorga' | 'cantu' | 'isaac';
export type CharacterId = PlayableCharacterId;

export type PetId = 'kitten' | 'monkey' | 'ai_drone';

export type ProjectileStyle =
  | 'bracket'
  | 'semicolon'
  | 'coffee'
  | 'error_404'
  | 'holy_cross'
  | 'nova_wave'
  | 'banana';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  heightMeters: number;
  widthPx: number;
  heightPx: number;
  faceUrl: string;
  baseSpeed: number;
  sprintMultiplier: number;
  jumpVelocity: number;
  maxHp: number;
  staminaDrain: number;
  staminaRegen: number;
  projectileStyle: 'bracket' | 'semicolon' | 'coffee' | 'error_404';
  projectileDamage: number;
  projectileSpeed: number;
  projectileCooldown: number;
  projectileGravity: number;
  accentColor: string;
  statBars: {
    speed: number;
    jump: number;
    power: number;
  };
  bio: string;
}

export type PlatformKind =
  | 'floor'
  | 'desk'
  | 'server'
  | 'cubicle'
  | 'oneway'
  | 'moving'
  | 'bounce'
  | 'gate'
  | 'miniboss_gate'
  | 'cracked_firewall';

export interface Platform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  oneWay?: boolean;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
  originX?: number;
  originY?: number;
  vx?: number;
  vy?: number;
  bounceVelocity?: number;
  bounceAnimTimer?: number;
  active?: boolean;
}

export type HazardKind = 'spill';

export interface Hazard {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: HazardKind;
}

export type EnemyKind = 'npc_ntt' | 'npc_scm' | 'syntax_bug' | 'glitch_printer';
export type NpcWeaponKind = 'sword' | 'keyboard';

export interface Enemy {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  patrolMinX: number;
  patrolMaxX: number;
  originY: number;
  phase: number;
  hitFlash: number;
  alive: boolean;
  facing?: 1 | -1;
  weaponKind?: NpcWeaponKind;
  shootTimer?: number;
  burstShotsLeft?: number;
  burstTimer?: number;
  meleeTimer?: number;
  meleeSwingTimer?: number;
  meleeHitDone?: boolean;
  bugThrowTimer?: number;
  bugThrowAnimTimer?: number;
  telegraphTimer?: number;
  grounded?: boolean;
  isMinion?: boolean;
  ownerId?: string;
  dropItem?: { type: 'weapon'; id: WeaponId } | { type: 'armor'; id: ArmorId };
}

export interface Pickup {
  id: string;
  x: number;
  y: number;
  kind: 'coffee' | 'energy' | 'double_jump' | 'air_dash';
  collected: boolean;
  bobPhase: number;
}

export interface Chest {
  id: string;
  x: number;
  y: number;
  zoneId: string;
  opened: boolean;
  loot: { type: 'weapon'; id: WeaponId } | { type: 'armor'; id: ArmorId };
}

export interface LootDrop {
  id: number;
  x: number;
  y: number;
  vy: number;
  loot: { type: 'weapon'; id: WeaponId } | { type: 'armor'; id: ArmorId };
  collected: boolean;
}

export interface SaveTerminal {
  id: string;
  zoneId: string;
  name: string;
  x: number;
  y: number;
}

export interface OfficeProp {
  x: number;
  y: number;
  kind:
    | 'monitor'
    | 'dual_monitor'
    | 'rack'
    | 'whiteboard'
    | 'plant'
    | 'printer'
    | 'neon_sign'
    | 'water_cooler'
    | 'coffee_bar'
    | 'hvac_unit'
    | 'cable_spool'
    | 'containment_pod';
  label?: string;
}

export interface Projectile {
  id: number;
  fromPlayer: boolean;
  style:
    | ProjectileStyle
    | 'merge_orb'
    | 'turret_bolt'
    | 'npc_ntt_shot'
    | 'npc_scm_shot'
    | 'boss_bullet'
    | 'keycap'
    | 'paper_jam'
    | 'shockwave';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  gravity: number;
  damage: number;
  life: number;
  rotation: number;
  scale?: number;
  piercing?: boolean;
  label?: string;
  active: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  text?: string;
}

export type BossActionState =
  | 'IDLE'
  | 'TELEGRAPH_SHOT'
  | 'PISTOL_BURST'
  | 'TELEGRAPH_CHARGE'
  | 'CHARGE'
  | 'ASCEND_SPIN'
  | 'SPIN_SPIRAL';

export interface BossState {
  active: boolean;
  awakened: boolean;
  defeated: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  phase2: boolean;
  action: BossActionState;
  actionTimer: number;
  patternIndex: number;
  grounded: boolean;
  hitFlash: number;
  invulnTimer: number;
  squashX: number;
  squashY: number;
  animTime: number;
  spinCooldownTimer: number;
  spinActiveTimer: number;
  spinAngle: number;
  spiralAngle: number;
  spiralShotTimer: number;
  burstShotsLeft: number;
  recoilTimer: number;
  muzzleFlashTimer: number;
}

export type MiniBossActionState =
  | 'IDLE'
  | 'KEYCAP_VOLLEY'
  | 'JUMP_SLAM_WINDUP'
  | 'JUMP_SLAM_AIR'
  | 'BEAM_CHARGE'
  | 'BINARY_BEAM';

export interface MiniBossState {
  active: boolean;
  awakened: boolean;
  defeated: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  action: MiniBossActionState;
  actionTimer: number;
  burstIndex: number;
  keycapsLeft: number;
  keycapTimer: number;
  beamTimer: number;
  beamDuration: number;
  beamDir: 1 | -1;
  hitFlash: number;
  grounded: boolean;
  animTime: number;
}

export interface PlayerState {
  characterId: PlayableCharacterId;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stamina: number;
  maxStamina: number;
  grounded: boolean;
  crouching: boolean;
  sprinting: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  doubleJumpUnlocked: boolean;
  airDashUnlocked: boolean;
  airJumpsLeft: number;
  airDashCooldown: number;
  airDashTimer: number;
  meleeCooldown: number;
  meleeSwingTimer: number;
  meleeHitIds: Set<string>;
  throwCooldown: number;
  throwAnimTimer: number;
  invincibleTimer: number;
  titanTimer: number;
  scaleMultiplier: number;
  invulnTimer: number;
  hitFlash: number;
  squashX: number;
  squashY: number;
  animTime: number;
  stepTimer: number;
  onPlatformId: string | null;
  lastSafeX: number;
  lastSafeY: number;
  equippedWeaponId: WeaponId;
  equippedArmorId: ArmorId;
  ownedWeapons: WeaponId[];
  ownedArmors: ArmorId[];
}

export interface MetroidZone {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export interface MetroidWorldData {
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  miniBossTriggerX: number;
  miniBossTriggerY: number;
  miniBossArenaMinX: number;
  miniBossArenaMaxX: number;
  bossTriggerX: number;
  bossTriggerY: number;
  bossArenaMinX: number;
  bossArenaMaxX: number;
  zones: MetroidZone[];
  terminals: SaveTerminal[];
  chests: Chest[];
  platforms: Platform[];
  hazards: Hazard[];
  enemies: Enemy[];
  pickups: Pickup[];
  props: OfficeProp[];
}

export type PetActionState =
  | 'FOLLOW'
  | 'CHASE'
  | 'ATTACK'
  | 'SPECIAL_CHARGE'
  | 'SPECIAL_MISSILE'
  | 'SPECIAL_BARRAGE'
  | 'SPECIAL_SUMMON';

export interface PetDef {
  id: PetId;
  name: string;
  subtitle: string;
  accentColor: string;
  normalLabel: string;
  specialLabel: string;
  bio: string;
  widthPx: number;
  heightPx: number;
  followSpeed: number;
  attackRange: number;
  attackCooldown: number;
  attackDamage: number;
  specialMinInterval: number;
  specialMaxInterval: number;
}

export interface PetState {
  id: PetId;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  action: PetActionState;
  actionTimer: number;
  attackCooldown: number;
  specialCooldown: number;
  animTime: number;
  targetX: number;
  targetY: number;
  barrageShotsLeft: number;
  barrageTimer: number;
  missileHitDone: boolean;
  hesitateTimer: number;
}

export interface HotfixMinion {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  life: number;
  maxLife: number;
  attackCooldown: number;
  invulnTimer: number;
  hitFlash: number;
  animTime: number;
  alive: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  characterId: PlayableCharacterId;
  selectedPetId: PetId | null;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  stamina: number;
  maxStamina: number;
  doubleJumpUnlocked: boolean;
  airDashUnlocked: boolean;
  airDashCooldown: number;
  invincibleRemaining: number;
  titanRemaining: number;
  equippedWeaponId: WeaponId;
  equippedArmorId: ArmorId;
  ownedWeapons: WeaponId[];
  ownedArmors: ArmorId[];
  memorizedSpells: SpellId[];
  revivesRemaining: number;
  elapsedSeconds: number;
  bugsSquashed: number;
  totalBugs: number;
  currentZoneId: string;
  zoneName: string;
  visitedZones: string[];
  discoveredTerminals: string[];
  activeTerminalId: string;
  nearTerminalId: string | null;
  brokenWalls: string[];
  openedChests: string[];
  playerX: number;
  playerY: number;
  worldWidth: number;
  worldHeight: number;
  miniBossAwakened: boolean;
  miniBossDefeated: boolean;
  miniBossHp: number;
  miniBossMaxHp: number;
  bossAwakened: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossPhase2: boolean;
  bossSpinRemaining: number;
  muted: boolean;
  bannerText: string | null;
}

export interface EngineRenderState {
  phase: GamePhase;
  simTime: number;
  world: MetroidWorldData;
  player: PlayerState;
  pet: PetState | null;
  hotfixes: HotfixMinion[];
  miniBoss: MiniBossState;
  boss: BossState;
  projectiles: Projectile[];
  lootDrops: LootDrop[];
  particles: Particle[];
  discoveredTerminals: Set<string>;
  activeTerminalId: string;
  nearTerminalId: string | null;
  currentZoneId: string;
  camX: number;
  camY: number;
  viewW: number;
  shakeTimer: number;
  shakeIntensity: number;
}

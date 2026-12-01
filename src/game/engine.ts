import { soundEngine } from './audio';
import { CHARACTERS, YELLOW_BALL_BOSS_DEF } from './characters';
import {
  ARMORS,
  ArmorId,
  ComboToken,
  loadMemorizedSpells,
  saveMemorizedSpell,
  SPELLS,
  SpellId,
  WEAPONS,
  WeaponId,
} from './equipment';
import { PETS } from './pets';
import {
  drawBoss,
  drawChest,
  drawEnemy,
  drawHazard,
  drawHotfixMinion,
  drawLootDrop,
  drawMiniBoss,
  drawMiniBossBeam,
  drawOfficeBackdrop,
  drawOfficeProp,
  drawParticle,
  drawPet,
  drawPickup,
  drawPlatform,
  drawPlayer,
  drawProjectile,
  drawSaveTerminal,
  drawZoneArchitecture,
  preloadCharacterFaces,
} from './sprites';
import { preloadWorldTextures } from './textures';
import {
  BossState,
  Enemy,
  EngineRenderState,
  GamePhase,
  HotfixMinion,
  HudSnapshot,
  LootDrop,
  MetroidWorldData,
  MiniBossState,
  Particle,
  PetId,
  PetState,
  PlayableCharacterId,
  PlayerState,
  Projectile,
} from './types';
import { createMetroidWorld } from './world';

const LOGICAL_HEIGHT = 720;
const GRAVITY = 1550;

interface BufferedInput {
  token: ComboToken;
  rawKey: string;
  time: number;
}

export class PoloDungeonEngine {
  private inputTarget: HTMLElement;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private externalLoop = false;
  private onHudUpdate: (snapshot: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private simTime = 0;
  private hitstopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  private phase: GamePhase = 'TITLE_MENU';
  private selectedCharacter: PlayableCharacterId = 'efrain';
  private selectedPetId: PetId | null = null;
  private world: MetroidWorldData;
  private player: PlayerState;
  private pet: PetState | null = null;
  private hotfixes: HotfixMinion[] = [];
  private miniBoss: MiniBossState;
  private boss: BossState;
  private projectiles: Projectile[] = [];
  private lootDrops: LootDrop[] = [];
  private particles: Particle[] = [];
  private nextProjId = 1;
  private nextDropId = 1;
  private nextHotfixId = 1;

  private elapsedSeconds = 0;
  private bugsSquashed = 0;
  private totalBugs = 0;
  private revivesRemaining = 1;
  private bannerText: string | null = null;
  private bannerTimer = 0;

  private visitedZones = new Set<string>(['lobby']);
  private discoveredTerminals = new Set<string>(['term_lobby']);
  private activeTerminalId = 'term_lobby';
  private brokenWalls = new Set<string>();
  private openedChests = new Set<string>();
  private memorizedSpells: SpellId[] = [];
  private inputBuffer: BufferedInput[] = [];

  private camX = 0;
  private camY = 580;
  private viewW = 1280;
  private viewH = LOGICAL_HEIGHT;
  private hudSyncTimer = 0;

  private held = new Set<string>();
  private virtualHeld = new Set<string>();
  private lastTouchTimestamp = -1000;
  private jumpJustPressed = false;
  private meleeJustPressed = false;
  private throwJustPressed = false;
  private dashJustPressed = false;
  private interactJustPressed = false;
  private dropThroughTimer = 0;

  constructor(
    target: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    options?: { externalLoop?: boolean }
  ) {
    this.inputTarget = target;
    this.externalLoop = Boolean(options?.externalLoop);
    if (target instanceof HTMLCanvasElement && !this.externalLoop) {
      this.canvas = target;
      const context = target.getContext('2d');
      if (!context) {
        throw new Error('Could not initialize 2D canvas context');
      }
      this.ctx = context;
    }
    this.onHudUpdate = onHudUpdate;

    preloadCharacterFaces();
    if (!this.externalLoop) {
      preloadWorldTextures();
    }

    this.memorizedSpells = loadMemorizedSpells();
    this.world = createMetroidWorld();
    this.totalBugs = this.world.enemies.filter((e) => !e.isMinion).length;
    this.player = this.createPlayer(this.selectedCharacter);
    this.pet = this.selectedPetId ? this.createPet(this.selectedPetId) : null;
    this.miniBoss = this.createMiniBoss();
    this.boss = this.createBoss();
    this.camX = Math.max(0, this.player.x - this.viewW * 0.45);
    this.camY = Math.max(0, Math.min(this.world.height - LOGICAL_HEIGHT, this.player.y - LOGICAL_HEIGHT * 0.55));

    this.bindEvents();
    this.handleResize();
    this.emitHud(true);
  }

  private createPlayer(charId: PlayableCharacterId): PlayerState {
    const def = CHARACTERS[charId];
    const starterArmor = ARMORS.dev_hoodie;
    const maxHp = def.maxHp + starterArmor.hpBonus;

    return {
      characterId: charId,
      x: this.world.spawnX,
      y: this.world.spawnY,
      w: def.widthPx,
      h: def.heightPx,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: maxHp,
      maxHp,
      mp: 100,
      maxMp: 100,
      stamina: 100,
      maxStamina: 100,
      grounded: false,
      crouching: false,
      sprinting: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      doubleJumpUnlocked: false,
      airDashUnlocked: false,
      airJumpsLeft: 0,
      airDashCooldown: 0,
      airDashTimer: 0,
      meleeCooldown: 0,
      meleeSwingTimer: 0,
      meleeHitIds: new Set<string>(),
      throwCooldown: 0,
      throwAnimTimer: 0,
      invincibleTimer: 0,
      titanTimer: 0,
      scaleMultiplier: 1,
      invulnTimer: 0,
      hitFlash: 0,
      squashX: 1,
      squashY: 1,
      animTime: 0,
      stepTimer: 0,
      onPlatformId: null,
      lastSafeX: this.world.spawnX,
      lastSafeY: this.world.spawnY,
      equippedWeaponId: 'stock_keyboard',
      equippedArmorId: 'dev_hoodie',
      ownedWeapons: ['stock_keyboard'],
      ownedArmors: ['dev_hoodie'],
    };
  }

  private createMiniBoss(): MiniBossState {
    return {
      active: true,
      awakened: false,
      defeated: false,
      x: 4680,
      y: 474,
      w: 72,
      h: 86,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: 32,
      maxHp: 32,
      action: 'IDLE',
      actionTimer: 1.0,
      burstIndex: 0,
      keycapsLeft: 0,
      keycapTimer: 0,
      beamTimer: 0,
      beamDuration: 1.15,
      beamDir: -1,
      hitFlash: 0,
      grounded: true,
      animTime: 0,
    };
  }

  private createBoss(): BossState {
    return {
      active: true,
      awakened: false,
      defeated: false,
      x: 5000,
      y: 1180 - YELLOW_BALL_BOSS_DEF.heightPx - 14,
      w: YELLOW_BALL_BOSS_DEF.widthPx,
      h: YELLOW_BALL_BOSS_DEF.heightPx,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: YELLOW_BALL_BOSS_DEF.maxHp,
      maxHp: YELLOW_BALL_BOSS_DEF.maxHp,
      phase2: false,
      action: 'IDLE',
      actionTimer: 0.9,
      patternIndex: 0,
      grounded: false,
      hitFlash: 0,
      invulnTimer: 0,
      squashX: 1,
      squashY: 1,
      animTime: 0,
      spinCooldownTimer: 7.5,
      spinActiveTimer: 0,
      spinAngle: 0,
      spiralAngle: 0,
      spiralShotTimer: 0,
      burstShotsLeft: 0,
      recoilTimer: 0,
      muzzleFlashTimer: 0,
    };
  }

  public start(): void {
    if (this.externalLoop || this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stepFrame(dt: number): void {
    const clamped = Math.min(Math.max(dt, 0), 0.05);
    if (clamped <= 0) return;
    this.update(clamped);
  }

  private createPet(petId: PetId): PetState {
    const def = PETS[petId];
    const p = this.player;
    const isHover = petId === 'ai_drone';
    return {
      id: petId,
      x: p.x + p.w / 2 - p.facing * 42 - def.widthPx / 2,
      y: isHover ? p.y - 6 : p.y + p.h - def.heightPx,
      w: def.widthPx,
      h: def.heightPx,
      vx: 0,
      vy: 0,
      facing: p.facing,
      action: 'FOLLOW',
      actionTimer: 0,
      attackCooldown: 0.4,
      specialCooldown: def.specialMinInterval + Math.random() * (def.specialMaxInterval - def.specialMinInterval),
      animTime: 0,
      targetX: p.x,
      targetY: p.y,
      barrageShotsLeft: 0,
      barrageTimer: 0,
      missileHitDone: false,
      hesitateTimer: 0.6,
    };
  }

  private snapPetToPlayer(burst = false): void {
    if (!this.pet) return;
    const p = this.player;
    const isHover = this.pet.id === 'ai_drone';
    this.pet.x = p.x + p.w / 2 - p.facing * 42 - this.pet.w / 2;
    this.pet.y = isHover ? p.y - 6 : p.y + p.h - this.pet.h;
    this.pet.vx = 0;
    this.pet.vy = 0;
    this.pet.facing = p.facing;
    this.pet.action = 'FOLLOW';
    this.pet.actionTimer = 0;
    this.pet.barrageShotsLeft = 0;
    this.pet.hesitateTimer = 0.4;
    if (burst) {
      this.spawnBurst(this.pet.x + this.pet.w / 2, this.pet.y + this.pet.h / 2, PETS[this.pet.id].accentColor, 8);
    }
  }

  public getRenderState(): EngineRenderState {
    return {
      phase: this.phase,
      simTime: this.simTime,
      world: this.world,
      player: this.player,
      pet: this.pet,
      hotfixes: this.hotfixes,
      miniBoss: this.miniBoss,
      boss: this.boss,
      projectiles: this.projectiles,
      lootDrops: this.lootDrops,
      particles: this.particles,
      discoveredTerminals: this.discoveredTerminals,
      activeTerminalId: this.activeTerminalId,
      nearTerminalId: this.getNearTerminalId(),
      currentZoneId: this.getCurrentZone().id,
      camX: this.camX,
      camY: this.camY,
      viewW: this.viewW,
      shakeTimer: this.shakeTimer,
      shakeIntensity: this.shakeIntensity,
    };
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
  }

  public setCharacter(id: PlayableCharacterId): void {
    this.selectedCharacter = id;
    if (this.phase === 'TITLE_MENU') {
      this.player = this.createPlayer(id);
      this.snapPetToPlayer();
      this.emitHud(true);
    }
  }

  public setPet(petId: PetId | null): void {
    this.selectedPetId = petId;
    if (this.phase === 'TITLE_MENU') {
      this.pet = petId ? this.createPet(petId) : null;
      this.hotfixes = [];
      this.emitHud(true);
    }
  }

  public startGame(charId?: PlayableCharacterId, petId?: PetId | null): void {
    if (charId) {
      this.selectedCharacter = charId;
    }
    if (petId !== undefined) {
      this.selectedPetId = petId;
    }
    soundEngine.unlock();
    this.resetWorld();
    this.phase = 'PLAYING';
    this.showBanner('HQ LOBBY HUB · EXPLORE VAULT FOR DOUBLE JUMP · [M] MAP · [I] EQUIP', 3.4);
    this.emitHud(true);
  }

  private resetWorld(): void {
    this.world = createMetroidWorld();
    this.totalBugs = this.world.enemies.filter((e) => !e.isMinion).length;
    this.elapsedSeconds = 0;
    this.bugsSquashed = 0;
    this.revivesRemaining = 1;
    this.visitedZones = new Set<string>(['lobby']);
    this.discoveredTerminals = new Set<string>(['term_lobby']);
    this.activeTerminalId = 'term_lobby';
    this.brokenWalls.clear();
    this.openedChests.clear();
    this.inputBuffer = [];

    this.player = this.createPlayer(this.selectedCharacter);
    this.pet = this.selectedPetId ? this.createPet(this.selectedPetId) : null;
    this.hotfixes = [];
    this.miniBoss = this.createMiniBoss();
    this.boss = this.createBoss();
    this.projectiles = [];
    this.lootDrops = [];
    this.particles = [];
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.camX = Math.max(0, this.player.x - this.viewW * 0.45);
    this.camY = Math.max(0, Math.min(this.world.height - LOGICAL_HEIGHT, this.player.y - LOGICAL_HEIGHT * 0.55));
    this.held.clear();
    this.jumpJustPressed = false;
    this.meleeJustPressed = false;
    this.throwJustPressed = false;
    this.dashJustPressed = false;
    this.interactJustPressed = false;
  }

  public respawnAtActiveTerminal(): void {
    soundEngine.unlock();
    const term = this.world.terminals.find((t) => t.id === this.activeTerminalId) ?? this.world.terminals[0];
    const p = this.player;
    p.x = term.x - p.w / 2;
    p.y = term.y - p.h - 2;
    p.vx = 0;
    p.vy = 0;
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    p.stamina = p.maxStamina;
    p.invulnTimer = 1.6;
    p.hitFlash = 0;
    p.airJumpsLeft = p.doubleJumpUnlocked ? 1 : 0;
    p.lastSafeX = p.x;
    p.lastSafeY = p.y;
    this.revivesRemaining = 1;
    this.projectiles = [];
    this.hotfixes = [];
    this.snapPetToPlayer();

    // Reset un-defeated boss locks cleanly if respawning out of arena
    if (!this.miniBoss.defeated) {
      this.miniBoss = this.createMiniBoss();
      const mg = this.world.platforms.find((pl) => pl.id === 'miniboss_gate');
      if (mg) mg.active = false;
    }
    if (!this.boss.defeated) {
      this.boss = this.createBoss();
      const bg = this.world.platforms.find((pl) => pl.id === 'boss-gate');
      if (bg) bg.active = false;
    }

    this.phase = 'PLAYING';
    soundEngine.playFastTravel();
    this.showBanner(`RESPAWNED AT ${term.name.toUpperCase()}`, 2.2);
    this.emitHud(true);
  }

  public warpToTerminal(terminalId: string): void {
    if (!this.discoveredTerminals.has(terminalId)) return;
    const term = this.world.terminals.find((t) => t.id === terminalId);
    if (!term) return;

    // Prevent warping out of locked active boss fights unless boss defeated
    if ((this.boss.awakened && !this.boss.defeated) || (this.miniBoss.awakened && !this.miniBoss.defeated)) {
      this.showBanner('CANNOT FAST TRAVEL DURING BOSS LOCKDOWN!', 2.0);
      return;
    }

    const p = this.player;
    p.x = term.x - p.w / 2;
    p.y = term.y - p.h - 2;
    p.vx = 0;
    p.vy = 0;
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    p.lastSafeX = p.x;
    p.lastSafeY = p.y;
    this.activeTerminalId = term.id;
    this.visitedZones.add(term.zoneId);
    this.projectiles = [];
    this.hotfixes = [];
    this.snapPetToPlayer(true);
    this.camX = Math.max(0, Math.min(this.world.width - this.viewW, p.x - this.viewW * 0.45));
    this.camY = Math.max(0, Math.min(this.world.height - LOGICAL_HEIGHT, p.y - LOGICAL_HEIGHT * 0.55));
    this.phase = 'PLAYING';
    soundEngine.playFastTravel();
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#10B981', 20, 'WARPED!');
    this.showBanner(`FAST TRAVELED TO ${term.name.toUpperCase()}`, 2.2);
    this.emitHud(true);
  }

  public equipWeapon(id: WeaponId): void {
    if (!this.player.ownedWeapons.includes(id)) return;
    this.player.equippedWeaponId = id;
    soundEngine.playPickup();
    this.emitHud(true);
  }

  public equipArmor(id: ArmorId): void {
    if (!this.player.ownedArmors.includes(id)) return;
    const def = CHARACTERS[this.player.characterId];
    const oldMax = this.player.maxHp;
    const newArmor = ARMORS[id];
    const newMax = def.maxHp + newArmor.hpBonus;
    this.player.equippedArmorId = id;
    this.player.maxHp = newMax;
    if (newMax > oldMax) {
      this.player.hp = Math.min(newMax, this.player.hp + (newMax - oldMax));
    } else {
      this.player.hp = Math.min(newMax, this.player.hp);
    }
    soundEngine.playPickup();
    this.emitHud(true);
  }

  public resolveReviveQuiz(success: boolean): void {
    if (this.phase !== 'QUIZ_REVIVE') return;
    this.revivesRemaining = 0;
    this.held.clear();

    if (success) {
      const p = this.player;
      p.hp = Math.max(2, Math.ceil(p.maxHp * 0.65));
      p.mp = Math.max(p.mp, 50);
      p.x = p.lastSafeX;
      p.y = p.lastSafeY - 8;
      p.vx = 0;
      p.vy = 0;
      p.invulnTimer = 2.6;
      p.hitFlash = 0;
      p.airJumpsLeft = p.doubleJumpUnlocked ? 1 : 0;
      this.projectiles = this.projectiles.filter((pr) => pr.fromPlayer);
      this.hotfixes = [];
      this.snapPetToPlayer();
      this.phase = 'PLAYING';
      soundEngine.playRevive();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#10B981', 22, 'REVIVED!');
      this.showBanner('QUIZ SOLVED · REVIVED WITH INVULNERABILITY', 2.6);
      this.emitHud(true);
    } else {
      this.phase = 'GAME_OVER';
      soundEngine.playGameOver();
      this.emitHud(true);
    }
  }

  public toggleMap(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'MAP_VIEW';
      this.held.clear();
      this.virtualHeld.clear();
      this.emitHud(true);
    } else if (this.phase === 'MAP_VIEW') {
      this.phase = 'PLAYING';
      this.emitHud(true);
    }
  }

  public toggleInventory(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'INVENTORY';
      this.held.clear();
      this.virtualHeld.clear();
      this.emitHud(true);
    } else if (this.phase === 'INVENTORY') {
      this.phase = 'PLAYING';
      this.emitHud(true);
    }
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.held.clear();
      this.virtualHeld.clear();
      this.emitHud(true);
    } else if (this.phase === 'PAUSED' || this.phase === 'MAP_VIEW' || this.phase === 'INVENTORY') {
      this.phase = 'PLAYING';
      this.emitHud(true);
    }
  }

  public returnToTitle(): void {
    this.held.clear();
    this.virtualHeld.clear();
    this.resetWorld();
    this.phase = 'TITLE_MENU';
    this.emitHud(true);
  }

  public toggleMute(): boolean {
    const muted = soundEngine.toggleMute();
    this.emitHud(true);
    return muted;
  }

  // --- Virtual Touch Input API (Mobile / Tablet Controls) ---
  public setVirtualDirection(dir: 'left' | 'right' | 'up' | 'down', pressed: boolean): void {
    const codeMap: Record<'left' | 'right' | 'up' | 'down', string> = {
      left: 'KeyA',
      right: 'KeyD',
      up: 'KeyW',
      down: 'KeyS',
    };
    const code = codeMap[dir];
    const wasPressed = this.virtualHeld.has(code);

    if (!pressed) {
      this.virtualHeld.delete(code);
      return;
    }

    this.virtualHeld.add(code);
    if (this.phase !== 'PLAYING' || wasPressed) return;

    if (dir === 'up') {
      this.pushComboInput('U', code);
    } else if (dir === 'down') {
      this.pushComboInput('D', code);
    } else if (dir === 'right') {
      this.pushComboInput(this.player.facing === 1 ? 'F' : 'B', code);
      if (this.player.airDashTimer <= 0) {
        this.player.facing = 1;
      }
    } else if (dir === 'left') {
      this.pushComboInput(this.player.facing === -1 ? 'F' : 'B', code);
      if (this.player.airDashTimer <= 0) {
        this.player.facing = -1;
      }
    }
  }

  public setVirtualSprint(pressed: boolean): void {
    if (pressed) {
      this.virtualHeld.add('ShiftLeft');
    } else {
      this.virtualHeld.delete('ShiftLeft');
    }
  }

  public triggerJump(pressed: boolean): void {
    if (this.phase !== 'PLAYING') return;
    if (pressed) {
      this.jumpJustPressed = true;
    } else if (this.player.vy < -220 && this.player.airDashTimer <= 0) {
      this.player.vy *= 0.58;
    }
  }

  public triggerMelee(): void {
    if (this.phase !== 'PLAYING') return;
    this.meleeJustPressed = true;
  }

  public triggerThrow(): void {
    if (this.phase !== 'PLAYING') return;
    this.throwJustPressed = true;
    this.pushComboInput('CAST', 'KeyF');
  }

  public triggerDash(): void {
    if (this.phase !== 'PLAYING') return;
    this.dashJustPressed = true;
  }

  public triggerInteract(): void {
    if (this.phase !== 'PLAYING') return;
    this.interactJustPressed = true;
  }

  public castSpell(spellId: SpellId): boolean {
    if (this.phase !== 'PLAYING') return false;
    return this.tryCastSpell(spellId);
  }

  public clearVirtualInputs(): void {
    this.virtualHeld.clear();
  }

  private showBanner(text: string, duration = 2.4): void {
    this.bannerText = text;
    this.bannerTimer = duration;
    this.emitHud(true);
  }

  // --- Event Listeners ---
  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;

    if (
      ['Space', 'Tab', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyF', 'KeyJ', 'KeyK', 'KeyM', 'KeyI', 'ShiftLeft', 'ShiftRight'].includes(
        code
      )
    ) {
      if (this.phase === 'PLAYING' || this.phase === 'MAP_VIEW' || this.phase === 'INVENTORY') {
        e.preventDefault();
      }
    }

    if (code === 'Escape') {
      if (this.phase === 'PLAYING' || this.phase === 'PAUSED' || this.phase === 'MAP_VIEW' || this.phase === 'INVENTORY') {
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyM' && (this.phase === 'PLAYING' || this.phase === 'MAP_VIEW')) {
      this.toggleMap();
      return;
    }

    if ((code === 'KeyI' || code === 'Tab') && (this.phase === 'PLAYING' || this.phase === 'INVENTORY')) {
      this.toggleInventory();
      return;
    }

    if (this.phase !== 'PLAYING') return;

    if (!this.held.has(code)) {
      if (code === 'Space') {
        this.jumpJustPressed = true;
      }
      if (code === 'KeyJ') {
        this.meleeJustPressed = true;
      }
      if (code === 'KeyF') {
        this.throwJustPressed = true;
        this.pushComboInput('CAST', code);
      }
      if (code === 'KeyK' || ((code === 'ShiftLeft' || code === 'ShiftRight') && !this.player.grounded)) {
        this.dashJustPressed = true;
      }
      if (code === 'KeyE') {
        this.interactJustPressed = true;
      }

      // Directional tokens for combo spells + instant facing update
      if (code === 'KeyW' || code === 'ArrowUp') {
        this.pushComboInput('U', code);
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        this.pushComboInput('D', code);
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        this.pushComboInput(this.player.facing === 1 ? 'F' : 'B', code);
        if (this.player.airDashTimer <= 0) {
          this.player.facing = 1;
        }
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        this.pushComboInput(this.player.facing === -1 ? 'F' : 'B', code);
        if (this.player.airDashTimer <= 0) {
          this.player.facing = -1;
        }
      }
    }
    this.held.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.held.delete(e.code);
    if (e.code === 'Space' && this.phase === 'PLAYING' && this.player.vy < -220 && this.player.airDashTimer <= 0) {
      this.player.vy *= 0.58;
    }
  };

  private onTouchStart = () => {
    this.lastTouchTimestamp = performance.now();
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'PLAYING') return;
    if (performance.now() - this.lastTouchTimestamp < 650) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, [data-touch-control="true"]')) return;

    if (e.button === 0) {
      this.meleeJustPressed = true;
    } else if (e.button === 2) {
      this.dashJustPressed = true;
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onBlur = () => {
    this.held.clear();
    this.virtualHeld.clear();
  };

  private handleResize = () => {
    const parent = this.canvas ? this.canvas.parentElement : this.inputTarget;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    if (this.canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(w * dpr));
      this.canvas.height = Math.max(1, Math.floor(h * dpr));
    }

    this.viewH = LOGICAL_HEIGHT;
    this.viewW = Math.max(640, (w / Math.max(1, h)) * LOGICAL_HEIGHT);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('touchstart', this.onTouchStart, { passive: true });
    this.inputTarget.addEventListener('mousedown', this.onMouseDown);
    this.inputTarget.addEventListener('contextmenu', this.onContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('touchstart', this.onTouchStart);
    this.inputTarget.removeEventListener('mousedown', this.onMouseDown);
    this.inputTarget.removeEventListener('contextmenu', this.onContextMenu);
  }

  // --- Combo Spell Input Recognizer ---
  private pushComboInput(token: ComboToken, rawKey: string): void {
    const now = this.simTime;
    this.inputBuffer.push({ token, rawKey, time: now });
    this.inputBuffer = this.inputBuffer.filter((item) => now - item.time <= 1.35).slice(-10);

    // Check longest patterns first so 4-input combos aren't shadowed by shorter suffixes
    const orderedSpells = [...SPELLS].sort((a, b) => b.comboTokens.length - a.comboTokens.length);
    for (const spell of orderedSpells) {
      const len = spell.comboTokens.length;
      if (this.inputBuffer.length < len) continue;
      const tail = this.inputBuffer.slice(-len);

      const matchesRelative = tail.every((entry, idx) => entry.token === spell.comboTokens[idx]);
      const matchesLiteralDDSA =
        spell.id === 'titan_surge' &&
        tail.map((t) => t.rawKey).join(',') === 'KeyD,KeyD,KeyS,KeyA';

      if (matchesRelative || matchesLiteralDDSA) {
        if (this.tryCastSpell(spell.id)) {
          this.inputBuffer = [];
        }
        return;
      }
    }
  }

  private tryCastSpell(spellId: SpellId): boolean {
    const spell = SPELLS.find((s) => s.id === spellId);
    if (!spell) return false;
    const p = this.player;

    if (p.mp < spell.mpCost) {
      this.spawnBurst(p.x + p.w / 2, p.y - 8, '#94A3B8', 4, `NEED ${spell.mpCost} MP`);
      return false;
    }

    p.mp -= spell.mpCost;
    this.memorizedSpells = saveMemorizedSpell(spell.id);
    soundEngine.playSpellCast();

    if (spell.id === 'syntax_nova') {
      const atkBonus = WEAPONS[p.equippedWeaponId].atkBonus;
      for (const offset of [-16, 16]) {
        this.projectiles.push({
          id: this.nextProjId++,
          fromPlayer: true,
          style: 'nova_wave',
          x: p.x + p.w / 2 + p.facing * 20 - 16,
          y: p.y + p.h * 0.35 + offset - 18,
          w: 32,
          h: 36,
          vx: p.facing * 680,
          vy: 0,
          gravity: 0,
          damage: 3 + atkBonus,
          life: 1.5,
          rotation: 0,
          piercing: true,
          active: true,
        });
      }
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#10B981', 16, 'SYNTAX NOVA!');
      this.showBanner('SPELL · SYNTAX NOVA (MEMORIZED)', 2.0);
    } else if (spell.id === 'holy_cross_rain') {
      soundEngine.playHolyCrosses();
      this.triggerShake(5, 0.25);
      const startX = this.camX + 40;
      const span = Math.max(600, this.viewW - 80);
      const count = 14;
      for (let i = 0; i < count; i++) {
        const cx = startX + (span * i) / (count - 1) + (Math.random() - 0.5) * 30;
        const cy = this.camY - 40 - Math.random() * 220;
        this.projectiles.push({
          id: this.nextProjId++,
          fromPlayer: true,
          style: 'holy_cross',
          x: cx - 12,
          y: cy,
          w: 24,
          h: 36,
          vx: (Math.random() - 0.5) * 28,
          vy: 380 + Math.random() * 140,
          gravity: 220,
          damage: 2.8,
          life: 2.6,
          rotation: 0,
          active: true,
        });
      }
      this.spawnBurst(p.x + p.w / 2, p.y, '#FACC15', 16, 'AMEN!');
      this.showBanner('SPELL · HOLY CROSS RAIN (MEMORIZED)', 2.0);
    } else if (spell.id === 'espresso_heal') {
      const healed = Math.min(p.maxHp, p.hp + 2) - p.hp;
      p.hp = Math.min(p.maxHp, p.hp + 2);
      soundEngine.playPickup();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#F59E0B', 20, healed > 0 ? `+${healed} HP` : 'FULL HP');
      this.showBanner('SPELL · ESPRESSO HEAL (+2 HP)', 2.0);
    } else if (spell.id === 'aegis_shield') {
      p.invincibleTimer = 4.0;
      soundEngine.playInvincible();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#38BDF8', 20, 'AEGIS 4s!');
      this.showBanner('SPELL · AEGIS INVINCIBILITY (4s)', 2.2);
    } else if (spell.id === 'titan_surge') {
      p.titanTimer = 6.0;
      soundEngine.playTitanGrow();
      this.triggerShake(7, 0.3);
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#FB923C', 24, 'TITAN 4.00m!');
      this.showBanner('SPELL · TITAN 4.00m SURGE (D·D·S·A)', 2.4);
    }

    this.emitHud(true);
    return true;
  }

  // --- Simulation Update ---
  private update(dt: number): void {
    this.simTime += dt;

    if (this.phase === 'TITLE_MENU') {
      this.camX = 1800 + (Math.sin(this.simTime * 0.14) * 0.5 + 0.5) * 900;
      this.camY = 620;
      this.updateMovingPlatforms(dt);
      return;
    }

    if (this.phase !== 'PLAYING') {
      this.updateParticles(dt);
      return;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.emitHud(true);
      }
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.elapsedSeconds += dt;
    this.updateMovingPlatforms(dt);
    this.updatePlayer(dt);
    if (this.phase !== 'PLAYING') return;

    this.updateEnemies(dt);
    if (this.phase !== 'PLAYING') return;

    this.updateMiniBoss(dt);
    if (this.phase !== 'PLAYING') return;

    this.updateBoss(dt);
    if (this.phase !== 'PLAYING') return;

    this.updatePet(dt);
    if (this.phase !== 'PLAYING') return;

    this.updateHotfixes(dt);
    if (this.phase !== 'PLAYING') return;

    this.updateProjectiles(dt);
    if (this.phase !== 'PLAYING') return;

    this.updateChestsAndLoot(dt);
    this.updatePickups();
    this.updateTerminals();
    this.updateHazards();
    this.updateParticles(dt);
    this.updateZoneTracking();
    this.updateCamera(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud(false);
    }

    this.jumpJustPressed = false;
    this.meleeJustPressed = false;
    this.throwJustPressed = false;
    this.dashJustPressed = false;
    this.interactJustPressed = false;
  }

  private updateMovingPlatforms(dt: number): void {
    for (const plat of this.world.platforms) {
      if (plat.kind === 'bounce') {
        if (plat.bounceAnimTimer && plat.bounceAnimTimer > 0) {
          plat.bounceAnimTimer = Math.max(0, plat.bounceAnimTimer - dt);
        }
        continue;
      }
      if (plat.kind !== 'moving' || plat.originX === undefined || plat.originY === undefined) continue;
      const prevX = plat.x;
      const prevY = plat.y;
      const offset =
        Math.sin(this.simTime * (plat.moveSpeed ?? 1.5) + (plat.movePhase ?? 0)) * (plat.moveRange ?? 80);

      if (plat.moveAxis === 'x') {
        plat.x = plat.originX + offset;
      } else {
        plat.y = plat.originY + offset;
      }

      plat.vx = (plat.x - prevX) / Math.max(0.0001, dt);
      plat.vy = (plat.y - prevY) / Math.max(0.0001, dt);
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const def = CHARACTERS[p.characterId];
    p.animTime += dt;

    p.mp = Math.min(p.maxMp, p.mp + 4.5 * dt);

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (p.throwCooldown > 0) p.throwCooldown = Math.max(0, p.throwCooldown - dt);
    if (p.throwAnimTimer > 0) p.throwAnimTimer = Math.max(0, p.throwAnimTimer - dt);
    if (p.meleeCooldown > 0) p.meleeCooldown = Math.max(0, p.meleeCooldown - dt);
    if (p.meleeSwingTimer > 0) p.meleeSwingTimer = Math.max(0, p.meleeSwingTimer - dt);
    if (p.airDashCooldown > 0) p.airDashCooldown = Math.max(0, p.airDashCooldown - dt);
    if (p.airDashTimer > 0) p.airDashTimer = Math.max(0, p.airDashTimer - dt);
    if (p.invincibleTimer > 0) p.invincibleTimer = Math.max(0, p.invincibleTimer - dt);
    if (p.titanTimer > 0) p.titanTimer = Math.max(0, p.titanTimer - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);

    const targetScale = p.titanTimer > 0 ? 2.0 : 1.0;
    if (Math.abs(p.scaleMultiplier - targetScale) > 0.005) {
      const oldBottom = p.y + p.h;
      const oldCenterX = p.x + p.w / 2;
      p.scaleMultiplier += (targetScale - p.scaleMultiplier) * Math.min(1, dt * 8);
      p.w = Math.round(def.widthPx * p.scaleMultiplier);
      p.h = Math.round(def.heightPx * p.scaleMultiplier);
      p.y = oldBottom - p.h;
      p.x = oldCenterX - p.w / 2;
    } else if (p.scaleMultiplier !== targetScale) {
      const oldBottom = p.y + p.h;
      const oldCenterX = p.x + p.w / 2;
      p.scaleMultiplier = targetScale;
      p.w = Math.round(def.widthPx * targetScale);
      p.h = Math.round(def.heightPx * targetScale);
      p.y = oldBottom - p.h;
      p.x = oldCenterX - p.w / 2;
    }

    const isTitan = p.scaleMultiplier > 1.3;

    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    if (p.grounded && p.onPlatformId) {
      const plat = this.world.platforms.find((pl) => pl.id === p.onPlatformId);
      if (plat && plat.vx !== undefined && plat.vy !== undefined) {
        p.x += plat.vx * dt;
        p.y += plat.vy * dt;
      }
    }

    const moveLeft =
      this.held.has('KeyA') ||
      this.held.has('ArrowLeft') ||
      this.virtualHeld.has('KeyA');
    const moveRight =
      this.held.has('KeyD') ||
      this.held.has('ArrowRight') ||
      this.virtualHeld.has('KeyD');
    const wantDown =
      this.held.has('KeyS') ||
      this.held.has('ArrowDown') ||
      this.virtualHeld.has('KeyS');
    const wantUp =
      this.held.has('KeyW') ||
      this.held.has('ArrowUp') ||
      this.virtualHeld.has('KeyW');
    const wantSprint =
      this.held.has('ShiftLeft') ||
      this.held.has('ShiftRight') ||
      this.virtualHeld.has('ShiftLeft');

    const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    if (dir !== 0 && p.airDashTimer <= 0) {
      p.facing = dir as 1 | -1;
    }

    p.crouching = wantDown && p.grounded && p.airDashTimer <= 0;

    // Air Dash activation!
    if (this.dashJustPressed && p.airDashUnlocked && p.airDashCooldown <= 0) {
      p.airDashTimer = 0.22;
      p.airDashCooldown = 0.72;
      p.vx = p.facing * 720;
      p.vy = 0;
      p.invulnTimer = Math.max(p.invulnTimer, 0.24);
      soundEngine.playAirDash();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#EC4899', 12, 'DASH');
    }

    if (p.airDashTimer > 0) {
      p.vx = p.facing * 720;
      p.vy = 0;
    } else {
      const minStaminaForSprint = p.sprinting ? 0.5 : 16;
      if (wantSprint && dir !== 0 && !p.crouching && p.stamina > minStaminaForSprint) {
        p.sprinting = true;
        p.stamina = Math.max(0, p.stamina - def.staminaDrain * dt);
      } else {
        p.sprinting = false;
        p.stamina = Math.min(p.maxStamina, p.stamina + def.staminaRegen * dt);
      }

      const giantSpeedFactor = isTitan ? 0.72 : 1;
      const targetSpeed =
        dir *
        def.baseSpeed *
        giantSpeedFactor *
        (p.sprinting ? def.sprintMultiplier : 1) *
        (p.crouching ? 0.45 : 1);

      const accel = p.grounded ? 18 : 11;
      p.vx += (targetSpeed - p.vx) * Math.min(1, dt * accel);
      if (Math.abs(p.vx) < 4 && dir === 0) p.vx = 0;
    }

    if (p.grounded) {
      p.coyoteTimer = 0.11;
      p.airJumpsLeft = p.doubleJumpUnlocked ? 1 : 0;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (this.jumpJustPressed) {
      if (wantDown && p.grounded && p.onPlatformId) {
        const plat = this.world.platforms.find((pl) => pl.id === p.onPlatformId);
        if (plat?.oneWay) {
          this.dropThroughTimer = 0.22;
          p.grounded = false;
          p.onPlatformId = null;
          p.y += 4;
          p.jumpBufferTimer = 0;
        } else {
          p.jumpBufferTimer = 0.12;
        }
      } else if (p.coyoteTimer <= 0 && p.doubleJumpUnlocked && p.airJumpsLeft > 0) {
        p.vy = def.jumpVelocity * 0.94;
        p.airJumpsLeft -= 1;
        p.jumpBufferTimer = 0;
        p.squashX = 0.8;
        p.squashY = 1.24;
        soundEngine.playDoubleJump();
        this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#38BDF8', 10);
      } else {
        p.jumpBufferTimer = 0.12;
      }
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
      p.vy = def.jumpVelocity;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
      p.onPlatformId = null;
      p.squashX = 0.82;
      p.squashY = 1.2;
      soundEngine.playJump(p.characterId === 'cantu');
      this.spawnDust(p.x + p.w / 2, p.y + p.h, 6);
    }

    if (p.grounded && Math.abs(p.vx) > 90) {
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = isTitan ? 0.36 : p.sprinting ? 0.2 : 0.31;
        soundEngine.playStep(p.sprinting, isTitan);
        if (isTitan) {
          this.triggerShake(2.2, 0.08);
          this.spawnDust(p.x + p.w / 2, p.y + p.h, 4);
        } else if (p.sprinting) {
          this.spawnDust(p.x + p.w / 2, p.y + p.h, 2);
        }
      }
    }

    // Melee Weapon Swing (Left-Click / J)
    if (this.meleeJustPressed && p.meleeCooldown <= 0) {
      const weapon = WEAPONS[p.equippedWeaponId];
      p.meleeCooldown = weapon.swingCooldown;
      p.meleeSwingTimer = 0.18;
      p.meleeHitIds.clear();
      soundEngine.playMeleeSlash();
    }

    if (p.meleeSwingTimer > 0) {
      this.checkMeleeHits();
    }

    // Ranged Code/Coffee Throw (F)
    if (this.throwJustPressed && p.throwCooldown <= 0) {
      p.throwCooldown = def.projectileCooldown;
      p.throwAnimTimer = 0.16;
      const aimUp = wantUp ? -140 : 0;
      const projScale = isTitan ? 1.75 : 1;
      const projX = p.x + p.w / 2 + p.facing * (18 * p.scaleMultiplier) - 10 * projScale;
      const projY = p.y + p.h * 0.38;
      const weaponBonus = WEAPONS[p.equippedWeaponId].atkBonus * 0.4;

      const projW = (def.projectileStyle === 'coffee' ? 18 : def.projectileStyle === 'error_404' ? 28 : 16) * projScale;
      const projH = (def.projectileStyle === 'coffee' ? 18 : def.projectileStyle === 'error_404' ? 16 : 14) * projScale;
      const baseVy = def.projectileStyle === 'coffee' ? -155 : def.projectileStyle === 'error_404' ? 0 : -25;

      this.projectiles.push({
        id: this.nextProjId++,
        fromPlayer: true,
        style: def.projectileStyle,
        x: projX,
        y: projY,
        w: projW,
        h: projH,
        vx: p.facing * def.projectileSpeed + p.vx * 0.25,
        vy: baseVy + aimUp,
        gravity: def.projectileGravity,
        damage: (isTitan ? def.projectileDamage * 2 : def.projectileDamage) + weaponBonus,
        life: 1.4,
        rotation: 0,
        scale: projScale,
        active: true,
      });

      soundEngine.playThrow(def.projectileStyle);
    }

    if (p.airDashTimer <= 0) {
      p.vy = Math.min(980, p.vy + GRAVITY * dt);
    }

    p.x += p.vx * dt;
    this.resolveHorizontalCollisions(p);

    const wasGrounded = p.grounded;
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    p.grounded = false;
    p.onPlatformId = null;

    this.resolveVerticalCollisions(p, prevBottom, wasGrounded);

    if (p.grounded && p.onPlatformId) {
      const plat = this.world.platforms.find((pl) => pl.id === p.onPlatformId);
      if (plat && plat.kind !== 'moving') {
        p.lastSafeX = Math.max(plat.x + 12, Math.min(plat.x + plat.w - p.w - 12, p.x));
        p.lastSafeY = plat.y - p.h;
      }
    }

    if (p.y > this.world.height + 80) {
      this.damagePlayer(99, 0, true);
    }
  }

  private checkMeleeHits(): void {
    const p = this.player;
    const weapon = WEAPONS[p.equippedWeaponId];
    const isTitan = p.scaleMultiplier > 1.3;
    const reach = weapon.rangePx * (isTitan ? 1.55 : 1);
    const dmg = weapon.atkBonus * (isTitan ? 2 : 1);

    const hitX = p.facing === 1 ? p.x + p.w * 0.45 : p.x + p.w * 0.55 - reach;
    const hitY = p.y - 6;
    const hitW = reach;
    const hitH = p.h + 12;

    for (const e of this.world.enemies) {
      if (!e.alive || p.meleeHitIds.has(e.id)) continue;
      if (rectsOverlap(hitX, hitY, hitW, hitH, e.x, e.y, e.w, e.h)) {
        p.meleeHitIds.add(e.id);
        p.mp = Math.min(p.maxMp, p.mp + 6);
        this.damageEnemy(e, dmg);
      }
    }

    if (this.miniBoss.awakened && !this.miniBoss.defeated && !p.meleeHitIds.has('miniboss')) {
      if (rectsOverlap(hitX, hitY, hitW, hitH, this.miniBoss.x, this.miniBoss.y, this.miniBoss.w, this.miniBoss.h)) {
        p.meleeHitIds.add('miniboss');
        p.mp = Math.min(p.maxMp, p.mp + 6);
        this.damageMiniBoss(dmg);
      }
    }

    if (this.boss.awakened && !this.boss.defeated) {
      if (!p.meleeHitIds.has('boss') && rectsOverlap(hitX, hitY, hitW, hitH, this.boss.x, this.boss.y, this.boss.w, this.boss.h)) {
        p.meleeHitIds.add('boss');
        p.mp = Math.min(p.maxMp, p.mp + 6);
        this.damageBoss(dmg, false);
      }
    }
  }

  private resolveHorizontalCollisions(p: PlayerState): void {
    for (const plat of this.world.platforms) {
      if (plat.oneWay || plat.kind === 'bounce') continue;
      if ((plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') && !plat.active) {
        continue;
      }

      if (rectsOverlap(p.x, p.y + 4, p.w, p.h - 8, plat.x, plat.y, plat.w, plat.h)) {
        // Air Dash shatters Cracked Firewalls permanently!
        if (plat.kind === 'cracked_firewall' && p.airDashTimer > 0) {
          plat.active = false;
          this.brokenWalls.add(plat.id);
          soundEngine.playWallBreak();
          this.triggerShake(9, 0.28);
          this.spawnBurst(plat.x + plat.w / 2, plat.y + plat.h / 2, '#F59E0B', 28, 'FIREWALL SHATTERED!');
          this.showBanner('CRACKED FIREWALL DESTROYED · NEW PATH OPEN!', 2.6);
          this.emitHud(true);
          continue;
        }

        if (p.vx > 0) {
          p.x = plat.x - p.w;
          p.vx = 0;
        } else if (p.vx < 0) {
          p.x = plat.x + plat.w;
          p.vx = 0;
        }
      }
    }
  }

  private resolveVerticalCollisions(p: PlayerState, prevBottom: number, wasGrounded: boolean): void {
    for (const plat of this.world.platforms) {
      if ((plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') && !plat.active) {
        continue;
      }

      if (plat.kind === 'bounce') {
        if (
          p.vy >= 0 &&
          prevBottom <= plat.y + plat.h + 4 &&
          p.x + p.w > plat.x + 2 &&
          p.x < plat.x + plat.w - 2 &&
          p.y + p.h >= plat.y &&
          p.y + p.h <= plat.y + plat.h + 16
        ) {
          p.y = plat.y - p.h;
          p.vy = plat.bounceVelocity ?? -980;
          p.grounded = false;
          p.onPlatformId = null;
          p.airJumpsLeft = p.doubleJumpUnlocked ? 1 : 0;
          p.squashX = 0.78;
          p.squashY = 1.28;
          plat.bounceAnimTimer = 0.35;
          soundEngine.playBouncePad();
          this.spawnBurst(p.x + p.w / 2, plat.y, '#34D399', 10, 'SPRING!');
        }
        continue;
      }

      if (plat.oneWay) {
        if (this.dropThroughTimer > 0) continue;
        if (
          p.vy >= 0 &&
          prevBottom <= plat.y + 12 &&
          p.x + p.w > plat.x + 2 &&
          p.x < plat.x + plat.w - 2 &&
          p.y + p.h >= plat.y &&
          p.y + p.h <= plat.y + plat.h + 18
        ) {
          p.y = plat.y - p.h;
          if (!wasGrounded && p.vy > 220) {
            p.squashX = 1.22;
            p.squashY = 0.82;
            this.spawnDust(p.x + p.w / 2, p.y + p.h, 5);
          }
          p.vy = 0;
          p.grounded = true;
          p.onPlatformId = plat.id;
        }
        continue;
      }

      if (rectsOverlap(p.x + 2, p.y, p.w - 4, p.h, plat.x, plat.y, plat.w, plat.h)) {
        if (p.vy >= 0) {
          p.y = plat.y - p.h;
          if (!wasGrounded && p.vy > 220) {
            p.squashX = 1.22;
            p.squashY = 0.82;
            this.spawnDust(p.x + p.w / 2, p.y + p.h, 5);
          }
          p.vy = 0;
          p.grounded = true;
          p.onPlatformId = plat.id;
        } else if (p.vy < 0) {
          p.y = plat.y + plat.h;
          p.vy = 0;
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const prevPlayerBottom = p.y + p.h - p.vy * dt;
    const isShielded = p.invincibleTimer > 0;
    const isTitan = p.scaleMultiplier > 1.3;
    const playerCenterX = p.x + p.w / 2;
    const playerCenterY = p.y + p.h / 2;
    const initialCount = this.world.enemies.length;

    for (let idx = 0; idx < initialCount; idx++) {
      const e = this.world.enemies[idx];
      if (!e || !e.alive) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      const enemyCenterX = e.x + e.w / 2;
      const enemyCenterY = e.y + e.h / 2;
      const distX = Math.abs(playerCenterX - enemyCenterX);
      const distY = Math.abs(playerCenterY - enemyCenterY);

      if (e.kind === 'syntax_bug') {
        if (e.grounded === false) {
          e.vy = Math.min(880, e.vy + GRAVITY * dt);
          const prevBottom = e.y + e.h;
          e.x += e.vx * dt;
          for (const plat of this.world.platforms) {
            if (plat.oneWay) continue;
            if ((plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') && !plat.active) {
              continue;
            }
            if (rectsOverlap(e.x, e.y + 4, e.w, e.h - 8, plat.x, plat.y, plat.w, plat.h)) {
              if (e.vx > 0) {
                e.x = plat.x - e.w;
              } else {
                e.x = plat.x + plat.w;
              }
              e.vx = -e.vx * 0.5;
            }
          }

          e.y += e.vy * dt;
          for (const plat of this.world.platforms) {
            if ((plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') && !plat.active) {
              continue;
            }
            if (
              e.vy >= 0 &&
              prevBottom <= plat.y + 14 &&
              e.x + e.w > plat.x + 2 &&
              e.x < plat.x + plat.w - 2 &&
              e.y + e.h >= plat.y &&
              e.y + e.h <= plat.y + plat.h + 20
            ) {
              e.y = plat.y - e.h;
              e.vy = 0;
              e.grounded = true;
              e.originY = e.y;
              e.patrolMinX = Math.max(0, plat.x + 4);
              e.patrolMaxX = Math.min(this.world.width, plat.x + plat.w - 4);
              e.vx = (playerCenterX < e.x + e.w / 2 ? -1 : 1) * 110;
              break;
            }
          }

          if (e.y > this.world.height + 60) {
            e.alive = false;
            continue;
          }
        } else {
          if (distX < 340 && distY < 160) {
            const dir = playerCenterX < enemyCenterX ? -1 : 1;
            e.vx = dir * 125;
            e.facing = dir;
          } else if (Math.abs(e.vx) < 40) {
            e.vx = (e.facing ?? 1) * 95;
          }
          e.x += e.vx * dt;
          if (e.x <= e.patrolMinX) {
            e.x = e.patrolMinX;
            e.vx = Math.abs(e.vx);
            e.facing = 1;
          } else if (e.x + e.w >= e.patrolMaxX) {
            e.x = e.patrolMaxX - e.w;
            e.vx = -Math.abs(e.vx);
            e.facing = -1;
          }
        }
      } else if (e.kind === 'glitch_printer') {
        const facing: 1 | -1 = e.facing ?? (e.vx >= 0 ? 1 : -1);
        const inAggro = distX < 560 && distY < 240;

        if ((e.burstShotsLeft ?? 0) > 0) {
          e.burstTimer = (e.burstTimer ?? 0) - dt;
          if (e.burstTimer <= 0) {
            const shotIdx = 2 - (e.burstShotsLeft ?? 1);
            e.burstShotsLeft = (e.burstShotsLeft ?? 1) - 1;
            e.burstTimer = 0.16;
            this.projectiles.push({
              id: this.nextProjId++,
              fromPlayer: false,
              style: 'paper_jam',
              x: enemyCenterX + facing * 24 - 11,
              y: e.y + 16,
              w: 22,
              h: 16,
              vx: facing * (375 + shotIdx * 35),
              vy: -95 - shotIdx * 55,
              gravity: 160,
              damage: 1,
              life: 2.0,
              rotation: 0,
              active: true,
            });
            soundEngine.playPrinterJam();
          }
        }

        if (inAggro) {
          e.facing = playerCenterX < enemyCenterX ? -1 : 1;
          e.vx = distX > 165 ? e.facing * 70 : 0;

          if ((e.burstShotsLeft ?? 0) <= 0) {
            e.shootTimer = (e.shootTimer ?? 1.6) - dt;
            e.telegraphTimer = e.shootTimer <= 0.3 && e.shootTimer > 0 ? e.shootTimer : 0;
            if (e.shootTimer <= 0) {
              e.burstShotsLeft = 2;
              e.burstTimer = 0;
              e.shootTimer = 2.0 + Math.random() * 0.45;
              e.telegraphTimer = 0;
            }
          }
        } else {
          e.telegraphTimer = 0;
          if (Math.abs(e.vx) < 40) {
            e.vx = (e.facing ?? 1) * 80;
          }
        }

        e.x += e.vx * dt;
        const maxLeft = Math.max(e.patrolMinX, e.patrolMaxX - e.w);
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          if (!inAggro) {
            e.vx = Math.abs(e.vx) || 80;
            e.facing = 1;
          } else {
            e.vx = 0;
          }
        } else if (e.x >= maxLeft) {
          e.x = maxLeft;
          if (!inAggro) {
            e.vx = -(Math.abs(e.vx) || 80);
            e.facing = -1;
          } else {
            e.vx = 0;
          }
        } else if (!inAggro && Math.abs(e.vx) > 5) {
          e.facing = e.vx >= 0 ? 1 : -1;
        }
      } else if (e.kind === 'npc_ntt' || e.kind === 'npc_scm') {
        if ((e.meleeTimer ?? 0) > 0) e.meleeTimer = Math.max(0, (e.meleeTimer ?? 0) - dt);
        if ((e.bugThrowAnimTimer ?? 0) > 0) e.bugThrowAnimTimer = Math.max(0, (e.bugThrowAnimTimer ?? 0) - dt);
        if ((e.meleeSwingTimer ?? 0) > 0) e.meleeSwingTimer = Math.max(0, (e.meleeSwingTimer ?? 0) - dt);

        const facing: 1 | -1 = e.facing ?? (e.vx >= 0 ? 1 : -1);

        // Execute melee hitbox during active arc window
        if ((e.meleeSwingTimer ?? 0) > 0 && (e.meleeSwingTimer ?? 0) <= 0.19 && !e.meleeHitDone) {
          e.meleeHitDone = true;
          const reach = 74;
          const hitX = facing === 1 ? e.x + e.w * 0.45 : e.x + e.w * 0.55 - reach;
          if (rectsOverlap(hitX, e.y - 6, reach, e.h + 12, p.x + 2, p.y + 2, p.w - 4, p.h - 4)) {
            this.damagePlayer(1, facing * 260, false);
          }
          for (const hf of this.hotfixes) {
            if (!hf.alive) continue;
            if (rectsOverlap(hitX, e.y - 6, reach, e.h + 12, hf.x, hf.y, hf.w, hf.h)) {
              this.damageHotfix(hf, 1);
            }
          }
        }

        // Rapid-fire burst shots
        if ((e.burstShotsLeft ?? 0) > 0) {
          e.burstTimer = (e.burstTimer ?? 0) - dt;
          if (e.burstTimer <= 0) {
            e.burstShotsLeft = (e.burstShotsLeft ?? 1) - 1;
            e.burstTimer = 0.15;
            this.projectiles.push({
              id: this.nextProjId++,
              fromPlayer: false,
              style: e.kind === 'npc_ntt' ? 'npc_ntt_shot' : 'npc_scm_shot',
              x: enemyCenterX + facing * 22 - 10,
              y: e.y + 34,
              w: 20,
              h: 7,
              vx: facing * 455,
              vy: 0,
              gravity: 0,
              damage: 1,
              life: 1.8,
              rotation: 0,
              active: true,
            });
            soundEngine.playEnemyShoot();
          }
        }

        const inAggro = distX < 580 && distY < 240;
        if ((e.meleeSwingTimer ?? 0) > 0) {
          e.vx = 0;
        } else if (inAggro) {
          e.facing = playerCenterX < enemyCenterX ? -1 : 1;

          // Close-range melee (sword / keyboard)
          if (distX <= 86 && distY <= 84 && (e.meleeTimer ?? 0) <= 0) {
            e.meleeTimer = 1.38;
            e.meleeSwingTimer = 0.34;
            e.meleeHitDone = false;
            e.telegraphTimer = 0;
            e.vx = 0;
            soundEngine.playMeleeSlash();
          } else {
            // Advance gently toward combat spacing within platform patrol bounds
            if (distX > 125) {
              const stepSpeed = 92;
              e.vx = e.facing * stepSpeed;
            } else {
              e.vx = 0;
            }

            // Mid-range rapid shots
            if (distX > 78 && distX < 540 && distY < 185 && (e.burstShotsLeft ?? 0) <= 0) {
              e.shootTimer = (e.shootTimer ?? 1.8) - dt;
              e.telegraphTimer = e.shootTimer <= 0.28 && e.shootTimer > 0 ? e.shootTimer : 0;
              if (e.shootTimer <= 0) {
                e.burstShotsLeft = e.dropItem ? 3 : 2;
                e.burstTimer = 0;
                e.shootTimer = (e.dropItem ? 1.85 : 2.15) + Math.random() * 0.45;
                e.telegraphTimer = 0;
              }
            } else {
              e.telegraphTimer = 0;
            }
          }

          // NTT Exclusive: Throw live 2 HP red crab-bug!
          if (e.kind === 'npc_ntt' && distX < 560 && distY < 240) {
            e.bugThrowTimer = (e.bugThrowTimer ?? 3.6) - dt;
            if (e.bugThrowTimer <= 0) {
              let ownedAlive = 0;
              let totalBugsAlive = 0;
              for (const other of this.world.enemies) {
                if (other.alive && other.kind === 'syntax_bug') {
                  totalBugsAlive++;
                  if (other.ownerId === e.id) ownedAlive++;
                }
              }

              if (ownedAlive < 2 && totalBugsAlive < 8) {
                e.bugThrowTimer = 4.4 + Math.random() * 1.4;
                e.bugThrowAnimTimer = 0.34;
                const throwVx = e.facing * Math.min(285, Math.max(145, distX * 0.72));
                this.world.enemies.push({
                  id: `minion-bug-${this.nextDropId++}`,
                  kind: 'syntax_bug',
                  x: enemyCenterX + e.facing * 14 - 18,
                  y: e.y + 18,
                  w: 36,
                  h: 32,
                  vx: throwVx,
                  vy: -410,
                  hp: 2,
                  maxHp: 2,
                  patrolMinX: e.patrolMinX,
                  patrolMaxX: e.patrolMaxX,
                  originY: e.y + e.h - 32,
                  phase: Math.random() * 3,
                  hitFlash: 0,
                  alive: true,
                  facing: e.facing,
                  grounded: false,
                  isMinion: true,
                  ownerId: e.id,
                });
                this.spawnBurst(enemyCenterX + e.facing * 14, e.y + 18, '#EF4444', 6, 'BUG OUT!');
                soundEngine.playEnemyShoot();
              } else {
                e.bugThrowTimer = 1.0;
              }
            }
          }
        } else {
          e.telegraphTimer = 0;
          if (Math.abs(e.vx) < 40) {
            e.vx = (e.facing ?? 1) * 75;
          }
        }

        e.x += e.vx * dt;
        const maxLeft = Math.max(e.patrolMinX, e.patrolMaxX - e.w);
        if (e.x <= e.patrolMinX) {
          e.x = e.patrolMinX;
          if (!inAggro) {
            e.vx = Math.abs(e.vx) || 75;
            e.facing = 1;
          } else {
            e.vx = 0;
          }
        } else if (e.x >= maxLeft) {
          e.x = maxLeft;
          if (!inAggro) {
            e.vx = -(Math.abs(e.vx) || 75);
            e.facing = -1;
          } else {
            e.vx = 0;
          }
        } else if (!inAggro && Math.abs(e.vx) > 5) {
          e.facing = e.vx >= 0 ? 1 : -1;
        }
      }

      if (rectsOverlap(p.x + 3, p.y + 4, p.w - 6, p.h - 4, e.x, e.y, e.w, e.h)) {
        const stompRatio = e.kind === 'syntax_bug' ? 0.65 : 0.45;
        const isStomp = p.vy > 0 && prevPlayerBottom <= e.y + e.h * stompRatio;
        if (isStomp) {
          p.vy = -530;
          p.airJumpsLeft = p.doubleJumpUnlocked ? 1 : 0;
          p.squashX = 1.24;
          p.squashY = 0.8;
          this.hitstopTimer = 0.04;
          this.triggerShake(isTitan ? 8 : 5, 0.14);
          this.damageEnemy(e, isTitan ? 6 : 2);
          soundEngine.playStomp();
        } else if (isShielded || isTitan) {
          this.damageEnemy(e, isTitan ? 4 : 2);
          soundEngine.playStomp();
        } else {
          const knockDir = p.x + p.w / 2 < e.x + e.w / 2 ? -1 : 1;
          this.damagePlayer(1, knockDir * 290, false);
        }
      }
    }

    // Prune defeated thrown minion bugs so enemy list stays compact
    if (this.world.enemies.some((en) => !en.alive && en.isMinion)) {
      this.world.enemies = this.world.enemies.filter((en) => en.alive || !en.isMinion);
    }
  }

  private damageEnemy(e: Enemy, amount: number): void {
    e.hp -= amount;
    e.hitFlash = 0.14;
    this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#EF4444', 8);

    if (e.hp <= 0) {
      e.alive = false;
      if (!e.isMinion) {
        this.bugsSquashed += 1;
      }
      this.spawnBurst(
        e.x + e.w / 2,
        e.y + e.h / 2,
        '#10B981',
        e.isMinion ? 10 : 16,
        e.isMinion ? 'SQUASHED!' : 'KO!'
      );

      if (e.dropItem) {
        this.lootDrops.push({
          id: this.nextDropId++,
          x: e.x + e.w / 2,
          y: e.y + e.h / 2,
          vy: -220,
          loot: e.dropItem,
          collected: false,
        });
      } else if (!e.isMinion && Math.random() < 0.3) {
        this.world.pickups.push({
          id: `drop-${this.nextDropId++}`,
          x: e.x + e.w / 2,
          y: e.y + e.h - 14,
          kind: Math.random() < 0.5 ? 'coffee' : 'energy',
          collected: false,
          bobPhase: Math.random() * 2,
        });
      }
      this.emitHud(true);
    } else {
      soundEngine.playEnemyHit();
    }
  }

  // --- Mini-Boss: Living Laptop (QA Containment Lab) ---
  private updateMiniBoss(dt: number): void {
    const mb = this.miniBoss;
    const p = this.player;
    if (!mb.active || mb.defeated) return;

    mb.animTime += dt;
    if (mb.hitFlash > 0) mb.hitFlash = Math.max(0, mb.hitFlash - dt);

    if (!mb.awakened) {
      if (p.x >= this.world.miniBossTriggerX && p.y < 570) {
        mb.awakened = true;
        const gate = this.world.platforms.find((pl) => pl.id === 'miniboss_gate');
        if (gate) gate.active = true;
        soundEngine.playBossAlert();
        this.triggerShake(6, 0.3);
        this.showBanner('MINI-BOSS · LIVING LAPTOP AWAKENED!', 2.8);
        this.emitHud(true);
      }
      return;
    }

    const playerCenterX = p.x + p.w / 2;
    const mbCenterX = mb.x + mb.w / 2;
    const keycapLabels = ['ESC', 'CTRL', 'ALT', 'DEL'];

    switch (mb.action) {
      case 'IDLE': {
        mb.facing = playerCenterX < mbCenterX ? -1 : 1;
        const dist = Math.abs(playerCenterX - mbCenterX);
        mb.vx = dist > 110 ? mb.facing * 115 : 0;
        mb.actionTimer -= dt;

        if (mb.actionTimer <= 0) {
          mb.burstIndex += 1;
          const pattern = mb.burstIndex % 3;
          if (pattern === 1) {
            mb.action = 'KEYCAP_VOLLEY';
            mb.keycapsLeft = 4;
            mb.keycapTimer = 0.06;
            mb.actionTimer = 0.85;
            mb.vx = 0;
          } else if (pattern === 2) {
            mb.action = 'JUMP_SLAM_WINDUP';
            mb.actionTimer = 0.36;
            mb.vx = 0;
          } else {
            mb.action = 'BEAM_CHARGE';
            mb.actionTimer = 0.85;
            mb.beamDir = mb.facing;
            mb.vx = 0;
            soundEngine.playBeamCharge();
            this.spawnBurst(mbCenterX, mb.y + mb.h * 0.4, '#22D3EE', 16, '01 KAMEHAMEHA!');
            this.showBanner('LIVING LAPTOP · CHARGING BINARY KAMEHAMEHA!', 1.8);
          }
        }
        break;
      }

      case 'KEYCAP_VOLLEY': {
        mb.facing = playerCenterX < mbCenterX ? -1 : 1;
        mb.vx = 0;
        mb.keycapTimer -= dt;
        if (mb.keycapsLeft > 0 && mb.keycapTimer <= 0) {
          const idx = 4 - mb.keycapsLeft;
          mb.keycapsLeft -= 1;
          mb.keycapTimer = 0.14;
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: false,
            style: 'keycap',
            label: keycapLabels[idx % keycapLabels.length],
            x: mbCenterX + mb.facing * 24 - 13,
            y: mb.y + 30,
            w: 26,
            h: 20,
            vx: mb.facing * (330 + idx * 42),
            vy: -220 - idx * 42,
            gravity: 520,
            damage: 1,
            life: 2.3,
            rotation: 0,
            active: true,
          });
          soundEngine.playThrow('coffee');
        }
        mb.actionTimer -= dt;
        if (mb.keycapsLeft <= 0 && mb.actionTimer <= 0) {
          mb.action = 'IDLE';
          mb.actionTimer = 1.0;
        }
        break;
      }

      case 'JUMP_SLAM_WINDUP': {
        mb.facing = playerCenterX < mbCenterX ? -1 : 1;
        mb.vx = 0;
        mb.actionTimer -= dt;
        if (mb.actionTimer <= 0) {
          mb.action = 'JUMP_SLAM_AIR';
          mb.vy = -730;
          mb.vx = mb.facing * 290;
          mb.grounded = false;
          soundEngine.playJump(true);
        }
        break;
      }

      case 'JUMP_SLAM_AIR': {
        // Landing transition handled below after vertical integration
        break;
      }

      case 'BEAM_CHARGE': {
        mb.vx = 0;
        mb.actionTimer -= dt;
        if (Math.random() < 0.6) {
          this.spawnBurst(
            mbCenterX - mb.beamDir * 24 + (Math.random() - 0.5) * 28,
            mb.y + mb.h * 0.5 + (Math.random() - 0.5) * 24,
            '#22D3EE',
            1
          );
        }
        if (mb.actionTimer <= 0) {
          mb.action = 'BINARY_BEAM';
          mb.beamTimer = mb.beamDuration;
          soundEngine.playBinaryBeam();
          this.triggerShake(6, 0.45);
        }
        break;
      }

      case 'BINARY_BEAM': {
        mb.vx = 0;
        mb.beamTimer -= dt;
        const beamLen = 640;
        const beamX = mb.beamDir === 1 ? mb.x + mb.w - 6 : mb.x + 6 - beamLen;
        const beamY = mb.y + mb.h * 0.44 - 18;
        const beamW = beamLen;
        const beamH = 36;

        // Ambient scrolling binary spark particles along the Kamehameha stream
        if (Math.random() < 0.65) {
          const sx = beamX + Math.random() * beamW;
          const sy = beamY + Math.random() * beamH;
          this.particles.push({
            x: sx,
            y: sy,
            vx: mb.beamDir * 220,
            vy: (Math.random() - 0.5) * 90,
            size: 11,
            color: Math.random() < 0.5 ? '#22D3EE' : '#A7F3D0',
            alpha: 0.9,
            life: 0.22,
            maxLife: 0.22,
            gravity: 0,
            text: Math.random() < 0.5 ? '0' : '1',
          });
        }

        // Beam damages player & hotfixes
        if (rectsOverlap(beamX, beamY, beamW, beamH, p.x + 4, p.y + 4, p.w - 8, p.h - 6)) {
          this.damagePlayer(1, mb.beamDir * 320, false);
        }
        for (const hf of this.hotfixes) {
          if (!hf.alive) continue;
          if (rectsOverlap(beamX, beamY, beamW, beamH, hf.x, hf.y, hf.w, hf.h)) {
            this.damageHotfix(hf, 1);
          }
        }

        if (mb.beamTimer <= 0) {
          mb.action = 'IDLE';
          mb.actionTimer = 1.25;
        }
        break;
      }
    }

    mb.vy = Math.min(920, mb.vy + GRAVITY * dt);
    mb.x += mb.vx * dt;
    mb.y += mb.vy * dt;

    if (mb.x < this.world.miniBossArenaMinX + 20) {
      mb.x = this.world.miniBossArenaMinX + 20;
      mb.vx = Math.abs(mb.vx) * 0.5;
    } else if (mb.x + mb.w > this.world.miniBossArenaMaxX - 20) {
      mb.x = this.world.miniBossArenaMaxX - 20 - mb.w;
      mb.vx = -Math.abs(mb.vx) * 0.5;
    }

    if (mb.y + mb.h >= 560) {
      mb.y = 560 - mb.h;
      mb.vy = 0;
      mb.grounded = true;

      if (mb.action === 'JUMP_SLAM_AIR') {
        mb.action = 'IDLE';
        mb.actionTimer = 1.1;
        mb.vx = 0;
        soundEngine.playBossSlam();
        this.triggerShake(8, 0.24);
        this.spawnBurst(mb.x + mb.w / 2, 550, '#F472B6', 18, 'SLAM!');
        for (const swDir of [-1, 1] as const) {
          this.projectiles.push({
            id: this.nextProjId++,
            fromPlayer: false,
            style: 'shockwave',
            x: mb.x + mb.w / 2 - 14,
            y: 538,
            w: 28,
            h: 20,
            vx: swDir * 365,
            vy: 0,
            gravity: 0,
            damage: 1,
            life: 1.7,
            rotation: 0,
            active: true,
          });
        }
      }
    }

    const prevPlayerBottom = p.y + p.h - p.vy * dt;
    const isTitan = p.scaleMultiplier > 1.3;
    const isShielded = p.invincibleTimer > 0;

    if (rectsOverlap(p.x + 3, p.y + 4, p.w - 6, p.h - 4, mb.x, mb.y, mb.w, mb.h)) {
      const isStomp = p.vy > 0 && prevPlayerBottom <= mb.y + mb.h * 0.58;
      if (isStomp) {
        p.vy = -560;
        p.airJumpsLeft = p.doubleJumpUnlocked ? 1 : 0;
        this.damageMiniBoss(isTitan ? 6 : 3);
        soundEngine.playStomp();
      } else if (isShielded || isTitan) {
        this.damageMiniBoss(isTitan ? 3 : 1);
      } else {
        const knock = p.x + p.w / 2 < mbCenterX ? -1 : 1;
        this.damagePlayer(1, knock * 310, false);
      }
    }
  }

  private damageMiniBoss(amount: number): void {
    const mb = this.miniBoss;
    if (!mb.awakened || mb.defeated) return;
    mb.hp = Math.max(0, mb.hp - amount);
    mb.hitFlash = 0.14;
    const dmgLabel = Number(amount.toFixed(2));
    this.spawnBurst(mb.x + mb.w / 2, mb.y + mb.h / 2, '#EC4899', 10, `-${dmgLabel}`);
    soundEngine.playEnemyHit();

    if (mb.hp <= 0) {
      mb.defeated = true;
      mb.active = false;
      mb.action = 'IDLE';
      const gate = this.world.platforms.find((pl) => pl.id === 'miniboss_gate');
      if (gate) gate.active = false;
      soundEngine.playUnlockAbility();
      this.triggerShake(8, 0.35);
      this.spawnBurst(mb.x + mb.w / 2, mb.y + mb.h / 2, '#22D3EE', 30, 'LAPTOP DEFEATED!');
      this.world.pickups.push({
        id: 'relic_air_dash',
        x: Math.max(4150, Math.min(4750, mb.x + mb.w / 2)),
        y: 520,
        kind: 'air_dash',
        collected: false,
        bobPhase: 0,
      });
      this.showBanner('LIVING LAPTOP DEFEATED · GRAB AIR_DASH.exe!', 3.2);
    }
    this.emitHud(true);
  }

  // --- Final Boss: Angry Yellow Ball (Production Core) ---
  private startBossSpinSpecial(): void {
    const b = this.boss;
    b.action = 'ASCEND_SPIN';
    b.actionTimer = 0.65;
    b.spinActiveTimer = 4.2;
    b.spinCooldownTimer = b.phase2 ? 8.5 : 11.5;
    b.spiralShotTimer = 0.05;
    soundEngine.playBossSpinStart();
    this.triggerShake(6, 0.25);
    this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#FACC15', 22, '360° SPIN!');
    this.showBanner('ANGRY YELLOW BALL · MID-AIR 360° BULLET SPIRAL!', 2.6);
    this.emitHud(true);
  }

  private fireBossAimedBullet(speed: number): void {
    const b = this.boss;
    const p = this.player;
    const gunX = b.x + b.w / 2 + b.facing * (b.w * 0.48);
    const gunY = b.y + b.h * 0.52;
    const targetX = p.x + p.w / 2;
    const targetY = p.y + p.h * 0.45;
    const dx = targetX - gunX;
    const dy = targetY - gunY;
    const dist = Math.max(1, Math.hypot(dx, dy));

    b.recoilTimer = 0.14;
    b.muzzleFlashTimer = 0.1;
    soundEngine.playBossGunshot();

    this.projectiles.push({
      id: this.nextProjId++,
      fromPlayer: false,
      style: 'boss_bullet',
      x: gunX - 8,
      y: gunY - 5,
      w: 16,
      h: 10,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      gravity: 0,
      damage: 1,
      life: 2.6,
      rotation: 0,
      active: true,
    });
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    const p = this.player;
    if (b.defeated) return;

    b.animTime += dt;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (b.invulnTimer > 0) b.invulnTimer = Math.max(0, b.invulnTimer - dt);
    if (b.recoilTimer > 0) b.recoilTimer = Math.max(0, b.recoilTimer - dt);
    if (b.muzzleFlashTimer > 0) b.muzzleFlashTimer = Math.max(0, b.muzzleFlashTimer - dt);
    b.squashX += (1 - b.squashX) * Math.min(1, dt * 12);
    b.squashY += (1 - b.squashY) * Math.min(1, dt * 12);

    if (!b.awakened) {
      if (p.x >= this.world.bossTriggerX && p.y >= 580 && p.y < 1200) {
        b.awakened = true;
        const gate = this.world.platforms.find((pl) => pl.id === 'boss-gate');
        if (gate) gate.active = true;
        soundEngine.playBossAlert();
        this.triggerShake(7, 0.35);
        this.showBanner('FINAL BOSS · ANGRY YELLOW BALL ENTERED THE CORE!', 3.0);
        this.emitHud(true);
      }
      return;
    }

    if (!b.phase2 && b.hp <= b.maxHp / 2) {
      b.phase2 = true;
      soundEngine.playBossAlert();
      this.triggerShake(8, 0.3);
      this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#EF4444', 24, 'ENRAGED!');
      this.showBanner('ANGRY YELLOW BALL IS ENRAGED!', 2.4);
      if (b.action !== 'ASCEND_SPIN' && b.action !== 'SPIN_SPIRAL') {
        this.startBossSpinSpecial();
        return;
      }
      this.emitHud(true);
    }

    if (b.action !== 'ASCEND_SPIN' && b.action !== 'SPIN_SPIRAL') {
      b.spinCooldownTimer -= dt;
    }

    b.actionTimer -= dt;
    const speedScale = b.phase2 ? 1.24 : 1;
    const playerCenterX = p.x + p.w / 2;
    const bossCenterX = b.x + b.w / 2;
    const hoverFloorY = 1180 - b.h - 14;

    switch (b.action) {
      case 'IDLE': {
        b.facing = playerCenterX < bossCenterX ? -1 : 1;
        b.vx *= 0.85;
        b.y += (hoverFloorY - b.y) * Math.min(1, dt * 6);
        b.vy = 0;

        if (b.spinCooldownTimer <= 0) {
          this.startBossSpinSpecial();
          break;
        }

        if (b.actionTimer <= 0) {
          const cycle = b.patternIndex % 2;
          b.patternIndex += 1;
          if (cycle === 0) {
            b.action = 'TELEGRAPH_SHOT';
            b.actionTimer = b.phase2 ? 0.34 : 0.46;
            b.burstShotsLeft = b.phase2 ? 4 : 3;
          } else {
            b.action = 'TELEGRAPH_CHARGE';
            b.actionTimer = b.phase2 ? 0.38 : 0.5;
          }
        }
        break;
      }
      case 'TELEGRAPH_SHOT': {
        b.facing = playerCenterX < bossCenterX ? -1 : 1;
        b.vx = 0;
        b.y += (hoverFloorY - b.y) * Math.min(1, dt * 6);
        if (b.actionTimer <= 0) {
          b.action = 'PISTOL_BURST';
          b.actionTimer = 0.05;
        }
        break;
      }
      case 'PISTOL_BURST': {
        b.facing = playerCenterX < bossCenterX ? -1 : 1;
        b.vx = 0;
        if (b.actionTimer <= 0) {
          if (b.burstShotsLeft > 0) {
            this.fireBossAimedBullet(480 * speedScale);
            b.burstShotsLeft -= 1;
            b.actionTimer = b.phase2 ? 0.18 : 0.24;
          } else {
            b.action = 'IDLE';
            b.actionTimer = b.phase2 ? 0.55 : 0.8;
          }
        }
        break;
      }
      case 'TELEGRAPH_CHARGE': {
        b.facing = playerCenterX < bossCenterX ? -1 : 1;
        b.vx = 0;
        b.squashX = 1.15;
        b.squashY = 0.86;
        if (b.actionTimer <= 0) {
          b.action = 'CHARGE';
          b.actionTimer = 0.72;
          b.vx = b.facing * 490 * speedScale;
          soundEngine.playJump(false);
        }
        break;
      }
      case 'CHARGE': {
        if (Math.random() < 0.45) {
          this.spawnDust(b.x + b.w / 2, 1180, 1);
        }
        if (b.actionTimer <= 0) {
          b.vx = 0;
          b.action = 'IDLE';
          b.actionTimer = b.phase2 ? 0.5 : 0.78;
        }
        break;
      }
      case 'ASCEND_SPIN': {
        const targetX = (this.world.bossArenaMinX + this.world.bossArenaMaxX) / 2 - b.w / 2;
        const targetY = 855;
        b.x += (targetX - b.x) * Math.min(1, dt * 5);
        b.y += (targetY - b.y) * Math.min(1, dt * 5);
        b.vx = 0;
        b.vy = 0;
        b.spinAngle += 14 * dt;

        if (b.actionTimer <= 0) {
          b.action = 'SPIN_SPIRAL';
          b.actionTimer = b.spinActiveTimer;
        }
        break;
      }
      case 'SPIN_SPIRAL': {
        b.spinActiveTimer = Math.max(0, b.spinActiveTimer - dt);
        b.spinAngle += 22 * dt;
        const hoverY = 855 + Math.sin(b.animTime * 4) * 18;
        b.y += (hoverY - b.y) * Math.min(1, dt * 8);
        b.vx = Math.cos(b.animTime * 1.4) * 95 * speedScale;

        b.spiralShotTimer -= dt;
        if (b.spiralShotTimer <= 0) {
          b.spiralShotTimer = b.phase2 ? 0.072 : 0.095;
          b.recoilTimer = 0.07;
          b.muzzleFlashTimer = 0.06;
          soundEngine.playBossGunshot();

          const cx = b.x + b.w / 2;
          const cy = b.y + b.h / 2;
          const bulletSpeed = b.phase2 ? 410 : 350;
          for (const offset of [0, Math.PI]) {
            const ang = b.spiralAngle + offset;
            const spawnDist = b.w * 0.56;
            this.projectiles.push({
              id: this.nextProjId++,
              fromPlayer: false,
              style: 'boss_bullet',
              x: cx + Math.cos(ang) * spawnDist - 7,
              y: cy + Math.sin(ang) * spawnDist - 5,
              w: 14,
              h: 10,
              vx: Math.cos(ang) * bulletSpeed,
              vy: Math.sin(ang) * bulletSpeed,
              gravity: 0,
              damage: 1,
              life: 2.8,
              rotation: 0,
              active: true,
            });
          }
          b.spiralAngle += 0.44;
        }

        if (b.spinActiveTimer <= 0) {
          b.vx = 0;
          b.spinAngle = 0;
          b.action = 'IDLE';
          b.actionTimer = 0.85;
          this.emitHud(true);
        }
        break;
      }
    }

    if (b.action !== 'ASCEND_SPIN' && b.action !== 'SPIN_SPIRAL') {
      b.x += b.vx * dt;
      if (b.y > hoverFloorY) {
        b.y = hoverFloorY;
        b.vy = 0;
      }
    } else {
      b.x += b.vx * dt;
    }

    if (b.x < this.world.bossArenaMinX + 20) {
      b.x = this.world.bossArenaMinX + 20;
      b.vx = Math.abs(b.vx) * 0.5;
    } else if (b.x + b.w > this.world.bossArenaMaxX - 20) {
      b.x = this.world.bossArenaMaxX - 20 - b.w;
      b.vx = -Math.abs(b.vx) * 0.5;
    }

    const prevPlayerBottom = p.y + p.h - p.vy * dt;
    const isTitan = p.scaleMultiplier > 1.3;
    const isShielded = p.invincibleTimer > 0;

    if (rectsOverlap(p.x + 3, p.y + 4, p.w - 6, p.h - 4, b.x + 6, b.y + 6, b.w - 12, b.h - 12)) {
      const isStomp = p.vy > 0 && prevPlayerBottom <= b.y + b.h * 0.55;
      if (isStomp) {
        p.vy = -580;
        p.airJumpsLeft = p.doubleJumpUnlocked ? 1 : 0;
        p.squashX = 1.25;
        p.squashY = 0.78;
        this.damageBoss(isTitan ? 6 : 3, true);
      } else if (isShielded || isTitan) {
        this.damageBoss(1, false);
      } else {
        const knockDir = p.x + p.w / 2 < b.x + b.w / 2 ? -1 : 1;
        this.damagePlayer(1, knockDir * 330, false);
      }
    }
  }

  private damageBoss(amount: number, fromStomp: boolean): void {
    const b = this.boss;
    if (!b.awakened || b.defeated) return;
    if (b.invulnTimer > 0 && !fromStomp) return;

    b.hp = Math.max(0, b.hp - amount);
    b.hitFlash = 0.14;
    b.invulnTimer = fromStomp ? 0.25 : 0.1;
    this.hitstopTimer = fromStomp ? 0.05 : 0.02;
    this.triggerShake(fromStomp ? 7 : 3, 0.14);

    if (fromStomp) {
      soundEngine.playStomp();
      this.spawnBurst(b.x + b.w / 2, b.y + 12, '#FACC15', 14, `-${amount}`);
    } else {
      soundEngine.playEnemyHit();
      this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#10B981', 8);
    }

    this.emitHud(true);

    if (b.hp <= 0) {
      b.defeated = true;
      b.active = false;
      b.spinActiveTimer = 0;
      this.phase = 'VICTORY';
      soundEngine.playVictory();
      this.triggerShake(10, 0.45);
      const colors = ['#FACC15', '#10B981', '#38BDF8', '#F43F5E', '#FFFFFF'];
      for (let i = 0; i < 65; i++) {
        this.particles.push({
          x: b.x + b.w / 2,
          y: b.y + b.h / 2,
          vx: (Math.random() - 0.5) * 580,
          vy: -Math.random() * 520 - 80,
          size: 5 + Math.random() * 5,
          color: colors[i % colors.length],
          alpha: 1,
          life: 2.2 + Math.random() * 1.2,
          maxLife: 3.4,
          gravity: 540,
        });
      }
      this.emitHud(true);
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;

    for (const proj of this.projectiles) {
      if (!proj.active) continue;
      proj.life -= dt;
      if (proj.life <= 0) {
        proj.active = false;
        continue;
      }

      proj.vy += proj.gravity * dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (
        proj.style !== 'holy_cross' &&
        proj.style !== 'nova_wave' &&
        proj.style !== 'boss_bullet' &&
        proj.style !== 'error_404' &&
        proj.style !== 'shockwave'
      ) {
        const spinRate =
          proj.style === 'banana'
            ? 11
            : proj.style === 'keycap' || proj.style === 'paper_jam'
              ? 9
              : proj.style === 'coffee'
                ? 8
                : 5;
        proj.rotation += (proj.vx >= 0 ? 1 : -1) * spinRate * dt;
      }

      if (proj.style !== 'holy_cross' && proj.style !== 'nova_wave') {
        for (const plat of this.world.platforms) {
          if (plat.oneWay || plat.kind === 'bounce') continue;
          if (proj.style === 'shockwave' && plat.y >= 555) continue;
          if ((plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') && !plat.active) {
            continue;
          }
          if (rectsOverlap(proj.x, proj.y, proj.w, proj.h, plat.x, plat.y, plat.w, plat.h)) {
            proj.active = false;
            this.spawnBurst(proj.x + proj.w / 2, proj.y + proj.h / 2, proj.fromPlayer ? '#10B981' : '#FACC15', 6);
            break;
          }
        }
        if (!proj.active) continue;
      } else if (proj.y > this.world.height + 40) {
        proj.active = false;
        continue;
      }

      if (proj.fromPlayer) {
        for (const e of this.world.enemies) {
          if (!e.alive) continue;
          if (rectsOverlap(proj.x, proj.y, proj.w, proj.h, e.x, e.y, e.w, e.h)) {
            if (!proj.piercing) proj.active = false;
            this.damageEnemy(e, proj.damage);
            if (proj.style === 'holy_cross') {
              this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#FACC15', 12, 'SMITE');
            }
            if (!proj.piercing) break;
          }
        }
        if (!proj.active) continue;

        if (
          this.miniBoss.awakened &&
          !this.miniBoss.defeated &&
          rectsOverlap(proj.x, proj.y, proj.w, proj.h, this.miniBoss.x, this.miniBoss.y, this.miniBoss.w, this.miniBoss.h)
        ) {
          if (!proj.piercing) proj.active = false;
          this.damageMiniBoss(proj.damage);
        }
        if (!proj.active) continue;

        if (this.boss.awakened && !this.boss.defeated) {
          if (rectsOverlap(proj.x, proj.y, proj.w, proj.h, this.boss.x, this.boss.y, this.boss.w, this.boss.h)) {
            if (!proj.piercing) proj.active = false;
            this.damageBoss(proj.damage, false);
          }
        }
      } else {
        for (const hf of this.hotfixes) {
          if (!hf.alive) continue;
          if (rectsOverlap(proj.x, proj.y, proj.w, proj.h, hf.x, hf.y, hf.w, hf.h)) {
            proj.active = false;
            this.damageHotfix(hf, proj.damage);
            break;
          }
        }
        if (!proj.active) continue;

        if (rectsOverlap(proj.x + 2, proj.y + 2, proj.w - 4, proj.h - 4, p.x + 4, p.y + 4, p.w - 8, p.h - 6)) {
          proj.active = false;
          const knock = proj.vx >= 0 ? 240 : -240;
          this.damagePlayer(proj.damage, knock, false);
        }
      }
    }

    this.projectiles = this.projectiles.filter((pr) => pr.active);
  }

  private findNearestHostileTarget(originX: number, originY: number, maxRange: number):
    | { kind: 'enemy'; enemy: Enemy; cx: number; cy: number; w: number; h: number }
    | { kind: 'miniboss'; cx: number; cy: number; w: number; h: number }
    | { kind: 'boss'; cx: number; cy: number; w: number; h: number }
    | null {
    const p = this.player;
    const pCx = p.x + p.w / 2;
    const pCy = p.y + p.h / 2;
    let bestDist = Infinity;
    let bestTarget:
      | { kind: 'enemy'; enemy: Enemy; cx: number; cy: number; w: number; h: number }
      | { kind: 'miniboss'; cx: number; cy: number; w: number; h: number }
      | { kind: 'boss'; cx: number; cy: number; w: number; h: number }
      | null = null;

    for (const e of this.world.enemies) {
      if (!e.alive) continue;
      const ecx = e.x + e.w / 2;
      const ecy = e.y + e.h / 2;
      const distPet = Math.hypot(ecx - originX, ecy - originY);
      const distPlayer = Math.hypot(ecx - pCx, ecy - pCy);
      if (distPet <= maxRange && distPlayer <= maxRange + 90) {
        if (distPet < bestDist) {
          bestDist = distPet;
          bestTarget = { kind: 'enemy', enemy: e, cx: ecx, cy: ecy, w: e.w, h: e.h };
        }
      }
    }

    if (this.miniBoss.awakened && !this.miniBoss.defeated) {
      const mcx = this.miniBoss.x + this.miniBoss.w / 2;
      const mcy = this.miniBoss.y + this.miniBoss.h / 2;
      const d = Math.hypot(mcx - originX, mcy - originY);
      if (d < bestDist && d <= 480) {
        bestDist = d;
        bestTarget = { kind: 'miniboss', cx: mcx, cy: mcy, w: this.miniBoss.w, h: this.miniBoss.h };
      }
    }

    if (this.boss.awakened && !this.boss.defeated) {
      const bcx = this.boss.x + this.boss.w / 2;
      const bcy = this.boss.y + this.boss.h / 2;
      const d = Math.hypot(bcx - originX, bcy - originY);
      if (d < bestDist && d <= 540) {
        bestTarget = { kind: 'boss', cx: bcx, cy: bcy, w: this.boss.w, h: this.boss.h };
      }
    }

    return bestTarget;
  }

  private applyCompanionDamage(
    target:
      | { kind: 'enemy'; enemy: Enemy; cx: number; cy: number; w: number; h: number }
      | { kind: 'miniboss'; cx: number; cy: number; w: number; h: number }
      | { kind: 'boss'; cx: number; cy: number; w: number; h: number },
    amount: number
  ): void {
    if (target.kind === 'enemy') {
      if (target.enemy.alive) {
        this.damageEnemy(target.enemy, amount);
      }
    } else if (target.kind === 'miniboss') {
      this.damageMiniBoss(amount);
    } else {
      this.damageBoss(amount, false);
    }
  }

  private damageHotfix(hf: HotfixMinion, amount: number): void {
    if (!hf.alive || hf.invulnTimer > 0) return;
    hf.hp = Math.max(0, hf.hp - amount);
    hf.invulnTimer = 0.45;
    hf.hitFlash = 0.16;
    if (hf.hp <= 0) {
      hf.alive = false;
      this.spawnBurst(hf.x + hf.w / 2, hf.y + hf.h / 2, '#34D399', 8, 'PATCH OUT');
    }
  }

  private updatePet(dt: number): void {
    const pet = this.pet;
    if (!pet) return;
    const def = PETS[pet.id];
    const p = this.player;

    pet.animTime += dt;
    if (pet.attackCooldown > 0) pet.attackCooldown = Math.max(0, pet.attackCooldown - dt);
    if (pet.specialCooldown > 0) pet.specialCooldown = Math.max(0, pet.specialCooldown - dt);
    if (pet.actionTimer > 0) pet.actionTimer = Math.max(0, pet.actionTimer - dt);
    if (pet.hesitateTimer > 0) pet.hesitateTimer = Math.max(0, pet.hesitateTimer - dt);

    const petCx = pet.x + pet.w / 2;
    const petCy = pet.y + pet.h / 2;
    const playerCx = p.x + p.w / 2;
    const playerCy = p.y + p.h / 2;

    // Catch-up teleport if player warped/dashed very far away (unless mid-missile)
    if (pet.action !== 'SPECIAL_CHARGE' && pet.action !== 'SPECIAL_MISSILE') {
      if (Math.hypot(playerCx - petCx, playerCy - petCy) > 480) {
        this.snapPetToPlayer(true);
        return;
      }
    }

    const target = this.findNearestHostileTarget(petCx, petCy, 265);

    // 1. Active Special States
    if (pet.action === 'SPECIAL_CHARGE') {
      if (target) {
        pet.targetX = target.cx;
        pet.targetY = target.cy;
      }
      pet.vy += 1200 * dt;
      pet.y += pet.vy * dt;
      if (Math.random() < 0.45) {
        this.spawnBurst(pet.x + pet.w / 2, pet.y + pet.h, '#FB923C', 1);
      }
      if (pet.actionTimer <= 0) {
        const curCx = pet.x + pet.w / 2;
        const curCy = pet.y + pet.h / 2;
        // 75% accuracy on missile lock; 25% goofy overshoot/offset
        const accurate = Math.random() < 0.75;
        const aimX = pet.targetX + (accurate ? 0 : (Math.random() < 0.5 ? -62 : 62));
        const aimY = pet.targetY + (accurate ? 0 : -44);
        const dx = aimX - curCx;
        const dy = aimY - curCy;
        const len = Math.max(1, Math.hypot(dx, dy));
        const speed = 770;
        pet.vx = (dx / len) * speed;
        pet.vy = (dy / len) * speed;
        pet.facing = pet.vx >= 0 ? 1 : -1;
        pet.action = 'SPECIAL_MISSILE';
        pet.actionTimer = 0.78;
        pet.missileHitDone = false;
      }
      return;
    }

    if (pet.action === 'SPECIAL_MISSILE') {
      pet.x += pet.vx * dt;
      pet.y += pet.vy * dt;
      const curCx = pet.x + pet.w / 2;
      const curCy = pet.y + pet.h / 2;
      if (Math.random() < 0.75) {
        this.particles.push({
          x: curCx,
          y: curCy,
          vx: (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 60,
          size: 4.5,
          color: Math.random() < 0.5 ? '#FB923C' : '#FEF08A',
          alpha: 0.9,
          life: 0.22,
          maxLife: 0.22,
          gravity: 0,
        });
      }

      let hitEnemy = false;
      let hitWall = false;
      for (const e of this.world.enemies) {
        if (!e.alive) continue;
        if (rectsOverlap(pet.x - 2, pet.y - 2, pet.w + 4, pet.h + 4, e.x, e.y, e.w, e.h)) {
          this.damageEnemy(e, 1.0);
          hitEnemy = true;
          break;
        }
      }
      if (!hitEnemy && this.miniBoss.awakened && !this.miniBoss.defeated) {
        if (rectsOverlap(pet.x - 2, pet.y - 2, pet.w + 4, pet.h + 4, this.miniBoss.x, this.miniBoss.y, this.miniBoss.w, this.miniBoss.h)) {
          this.damageMiniBoss(1.0);
          hitEnemy = true;
        }
      }
      if (!hitEnemy && this.boss.awakened && !this.boss.defeated) {
        if (rectsOverlap(pet.x - 2, pet.y - 2, pet.w + 4, pet.h + 4, this.boss.x, this.boss.y, this.boss.w, this.boss.h)) {
          this.damageBoss(1.0, false);
          hitEnemy = true;
        }
      }
      if (!hitEnemy) {
        for (const plat of this.world.platforms) {
          if (plat.oneWay) continue;
          if ((plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') && !plat.active) {
            continue;
          }
          if (rectsOverlap(pet.x, pet.y, pet.w, pet.h, plat.x, plat.y, plat.w, plat.h)) {
            hitWall = true;
            break;
          }
        }
      }

      if (hitEnemy || hitWall || pet.actionTimer <= 0) {
        this.spawnBurst(
          curCx,
          curCy,
          hitEnemy ? '#FB923C' : '#94A3B8',
          hitEnemy ? 16 : 8,
          hitEnemy ? 'MISSILE!' : 'WHIFF!'
        );
        if (hitEnemy) {
          this.triggerShake(3, 0.12);
        }
        pet.vy = -220;
        pet.vx = -pet.facing * 80;
        pet.action = 'FOLLOW';
        pet.actionTimer = 0.25;
        pet.hesitateTimer = 0.95;
      }
      return;
    }

    if (pet.action === 'SPECIAL_BARRAGE') {
      pet.vx *= 0.88;
      pet.vy = Math.sin(pet.animTime * 12) * 30;
      pet.x += pet.vx * dt;
      pet.y += pet.vy * dt;
      if (target) {
        pet.targetX = target.cx;
        pet.targetY = target.cy;
        pet.facing = target.cx >= pet.x + pet.w / 2 ? 1 : -1;
      }
      pet.barrageTimer -= dt;
      if (pet.barrageShotsLeft > 0 && pet.barrageTimer <= 0) {
        pet.barrageShotsLeft -= 1;
        pet.barrageTimer = 0.13;
        const shotIdx = 3 - pet.barrageShotsLeft;
        const dx = pet.targetX - (pet.x + pet.w / 2);
        const dy = pet.targetY - (pet.y + pet.h / 2);
        const dir = dx >= 0 ? 1 : -1;
        const speedX = dir * (395 + shotIdx * 28);
        const travelT = Math.max(0.18, Math.min(0.65, Math.abs(dx) / 420));
        // ~75% accurate aim, ~25% wild banana toss
        const wildSpread = Math.random() < 0.25 ? (Math.random() < 0.5 ? -135 : 135) : (Math.random() - 0.5) * 40;
        const aimVy = dy / travelT - 0.5 * 420 * travelT + (shotIdx - 1.5) * 24 + wildSpread;
        this.projectiles.push({
          id: this.nextProjId++,
          fromPlayer: true,
          style: 'banana',
          x: pet.x + pet.w / 2 + dir * 10 - 10,
          y: pet.y + pet.h / 2 - 8,
          w: 20,
          h: 16,
          vx: speedX,
          vy: Math.max(-460, Math.min(240, aimVy)),
          gravity: 420,
          damage: 0.25,
          life: 1.5,
          rotation: 0,
          active: true,
        });
      }
      if (pet.barrageShotsLeft <= 0 && pet.actionTimer <= 0) {
        pet.action = 'FOLLOW';
        pet.hesitateTimer = 0.85;
      }
      return;
    }

    if (pet.action === 'SPECIAL_SUMMON') {
      pet.vx *= 0.85;
      pet.vy *= 0.85;
      if (pet.actionTimer <= 0) {
        pet.action = 'FOLLOW';
        pet.hesitateTimer = 0.85;
      }
      return;
    }

    // 2. Trigger Random Special when target exists, not hesitating & cooldown ready
    if (target && pet.hesitateTimer <= 0 && pet.specialCooldown <= 0) {
      pet.specialCooldown =
        def.specialMinInterval + Math.random() * (def.specialMaxInterval - def.specialMinInterval);

      if (pet.id === 'kitten') {
        pet.action = 'SPECIAL_CHARGE';
        pet.actionTimer = 0.3;
        pet.vx = 0;
        pet.vy = -800;
        pet.targetX = target.cx;
        pet.targetY = target.cy;
        pet.facing = target.cx >= petCx ? 1 : -1;
        soundEngine.playPetSpecial('kitten');
        this.spawnBurst(petCx, petCy, '#FB923C', 10, 'MISSILE JUMP!');
        return;
      } else if (pet.id === 'monkey') {
        pet.action = 'SPECIAL_BARRAGE';
        pet.actionTimer = 0.56;
        pet.barrageShotsLeft = 4;
        pet.barrageTimer = 0.04;
        pet.targetX = target.cx;
        pet.targetY = target.cy;
        pet.facing = target.cx >= petCx ? 1 : -1;
        soundEngine.playPetSpecial('monkey');
        this.spawnBurst(petCx, petCy, '#FACC15', 10, 'BANANA BURST!');
        return;
      } else {
        pet.action = 'SPECIAL_SUMMON';
        pet.actionTimer = 0.34;
        soundEngine.playPetSpecial('ai_drone');
        const activeCount = this.hotfixes.filter((h) => h.alive).length;
        const spawnCount = activeCount === 0 ? 2 : 1;
        for (let i = 0; i < spawnCount; i++) {
          const aliveList = this.hotfixes.filter((h) => h.alive);
          if (aliveList.length >= 3) {
            aliveList[0].alive = false;
          }
          this.hotfixes.push({
            id: this.nextHotfixId++,
            x: petCx - 11 + (i - 0.5) * 26,
            y: petCy - 10 - (i % 2) * 14,
            w: 22,
            h: 20,
            vx: (i - 0.5) * 80,
            vy: -80,
            facing: pet.facing,
            hp: 2,
            maxHp: 2,
            life: 8.5,
            maxLife: 8.5,
            attackCooldown: 0.45,
            invulnTimer: 0.25,
            hitFlash: 0,
            animTime: i * 0.7,
            alive: true,
          });
        }
        this.spawnBurst(petCx, petCy, '#38BDF8', 12, 'HOTFIXES!');
        return;
      }
    }

    // 3. Calmer, slightly goofy Chase / Attack (75% hit rate) or Follow Player
    if (target && pet.hesitateTimer <= 0) {
      // Occasional goofy distraction so the pet isn't relentlessly aggressive
      if (pet.action === 'CHASE' && Math.random() < dt * 0.28) {
        pet.hesitateTimer = 0.55 + Math.random() * 0.55;
        pet.action = 'FOLLOW';
      } else {
        const dx = target.cx - petCx;
        const dy = target.cy - petCy;
        const dist = Math.hypot(dx, dy);
        pet.facing = dx >= 0 ? 1 : -1;

        if (dist <= def.attackRange && pet.attackCooldown <= 0) {
          pet.action = 'ATTACK';
          pet.actionTimer = 0.24;
          pet.attackCooldown = def.attackCooldown;
          pet.hesitateTimer = 0.55 + Math.random() * 0.65;
          soundEngine.playPetAttack(pet.id);

          if (Math.random() < 0.75) {
            this.applyCompanionDamage(target, def.attackDamage);
            const fxLabel = pet.id === 'kitten' ? 'SCRATCH!' : pet.id === 'monkey' ? 'BONK!' : 'PATCH!';
            this.spawnBurst(target.cx, target.cy, def.accentColor, 5, fxLabel);
          } else {
            this.spawnBurst(target.cx, target.cy - 6, '#94A3B8', 3, 'MISS');
          }
          pet.vx = -pet.facing * 75;
          pet.vy = -50;
        } else {
          if (pet.actionTimer <= 0) {
            pet.action = 'CHASE';
          }
          const chaseSpeed = def.followSpeed * 0.85;
          const desiredVx = Math.max(-chaseSpeed, Math.min(chaseSpeed, dx * 3.6));
          const desiredVy = Math.max(-chaseSpeed * 0.8, Math.min(chaseSpeed * 0.8, dy * 3.4));
          pet.vx += (desiredVx - pet.vx) * Math.min(1, dt * 7.5);
          pet.vy += (desiredVy - pet.vy) * Math.min(1, dt * 7.5);
        }
      }
    } else {
      if (pet.actionTimer <= 0) {
        pet.action = 'FOLLOW';
      }
      const anchorX = playerCx - p.facing * 46;
      const anchorY =
        pet.id === 'ai_drone'
          ? p.y - 6 + Math.sin(pet.animTime * 4) * 5
          : p.y + p.h - pet.h / 2 - (p.grounded ? 4 : 12);
      const dx = anchorX - petCx;
      const dy = anchorY - petCy;
      const desiredVx = Math.max(-def.followSpeed, Math.min(def.followSpeed, dx * 4.8));
      const desiredVy = Math.max(-def.followSpeed, Math.min(def.followSpeed, dy * 5.2));
      pet.vx += (desiredVx - pet.vx) * Math.min(1, dt * 8);
      pet.vy += (desiredVy - pet.vy) * Math.min(1, dt * 8);
      if (Math.abs(dx) > 14) {
        pet.facing = dx >= 0 ? 1 : -1;
      } else if (Math.abs(pet.vx) < 25) {
        pet.facing = p.facing;
      }
    }

    pet.x += pet.vx * dt;
    pet.y += pet.vy * dt;
  }

  private updateHotfixes(dt: number): void {
    if (this.hotfixes.length === 0) return;
    const p = this.player;
    const pCx = p.x + p.w / 2;
    const pCy = p.y + p.h / 2;

    for (const hf of this.hotfixes) {
      if (!hf.alive) continue;
      hf.animTime += dt;
      hf.life -= dt;
      if (hf.life <= 0) {
        hf.alive = false;
        this.spawnBurst(hf.x + hf.w / 2, hf.y + hf.h / 2, '#34D399', 5);
        continue;
      }

      if (hf.attackCooldown > 0) hf.attackCooldown = Math.max(0, hf.attackCooldown - dt);
      if (hf.invulnTimer > 0) hf.invulnTimer = Math.max(0, hf.invulnTimer - dt);
      if (hf.hitFlash > 0) hf.hitFlash = Math.max(0, hf.hitFlash - dt);

      const cx = hf.x + hf.w / 2;
      const cy = hf.y + hf.h / 2;
      const target = this.findNearestHostileTarget(cx, cy, 310);

      if (target) {
        const dx = target.cx - cx;
        const dy = target.cy - cy;
        const len = Math.max(1, Math.hypot(dx, dy));
        const speed = 195;
        hf.vx += ((dx / len) * speed - hf.vx) * Math.min(1, dt * 6);
        hf.vy += ((dy / len) * speed - hf.vy) * Math.min(1, dt * 6);
        hf.facing = dx >= 0 ? 1 : -1;

        if (len <= 28 && hf.attackCooldown <= 0) {
          hf.attackCooldown = 1.15;
          if (Math.random() < 0.75) {
            this.applyCompanionDamage(target, 0.25);
            this.spawnBurst(target.cx, target.cy, '#34D399', 4, 'FIX');
          } else {
            this.spawnBurst(target.cx, target.cy - 6, '#94A3B8', 2, 'MISS');
          }
        }
      } else {
        const orbitAngle = this.simTime * 3 + hf.id * 2.1;
        const goalX = pCx + Math.cos(orbitAngle) * 44;
        const goalY = pCy - 24 + Math.sin(orbitAngle * 1.3) * 16;
        hf.vx += ((goalX - cx) * 4 - hf.vx) * Math.min(1, dt * 6);
        hf.vy += ((goalY - cy) * 4 - hf.vy) * Math.min(1, dt * 6);
      }

      hf.x += hf.vx * dt;
      hf.y += hf.vy * dt;

      // Low-HP vulnerability: hotfixes take 1 damage on contact with bugs or bosses
      if (hf.invulnTimer <= 0) {
        for (const e of this.world.enemies) {
          if (!e.alive) continue;
          if (rectsOverlap(hf.x, hf.y, hf.w, hf.h, e.x, e.y, e.w, e.h)) {
            this.damageHotfix(hf, 1);
            break;
          }
        }
        if (hf.alive && hf.invulnTimer <= 0 && this.miniBoss.awakened && !this.miniBoss.defeated) {
          if (rectsOverlap(hf.x, hf.y, hf.w, hf.h, this.miniBoss.x, this.miniBoss.y, this.miniBoss.w, this.miniBoss.h)) {
            this.damageHotfix(hf, 1);
          }
        }
        if (hf.alive && hf.invulnTimer <= 0 && this.boss.awakened && !this.boss.defeated) {
          if (rectsOverlap(hf.x, hf.y, hf.w, hf.h, this.boss.x, this.boss.y, this.boss.w, this.boss.h)) {
            this.damageHotfix(hf, 1);
          }
        }
      }
    }

    this.hotfixes = this.hotfixes.filter((h) => h.alive);
  }

  private grantLoot(loot: { type: 'weapon'; id: WeaponId } | { type: 'armor'; id: ArmorId }): void {
    const p = this.player;
    if (loot.type === 'weapon') {
      const w = WEAPONS[loot.id];
      if (!p.ownedWeapons.includes(loot.id)) {
        p.ownedWeapons = [...p.ownedWeapons, loot.id];
      }
      if (w.atkBonus >= WEAPONS[p.equippedWeaponId].atkBonus) {
        p.equippedWeaponId = loot.id;
      }
      this.spawnBurst(p.x + p.w / 2, p.y, '#38BDF8', 18, w.name.toUpperCase());
      this.showBanner(`FOUND WEAPON · ${w.name.toUpperCase()} (+${w.atkBonus} ATK) [I TO EQUIP]`, 3.0);
    } else {
      const a = ARMORS[loot.id];
      if (!p.ownedArmors.includes(loot.id)) {
        p.ownedArmors = [...p.ownedArmors, loot.id];
      }
      if (a.hpBonus >= ARMORS[p.equippedArmorId].hpBonus) {
        this.equipArmor(loot.id);
      }
      this.spawnBurst(p.x + p.w / 2, p.y, '#FACC15', 18, a.name.toUpperCase());
      this.showBanner(`FOUND ARMOR · ${a.name.toUpperCase()} (+${a.hpBonus} MAX HP) [I TO EQUIP]`, 3.0);
    }
    soundEngine.playChestOpen();
    this.emitHud(true);
  }

  private updateChestsAndLoot(dt: number): void {
    const p = this.player;
    for (const chest of this.world.chests) {
      if (chest.opened) continue;
      if (rectsOverlap(p.x, p.y, p.w, p.h, chest.x - 24, chest.y - 36, 48, 40)) {
        chest.opened = true;
        this.openedChests.add(chest.id);
        this.grantLoot(chest.loot);
      }
    }

    for (const drop of this.lootDrops) {
      if (drop.collected) continue;
      drop.vy = Math.min(500, drop.vy + GRAVITY * dt);
      drop.y += drop.vy * dt;
      for (const plat of this.world.platforms) {
        if ((plat.kind === 'gate' || plat.kind === 'miniboss_gate' || plat.kind === 'cracked_firewall') && !plat.active) {
          continue;
        }
        if (drop.x > plat.x && drop.x < plat.x + plat.w && drop.y + 14 >= plat.y && drop.y + 14 <= plat.y + plat.h + 18 && drop.vy >= 0) {
          drop.y = plat.y - 14;
          drop.vy = 0;
          break;
        }
      }
      if (rectsOverlap(p.x, p.y, p.w, p.h, drop.x - 18, drop.y - 18, 36, 36)) {
        drop.collected = true;
        this.grantLoot(drop.loot);
      }
    }
    this.lootDrops = this.lootDrops.filter((d) => !d.collected);
  }

  private updatePickups(): void {
    const p = this.player;
    for (const item of this.world.pickups) {
      if (item.collected) continue;
      if (rectsOverlap(p.x, p.y, p.w, p.h, item.x - 22, item.y - 22, 44, 44)) {
        item.collected = true;
        if (item.kind === 'double_jump') {
          p.doubleJumpUnlocked = true;
          p.airJumpsLeft = 1;
          soundEngine.playUnlockAbility();
          this.triggerShake(5, 0.2);
          this.spawnBurst(item.x, item.y, '#38BDF8', 22, 'DOUBLE JUMP!');
          this.showBanner('ABILITY UNLOCKED · DOUBLE JUMP (PRESS SPACE IN AIR)', 3.4);
        } else if (item.kind === 'air_dash') {
          p.airDashUnlocked = true;
          soundEngine.playUnlockAbility();
          this.triggerShake(6, 0.25);
          this.spawnBurst(item.x, item.y, '#EC4899', 24, 'AIR DASH!');
          this.showBanner('ABILITY UNLOCKED · AIR DASH (SHIFT IN AIR / K) BREAKS CRACKED WALLS!', 3.8);
        } else {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          if (item.kind === 'energy') {
            p.stamina = p.maxStamina;
            p.mp = Math.min(p.maxMp, p.mp + 25);
          }
          soundEngine.playPickup();
          this.spawnBurst(item.x, item.y, item.kind === 'coffee' ? '#F59E0B' : '#10B981', 12, '+1 HP');
        }
        this.emitHud(true);
      }
    }
  }

  private getNearTerminalId(): string | null {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h;
    for (const term of this.world.terminals) {
      if (Math.abs(px - term.x) < 62 && Math.abs(py - term.y) < 70) {
        return term.id;
      }
    }
    return null;
  }

  private updateTerminals(): void {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h;

    for (const term of this.world.terminals) {
      if (Math.abs(px - term.x) < 75 && Math.abs(py - term.y) < 80) {
        if (!this.discoveredTerminals.has(term.id)) {
          this.discoveredTerminals.add(term.id);
          this.activeTerminalId = term.id;
          soundEngine.playCheckpoint();
          this.spawnBurst(term.x, term.y - 50, '#10B981', 16, 'GIT DISCOVERED');
          this.showBanner(`DISCOVERED ${term.name.toUpperCase()} · PRESS [E] TO HEAL/SAVE`, 2.8);
          this.emitHud(true);
        }
        if (this.interactJustPressed) {
          this.player.hp = this.player.maxHp;
          this.player.mp = this.player.maxMp;
          this.player.stamina = this.player.maxStamina;
          this.activeTerminalId = term.id;
          soundEngine.playCheckpoint();
          this.spawnBurst(term.x, term.y - 50, '#34D399', 18, 'HP & MP FULL!');
          this.showBanner(`${term.name.toUpperCase()} SAVED · HP & MP RESTORED · [M] FAST TRAVEL`, 2.8);
          this.emitHud(true);
        }
      }
    }
  }

  private updateHazards(): void {
    const p = this.player;
    for (const haz of this.world.hazards) {
      if (haz.kind === 'spill') {
        if (rectsOverlap(p.x + 4, p.y + 4, p.w - 8, p.h - 4, haz.x, haz.y, haz.w, haz.h)) {
          this.damagePlayer(99, 0, true);
        }
      }
    }
  }

  private damagePlayer(amount: number, knockVx: number, isFallPit: boolean): void {
    const p = this.player;
    const isShielded = p.invincibleTimer > 0;
    if (!isFallPit && (p.invulnTimer > 0 || isShielded)) {
      if (isShielded) {
        this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#38BDF8', 6, 'BLOCKED');
      }
      return;
    }

    const armor = ARMORS[p.equippedArmorId];
    const effectiveDamage = isFallPit ? amount : Math.max(1, amount - Math.floor(armor.defBonus / 2));
    p.hp = Math.max(0, p.hp - effectiveDamage);
    p.invulnTimer = 1.05 + armor.defBonus * 0.16;
    p.hitFlash = 0.2;
    if (knockVx !== 0) {
      p.vx = knockVx;
      p.vy = -340;
      p.grounded = false;
    }

    soundEngine.playPlayerHurt();
    this.triggerShake(7, 0.22);
    this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#EF4444', 12);

    if (p.hp <= 0) {
      this.held.clear();
      if (this.revivesRemaining > 0) {
        this.phase = 'QUIZ_REVIVE';
      } else {
        this.phase = 'GAME_OVER';
        soundEngine.playGameOver();
      }
    }
    this.emitHud(true);
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  private getCurrentZone() {
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    return (
      this.world.zones.find((z) => px >= z.x && px < z.x + z.w && py >= z.y && py < z.y + z.h) ??
      this.world.zones[0]
    );
  }

  private updateZoneTracking(): void {
    const z = this.getCurrentZone();
    if (!this.visitedZones.has(z.id)) {
      this.visitedZones.add(z.id);
      this.showBanner(`ENTERED ${z.name.toUpperCase()}`, 2.0);
      this.emitHud(true);
    }
  }

  private updateCamera(dt: number): void {
    let targetCamX: number;
    let targetCamY: number;

    if (this.boss.awakened && !this.boss.defeated) {
      targetCamX = Math.max(
        this.world.bossArenaMinX - 20,
        Math.min(this.world.bossArenaMaxX - this.viewW + 20, this.player.x + this.player.w / 2 - this.viewW * 0.45)
      );
      targetCamY = 580;
    } else if (this.miniBoss.awakened && !this.miniBoss.defeated) {
      targetCamX = Math.max(
        this.world.miniBossArenaMinX - 20,
        Math.min(this.world.miniBossArenaMaxX - this.viewW + 20, this.player.x + this.player.w / 2 - this.viewW * 0.45)
      );
      targetCamY = 0;
    } else {
      targetCamX = this.player.x + this.player.w / 2 - this.viewW * 0.42;
      targetCamX = Math.max(0, Math.min(this.world.width - this.viewW, targetCamX));

      targetCamY = this.player.y + this.player.h * 0.5 - LOGICAL_HEIGHT * 0.58;
      targetCamY = Math.max(0, Math.min(this.world.height - LOGICAL_HEIGHT, targetCamY));
    }

    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 7);
  }

  private triggerShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y - 2,
        vx: (Math.random() - 0.5) * 80,
        vy: -20 - Math.random() * 55,
        size: 3 + Math.random() * 3,
        color: '#94A3B8',
        alpha: 0.7,
        life: 0.25 + Math.random() * 0.15,
        maxLife: 0.4,
        gravity: 120,
      });
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number, label?: string): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 260,
        vy: (Math.random() - 0.5) * 260 - 60,
        size: 4 + Math.random() * 4,
        color,
        alpha: 1,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        gravity: 480,
      });
    }
    if (label) {
      this.particles.push({
        x,
        y: y - 16,
        vx: 0,
        vy: -55,
        size: 13,
        color,
        alpha: 1,
        life: 0.85,
        maxLife: 0.85,
        gravity: 0,
        text: label,
      });
    }
  }

  private render(): void {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const scale = ch / LOGICAL_HEIGHT;

    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const logicalW = cw / scale;
    this.viewW = logicalW;
    const currentZone = this.getCurrentZone();

    drawOfficeBackdrop(ctx, this.camX, this.camY, logicalW, LOGICAL_HEIGHT, this.simTime, currentZone.id);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.25);
      shakeX = (Math.random() - 0.5) * mag * 2;
      shakeY = (Math.random() - 0.5) * mag * 2;
    }

    ctx.save();
    ctx.translate(-Math.round(this.camX + shakeX), -Math.round(this.camY - shakeY));

    drawZoneArchitecture(ctx, this.world.zones, this.camX, this.camY, logicalW, LOGICAL_HEIGHT, this.simTime);

    for (const prop of this.world.props) {
      if (prop.x < this.camX - 240 || prop.x > this.camX + logicalW + 240) continue;
      if (prop.y < this.camY - 240 || prop.y > this.camY + LOGICAL_HEIGHT + 240) continue;
      drawOfficeProp(ctx, prop, this.simTime);
    }

    const nearId = this.getNearTerminalId();
    for (const term of this.world.terminals) {
      drawSaveTerminal(
        ctx,
        term,
        this.discoveredTerminals.has(term.id),
        this.activeTerminalId === term.id,
        nearId === term.id,
        this.simTime
      );
    }

    for (const chest of this.world.chests) {
      drawChest(ctx, chest, this.simTime);
    }

    for (const plat of this.world.platforms) {
      if (plat.x + plat.w < this.camX - 80 || plat.x > this.camX + logicalW + 80) continue;
      if (plat.y + plat.h < this.camY - 80 || plat.y > this.camY + LOGICAL_HEIGHT + 80) continue;
      drawPlatform(ctx, plat, this.simTime);
    }

    for (const haz of this.world.hazards) {
      if (haz.x + haz.w < this.camX - 80 || haz.x > this.camX + logicalW + 80) continue;
      drawHazard(ctx, haz, this.simTime);
    }

    for (const item of this.world.pickups) {
      drawPickup(ctx, item, this.simTime);
    }

    for (const drop of this.lootDrops) {
      drawLootDrop(ctx, drop, this.simTime);
    }

    for (const enemy of this.world.enemies) {
      drawEnemy(ctx, enemy, this.simTime);
    }

    drawMiniBoss(ctx, this.miniBoss);
    drawMiniBossBeam(ctx, this.miniBoss, this.simTime);
    drawBoss(ctx, this.boss);

    if (this.phase !== 'TITLE_MENU') {
      for (const hf of this.hotfixes) {
        drawHotfixMinion(ctx, hf, this.simTime);
      }
      if (this.pet) {
        drawPet(ctx, this.pet, this.simTime);
      }
      drawPlayer(ctx, this.player);
    }

    for (const proj of this.projectiles) {
      drawProjectile(ctx, proj);
    }
    for (const pt of this.particles) {
      drawParticle(ctx, pt);
    }

    ctx.restore();
    ctx.restore();
  }

  private emitHud(force: boolean): void {
    void force;
    const z = this.getCurrentZone();

    this.onHudUpdate({
      phase: this.phase,
      characterId: this.selectedCharacter,
      selectedPetId: this.selectedPetId,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      mp: this.player.mp,
      maxMp: this.player.maxMp,
      stamina: this.player.stamina,
      maxStamina: this.player.maxStamina,
      doubleJumpUnlocked: this.player.doubleJumpUnlocked,
      airDashUnlocked: this.player.airDashUnlocked,
      airDashCooldown: this.player.airDashCooldown,
      invincibleRemaining: this.player.invincibleTimer,
      titanRemaining: this.player.titanTimer,
      equippedWeaponId: this.player.equippedWeaponId,
      equippedArmorId: this.player.equippedArmorId,
      ownedWeapons: [...this.player.ownedWeapons],
      ownedArmors: [...this.player.ownedArmors],
      memorizedSpells: [...this.memorizedSpells],
      revivesRemaining: this.revivesRemaining,
      elapsedSeconds: this.elapsedSeconds,
      bugsSquashed: this.bugsSquashed,
      totalBugs: this.totalBugs,
      currentZoneId: z.id,
      zoneName: z.name,
      visitedZones: Array.from(this.visitedZones),
      discoveredTerminals: Array.from(this.discoveredTerminals),
      activeTerminalId: this.activeTerminalId,
      nearTerminalId: this.getNearTerminalId(),
      brokenWalls: Array.from(this.brokenWalls),
      openedChests: Array.from(this.openedChests),
      playerX: this.player.x + this.player.w / 2,
      playerY: this.player.y + this.player.h / 2,
      worldWidth: this.world.width,
      worldHeight: this.world.height,
      miniBossAwakened: this.miniBoss.awakened && !this.miniBoss.defeated,
      miniBossDefeated: this.miniBoss.defeated,
      miniBossHp: this.miniBoss.hp,
      miniBossMaxHp: this.miniBoss.maxHp,
      bossAwakened: this.boss.awakened && !this.boss.defeated,
      bossHp: this.boss.hp,
      bossMaxHp: this.boss.maxHp,
      bossPhase2: this.boss.phase2,
      bossSpinRemaining: this.boss.spinActiveTimer,
      muted: soundEngine.isMuted(),
      bannerText: this.bannerText,
    });
  }
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

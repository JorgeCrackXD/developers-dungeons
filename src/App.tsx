import { useCallback, useEffect, useRef, useState } from 'react';
import { GameCanvas3D } from './components/GameCanvas3D';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { InventoryModal } from './components/InventoryModal';
import { ReviveQuizModal } from './components/ReviveQuizModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { TowerMapModal } from './components/TowerMapModal';
import { CHARACTERS, YELLOW_BALL_BOSS_DEF } from './game/characters';
import { ArmorId, loadMemorizedSpells, WeaponId } from './game/equipment';
import { PoloDungeonEngine } from './game/engine';
import { HudSnapshot, PetId, PlayableCharacterId } from './game/types';
import { useMobileControls } from './hooks/useMobileControls';

const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE_MENU',
  characterId: 'efrain',
  selectedPetId: null,
  hp: CHARACTERS.efrain.maxHp,
  maxHp: CHARACTERS.efrain.maxHp,
  mp: 100,
  maxMp: 100,
  stamina: 100,
  maxStamina: 100,
  doubleJumpUnlocked: false,
  airDashUnlocked: false,
  airDashCooldown: 0,
  invincibleRemaining: 0,
  titanRemaining: 0,
  equippedWeaponId: 'stock_keyboard',
  equippedArmorId: 'dev_hoodie',
  ownedWeapons: ['stock_keyboard'],
  ownedArmors: ['dev_hoodie'],
  memorizedSpells: loadMemorizedSpells(),
  revivesRemaining: 1,
  elapsedSeconds: 0,
  bugsSquashed: 0,
  totalBugs: 24,
  currentZoneId: 'lobby',
  zoneName: 'HQ Lobby Hub',
  visitedZones: ['lobby'],
  discoveredTerminals: ['term_lobby'],
  activeTerminalId: 'term_lobby',
  nearTerminalId: null,
  brokenWalls: [],
  openedChests: [],
  playerX: 2320,
  playerY: 1060,
  worldWidth: 5400,
  worldHeight: 2520,
  miniBossAwakened: false,
  miniBossDefeated: false,
  miniBossHp: 32,
  miniBossMaxHp: 32,
  bossAwakened: false,
  bossHp: YELLOW_BALL_BOSS_DEF.maxHp,
  bossMaxHp: YELLOW_BALL_BOSS_DEF.maxHp,
  bossPhase2: false,
  bossSpinRemaining: 0,
  muted: false,
  bannerText: null,
};

export default function App() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PoloDungeonEngine | null>(null);

  const [selectedId, setSelectedId] = useState<PlayableCharacterId>('efrain');
  const [selectedPetId, setSelectedPetId] = useState<PetId | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const mobile = useMobileControls();

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const engine = new PoloDungeonEngine(
      viewport,
      (snapshot) => {
        setHud(snapshot);
      },
      { externalLoop: true }
    );
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleSelectCharacter = useCallback((id: PlayableCharacterId) => {
    setSelectedId(id);
    engineRef.current?.setCharacter(id);
  }, []);

  const handleSelectPet = useCallback((petId: PetId | null) => {
    setSelectedPetId(petId);
    engineRef.current?.setPet(petId);
  }, []);

  const handleStartGame = useCallback(() => {
    engineRef.current?.startGame(selectedId, selectedPetId);
  }, [selectedId, selectedPetId]);

  const handleOpenMap = useCallback(() => {
    engineRef.current?.toggleMap();
  }, []);

  const handleOpenInventory = useCallback(() => {
    engineRef.current?.toggleInventory();
  }, []);

  const handleWarpTerminal = useCallback((terminalId: string) => {
    engineRef.current?.warpToTerminal(terminalId);
  }, []);

  const handleEquipWeapon = useCallback((id: WeaponId) => {
    engineRef.current?.equipWeapon(id);
  }, []);

  const handleEquipArmor = useCallback((id: ArmorId) => {
    engineRef.current?.equipArmor(id);
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.startGame(selectedId, selectedPetId);
  }, [selectedId, selectedPetId]);

  const handleRespawnTerminal = useCallback(() => {
    engineRef.current?.respawnAtActiveTerminal();
  }, []);

  const handleChangeCharacter = useCallback(() => {
    engineRef.current?.returnToTitle();
  }, []);

  const handleQuizResult = useCallback((success: boolean) => {
    engineRef.current?.resolveReviveQuiz(success);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#060C18]">
      <div ref={viewportRef} className="absolute inset-0 touch-control-surface">
        <GameCanvas3D engineRef={engineRef} />
      </div>

      {hud.phase === 'TITLE_MENU' && (
        <TitleScreen
          selectedId={selectedId}
          onSelect={handleSelectCharacter}
          selectedPetId={selectedPetId}
          onSelectPet={handleSelectPet}
          onStart={handleStartGame}
          muted={hud.muted}
          onToggleMute={handleToggleMute}
          showTouchControls={mobile.showTouchControls}
          onToggleTouchControls={mobile.toggleTouchControls}
        />
      )}

      {hud.phase !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          showTouchControls={mobile.showTouchControls}
          touchMode={mobile.touchMode}
          showRotateHint={mobile.showRotateHint}
          onOpenMap={handleOpenMap}
          onOpenInventory={handleOpenInventory}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onToggleTouchControls={mobile.toggleTouchControls}
          onDismissRotateHint={mobile.dismissRotateHint}
        />
      )}

      {mobile.showTouchControls && hud.phase === 'PLAYING' && (
        <TouchControls engineRef={engineRef} hud={hud} />
      )}

      <TowerMapModal
        hud={hud}
        onClose={handleOpenMap}
        onWarp={handleWarpTerminal}
      />

      <InventoryModal
        hud={hud}
        onClose={handleOpenInventory}
        onEquipWeapon={handleEquipWeapon}
        onEquipArmor={handleEquipArmor}
      />

      <ReviveQuizModal
        active={hud.phase === 'QUIZ_REVIVE'}
        onResult={handleQuizResult}
      />

      <GameModals
        hud={hud}
        showTouchControls={mobile.showTouchControls}
        onToggleTouchControls={mobile.toggleTouchControls}
        onResume={handleTogglePause}
        onRestart={handleRestart}
        onRespawnTerminal={handleRespawnTerminal}
        onChangeCharacter={handleChangeCharacter}
      />
    </main>
  );
}

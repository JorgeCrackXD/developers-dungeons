# POLO DUNGEONS

A **2.5D atmospheric Metroidvania action-platformer** set inside a 6-zone late-night cyber-office tower, pairing a deterministic 2D gameplay engine (`56px = 1.00m` scale) with an **Ori-inspired Three.js renderer** (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`).

Explore interconnected office wings and server vaults, unlock traversal relics, collect weapons and visible armors from chests and elite drops, chain directional fighting-game combo spells, survive coding quiz revives, and defeat the **Angry Yellow Ball** in the Production Core.

---

## Table of Contents

- [Playable Characters](#playable-characters)
- [World Zones, Relics & Fast Travel](#world-zones-relics--fast-travel)
- [Boss Encounters](#boss-encounters)
- [Enemies & Hazards](#enemies--hazards)
- [Weapons, Visible Armors & Combo Spells](#weapons-visible-armors--combo-spells)
- [Revive Quiz Mechanic](#revive-quiz-mechanic)
- [Controls](#controls)
- [2.5D Three.js Architecture](#25d-threejs-architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)

---

## Playable Characters

Each hero has a distinct physical stature (`56px = 1.00m`), movement profile, HP pool, stamina curve, and signature ranged attack (`F`):

| Character | Height | Role | Max HP | Base Speed | Thrown Attack (`F`) | Projectile DMG / Cooldown |
| --- | --- | --- | --- | --- | --- | --- |
| **Efrain** | `1.70m` | Full-Stack Architect | `5` | `260 px/s` | `{ }` syntax bolts (fastest stamina regen: `42/s`) | `1.5` / `0.29s` |
| **Mayorga** | `1.65m` | Agile Tech Lead | `4` | `290 px/s` | Rapid `;` darts (highest jump velocity) | `1.0` / `0.22s` |
| **Cantu** | `2.00m` | Towering Principal | `6` | `235 px/s` | Heavy arcing coffee mugs & strong melee impact | `2.0` / `0.40s` |
| **Isaac** | `1.60m` | Deploy Speedster | `4` | `315 px/s` | Flat-trajectory red `404` bolts (`0` gravity) | `1.2` / `0.24s` |

---

## World Zones, Relics & Fast Travel

The tower spans a continuous **`5400 × 1950` px** interconnected map (`~96.4 × 34.8` Three.js units) divided into **6 atmospheric zones**, each with its own exponential fog, directional/hemisphere lighting, and drifting spirit motes:

1. **HQ Lobby Hub** (`lobby`)
   - Central hub, starting **HQ Lobby Git** terminal, office desks, and a high Double-Jump secret alcove holding the **Golden Architect Mantle**.
   - Houses the **Server Shaft** leading up to the Rooftop Skybridge (requires **Double Jump**) and the eastern **Cracked Firewall** blocking direct entry into the Production Core.
2. **Cubicle West Wing** (`west_wing`)
   - Tiered cubicles, drop-down shaft to the Basement, and a hidden alcove containing the **Kevlar Dev Vest**.
3. **Basement Server Vault** (`basement`)
   - Dark server racks, acid spill hazard, **Server Vault Git** terminal, **Mech Switch Blade** chest, and the **Double Jump** traversal relic on the vault pedestal.
4. **Rooftop Skybridge** (`rooftop`)
   - Open-air parapet overlooking the night skyline, horizontally moving hover platform, timed security lasers, and the **Mirror Cuirass** chest.
5. **QA Containment Lab** (`qa_lab`)
   - Pink-lit bio/QA pods, **QA Lab Git** terminal, elite turret drop (**Syntax Halberd**), **Firewall Warden** mini-boss arena guarding the **Air Dash** relic, and a Cracked Firewall sealing the **Server-Rack Plate**.
6. **Production Core · Boss** (`prod_core`)
   - Crimson final wing featuring the **Prod Core Git** terminal, **Espresso Crusher** chest, elite hopper drop (**Crissae-Katana**), and the locked boss chamber of the **Angry Yellow Ball**.

### Traversal Relics
- **Double Jump** (found in Basement Server Vault): Grants a mid-air jump (`Space`) to scale vertical shafts and reach high secret alcoves.
- **Air Dash** (rewarded after defeating the Firewall Warden in QA Containment Lab): Press `K`, mid-air `Shift`, or `Right Click` to rocket horizontally through laser gaps and shatter **Cracked Firewalls** on contact.

### Git Save Terminals
Press `E` near any of the **4 Git Terminals** (`HQ Lobby Git`, `Server Vault Git`, `QA Lab Git`, `Prod Core Git`) to restore full HP/MP, set your active respawn point, and unlock instant fast travel between discovered terminals via the Tower Map (`M`).

---

## Boss Encounters

### Mini-Boss: Firewall Warden (QA Containment Lab)
- **HP:** `24`
- Locks the QA arena gates upon awakening. Fires aimed containment volleys, dashes across the arena floor, and drops the **Air Dash** relic upon defeat.

### Final Boss: Angry Yellow Ball (Production Core)
- **HP:** `46` (enters **Phase 2 Enraged** at low HP)
- Animated spherical boss wielding gloved fists and dark metallic handguns:
  - **Pistol Burst:** Telegraphs and fires high-velocity aimed `boss_bullet` volleys with recoil and muzzle flashes.
  - **Hover Charge:** Lunges rapidly across the arena toward the player.
  - **360° Mid-Air Spin Spiral (Special Ability):** Ascends mid-air, equips twin handguns, spins at high speed with radial motion streaks, and unleashes a rotating **360-degree bullet spiral** across the chamber.

---

## Enemies & Hazards

### Enemies (13 Total)
- **Syntax Bug (`syntax_bug`):** Ground crawler patrolling floors and desks.
- **Null Drone (`null_drone`):** Hovering aerial drone patrolling mid-air lanes.
- **Syntax Turret (`syntax_turret`):** Stationary gunner that telegraphs before firing `turret_bolt` shots.
- **Stack Hopper (`stack_hopper`):** Spring-loaded jumper that compresses before leaping and launching `hopper_packet` projectiles.
- **Elite Drops:**
  - Elite QA Turret drops the **Syntax Halberd**.
  - Elite Production Core Hopper drops the **Crissae-Katana**.

### Environmental Hazards
- **Acid / Coolant Spills (`spill`):** Glowing red pools along the Basement floor.
- **Timed Security Lasers (`laser`):** Periodic vertical beams on the Rooftop and QA Lab that flash an amber telegraph line before firing.

---

## Weapons, Visible Armors & Combo Spells

Press **`I`** or **`Tab`** to open the **Inventory & Spellbook**, swap unlocked weapons/armors in real time, and review discovered combos.

### Weapons (5)
Each weapon alters melee damage, reach (`rangePx`), swing cooldown, and slash arc glow:

| Weapon | Category | ATK Bonus | Reach | Swing Cooldown | How to Unlock |
| --- | --- | --- | --- | --- | --- |
| **Stock Keyboard** | Club | `+1` | `54px` | `0.30s` | Starter gear |
| **Mech Switch Blade** | S. Sword | `+2` | `66px` | `0.23s` | Basement Server Vault chest |
| **Syntax Halberd** | Two-Hand | `+3` | `88px` | `0.36s` | QA Lab elite turret drop |
| **Espresso Crusher** | Heavy | `+4` | `72px` | `0.34s` | Production Core chest |
| **Crissae-Katana** | Legend | `+5` | `82px` | `0.14s` | Production Core elite hopper drop |

### Armors (5)
Armors grant Max HP and DEF bonuses and **render directly on your character sprite** (chest plate, shoulder pauldrons, chest crests, and cape):

| Armor | Max HP Bonus | DEF Bonus | Visual Detail | How to Unlock |
| --- | --- | --- | --- | --- |
| **Standard Dev Wear** | `+0` | `0` | Character base hoodie / suit | Starter gear |
| **Kevlar Dev Vest** | `+2` | `1` | Emerald tactical chest rig | Cubicle West Wing chest |
| **Mirror Cuirass** | `+3` | `2` | Polished chrome breastplate & pauldrons | Rooftop Skybridge chest |
| **Server-Rack Plate** | `+4` | `3` | Obsidian plating with blinking server LEDs | QA Lab vault behind Cracked Firewall |
| **Golden Architect Mantle** | `+5` | `4` | Crimson royal crest + flowing animated cape | HQ Lobby upper Double-Jump alcove |

### Combo Spells (5)
Cast spells using directional input buffers (`U = Up`, `D = Down`, `F = Forward relative to facing`, `B = Back relative to facing`, `CAST = F`). Successfully executed spells are permanently memorized in `localStorage`:

| Spell | MP Cost | Input Sequence (Facing Right) | Effect |
| --- | --- | --- | --- |
| **Syntax Nova** | `30 MP` | `Down -> Back -> Forward + Cast` (`S · A · D + F`) | Launches twin piercing `{ }` energy waves |
| **Holy Cross Rain** | `35 MP` | `Down -> Forward + Cast` (`S · D + F`) | Summons 14 radiant crosses raining across the screen |
| **Espresso Heal** | `40 MP` | `Down -> Up -> Down + Cast` (`S · W · S + F`) | Immediately restores `+2 HP` |
| **Aegis Invincibility** | `45 MP` | `Up -> Down -> Up + Cast` (`W · S · W + F`) | 4s unbreakable barrier that damages bugs on contact |
| **Titan 4m Surge** | `50 MP` | `Forward -> Forward -> Down -> Back` (`D · D · S · A`) | Grows character to `4.00m` (`2×` scale) for 6s with massive melee & stomp power |

---

## Revive Quiz Mechanic

When your HP reaches `0` for the first time in a run (`1` revive available per run), you can trigger a **Coding Quiz Revive** (`ReviveQuizModal`):
- Answer a programming/architecture multiple-choice question from `src/game/quiz.ts` to revive on the spot with restored HP and keep pushing through the tower.

---

## Controls

| Action | Input |
| --- | --- |
| Move Left / Right | `A` / `D` or `←` / `→` |
| Crouch / Drop Through One-Way Platforms | `S` / `↓` (with `Space` or drop-through) |
| Sprint | Hold `Shift` (on ground) |
| Jump / Double Jump | `Space` |
| Air Dash (once unlocked) | `K`, mid-air `Shift`, or `Right Click` |
| Melee Attack | `J` or `Left Click` (always strikes in facing direction) |
| Throw Signature Projectile / Spell Cast Finish | `F` |
| Interact (Git Terminal / Treasure Chest) | `E` |
| Tower Map & Fast Travel | `M` |
| Inventory & Spellbook | `I` or `Tab` |
| Pause / Resume | `Esc` |

---

## 2.5D Three.js Architecture

POLO DUNGEONS cleanly separates **2D simulation** from **3D presentation**:

1. **Deterministic 2D Core (`src/game/engine.ts`)**
   - Handles all gravity, AABB/one-way platform collisions, coyote time, jump buffering, enemy/boss AI, combo input buffering, and combat math.
   - Runs in `externalLoop` mode driven by `engine.stepFrame(dt)` and exposes live state via zero-allocation `engine.getRenderState()`.
   - Coordinate bridge (`src/game/threeAssets.ts`): `56px = 1.0` Three.js unit (`WORLD_SCALE = 1 / 56`) with inverted Y (`toWorldY(py) = -py / 56`).
2. **2.5D World & Parallax (`src/components/WorldScene3D.tsx`)**
   - **Real 3D Platforms & Walls:** `BoxGeometry` slabs (`2.0–2.8` Z-depth) with PBR tiled materials, top catwalk decks, and Ori-style emissive edge trims.
   - **Parallax Depth Layers:** Night skyline backdrop (`z = -19`), 3D server pillars with glowing fiber strips (`z = -5.4 / -9.8`), brick/server zone walls with mullioned glass windows (`z = -1.75`), foreground dark structural beams (`z = +2.75`), and 260 drifting bioluminescent spirit motes (`THREE.Points`).
   - **Interactive 3D Props:** Hinged chests with gold point lights, pulsing Git Terminals with floating `[E] SAVE & WARP` prompts, spinning HVAC exhaust fans, containment pods, dual monitors, animated lasers, and glowing acid spills.
3. **Sprite Planes, Dynamic Camera & Postprocessing (`src/components/GameCanvas3D.tsx`)**
   - **Delta Clamping:** `useFrame` clamps `Math.min(rawDelta, 0.05)` before stepping the 2D engine so switching browser tabs never causes tunneling or broken platform collisions.
   - **Pooled Offscreen `CanvasTexture` Sprites:** Reuses persistent offscreen `<canvas>` slots for the hero (preserving all 4 heights, 5 visible armors, capes, weapons, and slash arcs), enemies, pickups, projectiles, text callouts, Mini-Boss, and Angry Yellow Ball boss with `alphaTest={0.08}` and `depthWrite={false}` to avoid Bloom/transparency artifacts.
   - **Dynamic Perspective Camera:** Smooth damped look-ahead follow with a subtle 2.5D angle, instant snap on fast travel/respawn, and automatic zoom-out framing during Mini-Boss and Final Boss fights.
   - **Ori Lighting & Postprocessing:** PMREM `RoomEnvironment` reflections, zone-interpolated `fogExp2`, `HemisphereLight`, shadow-casting `DirectionalLight`, dynamic player/boss `PointLight`s, and `<EffectComposer>` (`Bloom` + `Vignette`), with automatic hardware/software WebGL detection (`detectSoftwareWebGL()`) and WebGL context-loss recovery.

---

## Tech Stack

- **UI & Framework:** React 19, TypeScript, Tailwind CSS v4, Lucide React
- **3D & Post-Processing:** Three.js (`three`), React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`), Postprocessing (`@react-three/postprocessing`, `postprocessing`)
- **2D Sprite & Audio Engine:** HTML5 Offscreen Canvas (`CanvasTexture`) + Procedural Web Audio API synthesizer
- **Build & Tooling:** Vite, TypeScript (`tsc --noEmit`)

---

## Project Structure

```text
public/
└── assets/aistudio/               # Character portraits & boss reference media
src/
├── App.tsx                        # Main shell, viewport input wrapper & UI modals
├── index.css                      # Tailwind CSS v4 & typography setup
├── components/
│   ├── CharacterPreviewCanvas.tsx # Animated hero/armor preview on Title & Inventory
│   ├── GameCanvas3D.tsx           # R3F Canvas, Ori lighting, Bloom, camera & sprite pools
│   ├── GameHud.tsx                # HP/MP/Stamina bars, active buffs & boss HP bars
│   ├── GameModals.tsx             # Pause, Game Over & Victory overlays
│   ├── InventoryModal.tsx         # Weapon/armor equipper & memorized Spellbook
│   ├── ReviveQuizModal.tsx        # Coding quiz revive modal
│   ├── TitleScreen.tsx            # Hero select (4 heights) & launch screen
│   ├── TowerMapModal.tsx          # Interactive 6-zone map & Git Terminal warp
│   └── WorldScene3D.tsx           # 3D platforms, parallax servers, windows, props & motes
└── game/
    ├── audio.ts                   # Procedural Web Audio sound effects
    ├── characters.ts              # Playable character defs & Angry Yellow Ball boss def
    ├── engine.ts                  # 2D physics, collisions, AI, combat & state machine
    ├── equipment.ts               # Weapons, visible armors, combo spells & localStorage
    ├── quiz.ts                    # Revive quiz question bank
    ├── sprites.ts                 # Heroes, 5 visible armors, enemies & Yellow Ball drawing
    ├── textures.ts                # 2D texture loader (legacy/preview support)
    ├── threeAssets.ts             # 56px=1u conversion, 6 zone atmospheres & PBR textures
    ├── types.ts                   # Shared TypeScript interfaces & EngineRenderState
    └── world.ts                   # 6-zone tower geometry, chests, terminals & enemies
```

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the development server on port 3000
npm run dev

# 3. Type-check with TypeScript
npm run lint

# 4. Build for production
npm run build
```

# EduQuest — Game Engine Architecture

## 1. Engine Selection: Phaser 3 vs. Lightweight HTML5 Canvas 2D

The prompt requires evaluating **Phaser** vs. **HTML5 Canvas** for EduQuest's 2D educational game modes (*Tower Defense*, *Bazaar*, *Team Campaign*).

| Criterion | Phaser 3 (`phaser`) | Custom HTML5 Canvas 2D + Pure TS Core *(Recommended)* |
| :--- | :--- | :--- |
| **Bundle Weight** | ~1.1–1.2 MB minified (~310+ KB gzipped) before app code | **< 25 KB** custom 2D sprite/tile loop; near-instant load on 3G/4G |
| **Low-End Android Performance** | WebGL context + physics loop drains battery and warms budget phones (`Redmi 10A`, `Galaxy A14`) | Lightweight 2D Canvas redraws at 60fps on modest GPUs; drops to idle frame rate while reading math card |
| **Math Formula & A11y Overlay** | Canvas-rendered text breaks KaTeX fractions, Azerbaijani screen readers, and responsive reflow | **DOM + KaTeX HUD overlays cleanly above Canvas stage**; crisp vector math at any DPI + full keyboard/screen-reader support |
| **React Integration & Memory** | Dual event loops and WebGL texture lifecycle leaks across route changes if not carefully destroyed | Thin `<GameCanvas />` wrapper subscribing to pure TypeScript `GameStore` via `requestAnimationFrame` |
| **When Phaser Wins** | Rigid-body physics, particle shaders, complex 2D skeletal animations, tilemap editors (Tiled) | Grid/lane tower placement, path-following creeps, economy counters, turn/wave synchronization |

### Recommendation
Build **MVP on a Pure TypeScript Headless Game Core (`packages/game-core`) rendered via HTML5 Canvas 2D + React/KaTeX DOM HUD**. Because `game-core` owns 100% of coordinates, wave logic, and state transitions behind a `GameRenderer` interface, upgrading a specific future game mode to PixiJS or Phaser requires zero backend or question-engine changes.

---

## 2. Three-Layer Decoupled Game Architecture

Game logic is strictly isolated from both React UI components and pedagogical mastery scoring:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ Layer 3: Presentation (apps/web)                                        │
│  ├── <QuestionOverlay /> : React + KaTeX math card + accessible buttons │
│  └── <TowerCanvas2D />   : Pure requestAnimationFrame sprite renderer   │
├─────────────────────────────────────────────────────────────────────────┤
│ Layer 2: Headless Game State Machine (packages/game-core — Isomorphic)  │
│  ├── Runs on Server to validate actions & prevent energy/tower cheats   │
│  └── Runs on Client for smooth 60fps interpolation between waves        │
├─────────────────────────────────────────────────────────────────────────┤
│ Layer 1: Pedagogical & Session Authority (apps/api)                     │
│  ├── Strips answer keys; verifies submissions; enforces server clock    │
│  └── Emits verified attempt -> Mastery Service (independent of towers!) │
└─────────────────────────────────────────────────────────────────────────┘
```

### Separation Invariant: Game Performance $\neq$ Academic Mastery
- If a student answers **8/10 fractions questions correctly** (high academic mastery) but places towers suboptimally and loses tower HP, their **Mathematics Topic Mastery increases normally** while only their **Match Game Score** reflects tower strategy.
- Conversely, strategic tower upgrades never inflate `student_topic_mastery`.

---

## 3. MVP Flagship Mode: *Qala Müdafiəsi* (Tower Defense) & Mode Plug-In Contract

All game modes consume the same verified event: `onQuestionResolved({ isCorrect, responseTimeMs, streak }) -> GameResourceDelta`.

1. **Energy via Math Mastery:** Answering an approved curriculum question correctly grants **Qala Enerjisi** (Tower Energy, e.g., $+25$ base, $+5$ streak bonus). Wrong answers grant $+5$ consolation shield repair + enqueue the item into the **Boss Round** buffer so struggling students stay engaged rather than soft-locked out of gameplay.
2. **Tactical Micro-Phase (10–12s or Async Drawer):** Students spend earned Energy placing/upgrading Azerbaijani heritage-themed towers along a fixed lane while visual creeps advance.
3. **Future Mode Plug-Ins (Zero Question-Bank Changes):**
   - *Bazar (Bazaar):* Correct answers earn trade goods to fulfill merchant orders.
   - *Komanda Yürüşü (Team Campaign):* Every student's correct answer deals cooperative damage to a shared chapter boss.

---

## 4. Game Session Lifecycle & Boss Round State Machine

```mermaid
stateDiagram-v2
    [*] --> Lobby : Teacher creates room (6-digit PIN) or Student starts Solo
    Lobby --> ActiveRound : Host starts / Solo begins
    
    state ActiveRound {
        [*] --> QuestionOpen : Server sends QuestionPublicDto (no answer key)
        QuestionOpen --> Evaluating : Student submits answer OR serverDeadlineMs expires
        Evaluating --> GameActionWindow : Server commits QuestionAttempt, reveals solution & grants Energy
        GameActionWindow --> QuestionOpen : Next question in QuestionSet
    }

    ActiveRound --> BossPhase : Primary QuestionSet exhausted
    
    state BossPhase {
        [*] --> CheckMissedQueue
        CheckMissedQueue --> ServeBossQuestion : Personalized missed items (or due spaced-repetition items)
        ServeBossQuestion --> BossResolution : Double XP & Boss Shield Break on retry mastery
    }

    BossPhase --> Completed : Boss defeated / Retry queue finished
    Completed --> [*] : Persist final GameParticipant XP, update Mastery & Roadmaps
```

---

## 5. Server-Authoritative Anti-Cheat Controls

1. **Answer Key Stripping at Query Boundary:** Active session services read via a repository projection (`SELECT question_id, topic_id, difficulty, question_type, public_payload, time_limit_sec FROM questions`) that physically omits `answer_key_payload` until verification executes inside `AttemptVerifierService`.
2. **Server Clock Enforcement:** Every opened question records `opened_at_server_ms` in Redis/session state. Submissions arriving after `opened_at_server_ms + (time_limit_sec * 1000) + 1500ms` (grace buffer for mobile jitter) are rejected as `ERR_TIME_EXPIRED`. Client-reported `clientElapsedMs` is capped and cross-checked against server wall-clock delta (`server_elapsed_ms`).
3. **Single-Submission Lock:** Unique constraint / Redis atomic `HSETNX room:ans:{sessionId}:{qIdx} {studentId} 1` blocks race-condition multi-option brute-forcing across parallel requests.
4. **Server-Tracked Resource Ledger:** When a client sends `PLACE_TOWER`, the server checks `player.energy >= TOWER_COST[towerType]` in Redis using the shared `packages/game-core` reducer; forged client scores or free tower packets are discarded.

---

## 6. Rendering & Animation Performance Rules (Mobile Classroom Budget)

To guarantee smooth 60fps gameplay on budget classroom smartphones:
- **Pause Canvas Loop When Idle:** While the full-screen/half-sheet KaTeX `<QuestionOverlay />` is focused and no wave animation is moving, drop Canvas redraws to static/event-driven frames (`0%` idle CPU/GPU drain while the student thinks through a fraction problem for 30 seconds).
- **Pre-Packed Sprite Atlas:** Load a single WebP/PNG sprite atlas (< 250 KB) with integer pixel coordinates (`Math.round(x)`) on an offscreen-scaled `<canvas>` capped at `devicePixelRatio <= 2` (avoiding `3x`/`4x` fill-rate bottlenecks on budget high-DPI screens).
- **HUD Transitions:** Score tickers use `Space Mono` (`tabular-nums`); card entrances use `transform: translateY()` / `scale(0.96 -> 1)` + `opacity` over `180ms cubic-bezier(0.23, 1, 0.32, 1)`; `@media (prefers-reduced-motion: reduce)` disables screen shake on Boss hits and switches wave banners to `150ms` opacity crossfades.

# EduQuest — System Architecture

## 1. Architectural Philosophy: Modular Monolith First

> **Phase 2 Authentication Decision (2026-12-21):** **EduQuest does not use OTP for parent, teacher, or student authentication.** All users authenticate using **email and password** (Argon2id + revocable `HttpOnly` cookies `eq_access`/`eq_refresh`, zero tokens exposed in API JSON or browser storage). Student invitation codes (stored as HMAC-SHA256 hashes) are required **only** during student registration.

EduQuest adopts a **TypeScript Modular Monolith** inside a single `pnpm` workspace monorepo, backed by **PostgreSQL 16** (system of record), **Redis 7** (ephemeral live-room state, pub/sub, rate limits, and background job queues), and **S3-compatible Object Storage** (static diagrams and game sprite atlases).

### Why Not Microservices?
For an MVP serving initial pilot schools and scaling toward tens of thousands of Azerbaijani students:
- Distributed microservices introduce network serialization overhead, distributed transactions across `Auth <-> Classroom <-> Game <-> Mastery`, duplicated deployment pipelines, and 3–5× higher cloud baseline costs.
- Enforcing **strict internal module boundaries** (`modules/auth`, `modules/classroom`, `modules/curriculum`, `modules/ai-drafting`, `modules/game-session`, `modules/analytics`) gives clean domain isolation today while allowing the real-time WebSocket `game-session` module or `ai-worker` process to scale horizontally as separate container replicas from the exact same codebase when classroom concurrency demands it.

---

## 2. Overall System Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Client Layer (Mobile-First)"]
        PWA["React + TypeScript PWA (Student / Teacher / Parent Views)"]
        Canvas["HTML5 Canvas 2D Game Stage + KaTeX Math HUD"]
        FutureMobile["Future Expo / React Native Apps (iOS & Android)"]
        PWA --- Canvas
    end

    subgraph Edge["Edge & CDN Layer"]
        CF["Cloudflare DNS, WAF, TLS & Static Asset CDN"]
        R2["S3-Compatible Object Storage (Question SVGs, Sprite Atlases)"]
    end

    subgraph AppTier["Application Tier (Node.js 22 LTS + Fastify Monorepo)"]
        API["REST API Gateway (/api/v1)"]
        WS["WebSocket Game Server (Authoritative Rooms)"]
        
        subgraph Modules["Domain Modules"]
            M_Auth["Auth & Role/Resource Guard"]
            M_Class["Classroom & Student Linking"]
            M_Bank["Curriculum & Approved Question Bank"]
            M_Game["Headless Game & Anti-Cheat Engine"]
            M_Mastery["Deterministic Mastery & Roadmap Engine"]
            M_AI["AI Gateway & PII Scrubber"]
        end

        Worker["BullMQ Async Worker (AI Drafting & Monthly Insights)"]
    end

    subgraph DataTier["Persistence & Real-Time State"]
        PG[("PostgreSQL 16 (Users, Classes, Bank, Attempts, Mastery)")]
        Redis[("Redis 7 (Live Room State, OTPs, BullMQ, Pub/Sub)")]
    end

    subgraph External["External Provider Adapters (Abstracted)"]
        OTP["OTP SMS / Messaging Adapter (+994 Local AZ Gateway)"]
        LLM["LLM Provider Adapter (Gemini / OpenAI Structured JSON)"]
    end

    PWA -->|"HTTPS REST + WSS"| CF
    FutureMobile -.->|"HTTPS REST + WSS"| CF
    CF -->|"Static Assets"| R2
    CF -->|"/api/v1/*"| API
    CF -->|"/ws/rooms/*"| WS

    API --> M_Auth
    API --> M_Class
    API --> M_Bank
    API --> M_Mastery
    API --> M_AI
    WS --> M_Auth
    WS --> M_Game

    M_Game -->|"Verify Answer & Emit Attempt"| M_Mastery
    M_Game <-->|"Room State & PIN Lookup"| Redis
    M_Auth <-->|"OTP & Rate Limits"| Redis
    M_AI -->|"Enqueue Job"| Redis
    Redis -->|"Dequeue Job"| Worker
    Worker --> M_AI

    M_Auth --> PG
    M_Class --> PG
    M_Bank --> PG
    M_Mastery --> PG
    Worker --> PG

    M_Auth -->|"OtpProvider Interface"| OTP
    M_AI -->|"LlmProvider Interface (Zero PII)"| LLM
```

---

## 3. Monorepo Structure

Sharing TypeScript domain contracts across frontend, backend, and headless game logic prevents client/server drift—especially critical for real-time WebSocket packets and math question schemas.

```text
eduquest/
├── apps/
│   ├── web/                 # React 19 + TypeScript + Vite PWA (Mobile-first UI + Canvas 2D stage)
│   └── api/                 # Fastify REST + WebSocket server + BullMQ worker entrypoints
├── packages/
│   ├── shared/              # Zod schemas, REST DTOs, WebSocket event contracts, RBAC constants, AZ i18n keys
│   ├── game-core/           # Pure TypeScript deterministic game logic (zero DOM/React/Fastify imports)
│   └── math-verify/         # Deterministic arithmetic/fraction parser & answer equivalence checker
├── infra/
│   ├── docker/              # Dockerfiles & local docker-compose (Postgres 16, Redis 7, MinIO)
│   └── migrations/          # Versioned SQL migrations
└── package.json             # pnpm workspaces
```

---

## 4. Frontend, UI & Motion Performance Architecture

Azerbaijani students in grades 5–7 predominantly access web tools on **mid-range Android smartphones** (e.g., Xiaomi Redmi / Samsung Galaxy A-series, 60Hz–120Hz displays, constrained GPUs, 3G/4G or shared classroom Wi-Fi), while teachers alternate between school desktop browsers and mobile phones.

### 4.1 Responsive & Accessibility Standards (Web Interface Guidelines)
- **Mobile-First Breakpoints:** Primary student gameplay and parent dashboards are designed for `360px×640px` portrait viewports up, expanding to landscape/projector HUDs (`1280px+`) for teacher live-room screens.
- **Azerbaijani Typography & Math Rendering:**
  - UI copy uses `IBM Plex Sans` (`subset: latin, latin-ext`) to prevent fallback font ransom-note rendering on `ə, ı, İ, ö, ü, ç, ş, ğ`.
  - Mathematical expressions render deterministically via **KaTeX** (compile-time/client-cached HTML+CSS output, zero MathJax layout shift, screen-reader `aria-label` math text fallback).
  - Counters, room PINs, countdown timers, and scores strictly apply `font-variant-numeric: tabular-nums` (`Space Mono`) to eliminate horizontal jitter during ticks.
- **Touch & Focus Hygiene:** Minimum `44×44px` tap targets on answer cards; explicit `:focus-visible` rings; semantic `<button>` and `<dialog>` primitives (Radix UI / Base UI) rather than raw `<div onClick>` handlers; inputs sized `>= 16px` (`1rem`) on mobile so iOS Safari never auto-zooms on numeric answer entry.

### 4.2 Frame Budget & Motion Discipline (8ms / 16.7ms Budget)
Following strict design-engineering performance rules:
1. **Frequency Gate (When *Not* to Animate):**
   - High-frequency teacher actions (keyboard shortcuts to approve/edit AI drafts, filtering student tables, switching tabs) execute **instantly (0ms)** without decorative motion.
   - Frequent gameplay feedback (button press, answer lock-in, toast) stays **under 160–220ms** using strong custom curves (`--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`), never `ease-in` and never `scale(0)` (entrances start at `scale(0.95)` + `opacity: 0`).
   - Celebratory motion ("Delight budget") is reserved strictly for rare milestones: Boss Round Victory, Level-Up, and Podium Reveal.
2. **Composite-Only Properties:**
   - UI transitions animate **`transform` and `opacity` only** (never `transition: all`, never `width`, `height`, `top`, `left`, or `box-shadow`).
   - Never drive child transforms via an animated CSS custom property on a parent container (prevents full-subtree style recalculation).
   - Never call React `setState` inside `requestAnimationFrame`, `pointermove`, or timer ticks; live countdown bars animate via WAAPI/CSS `transform: scaleX()` or direct `ref.current.style.transform`.
3. **Mandatory Pointer & Reduced-Motion Gating:**
   - Hover states are wrapped in `@media (hover: hover) and (pointer: fine)` so touch taps on student phones never stick hover styles.
   - `@media (prefers-reduced-motion: reduce)` replaces positional slides, screen shakes, and Canvas projectile bursts with calm `opacity` crossfades (`150ms ease`).

---

## 5. PWA & Unreliable Classroom Network Resilience

School Wi-Fi in regional classrooms can experience packet bursts when 25–35 students join simultaneously.
1. **Service Worker Strategy (`vite-plugin-pwa` / Workbox):**
   - *Precache:* App shell JS/CSS bundles, `IBM Plex Sans` + `Space Mono` + `KaTeX` WOFF2 fonts, and core 2D sprite sheets (< 1.5 MB total compressed initial load budget).
   - *Stale-While-Revalidate:* Curriculum tree metadata and static question SVG diagrams.
   - *Network-Only (Never Cached):* Auth tokens, active question answers, mastery scores, and live WebSocket handshakes.
2. **Low-Bandwidth Live Room Protocol:**
   - Live room packets transmit compact JSON messages (< 500 bytes per event) rather than streaming physics frames.
   - **Graceful Reconnect:** If a student's mobile browser drops 4G or locks screen for 15 seconds, reconnecting with their room `participant_token` triggers a single `room:state_sync` snapshot from Redis, restoring current question timer, HP/towers, and streak without losing progress.
   - **Idempotent Solo Queue:** In solo practice mode, an answer submission carries a client-generated `client_attempt_uuid`; retries on flaky connections are deduplicated safely by PostgreSQL unique constraints.

---

## 6. Deployment & Runtime Topology

The application compiles into **two lightweight stateless container entrypoints** from the same Docker image (`cmd: api` and `cmd: worker`), eliminating build duplication:

| Component | MVP Sizing (1–10 Pilot Schools) | Growth Scaling Path (100+ Schools) |
| :--- | :--- | :--- |
| **Edge / Static** | Cloudflare Free/Pro CDN + R2 Object Storage | Cloudflare Pro + R2 (zero egress bandwidth cost) |
| **API + WebSocket** | 1–2× Node.js containers (2 vCPU / 2 GB RAM handles ~2,000 concurrent WS sockets) | Horizontal replicas behind sticky/Redis-adapter WebSocket load balancer |
| **Async Worker** | 1× BullMQ worker container (1 vCPU / 1 GB RAM) | Auto-scaled worker replicas based on Redis queue depth |
| **PostgreSQL 16** | Managed PG or dedicated VM with automated daily WAL backups + PgBouncer | Primary + Read Replica (analytics/insight reads offloaded to replica) |
| **Redis 7** | Single Redis instance (`appendonly yes` for job queue durability) | Redis Sentinel / Managed HA Redis separating volatile cache from BullMQ |

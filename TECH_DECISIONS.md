# EduQuest — Technical Decisions (ADRs) & Clarification Gate

Every technology below is evaluated against four criteria specific to EduQuest in Azerbaijan:
1. **Classroom Reality:** Budget Android smartphones, intermittent 3G/4G/school Wi-Fi, Azerbaijani typography (`az-Latn-AZ`), and crisp Grade 5–7 math notation.
2. **Child Safety & Anti-Cheat:** Zero student PII leakage and server-authoritative scoring.
3. **Unit Economics:** Sustainable monthly burn during a free teacher / pilot-school phase before B2B school revenue scales.
4. **Team Velocity & Maintainability:** Minimal moving parts, single-language type safety where possible, zero speculative abstractions.

---

## 1. Architecture Decision Evaluations

### ADR-01: Frontend Stack — React 19 + TypeScript + Vite PWA (vs. Next.js SSR)
- **Recommendation:** **React 19 + TypeScript + Vite 6 (`vite-plugin-pwa`) + Tailwind CSS + Radix/Base UI primitives + KaTeX.**
- **Why:** EduQuest is an authenticated interactive classroom & game workspace behind login/room PINs, not a public content site requiring search-engine indexing per dynamic page. A static Vite SPA/PWA hosted on Cloudflare CDN costs **$0/month** to serve globally, caches cleanly offline via Workbox, avoids Next.js App Router SSR compute bills and RSC/WebSocket boundary friction, and enforces a clean `/api/v1` REST boundary ready for future React Native (Expo) mobile apps. (A tiny static Astro/HTML landing page can sit at `/` if marketing SEO is needed later.)

### ADR-02: 2D Game Engine — Custom HTML5 Canvas 2D + Pure TS Core (vs. Phaser 3)
- **Recommendation:** **Headless TypeScript Game Core (`packages/game-core`) + HTML5 Canvas 2D Renderer + React/KaTeX DOM Question Overlay** for MVP.
- **Why:** Phaser 3 adds ~310+ KB gzipped (~1.2 MB parsed JS) and continuous WebGL loop overhead on budget student phones, while math fractions (`\frac{3}{4}`) still have to be rendered in DOM/KaTeX above the canvas for accessibility and sharpness. A purpose-built 2D lane/grid Canvas renderer for *Tower Defense* is **< 25 KB**, pauses GPU draws while the student reads a math problem, and keeps `game-core` 100% UI-independent so Phaser/PixiJS can still wrap future physics-heavy modes if ever needed.

### ADR-03: Backend Language & Framework — Node.js 22 LTS + Fastify (TypeScript) vs. Python + FastAPI
- **Evaluation:**
  - *Python (FastAPI):* Rich data-science libraries (`SymPy`, `scikit-learn`), clean async REST, but requires duplicating every REST & WebSocket DTO across Pydantic and TypeScript, and ASGI multi-worker WebSocket concurrency uses more RAM per 1,000 live sockets.
  - *TypeScript (Node.js 22 + Fastify + `ws` + BullMQ):* Shares exact `Zod` schemas, math AST verifier, and `packages/game-core` deterministic tower-defense reducer **isomorphically** between client and server; handles 2,000+ concurrent WebSocket classroom connections on a single 2 GB container; Fastify delivers schema-compiled JSON serialization and low latency.
- **Recommendation:** **TypeScript Modular Monolith on Node.js 22 LTS + Fastify.** (Deterministic EWMA mastery and exact fraction math require 80 lines of pure TypeScript arithmetic, not PyTorch.)

### ADR-04: Database & Real-Time Store — PostgreSQL 16 + Redis 7
- **Recommendation:** **PostgreSQL 16** (primary relational database, via Drizzle ORM or Kysely for transparent SQL control without heavy ORM magic) + **Redis 7** (live room state, `6-digit PIN` registry, OTP rate limits, and BullMQ async jobs).
- **Why:** Multi-role guardianship (`Parent <-> Student <-> Class <-> Teacher`) and immutable `question_attempts` ledgers are inherently relational. Redis is genuinely justified—not hype—because polling PostgreSQL every second across 30 students × 50 concurrent live rooms creates unnecessary write lock contention, whereas Redis hashes handle live room ticks in sub-millisecond memory and flush durable attempts cleanly.

### ADR-05: Authentication & `+994` OTP Provider
- **Evaluation:**
  - *Managed SaaS Auth (Clerk / Auth0 / Supabase Auth):* Fast initial setup for standard email SaaS, **poor fit** for EduQuest: (1) Students have no email/phone and join via Parent/Class codes + 4-digit PINs, forcing ugly fake-email hacks in SaaS auth; (2) MAU pricing spikes sharply once free teachers onboard thousands of students ($0.02–$0.07/MAU); (3) Still requires bringing a custom `+994` SMS gateway for reliable Azerbaijan delivery.
  - *In-House Auth Module (`Fastify JWT` + `Argon2id` + Pluggable `OtpProvider`):* Native support for `users` (OTP) + `student_profiles` (`student_tag` + PIN), $0 per-MAU tax forever.
- **OTP Transport Options for Azerbaijan (`+994`):**
  - **Production SMS:** Local Azerbaijani aggregator (**LSIM**, **MSM**, or **AtlTech**) with registered alphanumeric Sender ID (`EduQuest`) — ~0.025–0.04 AZN/SMS, far higher delivery rate and lower cost on Azercell/Bakcell/Nar than Twilio (~$0.08–$0.12/SMS + frequent international grey-route filtering).
  - **Zero-Cost Pilot Option:** **Email OTP + Telegram Bot OTP** during the 2–3 school free pilot while legal entity Sender ID registration with mobile operators completes.

### ADR-06: AI Provider — Abstracted `LlmProvider` (Gemini 2.5 Flash Primary + OpenAI GPT-4.1 mini Fallback)
- **Recommendation:** **Google Gemini 2.5 Flash** as default behind `LlmProvider`, with **OpenAI GPT-4.1 mini** configured as hot-swappable fallback via env config.
- **Cost Impact:** Generating 10,000 curriculum drafts + 5,000 monthly insight summaries costs **< $10/month** on Gemini 2.5 Flash / GPT-4.1 mini, keeping free-teacher tiers economically viable.

### ADR-07: Object Storage — Cloudflare R2 (vs. AWS S3)
- **Recommendation:** **Cloudflare R2** (S3-API compatible, paired with local `MinIO` in Docker dev).
- **Why:** Question diagrams (SVGs/WebP) and game sprite atlases are read-heavy across thousands of student devices. AWS S3 charges ~$0.09/GB egress; **Cloudflare R2 charges $0 egress** and caches directly on Cloudflare's Baku/regional edge POPs.

### ADR-08: Payment Provider (School Plans & Optional Parent Tier)
- **Recommendation:** **Defer payment code completely in Phase 1–5 (YAGNI)**; use manual admin `schools.plan_tier` invoicing during school pilots. When self-serve billing launches in Level 3 (GROW):
  - **B2B School Plans:** Bank wire / e-invoice (*e-qaimə*) — standard procurement for Azerbaijani schools.
  - **B2C Parent Add-On (if validated):** Local Azerbaijani card acquiring (**PashaBank / Kapital Bank / Epoint.az / Payriff**) supporting AZN (`₼`), Apple Pay, Google Pay, and `m10` / `Birbank` QR, since Stripe does not natively settle to Azerbaijani entities.

### ADR-09: Deployment Hosting — Hetzner Cloud EU (Coolify / Docker) vs. Railway
- **Evaluation:**
  - *Option A — Hetzner Cloud (Falkenstein/Nuremberg, ~48–55ms RTT to Baku) + Coolify / Docker Compose + Automated S3/R2 Backups:* **~€18–€30/month total** for 4 vCPU / 8 GB RAM + dedicated volume backups; flat predictable cost supporting 50+ pilot schools easily.
  - *Option B — Railway.app (EU-West Amsterdam) + Cloudflare Pages:* Zero server administration, Git-push deploys, built-in Postgres/Redis observability; **~$20–$45/month** at pilot scale, rising faster with RAM/bandwidth at large scale.
- **Recommendation:** **Railway (EU-West) + Cloudflare Pages/R2** if the team has zero dedicated DevOps time during the 12-week MVP sprint, OR **Hetzner Cloud EU + Docker/Coolify** if comfortable with basic Linux ops for maximum cost efficiency. (Because the app is standard Docker + Postgres + Redis + S3 API, migrating between them takes < 2 hours.)

---

## 2. Monthly Infrastructure Cost Projection

| Cost Bucket | School Pilot (3 Schools, ~600 Students) | Early Growth (50 Schools, ~15,000 Students) |
| :--- | :--- | :--- |
| **Frontend PWA + CDN + R2 Assets** | $0 / mo (Cloudflare Free + R2 free tier) | ~$5 – $15 / mo |
| **Compute + Postgres + Redis** | ~$20 – $35 / mo (Hetzner or Railway EU) | ~$80 – $160 / mo (Hetzner dedicated VMs + replica) |
| **AI API (Drafting + Monthly Insights)** | < $5 / mo | ~$25 – $45 / mo |
| **`+994` SMS OTP (Adults Only)** | $0 (Email/Telegram pilot) or ~$10 local SMS | ~$45 – $90 / mo (one-time/rare login due to 30d refresh) |
| **Estimated Total Infrastructure Burn** | **~$25 – $50 / month** | **~$155 – $310 / month** |

---

## 3. Phase 0 Clarification & Approval Gate (Action Required)

Per architectural governance, **Phase 1 implementation must not start until you review and confirm (or override) these six critical decisions:**

| # | Decision Area | Architect's Recommended Default | Alternatives to Choose From |
| :--- | :--- | :--- | :--- |
| **D1** | **Backend Stack** | **TypeScript Modular Monolith** (Node.js 22 + Fastify + `ws` + Drizzle/Kysely in `pnpm` monorepo) | Python 3.12 + FastAPI + SQLAlchemy (separate TS/Python schemas) |
| **D2** | **2D Game Renderer (MVP)** | **Custom Lightweight HTML5 Canvas 2D** + React/KaTeX HUD (`Tower Defense` MVP mode) | Phaser 3 WebGL/Canvas engine |
| **D3** | **Adult Auth & `+994` OTP** | **In-House JWT Auth** + Pluggable `OtpProvider`: **Email OTP (+ optional Telegram OTP) for Pilot**, wiring local AZ SMS (**LSIM / MSM**) once Sender ID is registered | Immediate paid `+994` SMS gateway from Week 1 (specify vendor if you already have a contract), or Twilio |
| **D4** | **Database & Redis Hosting** | **Single-provider managed/containerized PostgreSQL 16 + Redis 7** inside chosen EU host + daily encrypted R2 backups | Neon Serverless Postgres + Upstash Serverless Redis |
| **D5** | **Primary AI Provider** | **Google Gemini 2.5 Flash** primary + **OpenAI GPT-4.1 mini** fallback behind `LlmProvider` | OpenAI-only, Anthropic Claude, or another preferred API key you already hold |
| **D6** | **Deployment & Payment Scope** | **Railway (EU) or Hetzner (EU) + Cloudflare CDN/R2**, with **online payment gateway deferred until post-pilot** (manual `pilot`/`school_pro` activation first, **Epoint / PashaBank / Payriff** later) | Build local AZ payment checkout inside MVP before pilot |

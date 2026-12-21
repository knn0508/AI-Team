# EduQuest — Project Overview & Repository Discovery

> **Phase:** 0 (Discovery & Architecture)
> **Product:** EduQuest — AI-Powered Gamified Educational Platform for Azerbaijani Schools
> **Full Scope:** Grades 5–11 (Multi-subject)
> **MVP Scope:** Mathematics, Grades 5–7 (Azerbaijani Language — `az-Latn-AZ`)

---

## 1. Existing Repository & Environment Inspection

Before designing the architecture, the entire workspace (`c:\Users\Kanan\Downloads\AI Team`) was audited.

### 1.1 Classification
- **Implementation Status:** **New greenfield software project.** No Git repository (`.git`), application source code, package manifests (`package.json`, `pyproject.toml`), database migrations, or deployment configurations exist yet.
- **Preservation Guarantee:** All pre-existing presentation files and slide-engineering workspace assets remain untouched.

### 1.2 Inventory of Existing Assets

| Path | Type | Purpose & Extracted Architectural Signals |
| :--- | :--- | :--- |
| `EduQuest Pitch Deck updated.pptx` | Presentation | Canonical 8-slide product pitch deck. |
| `EduQuest Pitch Deck - animated.pptx` | Presentation | Animated export of the pitch deck. |
| `projects/eduquest_ppt169_20261221/` | `ppt-master` Workspace | Slide authoring project (`svg_output/01_cover.svg`–`08_levels.svg`, `animations.json`, `analysis/source_text.json`, `analysis/*.identity.json`, `exports/`, `validation/`). |

### 1.3 Product & Design Constants Extracted from Existing Assets
Inspecting `analysis/source_text.json`, `04_round.svg`, and `EduQuest Pitch Deck updated.identity.json` surfaced critical domain rules that directly inform our architecture:
1. **Core Round Loop (`04_round.svg`):**
   - `01 GENERATE`: Teacher selects grade/topic; AI drafts curriculum-aligned Azerbaijani questions; teacher edits or approves.
   - `02 PLAY`: Students (onboarded strictly via parent or class code) join via room PIN to play game modes (*Tower Defense*, *Bazaar*, *Team Campaign* — starting with **one flagship game mode in MVP**).
   - `03 REPEAT (The Boss Round)`: Incorrectly answered questions resurface later as a **"Boss Round"** for spaced repetition.
   - `04 SEE`: Real-time class weak-topic dashboard + monthly plain-Azerbaijani insights. **Deterministic backend code computes all statistics (enforcing minimum attempt thresholds to avoid false labels); AI only narrates pre-computed aggregates.**
2. **Market & Positioning (`05_market.svg`–`07_business.svg`):**
   - Addresses ~1.6M+ school students and 130,000+ teachers in Azerbaijan, focusing on the underserved **Grades 5–8** review gap (where existing local tools focus on Grades 9 & 11 entrance exams).
   - Positioned as a complementary, integration-ready teacher content & gamified review layer alongside the state's *Rəqəmsal məktəb* LMS.
   - **Bottom-up adoption model:** Free for individual teachers; paid plans for schools (and optional parent roadmap/insights value-add).
3. **Visual Design Tokens (`identity.json` & SVGs):**
   - Surfaces: Deep navy (`#14204A`, `#1B2B5C`), subtle grid accent (`#1F2F66`), crisp light borders (`#E4E7F1`, `#D5DBEE`), warm off-white light surface (`#FCFCF8`).
   - Accents: Electric gold (`#FFE15A`) for primary CTAs/levels, coral-red (`#FF5A3C`) for Boss Rounds and critical alerts.
   - Typography: `IBM Plex Sans` (full Latin Extended support for Azerbaijani glyphs `Ə/ə, I/ı, İ/i, Ö/ö, Ü/ü, Ç/ç, Ş/ş, Ğ/ğ`) paired with `Space Mono` (tabular numerals for PINs, timers, XP, and HUD metrics).

---

## 2. Role Model & Relationship Topology

EduQuest enforces a strict **child-safety onboarding invariant**: **Students cannot self-register.** Every student account is provisioned or claimed exclusively through an adult anchor (a Parent, a Teacher, or both).

### 2.1 Primary Roles

| Role | Registration Method | Core Capabilities |
| :--- | :--- | :--- |
| **Teacher** | Phone (`+994`) or Email + OTP | Create classes (each gets a permanent rotated-on-demand Class Code), generate/edit/approve AI questions, host live game rooms, assign practice sets, inspect class & linked-student mastery analytics. |
| **Parent** | Phone (`+994`) or Email + OTP | Provision child profiles, generate one-time Parent Link Codes, link to an existing teacher-created student profile (via claim token), view child's plain-Azerbaijani progress insights and personalized learning roadmap, manage consent. |
| **Student** | **No independent sign-up.** Joins via **Parent Invite Code** or **Teacher Permanent Class Code** (+ child-friendly PIN/passcode for repeat login on shared devices). | Play solo practice & personalized roadmap quests, join teacher-led live game rooms via 6-digit Room PIN, replay missed concepts in Boss Rounds, earn XP/streaks/badges without exposing academic grades publicly. |
| **Content / Curriculum Admin** *(Internal)* | Staff SSO / MFA | Maintain Azerbaijani Ministry of Science and Education (Elm və Təhsil Nazirliyi) curriculum tree (subjects, grades, units, sub-topics, learning standards) and review flagged questions. |

### 2.2 Account Linking Scenarios
Because a student might enter EduQuest either at home (via Parent) or in school (via Teacher's Class Code), the identity model supports **seamless dual-linking without duplicate accounts**:
1. **Parent-First Flow:** Parent creates child profile -> generates a child login code -> child logs in -> child later enters Teacher's Permanent Class Code -> student is enrolled in the class while Parent retains guardianship visibility.
2. **Teacher-First Flow:** Student joins class using Teacher's Permanent Class Code + sets display nickname & 4-digit PIN (receives a unique memorable Student Tag, e.g., `QARTAL-4821`) -> Teacher can print/share a **Parent Claim Code** for that student -> Parent enters the claim code in their Parent app to attach guardianship and unlock home roadmaps.
3. **Multi-Class Support:** One student can belong to multiple classes (e.g., Grade 6 Math today, Grade 6 Physics in future phases), and one parent can manage multiple children across different grades.

```mermaid
flowchart TD
    subgraph Adults["Verified Adult Accounts (OTP Authenticated)"]
        P["Parent Account"]
        T1["Math Teacher"]
        T2["Second Teacher (Future Subject)"]
    end

    subgraph Classroom["School / Classroom Scope"]
        C1["Class 6A - Math (Permanent Code: RYZ-6A92)"]
        C2["Class 6A - Logic Club (Permanent Code: MNT-2B14)"]
        R1["Live Game Room (Ephemeral 6-Digit PIN: 482910)"]
    end

    subgraph Child["Student Identity (Zero PII Required)"]
        S["Student Profile (Nickname + Student Tag + PIN Hash)"]
        M["Deterministic Topic Mastery & Spaced-Repetition Queue"]
        G["Gamification Wallet (XP, Level, Badges - Non-Academic)"]
    end

    P -->|"1a. Creates or Claims Guardianship"| S
    T1 -->|"Owns"| C1
    T2 -->|"Owns"| C2
    C1 -->|"1b. Enrolls via Permanent Class Code"| S
    C2 -->|"Enrolls"| S
    T1 -->|"Hosts"| R1
    R1 -.->|"Joins via Room PIN"| S
    S -->|"Updates on Verified Attempt"| M
    S -->|"Earns via Gameplay"| G
    M -->|"Aggregated Class View"| T1
    M -->|"Child Roadmap & Monthly Plain-AZ Summary"| P
```

---

## 3. Core Product Capabilities & Domain Boundaries

### 3.1 Strict Domain Separations (Non-Negotiable Invariants)
1. **AI Drafts vs. Approved Curriculum Bank:** AI-generated items live in a quarantined draft state (`ai_question_drafts`). No student—in solo mode or live games—can ever be served an unapproved AI draft unless explicitly approved by a verified Teacher (scoped to their classes) or Curriculum Admin (global bank).
2. **Game Score vs. Academic Mastery:** Fast clicking, Tower Defense placement skill, or Bazaar power-ups affect **Game XP / Match Rank**, never **Topic Mastery**. Academic mastery is calculated deterministically on the backend solely from verified question correctness, difficulty tier, hint usage, and recency.
3. **Server-Authoritative Evaluation:** Question payloads delivered to clients strip `correct_option_id`, `canonical_answer`, and `solution_steps` until *after* the server records and timestamps the student's submission (or room timer expiry).

### 3.2 MVP Scope Matrix (Mathematics, Grades 5–7)

| Capability | MVP (Phase 1–3) | Post-MVP (Phase 4+) |
| :--- | :--- | :--- |
| **Curriculum** | Azerbaijan Grades 5, 6, 7 Mathematics (`az-Latn-AZ`), structured by official units & sub-topics | Grades 8–11 + Sciences, Azerbaijani language, History; Russian-sector (`ru-AZ`) localization |
| **Question Types** | 4-option Multiple Choice (MCQ), Numeric Exact/Fraction input (with KaTeX rendering) | Multi-step equation scratchpad, geometric interactive drag-and-drop |
| **AI Workflows** | Curriculum-grounded AI question drafter + deterministic math expression verifier + monthly plain-AZ insight narrator | Personalized multi-week AI study coach & automated worksheet PDF export |
| **Gameplay** | **1 Flagship Mode** (*Qala Müdafiəsi* / Tower Defense) playable both **Live (Teacher Room)** and **Solo Practice**, plus **Boss Round** spaced repetition | *Bazaar* economy mode, *Team Campaign* co-op raids, custom avatar shop |
| **Analytics** | Real-time class weak-topic heatmap (with minimum attempt threshold $N \ge 5$), per-student mastery bars, pre/post pilot diagnostic support | School-principal cohort dashboards, *Rəqəmsal məktəb* gradebook/roster sync |
| **Platform** | Mobile-first React + TypeScript PWA (installable on Android/iOS/Desktop browsers) | Dedicated React Native (Expo) iOS/Android wrappers consuming the same `/api/v1` |

---

## 4. Document Index

This Phase 0 architecture package consists of ten cohesive specifications in the workspace root:

1. [PROJECT_OVERVIEW.md](file:///c:/Users/Kanan/Downloads/AI%20Team/PROJECT_OVERVIEW.md) — Discovery audit, product boundaries, role topology, and MVP scope.
2. [SYSTEM_ARCHITECTURE.md](file:///c:/Users/Kanan/Downloads/AI%20Team/SYSTEM_ARCHITECTURE.md) — High-level modular monolith topology, PWA/offline resilience, UI/motion budget, and infrastructure.
3. [DATABASE_SCHEMA.md](file:///c:/Users/Kanan/Downloads/AI%20Team/DATABASE_SCHEMA.md) — PostgreSQL 16 DDL, ER diagram, indexing, partitioning, and Redis keyspaces.
4. [API_SPECIFICATION.md](file:///c:/Users/Kanan/Downloads/AI%20Team/API_SPECIFICATION.md) — Mobile-ready REST `/api/v1` contract and WebSocket real-time game protocol.
5. [AUTHENTICATION_FLOW.md](file:///c:/Users/Kanan/Downloads/AI%20Team/AUTHENTICATION_FLOW.md) — OTP adult sign-in, Parent/Class-Code student onboarding, dual-linking, and RBAC+ABAC matrix.
6. [GAME_ENGINE_ARCHITECTURE.md](file:///c:/Users/Kanan/Downloads/AI%20Team/GAME_ENGINE_ARCHITECTURE.md) — Headless game state machine, Canvas 2D vs. Phaser analysis, server-authoritative anti-cheat, and Boss Round loop.
7. [AI_ARCHITECTURE.md](file:///c:/Users/Kanan/Downloads/AI%20Team/AI_ARCHITECTURE.md) — Vendor-agnostic LLM gateway, PII-zero firewall, math answer verification, approval workflow, and analytics pipeline.
8. [SECURITY_AND_PRIVACY.md](file:///c:/Users/Kanan/Downloads/AI%20Team/SECURITY_AND_PRIVACY.md) — Azerbaijani child data protection alignment, data minimization, threat model, and secrets/rate-limiting controls.
9. [DEVELOPMENT_ROADMAP.md](file:///c:/Users/Kanan/Downloads/AI%20Team/DEVELOPMENT_ROADMAP.md) — Vertical-slice delivery milestones, verifiable exit gates, and pilot school readiness plan.
10. [TECH_DECISIONS.md](file:///c:/Users/Kanan/Downloads/AI%20Team/TECH_DECISIONS.md) — Architecture Decision Records (ADRs), cost projections, and the **Phase 0 Clarification Gate** requiring stakeholder sign-off.

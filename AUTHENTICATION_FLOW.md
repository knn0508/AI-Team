# EduQuest — Authentication, Onboarding & Authorization Flow

## 1. Core Identity Principles

1. **Zero Student Self-Registration:** No "Sign Up as Student" form exists anywhere in EduQuest. Every `student_profile` must trace cryptographically to an adult-issued `parent_create_child` invite code or an active teacher's `permanent_class_code`.
2. **Phone-First Adult Auth (`+994`) with Email Fallback:** Azerbaijani parents and school teachers rely heavily on mobile numbers (`+994 50 / 51 / 55 / 70 / 77 / 99`) rather than personal email addresses. Passwordless 6-digit OTP eliminates forgotten-password friction while verifying adult reachability.
3. **Child-Friendly, PII-Free Repeat Login:** Once onboarded, a 5th–7th grader cannot receive SMS OTPs in class (many do not carry SIM phones or phones are restricted). Students receive a memorable Azerbaijani **Student Tag** (e.g., `QARTAL-4821`, `ŞİMŞƏK-1904`) + a **4-digit Student PIN** (resettable by their linked Teacher or Parent).
4. **Dual-Link Convergence:** Whether a child joins at school first or at home first, linking the second adult attaches to the **same `student_id`** so mastery history and XP never fragment.

---

## 2. Authentication & Onboarding Sequence Diagrams

### 2.1 Adult OTP Sign-In & Parent-First Child Onboarding

```mermaid
sequenceDiagram
    autonumber
    actor Parent as Parent (Phone/PWA)
    participant API as Fastify Auth Module
    participant Redis as Redis (OTP & Rate Limit)
    participant OTP as OtpProvider (+994 SMS / Email)
    participant DB as PostgreSQL
    actor Student as Student (Tablet/Phone)

    Parent->>API: POST /auth/otp/request { phone: "+99450XXXXXXX", role: "parent" }
    API->>Redis: Check rate limit (max 3/10m per phone & IP)
    API->>Redis: Store SHA-256(6-digit OTP), TTL=300s
    API->>OTP: Send SMS ("EduQuest təsdiq kodu: 849201")
    OTP-->>Parent: Receives SMS
    Parent->>API: POST /auth/otp/verify { phone, otp: "849201" }
    API->>Redis: Verify constant-time hash & attempt counter <= 5
    API->>DB: Upsert users + parent_profiles
    API-->>Parent: Issue Access JWT (15m) + Refresh Token (30d)

    Parent->>API: POST /parents/children/invite { intendedGrade: 6 }
    API->>DB: Insert student_invite_codes (SHA-256 of 8-char code, TTL=48h)
    API-->>Parent: Display Invite Code "EQ-7K9M2P"

    Student->>API: POST /auth/student/join-by-code { code: "EQ-7K9M2P", displayName: "Aylin", pin: "2580" }
    API->>DB: Consume invite, create student_profiles (tag: "ULDUZ-6319", Argon2id(pin))
    API->>DB: Insert parent_student_links (Parent <-> Aylin)
    API-->>Student: Return studentTag "ULDUZ-6319" + Student JWT pair
```

### 2.2 Teacher-First Classroom Onboarding & Later Parent Claim

```mermaid
sequenceDiagram
    autonumber
    actor Teacher as Teacher (Verified OTP)
    participant API as Fastify Auth & Class Module
    participant DB as PostgreSQL
    actor Student as Student (Classroom Device)
    actor Parent as Parent (Home Phone)

    Teacher->>API: POST /classes { name: "6B Riyaziyyat", gradeLevel: 6 }
    API->>DB: Create class with permanent_class_code = "RYZ-6B44"
    API-->>Teacher: Display "RYZ-6B44" on classroom board

    Student->>API: POST /auth/student/join-by-code { code: "RYZ-6B44", displayName: "Murad M.", pin: "1470" }
    API->>DB: Verify class exists & is_join_locked = false
    API->>DB: Create student_profiles (tag: "QARTAL-4821") + class_enrollments
    API-->>Student: Show Student Card ("QARTAL-4821") + Student JWT

    Note over Teacher,Parent: Optional Guardianship Link (Same Day or Weeks Later)
    Teacher->>API: POST /classes/:id/students/:studentId/parent-claim-code
    API->>DB: Insert student_invite_codes (purpose: "parent_claim_existing", TTL=7d)
    API-->>Teacher: Printable / WhatsApp-shareable slip ("Valideyn kodu: CLM-9X4T8")

    Parent->>API: Logs in via OTP -> POST /parents/children/claim { code: "CLM-9X4T8" }
    API->>DB: Consume code & insert parent_student_links (Parent <-> QARTAL-4821)
    API-->>Parent: Full access to Murad's progress & monthly insights
```

---

## 3. Token & Session Architecture

| Parameter | Adult (`teacher`, `parent`, `admin`) | Student (`student`) |
| :--- | :--- | :--- |
| **Access Token** | `JWT` (`EdDSA` / `RS256`), `15 min` TTL | `JWT` (`EdDSA` / `RS256`), `15 min` TTL |
| **JWT Claims** | `sub` (`user_id`), `role`, `school_id`, `iat`, `exp` | `sub` (`student_id`), `role: 'student'`, `grade`, `iat`, `exp` |
| **Refresh Token** | Opaque 256-bit random token, `30 days` rolling TTL, stored hashed in DB/Redis with reuse detection | Opaque 256-bit token, `14 days` TTL (omitted if student checks "Shared School Computer" toggle -> session expires on tab close) |
| **Web Storage** | Access token in memory; Refresh token in `HttpOnly; Secure; SameSite=Strict` cookie | Same (`sessionStorage`/memory only when "Shared Device" is selected) |
| **Mobile App Ready** | Returned in JSON body when `X-Client-Type: mobile` for OS Keychain / Keystore storage | Same |

---

## 4. Abuse Prevention on Codes & Student PINs

1. **Class Code Lock & Rotation:** Teachers have a one-click **"Sinif Kodunu Kilidlə" (Lock Class Joins)** switch once all 25–30 students have joined during lesson 1, blocking outside prank joins (`Kahoot-bombing`).
2. **Student PIN Brute-Force Lockout:** Because a 4-digit PIN has $10^4$ combinations, `/auth/student/login` enforces a Redis sliding lockout per `student_tag`: max **5 failed attempts per 15 minutes**, after which login pauses or requires a 1-click PIN reset from the child's Teacher or Parent dashboard.
3. **High-Entropy Invite & Room Codes:**
   - Invite/Claim codes use an unambiguous 32-character alphabet (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789` — omitting `0/O` and `1/I/L`) with 8 characters ($\approx 1.1 \times 10^{12}$ combinations).
   - Live Game Room PINs are 6 digits, valid **only** while the teacher's room status is `lobby` or `active` (typically 15–45 minutes), and optionally restricted to students already enrolled in `class_id`.

---

## 5. Authorization Matrix: RBAC + Resource-Level ABAC

Role checks alone (`role === 'teacher'`) are insufficient; every route enforces **resource ownership or relational linkage** in middleware/service guards:

| Resource / Action | `student` | `parent` | `teacher` | `admin` |
| :--- | :--- | :--- | :--- | :--- |
| Play approved question (no answer key) | Self session only | Denied | Preview own/allowed bank | Allowed |
| View `ai_question_drafts` | **Never** | **Never** | Own drafts only | Audit all |
| Approve draft into `questions` | **Never** | **Never** | Own `teacher_private` (or `school_shared` if verified) | `global_verified` |
| View Student Topic Mastery | Self (`student_id == sub`) | **Only** via `parent_student_links` | **Only** students actively in teacher's `classes` AND scoped to class's `subject_slug` | Audit-logged support only |
| View Student Cross-Class Activity (other teachers' classes) | Self | Linked child (all subjects) | **Denied** (strict class/subject privacy boundary) | Audit-logged |
| Reset Student 4-digit PIN | Denied | Linked child | Enrolled student in own class | Allowed |
| Remove Student from Class | Denied | Denied | Own class (`status = 'removed'`; preserves child's personal mastery & parent link) | Allowed |

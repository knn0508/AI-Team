// ../../packages/shared/src/roles.ts
var USER_ROLES = ["student", "parent", "teacher", "admin"];
var ROOM_STATUSES = ["WAITING", "STARTING", "ACTIVE", "PAUSED", "FINISHED"];
var ROOM_GAME_MODES = ["tower_defense", "speed_race", "bazaar", "team_campaign"];
var VALID_ROOM_TRANSITIONS = {
  WAITING: ["STARTING", "FINISHED"],
  STARTING: ["ACTIVE", "PAUSED", "FINISHED"],
  ACTIVE: ["PAUSED", "FINISHED"],
  PAUSED: ["ACTIVE", "FINISHED"],
  FINISHED: []
};

// ../../packages/shared/src/errors.ts
var ERROR_MESSAGES_AZ = {
  ERR_VALIDATION: "Daxil edil\u0259n m\u0259lumatlar d\xFCzg\xFCn deyil.",
  ERR_UNAUTHORIZED: "Davam etm\u0259k \xFC\xE7\xFCn hesab\u0131n\u0131za daxil olun.",
  ERR_FORBIDDEN: "Bu b\xF6lm\u0259y\u0259 giri\u015F icaz\u0259niz yoxdur.",
  ERR_NOT_FOUND: "Axtard\u0131\u011F\u0131n\u0131z m\u0259lumat tap\u0131lmad\u0131.",
  ERR_RATE_LIMITED: "\xC7ox sayda sor\u011Fu g\xF6nd\u0259rildi. Z\u0259hm\u0259t olmasa bir q\u0259d\u0259r g\xF6zl\u0259yin.",
  ERR_CONFLICT: "Bu m\u0259lumat art\u0131q sistemd\u0259 m\xF6vcuddur.",
  ERR_DB_UNAVAILABLE: "Veril\u0259nl\u0259r bazas\u0131 il\u0259 \u0259laq\u0259 m\xFCv\u0259qq\u0259ti \u0259l\xE7atmazd\u0131r.",
  ERR_AI_NOT_CONFIGURED: "AI sual yaratma provayderi konfiqurasiya edilm\u0259yib.",
  ERR_AI_UNAVAILABLE: "AI provayderi haz\u0131rda \u0259l\xE7atan deyil.",
  ERR_AI_TIMEOUT: "AI sual yaratma sor\u011Fusu vaxt a\u015F\u0131m\u0131na u\u011Frad\u0131.",
  ERR_AI_SCHEMA_INVALID: "AI cavab\u0131 t\u0259l\u0259b olunan sual strukturuna uy\u011Fun deyil.",
  ERR_INTERNAL: "G\xF6zl\u0259nilm\u0259z sistem x\u0259tas\u0131 ba\u015F verdi."
};

// ../../packages/shared/src/schemas.ts
import { z } from "zod";
var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var INVITATION_CODE_REGEX = /^([0-9]{6}|[A-Z0-9]{2,4}-[A-Z0-9]{4,6}|[A-Z0-9]{6,12})$/;
var AZ_NAME_REGEX = /^[A-Za-zƏəİıÖöÜüŞşÇçĞğ\s.'-]+$/;
var emailSchema = z.string().trim().toLowerCase().regex(EMAIL_REGEX, "D\xFCzg\xFCn email \xFCnvan\u0131 daxil edin.");
var passwordSchema = z.string().min(8, "\u015Eifr\u0259 \u0259n az\u0131 8 simvoldan ibar\u0259t olmal\u0131d\u0131r.").max(128, "\u015Eifr\u0259 \u0259n \xE7ox 128 simvol ola bil\u0259r.").regex(/[A-Za-zƏəİıÖöÜüŞşÇçĞğ]/, "\u015Eifr\u0259d\u0259 \u0259n az\u0131 1 h\u0259rf olmal\u0131d\u0131r.").regex(/[0-9]/, "\u015Eifr\u0259d\u0259 \u0259n az\u0131 1 r\u0259q\u0259m olmal\u0131d\u0131r.");
var loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "\u015Eifr\u0259ni daxil edin.").max(128)
});
var registerParentSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, "\u015Eifr\u0259 t\u0259krar\u0131n\u0131 daxil edin."),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: "\u0130stifad\u0259 \u015F\u0259rtl\u0259ri v\u0259 m\u0259xfilik siyas\u0259tini q\u0259bul etm\u0259lisiniz." })
  }),
  fullName: z.string().trim().min(2, "Ad \u0259n az\u0131 2 h\u0259rfd\u0259n ibar\u0259t olmal\u0131d\u0131r.").max(64, "Ad \u0259n \xE7ox 64 simvol ola bil\u0259r.").regex(AZ_NAME_REGEX, "Adda yaln\u0131z Az\u0259rbaycan \u0259lifbas\u0131n\u0131n h\u0259rfl\u0259ri istifad\u0259 oluna bil\u0259r.").optional()
}).refine((data) => data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "\u015Eifr\u0259l\u0259r uy\u011Fun g\u0259lmir."
});
var registerTeacherSchema = z.object({
  fullName: z.string().trim().min(2, "Ad v\u0259 soyad \u0259n az\u0131 2 h\u0259rfd\u0259n ibar\u0259t olmal\u0131d\u0131r.").max(64, "Ad v\u0259 soyad \u0259n \xE7ox 64 simvol ola bil\u0259r.").regex(AZ_NAME_REGEX, "Adda yaln\u0131z Az\u0259rbaycan \u0259lifbas\u0131n\u0131n h\u0259rfl\u0259ri istifad\u0259 oluna bil\u0259r."),
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, "\u015Eifr\u0259 t\u0259krar\u0131n\u0131 daxil edin."),
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: "\u0130stifad\u0259 \u015F\u0259rtl\u0259ri v\u0259 m\u0259xfilik siyas\u0259tini q\u0259bul etm\u0259lisiniz." })
  })
}).refine((data) => data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "\u015Eifr\u0259l\u0259r uy\u011Fun g\u0259lmir."
});
var registerStudentSchema = z.object({
  nickname: z.string().trim().min(2, "L\u0259q\u0259b (ad) \u0259n az\u0131 2 h\u0259rfd\u0259n ibar\u0259t olmal\u0131d\u0131r.").max(32, "L\u0259q\u0259b \u0259n \xE7ox 32 simvol ola bil\u0259r.").regex(AZ_NAME_REGEX, "L\u0259q\u0259bd\u0259 yaln\u0131z Az\u0259rbaycan \u0259lifbas\u0131n\u0131n h\u0259rfl\u0259ri istifad\u0259 oluna bil\u0259r."),
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string().min(1, "\u015Eifr\u0259 t\u0259krar\u0131n\u0131 daxil edin."),
  invitationCode: z.string().trim().toUpperCase().min(6, "D\u0259v\u0259t kodu \u0259n az\u0131 6 simvol olmal\u0131d\u0131r.").max(16, "D\u0259v\u0259t kodu d\xFCzg\xFCn formatda deyil.").regex(
    INVITATION_CODE_REGEX,
    "D\xFCzg\xFCn valideyn kodu (m\u0259s: 482910) v\u0259 ya sinif kodu (m\u0259s: RYZ-6A92) daxil edin."
  )
}).refine((data) => data.password === data.confirmPassword, {
  path: ["confirmPassword"],
  message: "\u015Eifr\u0259l\u0259r uy\u011Fun g\u0259lmir."
});
var validateInvitationCodeSchema = z.object({
  invitationCode: z.string().trim().toUpperCase().min(6, "D\u0259v\u0259t kodu \u0259n az\u0131 6 simvol olmal\u0131d\u0131r.").max(16, "D\u0259v\u0259t kodu d\xFCzg\xFCn formatda deyil.")
});
var createParentInvitationSchema = z.object({
  intendedGrade: z.number({ invalid_type_error: "Sinif s\u0259viyy\u0259sini se\xE7in." }).int().min(5, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").max(11, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r."),
  labelHint: z.string().trim().max(40, "Qeyd \u0259n \xE7ox 40 simvol ola bil\u0259r.").optional()
});
var createClassSchema = z.object({
  name: z.string().trim().min(2, "Sinif ad\u0131 \u0259n az\u0131 2 simvol olmal\u0131d\u0131r.").max(48, "Sinif ad\u0131 \u0259n \xE7ox 48 simvol ola bil\u0259r."),
  gradeLevel: z.number({ invalid_type_error: "Sinif s\u0259viyy\u0259si r\u0259q\u0259ml\u0259 se\xE7ilm\u0259lidir." }).int().min(5, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").max(11, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r."),
  subjectSlug: z.literal("mathematics").default("mathematics")
});
var studentEnrollClassSchema = z.object({
  classCode: z.string().trim().toUpperCase().min(6, "Sinif kodunu d\xFCzg\xFCn daxil edin.").max(16, "Sinif kodunu d\xFCzg\xFCn daxil edin.")
});
var roomPinJoinSchema = z.object({
  roomPin: z.string().trim().regex(/^[0-9]{6}$/, "Canl\u0131 oyun ota\u011F\u0131n\u0131n P\u0130N kodu 6 r\u0259q\u0259mli olmal\u0131d\u0131r.")
});
var healthStatusSchema = z.object({
  service: z.literal("eduquest-api"),
  status: z.enum(["healthy", "degraded"]),
  version: z.string(),
  timestamp: z.string(),
  database: z.enum(["connected", "disconnected"]),
  environment: z.enum(["development", "test", "production"])
});
var userRoleSchema = z.enum(USER_ROLES);
var updateClassSchema = z.object({
  name: z.string().trim().min(2, "Sinif ad\u0131 \u0259n az\u0131 2 simvol olmal\u0131d\u0131r.").max(48, "Sinif ad\u0131 \u0259n \xE7ox 48 simvol ola bil\u0259r.").optional(),
  gradeLevel: z.number({ invalid_type_error: "Sinif s\u0259viyy\u0259si r\u0259q\u0259ml\u0259 se\xE7ilm\u0259lidir." }).int().min(5, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").max(11, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").optional(),
  isJoinLocked: z.boolean().optional()
});
var createRoomSchema = z.object({
  title: z.string().trim().min(2, "Otaq ad\u0131 \u0259n az\u0131 2 simvol olmal\u0131d\u0131r.").max(64, "Otaq ad\u0131 \u0259n \xE7ox 64 simvol ola bil\u0259r."),
  classId: z.string().uuid("D\xFCzg\xFCn sinif se\xE7in."),
  gameMode: z.enum(ROOM_GAME_MODES, {
    errorMap: () => ({ message: "Oyun rejimini se\xE7in." })
  }),
  gradeLevel: z.number({ invalid_type_error: "Sinif s\u0259viyy\u0259si se\xE7ilm\u0259lidir." }).int().min(5, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r.").max(11, "Sinif 5\u201311 aral\u0131\u011F\u0131nda olmal\u0131d\u0131r."),
  topicIds: z.array(z.string().uuid()).min(1, "\u018Fn az\u0131 1 m\xF6vzu se\xE7ilm\u0259lidir.").max(6, "\u018Fn \xE7ox 6 m\xF6vzu se\xE7il\u0259 bil\u0259r."),
  questionCount: z.number({ invalid_type_error: "Sual say\u0131 r\u0259q\u0259m olmal\u0131d\u0131r." }).int().min(5, "Minimum 5 sual se\xE7in.").max(30, "Maksimum 30 sual se\xE7in."),
  durationSec: z.number({ invalid_type_error: "M\xFCdd\u0259t r\u0259q\u0259m olmal\u0131d\u0131r." }).int().min(60, "Minimum m\xFCdd\u0259t 1 d\u0259qiq\u0259dir (60 san).").max(3600, "Maksimum m\xFCdd\u0259t 60 d\u0259qiq\u0259dir (3600 san).")
});
var transitionRoomStatusSchema = z.object({
  nextStatus: z.enum(ROOM_STATUSES, {
    errorMap: () => ({ message: "Etibars\u0131z otaq v\u0259ziyy\u0259ti." })
  })
});

// ../../packages/shared/src/questions.ts
import { z as z2 } from "zod";
var QUESTION_TYPES = ["mcq", "true_false", "numeric", "short_answer"];
var QUESTION_STATUSES = [
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "archived"
];
var AI_QUESTION_MAX_BATCH = 15;
var questionOptionSchema = z2.object({
  id: z2.string().trim().min(1).max(16),
  textAz: z2.string().trim().min(1, "Variant m\u0259tni bo\u015F ola bilm\u0259z.").max(240)
});
var generateQuestionsSchema = z2.object({
  gradeLevel: z2.coerce.number().int().min(5, "Sinif 5\u201311 olmal\u0131d\u0131r.").max(11, "Sinif 5\u201311 olmal\u0131d\u0131r."),
  subjectSlug: z2.string().trim().min(2).max(40),
  topicId: z2.string().uuid("D\xFCzg\xFCn m\xF6vzu se\xE7in."),
  subtopicAz: z2.string().trim().max(120).optional(),
  learningObjectiveId: z2.string().uuid().optional(),
  difficulty: z2.coerce.number().int().min(1).max(5),
  count: z2.coerce.number().int().min(1, "Minimum 1 sual.").max(AI_QUESTION_MAX_BATCH, `Maksimum ${AI_QUESTION_MAX_BATCH} sual.`),
  questionType: z2.enum(QUESTION_TYPES),
  language: z2.enum(["az", "en", "ru"]).default("az")
});
var draftPayloadSchema = z2.object({
  promptAz: z2.string().trim().min(5, "Sual m\u0259tni \u0259n az\u0131 5 simvol olmal\u0131d\u0131r.").max(1e3),
  options: z2.array(questionOptionSchema).optional(),
  correctOptionId: z2.string().trim().optional(),
  numericValue: z2.number().finite().optional(),
  tolerance: z2.number().min(0).max(1e3).optional(),
  booleanValue: z2.boolean().optional(),
  acceptedAnswers: z2.array(z2.string().trim().min(1).max(160)).optional(),
  caseSensitive: z2.boolean().optional(),
  unitAz: z2.string().trim().max(32).optional(),
  explanationAz: z2.string().trim().max(1200).optional(),
  mathExpression: z2.string().trim().max(240).optional(),
  estimatedTimeSec: z2.number().int().min(10).max(300).optional(),
  learningObjectiveHint: z2.string().trim().max(240).optional()
});
var updateDraftSchema = z2.object({
  draftPayload: draftPayloadSchema.partial().optional(),
  difficulty: z2.coerce.number().int().min(1).max(5).optional(),
  subtopicAz: z2.string().trim().max(120).optional()
});
var rejectDraftSchema = z2.object({
  reason: z2.string().trim().min(3, "R\u0259dd etm\u0259 s\u0259b\u0259bini q\u0131sa yaz\u0131n.").max(500)
});
var approveDraftSchema = z2.object({
  visibilityScope: z2.enum(["teacher_private", "school_shared", "global_verified"]).default("teacher_private"),
  notes: z2.string().trim().max(500).optional()
});
var updateQuestionSchema = z2.object({
  publicPayload: z2.object({
    promptAz: z2.string().trim().min(5).max(1e3),
    options: z2.array(questionOptionSchema).optional(),
    unitAz: z2.string().trim().max(32).optional()
  }).optional(),
  answerKeyPayload: z2.object({
    correctOptionId: z2.string().trim().optional(),
    numericValue: z2.number().finite().optional(),
    tolerance: z2.number().min(0).max(1e3).optional(),
    booleanValue: z2.boolean().optional(),
    acceptedAnswers: z2.array(z2.string().trim().min(1).max(160)).optional(),
    caseSensitive: z2.boolean().optional(),
    mathExpression: z2.string().trim().max(240).optional()
  }).optional(),
  explanationAz: z2.string().trim().max(1200).optional(),
  difficulty: z2.coerce.number().int().min(1).max(5).optional(),
  timeLimitSec: z2.coerce.number().int().min(10).max(300).optional(),
  changeSummary: z2.string().trim().max(240).optional()
});
var questionFilterQuerySchema = z2.object({
  grade: z2.coerce.number().int().min(5).max(11).optional(),
  subject: z2.string().trim().max(40).optional(),
  topicId: z2.string().uuid().optional(),
  difficulty: z2.coerce.number().int().min(1).max(5).optional(),
  status: z2.enum(QUESTION_STATUSES).optional(),
  questionType: z2.enum(QUESTION_TYPES).optional(),
  search: z2.string().trim().max(120).optional(),
  page: z2.coerce.number().int().min(1).default(1),
  limit: z2.coerce.number().int().min(1).max(50).default(20)
});
var checkAnswerSchema = z2.object({
  submittedOptionId: z2.string().trim().max(32).optional(),
  submittedNumeric: z2.number().finite().optional(),
  submittedText: z2.string().trim().max(240).optional(),
  submittedBoolean: z2.boolean().optional()
});

// ../../packages/shared/src/math-validator.ts
function tokenize(raw) {
  const input = raw.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/,/g, ".").replace(/\s+/g, "");
  if (input.length === 0 || input.length > 200) return null;
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (!ch) break;
    if (ch >= "0" && ch <= "9" || ch === ".") {
      let numStr = "";
      let dotCount = 0;
      while (i < input.length) {
        const c = input[i];
        if (!c) break;
        if (c >= "0" && c <= "9") {
          numStr += c;
          i++;
        } else if (c === "." && dotCount === 0) {
          dotCount++;
          numStr += c;
          i++;
        } else {
          break;
        }
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) return null;
      if (input[i] === "%") {
        i++;
        tokens.push({ type: "number", value: value / 100 });
      } else {
        tokens.push({ type: "number", value });
      }
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "^") {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "lparen" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i++;
      continue;
    }
    return null;
  }
  return tokens;
}
function safeEvaluateMathExpression(expr) {
  const tokens = tokenize(expr);
  if (!tokens || tokens.length === 0) return null;
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];
  function parseExpression() {
    let left = parseTerm();
    if (left === null) return null;
    while (true) {
      const tok = peek();
      if (tok && tok.type === "op" && (tok.value === "+" || tok.value === "-")) {
        consume();
        const right = parseTerm();
        if (right === null) return null;
        left = tok.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return Number.isFinite(left) ? left : null;
  }
  function parseTerm() {
    let left = parsePower();
    if (left === null) return null;
    while (true) {
      const tok = peek();
      if (tok && tok.type === "op" && (tok.value === "*" || tok.value === "/")) {
        consume();
        const right = parsePower();
        if (right === null) return null;
        if (tok.value === "/") {
          if (Math.abs(right) < 1e-12) return null;
          left = left / right;
        } else {
          left = left * right;
        }
      } else {
        break;
      }
    }
    return Number.isFinite(left) ? left : null;
  }
  function parsePower() {
    let base = parseUnary();
    if (base === null) return null;
    const tok = peek();
    if (tok && tok.type === "op" && tok.value === "^") {
      consume();
      const exp = parsePower();
      if (exp === null || Math.abs(exp) > 100) return null;
      base = Math.pow(base, exp);
    }
    return Number.isFinite(base) ? base : null;
  }
  function parseUnary() {
    const tok = peek();
    if (tok && tok.type === "op" && (tok.value === "+" || tok.value === "-")) {
      consume();
      const operand = parseUnary();
      if (operand === null) return null;
      return tok.value === "-" ? -operand : operand;
    }
    return parsePrimary();
  }
  function parsePrimary() {
    const tok = consume();
    if (!tok) return null;
    if (tok.type === "number") return tok.value;
    if (tok.type === "lparen") {
      const val = parseExpression();
      const closing = consume();
      if (val === null || !closing || closing.type !== "rparen") return null;
      return val;
    }
    return null;
  }
  const result = parseExpression();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) return null;
  return result;
}
function verifyEqualityExpression(expr, tolerance = 1e-6) {
  const parts = expr.split("=");
  if (parts.length !== 2) return null;
  const left = safeEvaluateMathExpression(parts[0] ?? "");
  const right = safeEvaluateMathExpression(parts[1] ?? "");
  if (left === null || right === null) return null;
  return Math.abs(left - right) <= tolerance;
}
function parseNumericCandidate(text) {
  const cleaned = text.trim();
  if (cleaned.length === 0) return null;
  return safeEvaluateMathExpression(cleaned);
}
function validateQuestionDraft(questionType, payload, subjectSlug = "mathematics") {
  const notes = [];
  if (!payload.promptAz || payload.promptAz.trim().length < 5) {
    return {
      passed: false,
      status: "invalid",
      notes: ["Sual m\u0259tni \xE7ox q\u0131sad\u0131r v\u0259 ya bo\u015Fdur."]
    };
  }
  if (questionType === "mcq") {
    const options = payload.options ?? [];
    if (options.length < 2) {
      return {
        passed: false,
        status: "invalid",
        notes: ["\xC7oxse\xE7imli sualda \u0259n az\u0131 2 variant olmal\u0131d\u0131r."]
      };
    }
    const ids = /* @__PURE__ */ new Set();
    const texts = /* @__PURE__ */ new Set();
    for (const opt of options) {
      const idKey = opt.id.trim().toLowerCase();
      const textKey = opt.textAz.trim().toLowerCase();
      if (ids.has(idKey)) {
        return {
          passed: false,
          status: "invalid",
          notes: [`T\u0259krarlanan variant ID-si a\u015Fkarland\u0131: "${opt.id}".`]
        };
      }
      if (texts.has(textKey)) {
        return {
          passed: false,
          status: "invalid",
          notes: [`T\u0259krarlanan variant m\u0259tni a\u015Fkarland\u0131: "${opt.textAz}".`]
        };
      }
      ids.add(idKey);
      texts.add(textKey);
    }
    const correctOpt = options.find((o) => o.id === payload.correctOptionId);
    if (!correctOpt) {
      return {
        passed: false,
        status: "invalid",
        notes: ["T\u0259klif olunan d\xFCzg\xFCn cavab variantlar aras\u0131nda tap\u0131lmad\u0131."]
      };
    }
    if (payload.mathExpression && subjectSlug === "mathematics") {
      const expected = safeEvaluateMathExpression(payload.mathExpression);
      if (expected === null) {
        notes.push("Riyazi ifad\u0259 avtomatik parse edilm\u0259di; m\xFC\u0259llim yoxlamas\u0131 t\xF6vsiy\u0259 olunur.");
        return { passed: false, status: "needs_manual_review", notes };
      }
      const matchingOptions = options.filter((opt) => {
        const val = parseNumericCandidate(opt.textAz);
        return val !== null && Math.abs(val - expected) <= 1e-4;
      });
      if (matchingOptions.length > 1) {
        return {
          passed: false,
          status: "invalid",
          notes: ["Bird\u0259n \xE7ox variant eyni d\xFCzg\xFCn riyazi qiym\u0259t\u0259 b\u0259rab\u0259rdir."]
        };
      }
      const proposedVal = parseNumericCandidate(correctOpt.textAz);
      if (proposedVal === null || Math.abs(proposedVal - expected) > 1e-4) {
        return {
          passed: false,
          status: "invalid",
          notes: [
            `T\u0259klif olunan cavab (${correctOpt.textAz}) hesablanan n\u0259tic\u0259y\u0259 (${expected}) uy\u011Fun g\u0259lmir.`
          ]
        };
      }
      notes.push(`Riyazi ifad\u0259 (${payload.mathExpression}) = ${expected} t\u0259sdiql\u0259ndi.`);
      return { passed: true, status: "valid", notes };
    }
    notes.push(
      "Struktur yoxlamadan ke\xE7di; riyazi ifad\u0259 olmad\u0131\u011F\u0131 \xFC\xE7\xFCn m\xFC\u0259llim yoxlamas\u0131 t\xF6vsiy\u0259 olunur."
    );
    return { passed: true, status: "needs_manual_review", notes };
  }
  if (questionType === "true_false") {
    if (typeof payload.booleanValue !== "boolean" && !payload.correctOptionId) {
      return {
        passed: false,
        status: "invalid",
        notes: ["Do\u011Fru/Yanl\u0131\u015F sual\u0131nda d\xFCzg\xFCn cavab t\u0259yin edilm\u0259lidir."]
      };
    }
    const expectedBool = typeof payload.booleanValue === "boolean" ? payload.booleanValue : payload.correctOptionId === "true";
    if (payload.mathExpression && payload.mathExpression.includes("=")) {
      const eq = verifyEqualityExpression(payload.mathExpression);
      if (eq === null) {
        notes.push("B\u0259rab\u0259rlik ifad\u0259si avtomatik yoxlan\u0131la bilm\u0259di.");
        return { passed: false, status: "needs_manual_review", notes };
      }
      if (eq !== expectedBool) {
        return {
          passed: false,
          status: "invalid",
          notes: [
            `B\u0259rab\u0259rlik yoxlamas\u0131 "${eq ? "Do\u011Fru" : "Yanl\u0131\u015F"}" verdi, lakin cavab "${expectedBool ? "Do\u011Fru" : "Yanl\u0131\u015F"}" kimi i\u015Far\u0259l\u0259nib.`
          ]
        };
      }
      notes.push(`B\u0259rab\u0259rlik (${payload.mathExpression}) deterministik yoxlamadan ke\xE7di.`);
      return { passed: true, status: "valid", notes };
    }
    notes.push("Struktur d\xFCzg\xFCnd\xFCr; m\xFC\u0259llim t\u0259sdiqi g\xF6zl\u0259nilir.");
    return { passed: true, status: "needs_manual_review", notes };
  }
  if (questionType === "numeric") {
    if (typeof payload.numericValue !== "number" || !Number.isFinite(payload.numericValue)) {
      return {
        passed: false,
        status: "invalid",
        notes: ["R\u0259q\u0259msal cavab etibarl\u0131 \u0259d\u0259d deyil."]
      };
    }
    const tolerance = payload.tolerance ?? 1e-3;
    if (payload.mathExpression) {
      const expected = safeEvaluateMathExpression(payload.mathExpression);
      if (expected === null) {
        notes.push("Riyazi ifad\u0259 parse edilm\u0259di; \u0259l il\u0259 yoxlama laz\u0131md\u0131r.");
        return { passed: false, status: "needs_manual_review", notes };
      }
      if (Math.abs(expected - payload.numericValue) > tolerance) {
        return {
          passed: false,
          status: "invalid",
          notes: [
            `Hesablanan cavab (${expected}) t\u0259klif olunan \u0259d\u0259dd\u0259n (${payload.numericValue}) f\u0259rqlidir.`
          ]
        };
      }
      notes.push(`R\u0259q\u0259msal cavab (${payload.numericValue}) ifad\u0259 il\u0259 uy\u011Funla\u015F\u0131r.`);
      return { passed: true, status: "valid", notes };
    }
    notes.push("R\u0259q\u0259msal format d\xFCzg\xFCnd\xFCr; riyazi ifad\u0259 \u0259lav\u0259 edilm\u0259yib.");
    return { passed: true, status: "needs_manual_review", notes };
  }
  const accepted = payload.acceptedAnswers ?? [];
  if (accepted.length === 0) {
    return {
      passed: false,
      status: "invalid",
      notes: ["Q\u0131sa cavab sual\u0131nda \u0259n az\u0131 1 q\u0259bul edil\u0259n cavab olmal\u0131d\u0131r."]
    };
  }
  notes.push("Q\u0131sa cavab strukturu d\xFCzg\xFCnd\xFCr; m\xFC\u0259llim t\u0259r\u0259find\u0259n yoxlan\u0131lmal\u0131d\u0131r.");
  return { passed: true, status: "needs_manual_review", notes };
}

// src/app.ts
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { z as z5 } from "zod";

// src/errors/app-error.ts
var AppError = class extends Error {
  code;
  statusCode;
  messageAz;
  details;
  constructor(code, statusCode, messageAz, details) {
    const resolvedMessage = messageAz ?? ERROR_MESSAGES_AZ[code];
    super(resolvedMessage);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.messageAz = resolvedMessage;
    this.details = details;
  }
};

// src/plugins/auth-context.ts
import crypto from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { z as z3 } from "zod";
var JWT_ISSUER = "eduquest-api";
var JWT_AUDIENCE = "eduquest-client";
var ACCESS_COOKIE_NAME = "eq_access";
var REFRESH_COOKIE_NAME = "eq_refresh";
var ACCESS_TOKEN_TTL_SEC = 15 * 60;
var REFRESH_TOKEN_TTL_SEC = 14 * 24 * 3600;
var verifiedClaimsSchema = z3.object({
  sub: z3.string().uuid(),
  principalType: z3.enum(["adult", "student"]),
  role: z3.enum(USER_ROLES),
  sid: z3.string().uuid(),
  jti: z3.string().min(8),
  iat: z3.number().int(),
  exp: z3.number().int()
});
async function signAccessToken(input, secret, ttlSeconds = ACCESS_TOKEN_TTL_SEC) {
  const key = new TextEncoder().encode(secret);
  return new SignJWT({
    principalType: input.principalType,
    role: input.role,
    sid: input.sessionId
  }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setSubject(input.sub).setIssuer(JWT_ISSUER).setAudience(JWT_AUDIENCE).setJti(crypto.randomUUID()).setIssuedAt().setExpirationTime(`${ttlSeconds}s`).sign(key);
}
async function verifyAccessToken(token, secret) {
  const key = new TextEncoder().encode(secret);
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE
    });
    const parsed = verifiedClaimsSchema.safeParse(payload);
    if (!parsed.success) {
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    return parsed.data;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError("ERR_UNAUTHORIZED", 401, "Sessiya etibars\u0131zd\u0131r v\u0259 ya m\xFCdd\u0259ti bitib.");
  }
}
function extractAccessToken(request) {
  const cookieToken = request.cookies?.[ACCESS_COOKIE_NAME];
  if (cookieToken && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }
  const header = request.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    const token = header.slice("Bearer ".length).trim();
    if (token.length > 0) return token;
  }
  return null;
}
function requireAuth(secret, db2) {
  return async (request, _reply) => {
    const token = extractAccessToken(request);
    if (!token) {
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    const claims = await verifyAccessToken(token, secret);
    const activeSession = await db2.query(
      `SELECT session_id
       FROM auth_sessions
       WHERE session_id = $1
         AND revoked_at IS NULL
         AND expires_at > NOW()`,
      [claims.sid]
    );
    if (activeSession.rows.length === 0) {
      throw new AppError("ERR_UNAUTHORIZED", 401, "Sessiya l\u0259\u011Fv edilib v\u0259 ya m\xFCdd\u0259ti bitib.");
    }
    request.authActor = claims;
  };
}
function requireRoles(secret, db2, allowedRoles) {
  const authHook = requireAuth(secret, db2);
  return async (request, reply) => {
    await authHook(request, reply);
    if (!request.authActor || !allowedRoles.includes(request.authActor.role)) {
      throw new AppError("ERR_FORBIDDEN", 403);
    }
  };
}
function assertCsrfHeaders(request, allowedOrigins) {
  const clientType = request.headers["x-client-type"];
  if (clientType === "mobile") {
    return;
  }
  if (clientType !== "web") {
    throw new AppError(
      "ERR_FORBIDDEN",
      403,
      "CSRF t\u0259hl\xFCk\u0259sizlik ba\u015Fl\u0131\u011F\u0131 (X-Client-Type) \xE7at\u0131\u015Fm\u0131r."
    );
  }
  const origin = request.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    throw new AppError("ERR_FORBIDDEN", 403, "\u0130caz\u0259 verilm\u0259y\u0259n m\u0259nb\u0259 (Origin) sor\u011Fusu.");
  }
}
function setAuthCookies(reply, accessToken, rawRefreshToken, isProduction) {
  reply.setCookie(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/v1",
    maxAge: ACCESS_TOKEN_TTL_SEC
  });
  reply.setCookie(REFRESH_COOKIE_NAME, rawRefreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/v1/auth",
    maxAge: REFRESH_TOKEN_TTL_SEC
  });
}
function clearAuthCookies(reply, isProduction) {
  reply.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/v1"
  });
  reply.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/api/v1/auth"
  });
}

// src/plugins/error-handler.ts
import { ZodError } from "zod";
function registerErrorHandler(app2) {
  app2.setNotFoundHandler((request, reply) => {
    const payload = {
      ok: false,
      error: {
        code: "ERR_NOT_FOUND",
        messageAz: `Mar\u015Frut tap\u0131lmad\u0131: ${request.method} ${request.url}`,
        requestId: request.id
      }
    };
    reply.status(404).send(payload);
  });
  app2.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      const payload2 = {
        ok: false,
        error: {
          code: "ERR_VALIDATION",
          messageAz: ERROR_MESSAGES_AZ.ERR_VALIDATION,
          details: error.issues.map((issue) => ({
            field: issue.path.join("."),
            messageAz: issue.message
          })),
          requestId: request.id
        }
      };
      reply.status(400).send(payload2);
      return;
    }
    if (error instanceof AppError) {
      const payload2 = {
        ok: false,
        error: {
          code: error.code,
          messageAz: error.messageAz,
          details: error.details,
          requestId: request.id
        }
      };
      reply.status(error.statusCode).send(payload2);
      return;
    }
    request.log.error({ err: error, requestId: request.id }, "Unhandled API error");
    const payload = {
      ok: false,
      error: {
        code: "ERR_INTERNAL",
        messageAz: ERROR_MESSAGES_AZ.ERR_INTERNAL,
        requestId: request.id
      }
    };
    reply.status(500).send(payload);
  });
}

// src/security/crypto.ts
import crypto2 from "node:crypto";
import { hash as argon2Hash, verify as argon2Verify } from "@node-rs/argon2";
var ARGON2ID_OPTIONS = {
  algorithm: 2,
  // Argon2id (avoids ambient const enum under isolatedModules)
  memoryCost: 19456,
  // 19 MiB per OWASP recommendation
  timeCost: 2,
  parallelism: 1
};
var STUDENT_TAG_WORDS = ["QARTAL", "ULDUZ", "\u015E\u0130M\u015E\u018FK", "X\u018FZ\u018FR", "Z\u0130RV\u018F", "QALA", "G\xDCN\u018F\u015E", "TUFAN"];
var CLASS_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
async function hashPassword(plainPassword) {
  return argon2Hash(plainPassword, ARGON2ID_OPTIONS);
}
async function verifyPassword(plainPassword, storedHash) {
  try {
    return await argon2Verify(storedHash, plainPassword);
  } catch {
    return false;
  }
}
function hashInvitationCode(rawCode, invitePepper) {
  const normalized = rawCode.trim().toUpperCase();
  return crypto2.createHmac("sha256", invitePepper).update(`invite:${normalized}`).digest("hex");
}
function generateParentInvitationCode() {
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += CLASS_CODE_ALPHABET[crypto2.randomInt(CLASS_CODE_ALPHABET.length)];
  }
  return code;
}
function generateClassCode(gradeLevel) {
  let suffix = "";
  for (let i = 0; i < 3; i++) {
    suffix += CLASS_CODE_ALPHABET[crypto2.randomInt(CLASS_CODE_ALPHABET.length)];
  }
  return `RYZ-${gradeLevel}${suffix}`;
}
function generateStudentTag() {
  const word = STUDENT_TAG_WORDS[crypto2.randomInt(STUDENT_TAG_WORDS.length)] ?? "QARTAL";
  const digits = crypto2.randomInt(1e3, 9999);
  return `${word}-${digits}`;
}
function hashRefreshToken(rawToken) {
  return crypto2.createHash("sha256").update(rawToken).digest("hex");
}
function generateOpaqueRefreshToken() {
  return crypto2.randomBytes(32).toString("base64url");
}
function generateRoomPin() {
  return String(crypto2.randomInt(1e5, 1e6));
}

// src/services/auth-service.ts
var INVALID_CREDENTIALS_MSG = "Email v\u0259 ya \u015Fifr\u0259 yanl\u0131\u015Fd\u0131r.";
var dummyPasswordHashPromise = null;
function getDummyPasswordHash() {
  if (!dummyPasswordHashPromise) {
    dummyPasswordHashPromise = hashPassword("EduQuestDummyTimingEqualizer#2026");
  }
  return dummyPasswordHashPromise;
}
function isPgUniqueViolation(err) {
  return typeof err === "object" && err !== null && "code" in err && err.code === "23505";
}
async function createSessionInTx(tx, env2, user) {
  const principalType = user.role === "student" ? "student" : "adult";
  const rawRefreshToken = generateOpaqueRefreshToken();
  const refreshHash = hashRefreshToken(rawRefreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SEC * 1e3).toISOString();
  const sessionRes = await tx.query(
    `INSERT INTO auth_sessions (principal_type, principal_id, role, refresh_token_hash, expires_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING session_id`,
    [principalType, user.userId, user.role, refreshHash, expiresAt]
  );
  const sessionId = sessionRes.rows[0]?.session_id;
  if (!sessionId) {
    throw new AppError("ERR_INTERNAL", 500);
  }
  const accessToken = await signAccessToken(
    {
      sub: user.userId,
      principalType,
      role: user.role,
      sessionId
    },
    env2.JWT_SECRET
  );
  return { user, accessToken, rawRefreshToken };
}
async function loadAuthUserById(db2, userId) {
  const res = await db2.query(
    `SELECT u.user_id, u.role, u.email, u.full_name, u.is_active,
            sp.student_id, sp.grade_level, sp.student_tag
     FROM users u
     LEFT JOIN student_profiles sp ON sp.user_id = u.user_id
     WHERE u.user_id = $1`,
    [userId]
  );
  const row = res.rows[0];
  if (!row || !row.is_active || !row.email) {
    return null;
  }
  return {
    subjectId: row.user_id,
    userId: row.user_id,
    role: row.role,
    email: row.email,
    displayName: row.full_name,
    studentId: row.student_id ?? void 0,
    gradeLevel: row.grade_level ?? void 0,
    studentTag: row.student_tag ?? void 0
  };
}
async function registerParentAccount(db2, env2, input) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const displayName = input.fullName?.trim() || "Valideyn";
  const passwordHash = await hashPassword(input.password);
  try {
    return await db2.withTransaction(async (tx) => {
      const existing = await tx.query(
        "SELECT user_id FROM users WHERE lower(email) = $1",
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
      }
      const userRes = await tx.query(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
         VALUES ('parent', $1, $2, $3, NOW(), NOW())
         RETURNING user_id`,
        [normalizedEmail, passwordHash, displayName]
      );
      const userId = userRes.rows[0]?.user_id;
      if (!userId) {
        throw new AppError("ERR_INTERNAL", 500);
      }
      await tx.query("INSERT INTO parent_profiles (user_id) VALUES ($1)", [userId]);
      const authUser = {
        subjectId: userId,
        userId,
        role: "parent",
        email: normalizedEmail,
        displayName
      };
      return createSessionInTx(tx, env2, authUser);
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
    }
    throw err;
  }
}
async function registerTeacherAccount(db2, env2, input) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const passwordHash = await hashPassword(input.password);
  try {
    return await db2.withTransaction(async (tx) => {
      const existing = await tx.query(
        "SELECT user_id FROM users WHERE lower(email) = $1",
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
      }
      const userRes = await tx.query(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
         VALUES ('teacher', $1, $2, $3, NOW(), NOW())
         RETURNING user_id`,
        [normalizedEmail, passwordHash, fullName]
      );
      const userId = userRes.rows[0]?.user_id;
      if (!userId) {
        throw new AppError("ERR_INTERNAL", 500);
      }
      await tx.query("INSERT INTO teacher_profiles (user_id, primary_subject) VALUES ($1, $2)", [
        userId,
        "mathematics"
      ]);
      const authUser = {
        subjectId: userId,
        userId,
        role: "teacher",
        email: normalizedEmail,
        displayName: fullName
      };
      return createSessionInTx(tx, env2, authUser);
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
    }
    throw err;
  }
}
async function validateInvitationCode(db2, env2, rawCode) {
  const codeHash = hashInvitationCode(rawCode, env2.INVITE_CODE_PEPPER);
  const inviteRes = await db2.query(
    `SELECT invite_id, purpose, intended_grade, status, expires_at, consumed_at
     FROM student_invite_codes
     WHERE code_hash = $1`,
    [codeHash]
  );
  const invite = inviteRes.rows[0];
  if (invite) {
    if (invite.status === "consumed" || invite.consumed_at !== null) {
      return {
        valid: false,
        status: "consumed",
        kind: invite.purpose === "teacher_class_invite" ? "teacher_class" : "parent",
        messageAz: "Bu d\u0259v\u0259t kodu art\u0131q istifad\u0259 olunub."
      };
    }
    if (invite.status === "revoked") {
      return {
        valid: false,
        status: "revoked",
        kind: invite.purpose === "teacher_class_invite" ? "teacher_class" : "parent",
        messageAz: "Bu d\u0259v\u0259t kodu l\u0259\u011Fv edilib."
      };
    }
    if (new Date(invite.expires_at).getTime() <= Date.now() || invite.status === "expired") {
      return {
        valid: false,
        status: "expired",
        kind: invite.purpose === "teacher_class_invite" ? "teacher_class" : "parent",
        messageAz: "Bu d\u0259v\u0259t kodunun m\xFCdd\u0259ti bitib."
      };
    }
    return {
      valid: true,
      status: "valid",
      kind: invite.purpose === "teacher_class_invite" ? "teacher_class" : "parent",
      gradeLevel: invite.intended_grade ?? void 0,
      messageAz: invite.purpose === "teacher_class_invite" ? `M\xFC\u0259llim sinif d\u0259v\u0259t kodu t\u0259sdiql\u0259ndi (${invite.intended_grade ?? 6}-c\u0131 sinif).` : `Valideyn d\u0259v\u0259t kodu t\u0259sdiql\u0259ndi (${invite.intended_grade ?? 6}-c\u0131 sinif).`
    };
  }
  const classRes = await db2.query(
    `SELECT class_id, grade_level, is_join_locked, archived_at
     FROM classes
     WHERE invite_code_hash = $1`,
    [codeHash]
  );
  const cls = classRes.rows[0];
  if (cls) {
    if (cls.archived_at !== null || cls.is_join_locked) {
      return {
        valid: false,
        status: "revoked",
        kind: "teacher_class",
        messageAz: "Bu sinf\u0259 yeni \u015Fagird qo\u015Fulmas\u0131 haz\u0131rda ba\u011Fl\u0131d\u0131r."
      };
    }
    return {
      valid: true,
      status: "valid",
      kind: "teacher_class",
      gradeLevel: cls.grade_level,
      messageAz: `M\xFC\u0259llim sinif d\u0259v\u0259t kodu t\u0259sdiql\u0259ndi (${cls.grade_level}-ci sinif).`
    };
  }
  return {
    valid: false,
    status: "invalid",
    messageAz: "D\u0259v\u0259t kodu tap\u0131lmad\u0131 v\u0259 ya yanl\u0131\u015Fd\u0131r."
  };
}
async function registerStudentAccount(db2, env2, input) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const nickname = input.nickname.trim();
  const passwordHash = await hashPassword(input.password);
  const codeHash = hashInvitationCode(input.invitationCode, env2.INVITE_CODE_PEPPER);
  try {
    return await db2.withTransaction(async (tx) => {
      const existing = await tx.query(
        "SELECT user_id FROM users WHERE lower(email) = $1",
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
      }
      const inviteRes = await tx.query(
        `SELECT invite_id, purpose, issuer_user_id, intended_grade, status, expires_at, consumed_at
         FROM student_invite_codes
         WHERE code_hash = $1
         FOR UPDATE`,
        [codeHash]
      );
      const invite = inviteRes.rows[0];
      if (invite) {
        if (invite.status === "consumed" || invite.consumed_at !== null) {
          throw new AppError("ERR_CONFLICT", 409, "Bu d\u0259v\u0259t kodu art\u0131q istifad\u0259 olunub.");
        }
        if (invite.status === "revoked") {
          throw new AppError("ERR_FORBIDDEN", 403, "Bu d\u0259v\u0259t kodu l\u0259\u011Fv edilib.");
        }
        if (new Date(invite.expires_at).getTime() <= Date.now() || invite.status === "expired") {
          await tx.query(
            `UPDATE student_invite_codes SET status = 'expired' WHERE invite_id = $1`,
            [invite.invite_id]
          );
          throw new AppError("ERR_FORBIDDEN", 403, "Bu d\u0259v\u0259t kodunun m\xFCdd\u0259ti bitib.");
        }
        const gradeLevel2 = invite.intended_grade ?? 6;
        const userRes2 = await tx.query(
          `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
           VALUES ('student', $1, $2, $3, NOW(), NOW())
           RETURNING user_id`,
          [normalizedEmail, passwordHash, nickname]
        );
        const userId2 = userRes2.rows[0]?.user_id;
        if (!userId2) throw new AppError("ERR_INTERNAL", 500);
        const studentTag2 = generateStudentTag();
        const studentRes2 = await tx.query(
          `INSERT INTO student_profiles (user_id, student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
           VALUES ($1, $2, NULL, 'pending_activation', $3, $4, 'parent_code')
           RETURNING student_id`,
          [userId2, studentTag2, nickname, gradeLevel2]
        );
        const studentId2 = studentRes2.rows[0]?.student_id;
        if (!studentId2) throw new AppError("ERR_INTERNAL", 500);
        await tx.query(
          `INSERT INTO parent_student_links (parent_user_id, student_id, relationship)
           VALUES ($1, $2, 'guardian')`,
          [invite.issuer_user_id, studentId2]
        );
        await tx.query(
          `INSERT INTO student_wallets (student_id) VALUES ($1) ON CONFLICT DO NOTHING`,
          [studentId2]
        );
        await tx.query(
          `UPDATE student_invite_codes
           SET status = 'consumed', consumed_at = NOW(), consumed_by_student_id = $2
           WHERE invite_id = $1`,
          [invite.invite_id, studentId2]
        );
        const authUser2 = {
          subjectId: userId2,
          userId: userId2,
          role: "student",
          email: normalizedEmail,
          displayName: nickname,
          gradeLevel: gradeLevel2,
          studentTag: studentTag2,
          studentId: studentId2
        };
        return createSessionInTx(tx, env2, authUser2);
      }
      const classRes = await tx.query(
        `SELECT class_id, grade_level, is_join_locked, archived_at
         FROM classes
         WHERE invite_code_hash = $1
         FOR UPDATE`,
        [codeHash]
      );
      const cls = classRes.rows[0];
      if (!cls) {
        throw new AppError("ERR_NOT_FOUND", 404, "D\u0259v\u0259t kodu tap\u0131lmad\u0131 v\u0259 ya yanl\u0131\u015Fd\u0131r.");
      }
      if (cls.archived_at !== null || cls.is_join_locked) {
        throw new AppError(
          "ERR_FORBIDDEN",
          403,
          "Bu sinf\u0259 yeni \u015Fagird qo\u015Fulmas\u0131 haz\u0131rda ba\u011Fl\u0131d\u0131r."
        );
      }
      const gradeLevel = cls.grade_level;
      const userRes = await tx.query(
        `INSERT INTO users (role, email, password_hash, full_name, terms_accepted_at, last_login_at)
         VALUES ('student', $1, $2, $3, NOW(), NOW())
         RETURNING user_id`,
        [normalizedEmail, passwordHash, nickname]
      );
      const userId = userRes.rows[0]?.user_id;
      if (!userId) throw new AppError("ERR_INTERNAL", 500);
      const studentTag = generateStudentTag();
      const studentRes = await tx.query(
        `INSERT INTO student_profiles (user_id, student_tag, pin_hash, activation_status, display_name, grade_level, origin_type)
         VALUES ($1, $2, NULL, 'pending_activation', $3, $4, 'class_code')
         RETURNING student_id`,
        [userId, studentTag, nickname, gradeLevel]
      );
      const studentId = studentRes.rows[0]?.student_id;
      if (!studentId) throw new AppError("ERR_INTERNAL", 500);
      await tx.query(
        `INSERT INTO class_enrollments (class_id, student_id, status, joined_via)
         VALUES ($1, $2, 'active', 'class_code')`,
        [cls.class_id, studentId]
      );
      await tx.query(
        `INSERT INTO student_wallets (student_id) VALUES ($1) ON CONFLICT DO NOTHING`,
        [studentId]
      );
      const authUser = {
        subjectId: userId,
        userId,
        role: "student",
        email: normalizedEmail,
        displayName: nickname,
        gradeLevel,
        studentTag,
        studentId
      };
      return createSessionInTx(tx, env2, authUser);
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError("ERR_CONFLICT", 409, "Bu email \xFCnvan\u0131 il\u0259 art\u0131q hesab m\xF6vcuddur.");
    }
    throw err;
  }
}
async function loginWithEmailPassword(db2, env2, email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  const userRes = await db2.query(
    `SELECT u.user_id, u.role, u.email, u.password_hash, u.full_name, u.is_active,
            sp.student_id, sp.grade_level, sp.student_tag
     FROM users u
     LEFT JOIN student_profiles sp ON sp.user_id = u.user_id
     WHERE lower(u.email) = $1`,
    [normalizedEmail]
  );
  const row = userRes.rows[0];
  const hashToVerify = row?.password_hash ?? await getDummyPasswordHash();
  const passwordValid = await verifyPassword(password, hashToVerify);
  if (!row || !row.is_active || !row.password_hash || !passwordValid) {
    throw new AppError("ERR_UNAUTHORIZED", 401, INVALID_CREDENTIALS_MSG);
  }
  return db2.withTransaction(async (tx) => {
    await tx.query("UPDATE users SET last_login_at = NOW() WHERE user_id = $1", [row.user_id]);
    const authUser = {
      subjectId: row.user_id,
      userId: row.user_id,
      role: row.role,
      email: row.email,
      displayName: row.full_name,
      studentId: row.student_id ?? void 0,
      gradeLevel: row.grade_level ?? void 0,
      studentTag: row.student_tag ?? void 0
    };
    return createSessionInTx(tx, env2, authUser);
  });
}
async function createParentInvitation(db2, env2, parentUserId, intendedGrade, labelHint) {
  let rawCode = "";
  let codeHash = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    rawCode = generateParentInvitationCode();
    codeHash = hashInvitationCode(rawCode, env2.INVITE_CODE_PEPPER);
    const exists = await db2.query(
      "SELECT invite_id FROM student_invite_codes WHERE code_hash = $1",
      [codeHash]
    );
    if (exists.rows.length === 0) break;
  }
  const expiresAt = new Date(Date.now() + 72 * 3600 * 1e3).toISOString();
  const res = await db2.query(
    `INSERT INTO student_invite_codes
       (code_hash, purpose, issuer_user_id, intended_grade, label_hint, status, expires_at)
     VALUES ($1, 'parent_create_child', $2, $3, $4, 'active', $5)
     RETURNING invite_id, intended_grade, label_hint, status, expires_at, consumed_at, created_at`,
    [codeHash, parentUserId, intendedGrade, labelHint?.trim() || null, expiresAt]
  );
  const row = res.rows[0];
  if (!row) {
    throw new AppError("ERR_INTERNAL", 500);
  }
  return {
    inviteId: row.invite_id,
    intendedGrade: row.intended_grade,
    labelHint: row.label_hint,
    status: row.status,
    expiresAt: row.expires_at,
    consumedAt: row.consumed_at,
    createdAt: row.created_at,
    rawCode
  };
}
async function listParentInvitations(db2, parentUserId) {
  const res = await db2.query(
    `SELECT invite_id, intended_grade, label_hint, status, expires_at, consumed_at, created_at
     FROM student_invite_codes
     WHERE issuer_user_id = $1
       AND purpose = 'parent_create_child'
     ORDER BY created_at DESC`,
    [parentUserId]
  );
  return res.rows.map((row) => {
    const isPastExpiry = row.status === "active" && new Date(row.expires_at).getTime() <= Date.now();
    return {
      inviteId: row.invite_id,
      intendedGrade: row.intended_grade ?? 6,
      labelHint: row.label_hint,
      status: isPastExpiry ? "expired" : row.status,
      expiresAt: row.expires_at,
      consumedAt: row.consumed_at,
      createdAt: row.created_at
    };
  });
}
async function revokeParentInvitation(db2, parentUserId, inviteId) {
  const res = await db2.query(
    `UPDATE student_invite_codes
     SET status = 'revoked'
     WHERE invite_id = $1
       AND issuer_user_id = $2
       AND status = 'active'
     RETURNING invite_id`,
    [inviteId, parentUserId]
  );
  if (res.rows.length === 0) {
    throw new AppError("ERR_NOT_FOUND", 404, "Aktiv d\u0259v\u0259t kodu tap\u0131lmad\u0131.");
  }
}
async function listParentChildren(db2, parentUserId) {
  const res = await db2.query(
    `SELECT sp.student_id, sp.display_name, sp.grade_level, sp.student_tag, sp.origin_type, sp.created_at
     FROM parent_student_links psl
     JOIN student_profiles sp ON sp.student_id = psl.student_id
     WHERE psl.parent_user_id = $1
     ORDER BY sp.created_at DESC`,
    [parentUserId]
  );
  return res.rows.map((r) => ({
    studentId: r.student_id,
    displayName: r.display_name,
    gradeLevel: r.grade_level,
    studentTag: r.student_tag,
    originType: r.origin_type,
    createdAt: r.created_at
  }));
}
async function createTeacherClass(db2, env2, teacherUserId, name, gradeLevel) {
  let code = "";
  let codeHash = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    code = generateClassCode(gradeLevel);
    codeHash = hashInvitationCode(code, env2.INVITE_CODE_PEPPER);
    const exists = await db2.query(
      "SELECT class_id FROM classes WHERE permanent_class_code = $1 OR invite_code_hash = $2",
      [code, codeHash]
    );
    if (exists.rows.length === 0) break;
  }
  const res = await db2.query(
    `INSERT INTO classes (teacher_user_id, name, grade_level, subject_slug, permanent_class_code, invite_code_hash)
     VALUES ($1, $2, $3, 'mathematics', $4, $5)
     RETURNING class_id, name, grade_level, subject_slug, permanent_class_code, is_join_locked, created_at`,
    [teacherUserId, name.trim(), gradeLevel, code, codeHash]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_INTERNAL", 500);
  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: 0,
    createdAt: row.created_at
  };
}
async function listTeacherClasses(db2, teacherUserId) {
  const res = await db2.query(
    `SELECT c.class_id, c.name, c.grade_level, c.subject_slug, c.permanent_class_code,
            c.is_join_locked, c.created_at,
            COUNT(ce.student_id) FILTER (WHERE ce.status = 'active') AS student_count
     FROM classes c
     LEFT JOIN class_enrollments ce ON ce.class_id = c.class_id
     WHERE c.teacher_user_id = $1 AND c.archived_at IS NULL
     GROUP BY c.class_id
     ORDER BY c.created_at DESC`,
    [teacherUserId]
  );
  return res.rows.map((r) => ({
    classId: r.class_id,
    name: r.name,
    gradeLevel: r.grade_level,
    subjectSlug: r.subject_slug,
    permanentClassCode: r.permanent_class_code,
    isJoinLocked: r.is_join_locked,
    studentCount: Number(r.student_count),
    createdAt: r.created_at
  }));
}
async function getStudentSelfProfile(db2, userId) {
  const studentRes = await db2.query(
    `SELECT student_id, display_name, grade_level, student_tag, avatar_key, origin_type
     FROM student_profiles
     WHERE user_id = $1`,
    [userId]
  );
  const student = studentRes.rows[0];
  if (!student) {
    throw new AppError("ERR_NOT_FOUND", 404, "\u015Eagird profili tap\u0131lmad\u0131.");
  }
  const classesRes = await db2.query(
    `SELECT c.class_id, c.name, c.grade_level, c.subject_slug
     FROM class_enrollments ce
     JOIN classes c ON c.class_id = ce.class_id
     WHERE ce.student_id = $1 AND ce.status = 'active' AND c.archived_at IS NULL
     ORDER BY c.created_at DESC`,
    [student.student_id]
  );
  return {
    studentId: student.student_id,
    displayName: student.display_name,
    gradeLevel: student.grade_level,
    studentTag: student.student_tag,
    avatarKey: student.avatar_key,
    originType: student.origin_type,
    classes: classesRes.rows.map((c) => ({
      classId: c.class_id,
      name: c.name,
      gradeLevel: c.grade_level,
      subjectSlug: c.subject_slug
    }))
  };
}
async function enrollExistingStudentByClassCode(db2, env2, userId, rawClassCode) {
  const codeHash = hashInvitationCode(rawClassCode, env2.INVITE_CODE_PEPPER);
  await db2.withTransaction(async (tx) => {
    const studentRes = await tx.query(
      "SELECT student_id FROM student_profiles WHERE user_id = $1",
      [userId]
    );
    const studentId = studentRes.rows[0]?.student_id;
    if (!studentId) {
      throw new AppError("ERR_NOT_FOUND", 404, "\u015Eagird profili tap\u0131lmad\u0131.");
    }
    const classRes = await tx.query(
      `SELECT class_id, is_join_locked, archived_at
       FROM classes
       WHERE invite_code_hash = $1`,
      [codeHash]
    );
    const cls = classRes.rows[0];
    if (!cls) {
      throw new AppError("ERR_NOT_FOUND", 404, "Sinif kodu tap\u0131lmad\u0131.");
    }
    if (cls.archived_at !== null || cls.is_join_locked) {
      throw new AppError("ERR_FORBIDDEN", 403, "Bu sinf\u0259 qo\u015Fulma haz\u0131rda ba\u011Fl\u0131d\u0131r.");
    }
    await tx.query(
      `INSERT INTO class_enrollments (class_id, student_id, status, joined_via)
       VALUES ($1, $2, 'active', 'class_code')
       ON CONFLICT (class_id, student_id)
       DO UPDATE SET status = 'active'`,
      [cls.class_id, studentId]
    );
  });
  return getStudentSelfProfile(db2, userId);
}

// src/services/teacher-service.ts
function isPgUniqueViolation2(err) {
  return typeof err === "object" && err !== null && "code" in err && err.code === "23505";
}
function parseRoomConfig(raw) {
  const obj = raw ?? {};
  return {
    gradeLevel: Number(obj.gradeLevel ?? 6),
    topicIds: Array.isArray(obj.topicIds) ? obj.topicIds : [],
    topicTitlesAz: Array.isArray(obj.topicTitlesAz) ? obj.topicTitlesAz : [],
    questionCount: Number(obj.questionCount ?? 10),
    durationSec: Number(obj.durationSec ?? 600)
  };
}
function deriveMasteryBand(avgScore, attemptsCount) {
  if (attemptsCount < 5) return "insufficient_data";
  if (avgScore < 0.5) return "needs_support";
  if (avgScore < 0.7) return "developing";
  if (avgScore < 0.88) return "proficient";
  return "mastered";
}
async function listCurriculumTopics(db2, gradeLevel) {
  const res = gradeLevel !== void 0 ? await db2.query(
    `SELECT topic_id, grade_level, standard_code, title_az, sort_order
           FROM curriculum_topics
           WHERE subject_slug = 'mathematics' AND grade_level = $1
           ORDER BY grade_level ASC, sort_order ASC`,
    [gradeLevel]
  ) : await db2.query(
    `SELECT topic_id, grade_level, standard_code, title_az, sort_order
           FROM curriculum_topics
           WHERE subject_slug = 'mathematics'
           ORDER BY grade_level ASC, sort_order ASC`
  );
  return res.rows.map((r) => ({
    topicId: r.topic_id,
    gradeLevel: r.grade_level,
    standardCode: r.standard_code,
    titleAz: r.title_az,
    sortOrder: r.sort_order
  }));
}
async function assertClassOwnership(db2, teacherUserId, classId) {
  const res = await db2.query(
    `SELECT class_id, teacher_user_id, name, grade_level, subject_slug,
            permanent_class_code, is_join_locked, created_at
     FROM classes
     WHERE class_id = $1 AND archived_at IS NULL`,
    [classId]
  );
  const row = res.rows[0];
  if (!row) {
    throw new AppError("ERR_NOT_FOUND", 404, "Sinif tap\u0131lmad\u0131.");
  }
  if (row.teacher_user_id !== teacherUserId) {
    throw new AppError("ERR_FORBIDDEN", 403, "Bu sinf\u0259 giri\u015F icaz\u0259niz yoxdur.");
  }
  return row;
}
async function loadEnrolledStudents(db2, teacherUserId, classId) {
  const studentsRes = await db2.query(
    `SELECT sp.student_id, sp.display_name, sp.avatar_key, sp.grade_level, sp.student_tag,
            ce.joined_at,
            COALESCE(SUM(stm.attempts_count), 0) AS total_attempts,
            AVG(stm.mastery_score) FILTER (WHERE stm.attempts_count >= 5) AS avg_mastery,
            MAX(stm.last_practiced_at) AS last_active_at
     FROM class_enrollments ce
     JOIN student_profiles sp ON sp.student_id = ce.student_id
     LEFT JOIN student_topic_mastery stm ON stm.student_id = sp.student_id
     WHERE ce.class_id = $1 AND ce.status = 'active'
     GROUP BY sp.student_id, ce.joined_at
     ORDER BY sp.display_name ASC`,
    [classId]
  );
  const studentIds = studentsRes.rows.map((r) => r.student_id);
  const membershipsMap = /* @__PURE__ */ new Map();
  if (studentIds.length > 0) {
    const memRes = await db2.query(
      `SELECT ce.student_id, c.class_id, c.name, c.grade_level
       FROM class_enrollments ce
       JOIN classes c ON c.class_id = ce.class_id
       WHERE ce.student_id = ANY($1::uuid[])
         AND ce.status = 'active'
         AND c.teacher_user_id = $2
         AND c.archived_at IS NULL
       ORDER BY c.name ASC`,
      [studentIds, teacherUserId]
    );
    for (const m of memRes.rows) {
      const list = membershipsMap.get(m.student_id) ?? [];
      list.push({ classId: m.class_id, name: m.name, gradeLevel: m.grade_level });
      membershipsMap.set(m.student_id, list);
    }
  }
  return studentsRes.rows.map((r) => {
    const attempts = Number(r.total_attempts);
    const avg = r.avg_mastery !== null ? Number(r.avg_mastery) : 0;
    return {
      studentId: r.student_id,
      nickname: r.display_name,
      avatarKey: r.avatar_key,
      gradeLevel: r.grade_level,
      studentTag: r.student_tag,
      joinedAt: r.joined_at,
      progressPercent: attempts >= 5 ? Math.round(avg * 100) : 0,
      masteryBand: deriveMasteryBand(avg, attempts),
      lastActiveAt: r.last_active_at,
      classMemberships: membershipsMap.get(r.student_id) ?? []
    };
  });
}
async function getTeacherClassDetail(db2, teacherUserId, classId) {
  const cls = await assertClassOwnership(db2, teacherUserId, classId);
  const students = await loadEnrolledStudents(db2, teacherUserId, classId);
  return {
    classId: cls.class_id,
    name: cls.name,
    gradeLevel: cls.grade_level,
    subjectSlug: cls.subject_slug,
    permanentClassCode: cls.permanent_class_code,
    isJoinLocked: cls.is_join_locked,
    studentCount: students.length,
    createdAt: cls.created_at,
    students
  };
}
async function updateTeacherClass(db2, teacherUserId, classId, input) {
  const existing = await assertClassOwnership(db2, teacherUserId, classId);
  const nextName = input.name?.trim() ?? existing.name;
  const nextGrade = input.gradeLevel ?? existing.grade_level;
  const nextLocked = input.isJoinLocked ?? existing.is_join_locked;
  const res = await db2.query(
    `UPDATE classes c
     SET name = $1, grade_level = $2, is_join_locked = $3
     WHERE c.class_id = $4 AND c.teacher_user_id = $5
     RETURNING c.class_id, c.name, c.grade_level, c.subject_slug,
               c.permanent_class_code, c.is_join_locked, c.created_at,
               (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.class_id AND ce.status = 'active') AS student_count`,
    [nextName, nextGrade, nextLocked, classId, teacherUserId]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_NOT_FOUND", 404, "Sinif tap\u0131lmad\u0131.");
  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: Number(row.student_count),
    createdAt: row.created_at
  };
}
async function regenerateTeacherClassCode(db2, env2, teacherUserId, classId) {
  const existing = await assertClassOwnership(db2, teacherUserId, classId);
  let code = "";
  let codeHash = "";
  for (let attempt = 0; attempt < 8; attempt++) {
    code = generateClassCode(existing.grade_level);
    codeHash = hashInvitationCode(code, env2.INVITE_CODE_PEPPER);
    const collision = await db2.query(
      "SELECT class_id FROM classes WHERE permanent_class_code = $1 OR invite_code_hash = $2",
      [code, codeHash]
    );
    if (collision.rows.length === 0) break;
  }
  const res = await db2.query(
    `UPDATE classes c
     SET permanent_class_code = $1, invite_code_hash = $2, is_join_locked = FALSE
     WHERE c.class_id = $3 AND c.teacher_user_id = $4
     RETURNING c.class_id, c.name, c.grade_level, c.subject_slug,
               c.permanent_class_code, c.is_join_locked, c.created_at,
               (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.class_id AND ce.status = 'active') AS student_count`,
    [code, codeHash, classId, teacherUserId]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_NOT_FOUND", 404, "Sinif tap\u0131lmad\u0131.");
  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: Number(row.student_count),
    createdAt: row.created_at
  };
}
async function revokeTeacherClassCode(db2, teacherUserId, classId) {
  await assertClassOwnership(db2, teacherUserId, classId);
  const res = await db2.query(
    `UPDATE classes c
     SET invite_code_hash = NULL, is_join_locked = TRUE
     WHERE c.class_id = $1 AND c.teacher_user_id = $2
     RETURNING c.class_id, c.name, c.grade_level, c.subject_slug,
               c.permanent_class_code, c.is_join_locked, c.created_at,
               (SELECT COUNT(*) FROM class_enrollments ce WHERE ce.class_id = c.class_id AND ce.status = 'active') AS student_count`,
    [classId, teacherUserId]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_NOT_FOUND", 404, "Sinif tap\u0131lmad\u0131.");
  return {
    classId: row.class_id,
    name: row.name,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    permanentClassCode: row.permanent_class_code,
    isJoinLocked: row.is_join_locked,
    studentCount: Number(row.student_count),
    createdAt: row.created_at
  };
}
async function removeStudentFromTeacherClass(db2, teacherUserId, classId, studentId) {
  await assertClassOwnership(db2, teacherUserId, classId);
  const res = await db2.query(
    `UPDATE class_enrollments
     SET status = 'removed'
     WHERE class_id = $1 AND student_id = $2 AND status = 'active'
     RETURNING student_id`,
    [classId, studentId]
  );
  if (res.rows.length === 0) {
    throw new AppError("ERR_NOT_FOUND", 404, "Bu sinifd\u0259 bel\u0259 aktiv \u015Fagird tap\u0131lmad\u0131.");
  }
}
async function getTeacherStudentProfile(db2, teacherUserId, studentId) {
  const accessCheck = await db2.query(
    `SELECT sp.student_id, sp.display_name, sp.avatar_key, sp.grade_level, sp.student_tag,
            MIN(ce.joined_at) AS first_joined,
            COALESCE(SUM(stm.attempts_count), 0) AS total_attempts,
            AVG(stm.mastery_score) FILTER (WHERE stm.attempts_count >= 5) AS avg_mastery,
            MAX(stm.last_practiced_at) AS last_active_at
     FROM class_enrollments ce
     JOIN classes c ON c.class_id = ce.class_id
     JOIN student_profiles sp ON sp.student_id = ce.student_id
     LEFT JOIN student_topic_mastery stm ON stm.student_id = sp.student_id
     WHERE sp.student_id = $1
       AND ce.status = 'active'
       AND c.teacher_user_id = $2
       AND c.archived_at IS NULL
     GROUP BY sp.student_id`,
    [studentId, teacherUserId]
  );
  const row = accessCheck.rows[0];
  if (!row) {
    throw new AppError("ERR_FORBIDDEN", 403, "Bu \u015Fagird profilin\u0259 baxmaq icaz\u0259niz yoxdur.");
  }
  const memRes = await db2.query(
    `SELECT c.class_id, c.name, c.grade_level
     FROM class_enrollments ce
     JOIN classes c ON c.class_id = ce.class_id
     WHERE ce.student_id = $1 AND ce.status = 'active'
       AND c.teacher_user_id = $2 AND c.archived_at IS NULL
     ORDER BY c.name ASC`,
    [studentId, teacherUserId]
  );
  const attempts = Number(row.total_attempts);
  const avg = row.avg_mastery !== null ? Number(row.avg_mastery) : 0;
  return {
    studentId: row.student_id,
    nickname: row.display_name,
    avatarKey: row.avatar_key,
    gradeLevel: row.grade_level,
    studentTag: row.student_tag,
    joinedAt: row.first_joined,
    progressPercent: attempts >= 5 ? Math.round(avg * 100) : 0,
    masteryBand: deriveMasteryBand(avg, attempts),
    lastActiveAt: row.last_active_at,
    classMemberships: memRes.rows.map((m) => ({
      classId: m.class_id,
      name: m.name,
      gradeLevel: m.grade_level
    }))
  };
}
function mapRoomSummaryRow(r) {
  return {
    sessionId: r.session_id,
    title: r.title,
    classId: r.class_id,
    className: r.class_name,
    gameMode: r.game_skin,
    status: r.status,
    roomPin: r.room_pin,
    config: parseRoomConfig(r.config),
    participantsCount: Number(r.participants_count),
    startedAt: r.started_at,
    pausedAt: r.paused_at,
    finishedAt: r.finished_at,
    createdAt: r.created_at
  };
}
async function listTeacherRooms(db2, teacherUserId) {
  const res = await db2.query(
    `SELECT gs.session_id, gs.title, gs.class_id, c.name AS class_name,
            gs.game_skin, gs.status, gs.room_pin, gs.config,
            gs.started_at, gs.paused_at, gs.finished_at, gs.created_at,
            COUNT(gp.student_id) AS participants_count
     FROM game_sessions gs
     LEFT JOIN classes c ON c.class_id = gs.class_id
     LEFT JOIN game_participants gp ON gp.session_id = gs.session_id
     WHERE gs.host_teacher_id = $1 AND gs.mode = 'live_room'
     GROUP BY gs.session_id, c.name
     ORDER BY gs.created_at DESC`,
    [teacherUserId]
  );
  return res.rows.map(mapRoomSummaryRow);
}
async function createTeacherRoom(db2, teacherUserId, input, pinGenerator = generateRoomPin) {
  const cls = await assertClassOwnership(db2, teacherUserId, input.classId);
  const topicsRes = await db2.query(
    `SELECT topic_id, title_az
     FROM curriculum_topics
     WHERE topic_id = ANY($1::uuid[])`,
    [input.topicIds]
  );
  if (topicsRes.rows.length === 0) {
    throw new AppError("ERR_VALIDATION", 400, "Se\xE7ilmi\u015F m\xF6vzular tap\u0131lmad\u0131.");
  }
  const config = {
    gradeLevel: input.gradeLevel,
    topicIds: topicsRes.rows.map((t) => t.topic_id),
    topicTitlesAz: topicsRes.rows.map((t) => t.title_az),
    questionCount: input.questionCount,
    durationSec: input.durationSec
  };
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidatePin = pinGenerator();
    try {
      const inserted = await db2.query(
        `INSERT INTO game_sessions
           (title, mode, game_skin, host_teacher_id, class_id, room_pin, status, config)
         VALUES ($1, 'live_room', $2, $3, $4, $5, 'WAITING', $6::jsonb)
         RETURNING session_id, title, class_id, game_skin, status, room_pin, config,
                   started_at, paused_at, finished_at, created_at`,
        [
          input.title.trim(),
          input.gameMode,
          teacherUserId,
          cls.class_id,
          candidatePin,
          JSON.stringify(config)
        ]
      );
      const row = inserted.rows[0];
      if (!row) throw new AppError("ERR_INTERNAL", 500);
      return {
        ...mapRoomSummaryRow({
          ...row,
          class_name: cls.name,
          participants_count: "0"
        }),
        participants: []
      };
    } catch (err) {
      if (isPgUniqueViolation2(err)) {
        continue;
      }
      throw err;
    }
  }
  throw new AppError(
    "ERR_CONFLICT",
    409,
    "Unikal 6 r\u0259q\u0259mli otaq P\u0130N kodu yarad\u0131la bilm\u0259di. Yenid\u0259n c\u0259hd edin."
  );
}
async function getTeacherRoomDetail(db2, teacherUserId, roomId) {
  const res = await db2.query(
    `SELECT gs.session_id, gs.host_teacher_id, gs.title, gs.class_id, c.name AS class_name,
            gs.game_skin, gs.status, gs.room_pin, gs.config,
            gs.started_at, gs.paused_at, gs.finished_at, gs.created_at
     FROM game_sessions gs
     LEFT JOIN classes c ON c.class_id = gs.class_id
     WHERE gs.session_id = $1 AND gs.mode = 'live_room'`,
    [roomId]
  );
  const room = res.rows[0];
  if (!room) {
    throw new AppError("ERR_NOT_FOUND", 404, "Oyun ota\u011F\u0131 tap\u0131lmad\u0131.");
  }
  if (room.host_teacher_id !== teacherUserId) {
    throw new AppError("ERR_FORBIDDEN", 403, "Bu oyun ota\u011F\u0131na giri\u015F icaz\u0259niz yoxdur.");
  }
  const partsRes = await db2.query(
    `SELECT sp.student_id, sp.display_name, sp.avatar_key,
            gp.game_score, gp.xp_awarded, gp.max_streak, gp.boss_questions_cleared
     FROM game_participants gp
     JOIN student_profiles sp ON sp.student_id = gp.student_id
     WHERE gp.session_id = $1
     ORDER BY gp.game_score DESC, sp.display_name ASC`,
    [roomId]
  );
  const participants = partsRes.rows.map((p) => ({
    studentId: p.student_id,
    nickname: p.display_name,
    avatarKey: p.avatar_key,
    gameScore: p.game_score,
    xpAwarded: p.xp_awarded,
    maxStreak: p.max_streak,
    bossQuestionsCleared: p.boss_questions_cleared
  }));
  return {
    ...mapRoomSummaryRow({
      ...room,
      participants_count: String(participants.length)
    }),
    participants
  };
}
async function transitionTeacherRoomStatus(db2, teacherUserId, roomId, nextStatus) {
  await db2.withTransaction(async (tx) => {
    const res = await tx.query(
      `SELECT session_id, host_teacher_id, status
       FROM game_sessions
       WHERE session_id = $1 AND mode = 'live_room'
       FOR UPDATE`,
      [roomId]
    );
    const row = res.rows[0];
    if (!row) {
      throw new AppError("ERR_NOT_FOUND", 404, "Oyun ota\u011F\u0131 tap\u0131lmad\u0131.");
    }
    if (row.host_teacher_id !== teacherUserId) {
      throw new AppError("ERR_FORBIDDEN", 403, "Bu ota\u011F\u0131 idar\u0259 etm\u0259k icaz\u0259niz yoxdur.");
    }
    const allowedNext = VALID_ROOM_TRANSITIONS[row.status];
    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        "ERR_CONFLICT",
        409,
        `Otaq v\u0259ziyy\u0259ti "${row.status}" hal\u0131ndan "${nextStatus}" hal\u0131na ke\xE7iril\u0259 bilm\u0259z.`
      );
    }
    if (nextStatus === "STARTING") {
      await tx.query(`UPDATE game_sessions SET status = 'STARTING' WHERE session_id = $1`, [
        roomId
      ]);
    } else if (nextStatus === "ACTIVE") {
      await tx.query(
        `UPDATE game_sessions
         SET status = 'ACTIVE',
             started_at = COALESCE(started_at, NOW()),
             paused_at = NULL
         WHERE session_id = $1`,
        [roomId]
      );
    } else if (nextStatus === "PAUSED") {
      await tx.query(
        `UPDATE game_sessions SET status = 'PAUSED', paused_at = NOW() WHERE session_id = $1`,
        [roomId]
      );
    } else if (nextStatus === "FINISHED") {
      await tx.query(
        `UPDATE game_sessions
         SET status = 'FINISHED',
             room_pin = NULL,
             finished_at = NOW(),
             ended_at = NOW()
         WHERE session_id = $1`,
        [roomId]
      );
    }
  });
  return getTeacherRoomDetail(db2, teacherUserId, roomId);
}
async function getTeacherDashboardOverview(db2, teacherUserId) {
  const classesRes = await db2.query(
    `SELECT c.class_id, c.name, c.grade_level,
            COUNT(DISTINCT ce.student_id) FILTER (WHERE ce.status = 'active') AS student_count,
            AVG(stm.mastery_score) FILTER (WHERE stm.attempts_count >= 5) AS avg_mastery,
            COUNT(stm.student_id) FILTER (WHERE stm.attempts_count >= 5) AS sufficient_count
     FROM classes c
     LEFT JOIN class_enrollments ce ON ce.class_id = c.class_id
     LEFT JOIN student_topic_mastery stm ON stm.student_id = ce.student_id AND ce.status = 'active'
     WHERE c.teacher_user_id = $1 AND c.archived_at IS NULL
     GROUP BY c.class_id
     ORDER BY c.created_at DESC`,
    [teacherUserId]
  );
  const distinctStudentsRes = await db2.query(
    `SELECT COUNT(DISTINCT ce.student_id) AS total
     FROM class_enrollments ce
     JOIN classes c ON c.class_id = ce.class_id
     WHERE c.teacher_user_id = $1 AND ce.status = 'active' AND c.archived_at IS NULL`,
    [teacherUserId]
  );
  const allRooms = await listTeacherRooms(db2, teacherUserId);
  const activeRoomsCount = allRooms.filter((r) => r.status !== "FINISHED").length;
  let hasDemoIndicators = false;
  const classPerformance = classesRes.rows.map((r) => {
    const hasReal = Number(r.sufficient_count) > 0 && r.avg_mastery !== null;
    if (!hasReal) hasDemoIndicators = true;
    return {
      classId: r.class_id,
      name: r.name,
      gradeLevel: r.grade_level,
      studentCount: Number(r.student_count),
      averageMasteryPercent: hasReal ? Math.round(Number(r.avg_mastery) * 100) : 0,
      isDemoPlaceholder: !hasReal
    };
  });
  const attentionRes = await db2.query(
    `SELECT ct.standard_code, ct.title_az, ct.grade_level,
            AVG(stm.mastery_score) AS avg_mastery,
            COUNT(*) FILTER (WHERE stm.mastery_band = 'needs_support') AS support_count
     FROM student_topic_mastery stm
     JOIN curriculum_topics ct ON ct.topic_id = stm.topic_id
     JOIN class_enrollments ce ON ce.student_id = stm.student_id AND ce.status = 'active'
     JOIN classes c ON c.class_id = ce.class_id
     WHERE c.teacher_user_id = $1
       AND c.archived_at IS NULL
       AND stm.attempts_count >= 5
     GROUP BY ct.topic_id
     HAVING AVG(stm.mastery_score) < 0.70
     ORDER BY AVG(stm.mastery_score) ASC
     LIMIT 4`,
    [teacherUserId]
  );
  const topicsRequiringAttention = attentionRes.rows.length > 0 ? attentionRes.rows.map((t) => ({
    topicCode: t.standard_code,
    titleAz: t.title_az,
    gradeLevel: t.grade_level,
    averageMasteryPercent: Math.round(Number(t.avg_mastery) * 100),
    studentsNeedingSupport: Number(t.support_count),
    isDemoPlaceholder: false
  })) : (() => {
    hasDemoIndicators = true;
    return [
      {
        topicCode: "AZ-MATH-G6-U2-T3",
        titleAz: "M\xFCxt\u0259lif m\u0259xr\u0259cli k\u0259srl\u0259rin toplanmas\u0131",
        gradeLevel: 6,
        averageMasteryPercent: 48,
        studentsNeedingSupport: 0,
        isDemoPlaceholder: true
      },
      {
        topicCode: "AZ-MATH-G7-U3-T1",
        titleAz: "Bir d\u0259yi\u015F\u0259nli x\u0259tti t\u0259nlikl\u0259r",
        gradeLevel: 7,
        averageMasteryPercent: 56,
        studentsNeedingSupport: 0,
        isDemoPlaceholder: true
      }
    ];
  })();
  return {
    totalClasses: classesRes.rows.length,
    totalStudents: Number(distinctStudentsRes.rows[0]?.total ?? 0),
    activeRoomsCount,
    recentSessions: allRooms.slice(0, 5),
    classPerformance,
    topicsRequiringAttention,
    hasDemoIndicators
  };
}

// src/services/ai-provider.ts
import { z as z4 } from "zod";
var PROMPT_VERSION = "v1.0-az-curriculum";
var aiResponseEnvelopeSchema = z4.object({
  questions: z4.array(draftPayloadSchema).min(1)
});
function buildSystemPrompt(ctx) {
  const { input, subjectNameAz, topicTitleAz, learningObjectiveAz } = ctx;
  const langLabel = input.language === "az" ? "Az\u0259rbaycan dili (d\xFCzg\xFCn \u0259, \u0131, \xF6, \xFC, \u015F, \xE7, \u011F h\u0259rfl\u0259ri il\u0259)" : input.language === "ru" ? "Rus dili" : "\u0130ngilis dili";
  return [
    `S\u0259n Az\u0259rbaycan m\u0259kt\u0259bl\u0259ri \xFC\xE7\xFCn t\u0259hsil suallar\u0131 haz\u0131rlayan pe\u015F\u0259kar metodists\u0259n.`,
    `He\xE7 bir halda \u015Fagird \u015F\u0259xsi m\u0259lumatlar\u0131 ist\u0259m\u0259 v\u0259 yaratma.`,
    `Sinif: ${input.gradeLevel}, F\u0259nn: ${subjectNameAz}, M\xF6vzu: ${topicTitleAz}.`,
    learningObjectiveAz ? `T\u0259lim n\u0259tic\u0259si: ${learningObjectiveAz}.` : "",
    input.subtopicAz ? `Alt m\xF6vzu: ${input.subtopicAz}.` : "",
    `\xC7\u0259tinlik s\u0259viyy\u0259si (1-5): ${input.difficulty}.`,
    `Sual n\xF6v\xFC: ${input.questionType}.`,
    `Dil: ${langLabel}.`,
    `D\u0259qiq ${input.count} \u0259d\u0259d sual yarat v\u0259 YALNIZ JSON qaytar: { "questions": [ ... ] }.`,
    `H\u0259r sual obyekti: promptAz, options (mcq \xFC\xE7\xFCn A/B/C/D; true_false \xFC\xE7\xFCn true/false), correctOptionId, numericValue (numeric \xFC\xE7\xFCn), tolerance, booleanValue (true_false \xFC\xE7\xFCn), acceptedAnswers (short_answer \xFC\xE7\xFCn), explanationAz, mathExpression (riyazi suallarda yoxlan\u0131la bil\u0259n ifad\u0259, m\u0259s: "1/2 + 1/4" v\u0259 ya "2/4 = 1/2"), estimatedTimeSec.`
  ].filter(Boolean).join("\n");
}
function extractJsonObject(rawText) {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    throw new AppError(
      "ERR_AI_SCHEMA_INVALID",
      502,
      "AI provayderind\u0259n g\u0259l\u0259n cavab etibarl\u0131 JSON format\u0131nda deyil."
    );
  }
}
async function fetchWithTimeoutAndRetry(url, init, timeoutMs) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      if (res.status >= 500 && attempt === 0) {
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new AppError(
          "ERR_AI_TIMEOUT",
          504,
          "AI sual yaratma sor\u011Fusu vaxt a\u015F\u0131m\u0131na u\u011Frad\u0131. Yenid\u0259n c\u0259hd edin."
        );
      }
      if (attempt === 0) continue;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? new AppError("ERR_AI_UNAVAILABLE", 503, "AI provayderin\u0259 qo\u015Fulmaq m\xFCmk\xFCn olmad\u0131.") : new AppError("ERR_AI_UNAVAILABLE", 503, "AI provayderi haz\u0131rda \u0259l\xE7atan deyil.");
}
var ConfiguredHttpAiProvider = class {
  name;
  apiKey;
  model;
  timeoutMs;
  constructor(providerName, apiKey, model, timeoutMs) {
    this.name = providerName;
    this.apiKey = apiKey;
    this.timeoutMs = timeoutMs;
    this.model = model && model.trim().length > 0 ? model.trim() : providerName === "openai" ? "gpt-4o-mini" : providerName === "gemini" ? "gemini-2.0-flash" : "claude-3-5-haiku-latest";
  }
  async generate(ctx) {
    const startedAt = Date.now();
    const prompt = buildSystemPrompt(ctx);
    let rawContent = "";
    if (this.name === "openai") {
      const res = await fetchWithTimeoutAndRetry(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${this.apiKey}`
          },
          body: JSON.stringify({
            model: this.model,
            temperature: 0.4,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: "Return valid JSON only." },
              { role: "user", content: prompt }
            ]
          })
        },
        this.timeoutMs
      );
      if (!res.ok) {
        throw new AppError("ERR_AI_UNAVAILABLE", 503, "AI provayderi sor\u011Funu emal ed\u0259 bilm\u0259di.");
      }
      const body = await res.json();
      rawContent = body.choices?.[0]?.message?.content ?? "";
    } else if (this.name === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`;
      const res = await fetchWithTimeoutAndRetry(
        url,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-goog-api-key": this.apiKey
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: "application/json"
            }
          })
        },
        this.timeoutMs
      );
      if (!res.ok) {
        throw new AppError("ERR_AI_UNAVAILABLE", 503, "AI provayderi sor\u011Funu emal ed\u0259 bilm\u0259di.");
      }
      const body = await res.json();
      rawContent = body.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    } else {
      const res = await fetchWithTimeoutAndRetry(
        "https://api.anthropic.com/v1/messages",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": this.apiKey,
            "anthropic-version": "2023-06-01"
          },
          body: JSON.stringify({
            model: this.model,
            max_tokens: 4096,
            messages: [{ role: "user", content: prompt }]
          })
        },
        this.timeoutMs
      );
      if (!res.ok) {
        throw new AppError("ERR_AI_UNAVAILABLE", 503, "AI provayderi sor\u011Funu emal ed\u0259 bilm\u0259di.");
      }
      const body = await res.json();
      rawContent = body.content?.[0]?.text ?? "";
    }
    if (!rawContent || rawContent.length > 64e3) {
      throw new AppError(
        "ERR_AI_SCHEMA_INVALID",
        502,
        "AI cavab\u0131 bo\u015Fdur v\u0259 ya icaz\u0259 veril\u0259n \xF6l\xE7\xFCn\xFC a\u015F\u0131r."
      );
    }
    const parsedJson = extractJsonObject(rawContent);
    const validated = aiResponseEnvelopeSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new AppError(
        "ERR_AI_SCHEMA_INVALID",
        502,
        "AI provayderinin qaytard\u0131\u011F\u0131 sual strukturu t\u0259l\u0259bl\u0259r\u0259 uy\u011Fun deyil."
      );
    }
    return {
      provider: this.name,
      model: this.model,
      promptVersion: PROMPT_VERSION,
      questions: validated.data.questions.slice(0, ctx.input.count),
      durationMs: Date.now() - startedAt
    };
  }
};
function resolveAiProvider(env2) {
  if (env2.AI_PROVIDER === "none" || !env2.AI_API_KEY || env2.AI_API_KEY.trim().length === 0) {
    throw new AppError(
      "ERR_AI_NOT_CONFIGURED",
      503,
      "AI sual yaratma provayderi konfiqurasiya edilm\u0259yib. AI_PROVIDER v\u0259 AI_API_KEY d\u0259yi\u015F\u0259nl\u0259rini t\u0259yin edin."
    );
  }
  return new ConfiguredHttpAiProvider(
    env2.AI_PROVIDER,
    env2.AI_API_KEY.trim(),
    env2.AI_MODEL,
    env2.AI_REQUEST_TIMEOUT
  );
}

// src/services/question-service.ts
function mapDraftRow(row) {
  const payload = draftPayloadSchema.parse(row.draft_payload);
  return {
    draftId: row.draft_id,
    topicId: row.topic_id,
    topicTitleAz: row.topic_title_az,
    gradeLevel: row.grade_level,
    subjectSlug: row.subject_slug,
    subtopicAz: row.subtopic_az,
    difficulty: row.difficulty,
    questionType: row.question_type,
    draftPayload: payload,
    mathVerifierPassed: row.math_verifier_passed,
    mathVerifierNotes: row.math_verifier_notes,
    validationStatus: row.validation_status,
    llmProvider: row.llm_provider,
    promptVersion: row.prompt_version,
    reviewStatus: row.review_status,
    rejectionReason: row.rejection_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
function parsePublicPayload(raw) {
  if (!raw || typeof raw !== "object") {
    return { promptAz: "" };
  }
  const obj = raw;
  return {
    promptAz: typeof obj.promptAz === "string" ? obj.promptAz : "",
    options: Array.isArray(obj.options) ? obj.options : void 0,
    unitAz: typeof obj.unitAz === "string" ? obj.unitAz : void 0
  };
}
async function getQuestionFilterMetadata(db2) {
  const [subjectsRes, topicsRes, objectivesRes] = await Promise.all([
    db2.query(
      `SELECT subject_slug, name_az FROM curriculum_subjects ORDER BY name_az ASC`
    ),
    db2.query(
      `SELECT topic_id, subject_slug, grade_level, standard_code, title_az, reference_status
       FROM curriculum_topics
       ORDER BY grade_level ASC, subject_slug ASC, sort_order ASC`
    ),
    db2.query(
      `SELECT objective_id, topic_id, title_az, source_type
       FROM learning_objectives
       ORDER BY created_at ASC`
    )
  ]);
  return {
    subjects: subjectsRes.rows.map((s) => ({ subjectSlug: s.subject_slug, nameAz: s.name_az })),
    grades: [5, 6, 7, 8, 9, 10, 11],
    topics: topicsRes.rows.map((t) => ({
      topicId: t.topic_id,
      subjectSlug: t.subject_slug,
      gradeLevel: t.grade_level,
      standardCode: t.standard_code,
      titleAz: t.title_az,
      referenceStatus: t.reference_status
    })),
    learningObjectives: objectivesRes.rows.map((o) => ({
      objectiveId: o.objective_id,
      topicId: o.topic_id,
      titleAz: o.title_az,
      sourceType: o.source_type
    }))
  };
}
async function getQuestionBankStats(db2, teacherUserId, isAdmin) {
  const qStats = await db2.query(
    isAdmin ? `SELECT status, COUNT(*)::text AS cnt FROM questions GROUP BY status` : `SELECT status, COUNT(*)::text AS cnt
         FROM questions
         WHERE author_user_id = $1 OR visibility_scope IN ('global_verified', 'school_shared')
         GROUP BY status`,
    isAdmin ? [] : [teacherUserId]
  );
  const dStats = await db2.query(
    isAdmin ? `SELECT review_status, COUNT(*)::text AS cnt FROM ai_question_drafts GROUP BY review_status` : `SELECT review_status, COUNT(*)::text AS cnt
         FROM ai_question_drafts
         WHERE requested_by_user_id = $1
         GROUP BY review_status`,
    isAdmin ? [] : [teacherUserId]
  );
  const qMap = new Map(qStats.rows.map((r) => [r.status, Number(r.cnt)]));
  const dMap = new Map(dStats.rows.map((r) => [r.review_status, Number(r.cnt)]));
  return {
    approvedCount: qMap.get("approved") ?? 0,
    draftCount: dMap.get("draft") ?? 0,
    pendingReviewCount: dMap.get("pending_review") ?? 0,
    rejectedCount: dMap.get("rejected") ?? 0,
    archivedCount: qMap.get("archived") ?? 0
  };
}
async function generateQuestionDrafts(db2, env2, teacherUserId, input, providerOverride) {
  const topicRes = await db2.query(
    `SELECT ct.topic_id, ct.subject_slug, cs.name_az AS subject_name_az, ct.grade_level, ct.title_az
     FROM curriculum_topics ct
     JOIN curriculum_subjects cs ON cs.subject_slug = ct.subject_slug
     WHERE ct.topic_id = $1`,
    [input.topicId]
  );
  const topic = topicRes.rows[0];
  if (!topic) {
    throw new AppError("ERR_NOT_FOUND", 404, "Se\xE7ilmi\u015F m\xF6vzu tap\u0131lmad\u0131.");
  }
  if (topic.grade_level !== input.gradeLevel || topic.subject_slug !== input.subjectSlug) {
    throw new AppError(
      "ERR_VALIDATION",
      400,
      "Se\xE7ilmi\u015F m\xF6vzu g\xF6st\u0259ril\u0259n sinif v\u0259 ya f\u0259nn\u0259 uy\u011Fun g\u0259lmir."
    );
  }
  let learningObjectiveAz;
  if (input.learningObjectiveId) {
    const objRes = await db2.query(
      `SELECT title_az FROM learning_objectives WHERE objective_id = $1 AND topic_id = $2`,
      [input.learningObjectiveId, topic.topic_id]
    );
    if (!objRes.rows[0]) {
      throw new AppError("ERR_VALIDATION", 400, "T\u0259lim n\u0259tic\u0259si se\xE7ilmi\u015F m\xF6vzuya aid deyil.");
    }
    learningObjectiveAz = objRes.rows[0].title_az;
  }
  const provider = providerOverride ?? resolveAiProvider(env2);
  const generated = await provider.generate({
    input,
    subjectNameAz: topic.subject_name_az,
    topicTitleAz: topic.title_az,
    learningObjectiveAz
  });
  const saved = [];
  await db2.withTransaction(async (tx) => {
    for (const draftPayload of generated.questions) {
      const validation = validateQuestionDraft(
        input.questionType,
        draftPayload,
        topic.subject_slug
      );
      const meta = {
        model: generated.model,
        durationMs: generated.durationMs,
        language: input.language
      };
      const inserted = await tx.query(
        `INSERT INTO ai_question_drafts (
           requested_by_user_id, topic_id, grade_level, subject_slug, subtopic_az,
           learning_objective_id, difficulty, question_type, draft_payload,
           math_verifier_passed, math_verifier_notes, validation_status,
           llm_provider, prompt_version, generation_meta, review_status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12, $13, $14, $15::jsonb, 'pending_review')
         RETURNING draft_id, topic_id, grade_level, subject_slug, subtopic_az,
                   difficulty, question_type, draft_payload, math_verifier_passed,
                   math_verifier_notes, validation_status, llm_provider, prompt_version,
                   review_status, rejection_reason, created_at, updated_at`,
        [
          teacherUserId,
          topic.topic_id,
          topic.grade_level,
          topic.subject_slug,
          input.subtopicAz ?? null,
          input.learningObjectiveId ?? null,
          input.difficulty,
          input.questionType,
          JSON.stringify(draftPayload),
          validation.passed,
          validation.notes.join(" "),
          validation.status,
          generated.provider,
          generated.promptVersion,
          JSON.stringify(meta)
        ]
      );
      const row = inserted.rows[0];
      if (row) {
        saved.push(mapDraftRow({ ...row, topic_title_az: topic.title_az }));
      }
    }
  });
  return saved;
}
async function listTeacherDrafts(db2, teacherUserId, isAdmin, status) {
  const params = [];
  const clauses = [];
  if (!isAdmin) {
    params.push(teacherUserId);
    clauses.push(`d.requested_by_user_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    clauses.push(`d.review_status = $${params.length}`);
  }
  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const res = await db2.query(
    `SELECT d.draft_id, d.topic_id, ct.title_az AS topic_title_az,
            COALESCE(d.grade_level, ct.grade_level) AS grade_level,
            COALESCE(d.subject_slug, ct.subject_slug) AS subject_slug,
            d.subtopic_az, d.difficulty, d.question_type, d.draft_payload,
            d.math_verifier_passed, d.math_verifier_notes, d.validation_status,
            d.llm_provider, d.prompt_version, d.review_status, d.rejection_reason,
            d.created_at, d.updated_at
     FROM ai_question_drafts d
     JOIN curriculum_topics ct ON ct.topic_id = d.topic_id
     ${whereSql}
     ORDER BY d.created_at DESC
     LIMIT 100`,
    params
  );
  return res.rows.map(mapDraftRow);
}
async function getTeacherDraftById(db2, teacherUserId, isAdmin, draftId) {
  const res = await db2.query(
    `SELECT d.draft_id, d.requested_by_user_id, d.topic_id, ct.title_az AS topic_title_az,
            COALESCE(d.grade_level, ct.grade_level) AS grade_level,
            COALESCE(d.subject_slug, ct.subject_slug) AS subject_slug,
            d.subtopic_az, d.difficulty, d.question_type, d.draft_payload,
            d.math_verifier_passed, d.math_verifier_notes, d.validation_status,
            d.llm_provider, d.prompt_version, d.review_status, d.rejection_reason,
            d.created_at, d.updated_at
     FROM ai_question_drafts d
     JOIN curriculum_topics ct ON ct.topic_id = d.topic_id
     WHERE d.draft_id = $1`,
    [draftId]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_NOT_FOUND", 404, "Sual qaralamas\u0131 tap\u0131lmad\u0131.");
  if (!isAdmin && row.requested_by_user_id !== teacherUserId) {
    throw new AppError("ERR_FORBIDDEN", 403, "Bu qaralamaya giri\u015F icaz\u0259niz yoxdur.");
  }
  return mapDraftRow(row);
}
async function updateTeacherDraft(db2, teacherUserId, isAdmin, draftId, input) {
  const existing = await getTeacherDraftById(db2, teacherUserId, isAdmin, draftId);
  if (existing.reviewStatus === "approved" || existing.reviewStatus === "edited_approved") {
    throw new AppError(
      "ERR_CONFLICT",
      409,
      "Art\u0131q t\u0259sdiql\u0259nmi\u015F qaralaman\u0131 d\u0259yi\u015Fm\u0259k olmaz. T\u0259sdiql\u0259nmi\u015F sual\u0131 redakt\u0259 edin."
    );
  }
  const mergedPayload = draftPayloadSchema.parse({
    ...existing.draftPayload,
    ...input.draftPayload ?? {}
  });
  const validation = validateQuestionDraft(
    existing.questionType,
    mergedPayload,
    existing.subjectSlug
  );
  const updated = await db2.query(
    `UPDATE ai_question_drafts
     SET draft_payload = $1::jsonb,
         difficulty = $2,
         subtopic_az = $3,
         math_verifier_passed = $4,
         math_verifier_notes = $5,
         validation_status = $6,
         updated_at = NOW()
     WHERE draft_id = $7
     RETURNING draft_id, topic_id, grade_level, subject_slug, subtopic_az,
               difficulty, question_type, draft_payload, math_verifier_passed,
               math_verifier_notes, validation_status, llm_provider, prompt_version,
               review_status, rejection_reason, created_at, updated_at`,
    [
      JSON.stringify(mergedPayload),
      input.difficulty ?? existing.difficulty,
      input.subtopicAz ?? existing.subtopicAz,
      validation.passed,
      validation.notes.join(" "),
      validation.status,
      draftId
    ]
  );
  const row = updated.rows[0];
  if (!row) throw new AppError("ERR_INTERNAL", 500);
  return mapDraftRow({ ...row, topic_title_az: existing.topicTitleAz });
}
async function approveTeacherDraft(db2, teacherUserId, isAdmin, draftId, input) {
  return db2.withTransaction(async (tx) => {
    const res = await tx.query(
      `SELECT d.draft_id, d.requested_by_user_id, d.topic_id,
              COALESCE(d.subject_slug, ct.subject_slug) AS subject_slug,
              COALESCE(d.grade_level, ct.grade_level) AS grade_level,
              d.subtopic_az, d.learning_objective_id, d.difficulty,
              d.question_type, d.draft_payload, d.review_status,
              ct.title_az AS topic_title_az
       FROM ai_question_drafts d
       JOIN curriculum_topics ct ON ct.topic_id = d.topic_id
       WHERE d.draft_id = $1
       FOR UPDATE`,
      [draftId]
    );
    const draft = res.rows[0];
    if (!draft) throw new AppError("ERR_NOT_FOUND", 404, "Sual qaralamas\u0131 tap\u0131lmad\u0131.");
    if (!isAdmin && draft.requested_by_user_id !== teacherUserId) {
      throw new AppError("ERR_FORBIDDEN", 403, "Bu qaralaman\u0131 t\u0259sdiql\u0259m\u0259k icaz\u0259niz yoxdur.");
    }
    if (draft.review_status === "approved" || draft.review_status === "edited_approved") {
      throw new AppError("ERR_CONFLICT", 409, "Bu qaralama art\u0131q t\u0259sdiql\u0259nib.");
    }
    const payload = draftPayloadSchema.parse(draft.draft_payload);
    const qType = draft.question_type;
    const publicPayload = {
      promptAz: payload.promptAz,
      options: payload.options,
      unitAz: payload.unitAz
    };
    const answerKeyPayload = {
      correctOptionId: payload.correctOptionId,
      numericValue: payload.numericValue,
      tolerance: payload.tolerance,
      booleanValue: payload.booleanValue,
      acceptedAnswers: payload.acceptedAnswers,
      caseSensitive: payload.caseSensitive,
      mathExpression: payload.mathExpression
    };
    const insertedQ = await tx.query(
      `INSERT INTO questions (
         source_draft_id, author_user_id, approved_by_user_id, visibility_scope,
         topic_id, subject_slug, grade_level, subtopic_az, learning_objective_id,
         difficulty, question_type, status, public_payload, answer_key_payload,
         explanation_az, time_limit_sec, version
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'approved', $12::jsonb, $13::jsonb, $14, $15, 1)
       RETURNING question_id, created_at, updated_at`,
      [
        draft.draft_id,
        draft.requested_by_user_id,
        teacherUserId,
        input.visibilityScope,
        draft.topic_id,
        draft.subject_slug,
        draft.grade_level,
        draft.subtopic_az,
        draft.learning_objective_id,
        draft.difficulty,
        qType,
        JSON.stringify(publicPayload),
        JSON.stringify(answerKeyPayload),
        payload.explanationAz ?? null,
        payload.estimatedTimeSec ?? 45
      ]
    );
    const qRow = insertedQ.rows[0];
    if (!qRow) throw new AppError("ERR_INTERNAL", 500);
    await tx.query(
      `INSERT INTO question_versions (
         question_id, version_number, public_payload, answer_key_payload,
         explanation_az, edited_by_user_id, change_summary
       )
       VALUES ($1, 1, $2::jsonb, $3::jsonb, $4, $5, $6)`,
      [
        qRow.question_id,
        JSON.stringify(publicPayload),
        JSON.stringify(answerKeyPayload),
        payload.explanationAz ?? null,
        teacherUserId,
        input.notes ?? "M\xFC\u0259llim t\u0259r\u0259find\u0259n t\u0259sdiql\u0259ndi"
      ]
    );
    await tx.query(
      `UPDATE ai_question_drafts
       SET review_status = 'approved',
           reviewed_by_user_id = $1,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE draft_id = $2`,
      [teacherUserId, draft.draft_id]
    );
    await tx.query(
      `INSERT INTO question_reviews (draft_id, question_id, reviewer_user_id, action, notes)
       VALUES ($1, $2, $3, 'approved', $4)`,
      [draft.draft_id, qRow.question_id, teacherUserId, input.notes ?? null]
    );
    return {
      questionId: qRow.question_id,
      subjectSlug: draft.subject_slug,
      gradeLevel: draft.grade_level,
      topicId: draft.topic_id,
      topicTitleAz: draft.topic_title_az,
      difficulty: draft.difficulty,
      questionType: qType,
      promptAz: publicPayload.promptAz,
      options: publicPayload.options,
      unitAz: publicPayload.unitAz,
      timeLimitSec: payload.estimatedTimeSec ?? 45,
      version: 1,
      authorUserId: draft.requested_by_user_id,
      approvedByUserId: teacherUserId,
      visibilityScope: input.visibilityScope,
      status: "approved",
      subtopicAz: draft.subtopic_az,
      learningObjectiveId: draft.learning_objective_id,
      answerKeyPayload,
      explanationAz: payload.explanationAz ?? null,
      sourceDraftId: draft.draft_id,
      createdAt: qRow.created_at,
      updatedAt: qRow.updated_at
    };
  });
}
async function rejectTeacherDraft(db2, teacherUserId, isAdmin, draftId, reason) {
  const existing = await getTeacherDraftById(db2, teacherUserId, isAdmin, draftId);
  const res = await db2.withTransaction(async (tx) => {
    const updated = await tx.query(
      `UPDATE ai_question_drafts
       SET review_status = 'rejected',
           reviewed_by_user_id = $1,
           reviewed_at = NOW(),
           rejection_reason = $2,
           updated_at = NOW()
       WHERE draft_id = $3
       RETURNING draft_id, topic_id, grade_level, subject_slug, subtopic_az,
                 difficulty, question_type, draft_payload, math_verifier_passed,
                 math_verifier_notes, validation_status, llm_provider, prompt_version,
                 review_status, rejection_reason, created_at, updated_at`,
      [teacherUserId, reason, draftId]
    );
    await tx.query(
      `INSERT INTO question_reviews (draft_id, reviewer_user_id, action, notes)
       VALUES ($1, $2, 'rejected', $3)`,
      [draftId, teacherUserId, reason]
    );
    return updated.rows[0];
  });
  if (!res) throw new AppError("ERR_INTERNAL", 500);
  return mapDraftRow({ ...res, topic_title_az: existing.topicTitleAz });
}
async function listTeacherQuestions(db2, teacherUserId, isAdmin, query) {
  const params = [];
  const clauses = [];
  if (!isAdmin) {
    params.push(teacherUserId);
    clauses.push(
      `(q.author_user_id = $${params.length} OR q.visibility_scope IN ('global_verified', 'school_shared'))`
    );
  }
  if (query.grade) {
    params.push(query.grade);
    clauses.push(`COALESCE(q.grade_level, ct.grade_level) = $${params.length}`);
  }
  if (query.subject) {
    params.push(query.subject);
    clauses.push(`COALESCE(q.subject_slug, ct.subject_slug) = $${params.length}`);
  }
  if (query.topicId) {
    params.push(query.topicId);
    clauses.push(`q.topic_id = $${params.length}`);
  }
  if (query.difficulty) {
    params.push(query.difficulty);
    clauses.push(`q.difficulty = $${params.length}`);
  }
  if (query.status) {
    params.push(query.status);
    clauses.push(`q.status = $${params.length}`);
  }
  if (query.questionType) {
    params.push(query.questionType);
    clauses.push(`q.question_type = $${params.length}`);
  }
  if (query.search && query.search.length > 0) {
    params.push(`%${query.search}%`);
    clauses.push(`q.public_payload->>'promptAz' ILIKE $${params.length}`);
  }
  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const countRes = await db2.query(
    `SELECT COUNT(*)::text AS cnt
     FROM questions q
     JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
     ${whereSql}`,
    params
  );
  const total = Number(countRes.rows[0]?.cnt ?? 0);
  const offset = (query.page - 1) * query.limit;
  params.push(query.limit, offset);
  const rowsRes = await db2.query(
    `SELECT q.question_id, q.source_draft_id, q.author_user_id, q.approved_by_user_id,
            q.visibility_scope, q.status,
            COALESCE(q.subject_slug, ct.subject_slug) AS subject_slug,
            COALESCE(q.grade_level, ct.grade_level) AS grade_level,
            q.topic_id, ct.title_az AS topic_title_az, q.subtopic_az,
            q.learning_objective_id, q.difficulty, q.question_type,
            q.public_payload, q.answer_key_payload, q.explanation_az,
            q.time_limit_sec, q.version, q.created_at, q.updated_at
     FROM questions q
     JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
     ${whereSql}
     ORDER BY q.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return {
    items: rowsRes.rows.map((r) => {
      const pub = parsePublicPayload(r.public_payload);
      return {
        questionId: r.question_id,
        subjectSlug: r.subject_slug,
        gradeLevel: r.grade_level,
        topicId: r.topic_id,
        topicTitleAz: r.topic_title_az,
        difficulty: r.difficulty,
        questionType: r.question_type,
        promptAz: pub.promptAz,
        options: pub.options,
        unitAz: pub.unitAz,
        timeLimitSec: r.time_limit_sec,
        version: r.version,
        authorUserId: r.author_user_id,
        approvedByUserId: r.approved_by_user_id,
        visibilityScope: r.visibility_scope,
        status: r.status,
        subtopicAz: r.subtopic_az,
        learningObjectiveId: r.learning_objective_id,
        answerKeyPayload: r.answer_key_payload ?? {},
        explanationAz: r.explanation_az,
        sourceDraftId: r.source_draft_id,
        createdAt: r.created_at,
        updatedAt: r.updated_at
      };
    }),
    total,
    page: query.page,
    limit: query.limit
  };
}
async function updateApprovedQuestion(db2, teacherUserId, isAdmin, questionId, input) {
  return db2.withTransaction(async (tx) => {
    const res = await tx.query(
      `SELECT q.question_id, q.author_user_id, q.approved_by_user_id,
              q.visibility_scope, q.status,
              COALESCE(q.subject_slug, ct.subject_slug) AS subject_slug,
              COALESCE(q.grade_level, ct.grade_level) AS grade_level,
              q.topic_id, ct.title_az AS topic_title_az, q.subtopic_az,
              q.learning_objective_id, q.difficulty, q.question_type,
              q.public_payload, q.answer_key_payload, q.explanation_az,
              q.time_limit_sec, q.version, q.source_draft_id, q.created_at, q.updated_at
       FROM questions q
       JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
       WHERE q.question_id = $1
       FOR UPDATE`,
      [questionId]
    );
    const existing = res.rows[0];
    if (!existing) throw new AppError("ERR_NOT_FOUND", 404, "Sual tap\u0131lmad\u0131.");
    if (!isAdmin && existing.author_user_id !== teacherUserId) {
      throw new AppError("ERR_FORBIDDEN", 403, "Bu sual\u0131 redakt\u0259 etm\u0259k icaz\u0259niz yoxdur.");
    }
    const nextPublic = input.publicPayload ?? existing.public_payload;
    const nextAnswerKey = input.answerKeyPayload ?? existing.answer_key_payload;
    const nextExplanation = input.explanationAz !== void 0 ? input.explanationAz : existing.explanation_az;
    const nextVersion = existing.version + 1;
    await tx.query(
      `INSERT INTO question_versions (
         question_id, version_number, public_payload, answer_key_payload,
         explanation_az, edited_by_user_id, change_summary
       )
       VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6, $7)`,
      [
        questionId,
        nextVersion,
        JSON.stringify(nextPublic),
        JSON.stringify(nextAnswerKey),
        nextExplanation,
        teacherUserId,
        input.changeSummary ?? "M\xFC\u0259llim t\u0259r\u0259find\u0259n redakt\u0259 edildi"
      ]
    );
    const upd = await tx.query(
      `UPDATE questions
       SET public_payload = $1::jsonb,
           answer_key_payload = $2::jsonb,
           explanation_az = $3,
           difficulty = $4,
           time_limit_sec = $5,
           version = $6,
           updated_at = NOW()
       WHERE question_id = $7
       RETURNING updated_at`,
      [
        JSON.stringify(nextPublic),
        JSON.stringify(nextAnswerKey),
        nextExplanation,
        input.difficulty ?? existing.difficulty,
        input.timeLimitSec ?? existing.time_limit_sec,
        nextVersion,
        questionId
      ]
    );
    await tx.query(
      `INSERT INTO question_reviews (question_id, reviewer_user_id, action, notes)
       VALUES ($1, $2, 'edited', $3)`,
      [questionId, teacherUserId, input.changeSummary ?? null]
    );
    const pub = parsePublicPayload(nextPublic);
    return {
      questionId: existing.question_id,
      subjectSlug: existing.subject_slug,
      gradeLevel: existing.grade_level,
      topicId: existing.topic_id,
      topicTitleAz: existing.topic_title_az,
      difficulty: input.difficulty ?? existing.difficulty,
      questionType: existing.question_type,
      promptAz: pub.promptAz,
      options: pub.options,
      unitAz: pub.unitAz,
      timeLimitSec: input.timeLimitSec ?? existing.time_limit_sec,
      version: nextVersion,
      authorUserId: existing.author_user_id,
      approvedByUserId: existing.approved_by_user_id,
      visibilityScope: existing.visibility_scope,
      status: existing.status,
      subtopicAz: existing.subtopic_az,
      learningObjectiveId: existing.learning_objective_id,
      answerKeyPayload: nextAnswerKey ?? {},
      explanationAz: nextExplanation,
      sourceDraftId: existing.source_draft_id,
      createdAt: existing.created_at,
      updatedAt: upd.rows[0]?.updated_at ?? existing.updated_at
    };
  });
}
async function archiveQuestion(db2, teacherUserId, isAdmin, questionId) {
  await db2.withTransaction(async (tx) => {
    const res = await tx.query(
      `SELECT author_user_id FROM questions WHERE question_id = $1 FOR UPDATE`,
      [questionId]
    );
    const row = res.rows[0];
    if (!row) throw new AppError("ERR_NOT_FOUND", 404, "Sual tap\u0131lmad\u0131.");
    if (!isAdmin && row.author_user_id !== teacherUserId) {
      throw new AppError("ERR_FORBIDDEN", 403, "Bu sual\u0131 arxivl\u0259m\u0259k icaz\u0259niz yoxdur.");
    }
    await tx.query(
      `UPDATE questions
       SET status = 'archived', is_active = FALSE, archived_at = NOW(), updated_at = NOW()
       WHERE question_id = $1`,
      [questionId]
    );
    await tx.query(
      `INSERT INTO question_reviews (question_id, reviewer_user_id, action, notes)
       VALUES ($1, $2, 'archived', 'Sual arxivl\u0259ndi')`,
      [questionId, teacherUserId]
    );
  });
}
async function listStudentQuestions(db2, query) {
  const params = [];
  const clauses = [`q.status = 'approved'`, `q.is_active = TRUE`];
  if (query.grade) {
    params.push(query.grade);
    clauses.push(`COALESCE(q.grade_level, ct.grade_level) = $${params.length}`);
  }
  if (query.subject) {
    params.push(query.subject);
    clauses.push(`COALESCE(q.subject_slug, ct.subject_slug) = $${params.length}`);
  }
  if (query.topicId) {
    params.push(query.topicId);
    clauses.push(`q.topic_id = $${params.length}`);
  }
  if (query.difficulty) {
    params.push(query.difficulty);
    clauses.push(`q.difficulty = $${params.length}`);
  }
  if (query.questionType) {
    params.push(query.questionType);
    clauses.push(`q.question_type = $${params.length}`);
  }
  const whereSql = `WHERE ${clauses.join(" AND ")}`;
  const countRes = await db2.query(
    `SELECT COUNT(*)::text AS cnt
     FROM questions q
     JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
     ${whereSql}`,
    params
  );
  const total = Number(countRes.rows[0]?.cnt ?? 0);
  const offset = (query.page - 1) * query.limit;
  params.push(query.limit, offset);
  const rowsRes = await db2.query(
    `SELECT q.question_id,
            COALESCE(q.subject_slug, ct.subject_slug) AS subject_slug,
            COALESCE(q.grade_level, ct.grade_level) AS grade_level,
            q.topic_id, ct.title_az AS topic_title_az,
            q.difficulty, q.question_type, q.public_payload,
            q.time_limit_sec, q.version
     FROM questions q
     JOIN curriculum_topics ct ON ct.topic_id = q.topic_id
     ${whereSql}
     ORDER BY q.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return {
    items: rowsRes.rows.map((r) => {
      const pub = parsePublicPayload(r.public_payload);
      return {
        questionId: r.question_id,
        subjectSlug: r.subject_slug,
        gradeLevel: r.grade_level,
        topicId: r.topic_id,
        topicTitleAz: r.topic_title_az,
        difficulty: r.difficulty,
        questionType: r.question_type,
        promptAz: pub.promptAz,
        options: pub.options,
        unitAz: pub.unitAz,
        timeLimitSec: r.time_limit_sec,
        version: r.version
      };
    }),
    total,
    page: query.page,
    limit: query.limit
  };
}
async function checkStudentAnswer(db2, questionId, input) {
  const res = await db2.query(
    `SELECT question_type, answer_key_payload, explanation_az
     FROM questions
     WHERE question_id = $1 AND status = 'approved' AND is_active = TRUE`,
    [questionId]
  );
  const row = res.rows[0];
  if (!row) throw new AppError("ERR_NOT_FOUND", 404, "T\u0259sdiql\u0259nmi\u015F sual tap\u0131lmad\u0131.");
  const key = row.answer_key_payload ?? {};
  let isCorrect = false;
  if (row.question_type === "mcq") {
    isCorrect = typeof input.submittedOptionId === "string" && input.submittedOptionId.trim() === String(key.correctOptionId ?? "");
  } else if (row.question_type === "true_false") {
    if (typeof input.submittedBoolean === "boolean" && typeof key.booleanValue === "boolean") {
      isCorrect = input.submittedBoolean === key.booleanValue;
    } else if (typeof input.submittedOptionId === "string") {
      isCorrect = input.submittedOptionId.trim() === String(key.correctOptionId ?? "");
    }
  } else if (row.question_type === "numeric") {
    const expected = typeof key.numericValue === "number" ? key.numericValue : NaN;
    const tol = typeof key.tolerance === "number" ? key.tolerance : 1e-3;
    if (typeof input.submittedNumeric === "number" && Number.isFinite(expected)) {
      isCorrect = Math.abs(input.submittedNumeric - expected) <= tol;
    }
  } else if (row.question_type === "short_answer") {
    const accepted = Array.isArray(key.acceptedAnswers) ? key.acceptedAnswers.map((a) => String(a)) : [];
    const caseSensitive = Boolean(key.caseSensitive);
    const submitted = (input.submittedText ?? "").trim();
    isCorrect = accepted.some(
      (ans) => caseSensitive ? submitted === ans.trim() : submitted.toLocaleLowerCase("az") === ans.trim().toLocaleLowerCase("az")
    );
  }
  return { isCorrect, explanationAz: row.explanation_az };
}

// src/app.ts
var uuidParamSchema = z5.string().uuid("D\xFCzg\xFCn identifikator g\xF6st\u0259rilm\u0259yib.");
async function buildApp({
  env: env2,
  db: db2,
  aiProviderOverride
}) {
  const isProd = env2.NODE_ENV === "production";
  const app2 = Fastify({
    logger: {
      level: env2.LOG_LEVEL,
      redact: [
        "req.headers.authorization",
        "req.headers.cookie",
        'res.headers["set-cookie"]',
        "req.body.password",
        "req.body.confirmPassword",
        "req.body.invitationCode",
        "req.body.classCode",
        "req.body.refreshToken"
      ]
    }
  });
  await app2.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"]
      }
    }
  });
  await app2.register(cors, {
    origin: env2.CORS_ORIGINS,
    credentials: true
  });
  await app2.register(cookie);
  await app2.register(rateLimit, {
    global: false,
    max: 60,
    timeWindow: "1 minute"
  });
  registerErrorHandler(app2);
  app2.get("/api/v1/health", async (_request, reply) => {
    const dbReachable = await db2.ping();
    const health = {
      service: "eduquest-api",
      status: dbReachable ? "healthy" : "degraded",
      version: "0.2.0",
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      database: dbReachable ? "connected" : "disconnected",
      environment: env2.NODE_ENV
    };
    const response = {
      ok: true,
      data: health
    };
    return reply.status(200).send(response);
  });
  const authRateLimit = {
    max: env2.NODE_ENV === "test" ? 200 : 12,
    timeWindow: "15 minutes"
  };
  app2.post(
    "/api/v1/auth/register/parent",
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const parsed = registerParentSchema.parse(request.body);
      const bundle = await registerParentAccount(db2, env2, parsed);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response = {
        ok: true,
        data: { user: bundle.user }
      };
      return reply.status(201).send(response);
    }
  );
  app2.post(
    "/api/v1/auth/register/teacher",
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const parsed = registerTeacherSchema.parse(request.body);
      const bundle = await registerTeacherAccount(db2, env2, parsed);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response = {
        ok: true,
        data: { user: bundle.user }
      };
      return reply.status(201).send(response);
    }
  );
  app2.post(
    "/api/v1/auth/register/student",
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const parsed = registerStudentSchema.parse(request.body);
      const bundle = await registerStudentAccount(db2, env2, parsed);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response = {
        ok: true,
        data: { user: bundle.user }
      };
      return reply.status(201).send(response);
    }
  );
  app2.post(
    "/api/v1/auth/invitations/validate",
    {
      config: { rateLimit: { max: env2.NODE_ENV === "test" ? 200 : 25, timeWindow: "15 minutes" } }
    },
    async (request) => {
      const parsed = validateInvitationCodeSchema.parse(request.body);
      const result = await validateInvitationCode(db2, env2, parsed.invitationCode);
      return { ok: true, data: result };
    }
  );
  app2.post(
    "/api/v1/auth/login",
    { config: { rateLimit: authRateLimit } },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const parsed = loginSchema.parse(request.body);
      const bundle = await loginWithEmailPassword(db2, env2, parsed.email, parsed.password);
      setAuthCookies(reply, bundle.accessToken, bundle.rawRefreshToken, isProd);
      const response = {
        ok: true,
        data: { user: bundle.user }
      };
      return reply.status(200).send(response);
    }
  );
  app2.post("/api/v1/auth/token/refresh", async (request, reply) => {
    assertCsrfHeaders(request, env2.CORS_ORIGINS);
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (!rawRefresh) {
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    const oldHash = hashRefreshToken(rawRefresh);
    const nextRawRefresh = generateOpaqueRefreshToken();
    const nextHash = hashRefreshToken(nextRawRefresh);
    const nextExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_SEC * 1e3).toISOString();
    const rotated = await db2.withTransaction(async (tx) => {
      const found = await tx.query(
        `SELECT session_id, principal_type, principal_id, role
         FROM auth_sessions
         WHERE refresh_token_hash = $1
           AND revoked_at IS NULL
           AND expires_at > NOW()
         FOR UPDATE`,
        [oldHash]
      );
      const row = found.rows[0];
      if (!row) return null;
      await tx.query(
        `UPDATE auth_sessions
         SET refresh_token_hash = $1, expires_at = $2
         WHERE session_id = $3`,
        [nextHash, nextExpiresAt, row.session_id]
      );
      const user = await loadAuthUserById(tx, row.principal_id);
      if (!user) return null;
      return { row, user };
    });
    if (!rotated) {
      clearAuthCookies(reply, isProd);
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    const accessToken = await signAccessToken(
      {
        sub: rotated.row.principal_id,
        principalType: rotated.row.principal_type,
        role: rotated.row.role,
        sessionId: rotated.row.session_id
      },
      env2.JWT_SECRET
    );
    setAuthCookies(reply, accessToken, nextRawRefresh, isProd);
    return { ok: true, data: { user: rotated.user } };
  });
  app2.post("/api/v1/auth/logout", async (request, reply) => {
    assertCsrfHeaders(request, env2.CORS_ORIGINS);
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (rawRefresh) {
      const tokenHash = hashRefreshToken(rawRefresh);
      await db2.query(
        `UPDATE auth_sessions
         SET revoked_at = NOW()
         WHERE refresh_token_hash = $1 AND revoked_at IS NULL`,
        [tokenHash]
      );
    }
    clearAuthCookies(reply, isProd);
    return { ok: true, data: { loggedOut: true } };
  });
  app2.get("/api/v1/auth/me", { preHandler: requireAuth(env2.JWT_SECRET, db2) }, async (request) => {
    const actor = request.authActor;
    if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
    const user = await loadAuthUserById(db2, actor.sub);
    if (!user) {
      throw new AppError("ERR_UNAUTHORIZED", 401);
    }
    return { ok: true, data: { user } };
  });
  app2.post(
    "/api/v1/parent/invitations",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["parent"]) },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const parsed = createParentInvitationSchema.parse(request.body);
      const created = await createParentInvitation(
        db2,
        env2,
        actor.sub,
        parsed.intendedGrade,
        parsed.labelHint
      );
      return reply.status(201).send({ ok: true, data: created });
    }
  );
  app2.get(
    "/api/v1/parent/invitations",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["parent"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const items = await listParentInvitations(db2, actor.sub);
      return { ok: true, data: items };
    }
  );
  app2.post(
    "/api/v1/parent/invitations/:inviteId/revoke",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["parent"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { inviteId } = z5.object({ inviteId: uuidParamSchema }).parse(request.params);
      await revokeParentInvitation(db2, actor.sub, inviteId);
      return { ok: true, data: { revoked: true } };
    }
  );
  app2.get(
    "/api/v1/parent/children",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["parent"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const children = await listParentChildren(db2, actor.sub);
      return { ok: true, data: children };
    }
  );
  app2.get(
    "/api/v1/curriculum/topics",
    { preHandler: requireAuth(env2.JWT_SECRET, db2) },
    async (request) => {
      const { grade } = z5.object({ grade: z5.coerce.number().int().min(5).max(11).optional() }).parse(request.query);
      const topics = await listCurriculumTopics(db2, grade);
      return { ok: true, data: topics };
    }
  );
  app2.get(
    "/api/v1/teacher/dashboard",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const overview = await getTeacherDashboardOverview(db2, actor.sub);
      return { ok: true, data: overview };
    }
  );
  app2.get(
    "/api/v1/teacher/classes",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const classes = await listTeacherClasses(db2, actor.sub);
      return { ok: true, data: classes };
    }
  );
  app2.post(
    "/api/v1/teacher/classes",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const parsed = createClassSchema.parse(request.body);
      const created = await createTeacherClass(db2, env2, actor.sub, parsed.name, parsed.gradeLevel);
      return reply.status(201).send({ ok: true, data: created });
    }
  );
  app2.get(
    "/api/v1/teacher/classes/:classId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId } = z5.object({ classId: uuidParamSchema }).parse(request.params);
      const detail = await getTeacherClassDetail(db2, actor.sub, classId);
      return { ok: true, data: detail };
    }
  );
  app2.patch(
    "/api/v1/teacher/classes/:classId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId } = z5.object({ classId: uuidParamSchema }).parse(request.params);
      const parsed = updateClassSchema.parse(request.body);
      const updated = await updateTeacherClass(db2, actor.sub, classId, parsed);
      return { ok: true, data: updated };
    }
  );
  app2.post(
    "/api/v1/teacher/classes/:classId/code/regenerate",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId } = z5.object({ classId: uuidParamSchema }).parse(request.params);
      const updated = await regenerateTeacherClassCode(db2, env2, actor.sub, classId);
      return { ok: true, data: updated };
    }
  );
  app2.post(
    "/api/v1/teacher/classes/:classId/code/revoke",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId } = z5.object({ classId: uuidParamSchema }).parse(request.params);
      const updated = await revokeTeacherClassCode(db2, actor.sub, classId);
      return { ok: true, data: updated };
    }
  );
  app2.delete(
    "/api/v1/teacher/classes/:classId/students/:studentId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { classId, studentId } = z5.object({ classId: uuidParamSchema, studentId: uuidParamSchema }).parse(request.params);
      await removeStudentFromTeacherClass(db2, actor.sub, classId, studentId);
      return { ok: true, data: { removed: true } };
    }
  );
  app2.get(
    "/api/v1/teacher/students/:studentId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { studentId } = z5.object({ studentId: uuidParamSchema }).parse(request.params);
      const profile = await getTeacherStudentProfile(db2, actor.sub, studentId);
      return { ok: true, data: profile };
    }
  );
  app2.get(
    "/api/v1/teacher/rooms",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const rooms = await listTeacherRooms(db2, actor.sub);
      return { ok: true, data: rooms };
    }
  );
  app2.post(
    "/api/v1/teacher/rooms",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const parsed = createRoomSchema.parse(request.body);
      const created = await createTeacherRoom(db2, actor.sub, parsed);
      return reply.status(201).send({ ok: true, data: created });
    }
  );
  app2.get(
    "/api/v1/teacher/rooms/:roomId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { roomId } = z5.object({ roomId: uuidParamSchema }).parse(request.params);
      const detail = await getTeacherRoomDetail(db2, actor.sub, roomId);
      return { ok: true, data: detail };
    }
  );
  app2.post(
    "/api/v1/teacher/rooms/:roomId/transition",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { roomId } = z5.object({ roomId: uuidParamSchema }).parse(request.params);
      const { nextStatus } = transitionRoomStatusSchema.parse(request.body);
      const updated = await transitionTeacherRoomStatus(db2, actor.sub, roomId, nextStatus);
      return { ok: true, data: updated };
    }
  );
  app2.get(
    "/api/v1/student/profile",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["student"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const profile = await getStudentSelfProfile(db2, actor.sub);
      return { ok: true, data: profile };
    }
  );
  app2.post(
    "/api/v1/student/enroll",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["student"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const parsed = studentEnrollClassSchema.parse(request.body);
      const profile = await enrollExistingStudentByClassCode(db2, env2, actor.sub, parsed.classCode);
      return { ok: true, data: profile };
    }
  );
  app2.get(
    "/api/v1/questions/filters",
    { preHandler: requireAuth(env2.JWT_SECRET, db2) },
    async () => {
      const metadata = await getQuestionFilterMetadata(db2);
      return { ok: true, data: metadata };
    }
  );
  app2.get(
    "/api/v1/teacher/questions/stats",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const stats = await getQuestionBankStats(db2, actor.sub, actor.role === "admin");
      return { ok: true, data: stats };
    }
  );
  app2.post(
    "/api/v1/teacher/questions/generate",
    {
      preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]),
      config: {
        rateLimit: { max: env2.NODE_ENV === "test" ? 100 : 10, timeWindow: "15 minutes" }
      }
    },
    async (request, reply) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const parsed = generateQuestionsSchema.parse(request.body);
      const drafts = await generateQuestionDrafts(db2, env2, actor.sub, parsed, aiProviderOverride);
      return reply.status(201).send({ ok: true, data: drafts });
    }
  );
  app2.get(
    "/api/v1/teacher/questions/drafts",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { status } = z5.object({ status: z5.string().max(32).optional() }).parse(request.query);
      const drafts = await listTeacherDrafts(db2, actor.sub, actor.role === "admin", status);
      return { ok: true, data: drafts };
    }
  );
  app2.get(
    "/api/v1/teacher/questions/drafts/:draftId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { draftId } = z5.object({ draftId: uuidParamSchema }).parse(request.params);
      const draft = await getTeacherDraftById(db2, actor.sub, actor.role === "admin", draftId);
      return { ok: true, data: draft };
    }
  );
  app2.patch(
    "/api/v1/teacher/questions/drafts/:draftId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { draftId } = z5.object({ draftId: uuidParamSchema }).parse(request.params);
      const parsed = updateDraftSchema.parse(request.body);
      const updated = await updateTeacherDraft(
        db2,
        actor.sub,
        actor.role === "admin",
        draftId,
        parsed
      );
      return { ok: true, data: updated };
    }
  );
  app2.post(
    "/api/v1/teacher/questions/drafts/:draftId/approve",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { draftId } = z5.object({ draftId: uuidParamSchema }).parse(request.params);
      const parsed = approveDraftSchema.parse(request.body ?? {});
      const approved = await approveTeacherDraft(
        db2,
        actor.sub,
        actor.role === "admin",
        draftId,
        parsed
      );
      return { ok: true, data: approved };
    }
  );
  app2.post(
    "/api/v1/teacher/questions/drafts/:draftId/reject",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { draftId } = z5.object({ draftId: uuidParamSchema }).parse(request.params);
      const { reason } = rejectDraftSchema.parse(request.body);
      const rejected = await rejectTeacherDraft(
        db2,
        actor.sub,
        actor.role === "admin",
        draftId,
        reason
      );
      return { ok: true, data: rejected };
    }
  );
  app2.get(
    "/api/v1/teacher/questions",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const query = questionFilterQuerySchema.parse(request.query);
      const result = await listTeacherQuestions(db2, actor.sub, actor.role === "admin", query);
      return { ok: true, data: result };
    }
  );
  app2.patch(
    "/api/v1/teacher/questions/:questionId",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { questionId } = z5.object({ questionId: uuidParamSchema }).parse(request.params);
      const parsed = updateQuestionSchema.parse(request.body);
      const updated = await updateApprovedQuestion(
        db2,
        actor.sub,
        actor.role === "admin",
        questionId,
        parsed
      );
      return { ok: true, data: updated };
    }
  );
  app2.post(
    "/api/v1/teacher/questions/:questionId/archive",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["teacher", "admin"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const actor = request.authActor;
      if (!actor) throw new AppError("ERR_UNAUTHORIZED", 401);
      const { questionId } = z5.object({ questionId: uuidParamSchema }).parse(request.params);
      await archiveQuestion(db2, actor.sub, actor.role === "admin", questionId);
      return { ok: true, data: { archived: true } };
    }
  );
  app2.get(
    "/api/v1/student/questions",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["student"]) },
    async (request) => {
      const query = questionFilterQuerySchema.parse(request.query);
      const result = await listStudentQuestions(db2, query);
      return { ok: true, data: result };
    }
  );
  app2.post(
    "/api/v1/student/questions/:questionId/check",
    { preHandler: requireRoles(env2.JWT_SECRET, db2, ["student"]) },
    async (request) => {
      assertCsrfHeaders(request, env2.CORS_ORIGINS);
      const { questionId } = z5.object({ questionId: uuidParamSchema }).parse(request.params);
      const parsed = checkAnswerSchema.parse(request.body);
      const result = await checkStudentAnswer(db2, questionId, parsed);
      return { ok: true, data: result };
    }
  );
  return app2;
}

// src/config/env.ts
import crypto3 from "node:crypto";
import { z as z6 } from "zod";
var envSchema = z6.object({
  NODE_ENV: z6.enum(["development", "test", "production"]).default("development"),
  API_HOST: z6.string().default("0.0.0.0"),
  API_PORT: z6.coerce.number().int().min(1).max(65535).default(4e3),
  CORS_ORIGIN: z6.string().default("http://localhost:5173"),
  DATABASE_URL: z6.string().optional(),
  REDIS_URL: z6.string().optional(),
  USE_EMBEDDED_PG: z6.enum(["true", "false"]).optional().transform((v) => v === "true"),
  JWT_SECRET: z6.string().min(32).optional(),
  INVITE_CODE_PEPPER: z6.string().min(32).optional(),
  PIN_PEPPER: z6.string().min(32).optional(),
  AI_PROVIDER: z6.enum(["none", "openai", "gemini", "anthropic"]).default("none"),
  AI_API_KEY: z6.string().optional(),
  AI_MODEL: z6.string().optional(),
  AI_REQUEST_TIMEOUT: z6.coerce.number().int().min(1e3).max(12e4).default(25e3),
  LOG_LEVEL: z6.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).optional()
});
var ephemeralJwtSecret = crypto3.randomBytes(32).toString("hex");
var ephemeralInvitePepper = crypto3.randomBytes(32).toString("hex");
var ephemeralPinPepper = crypto3.randomBytes(32).toString("hex");
function loadEnv(raw = process.env) {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`M\xFChit d\u0259yi\u015F\u0259nl\u0259ri (ENV) etibars\u0131zd\u0131r: ${issues}`);
  }
  const data = parsed.data;
  if (data.NODE_ENV === "production") {
    if (!data.DATABASE_URL || data.USE_EMBEDDED_PG) {
      throw new Error("Production m\xFChitind\u0259 xarici DATABASE_URL m\xFCtl\u0259q t\u0259yin edilm\u0259lidir.");
    }
    if (!data.JWT_SECRET || !data.INVITE_CODE_PEPPER) {
      throw new Error(
        "Production m\xFChitind\u0259 32+ simvollu JWT_SECRET v\u0259 INVITE_CODE_PEPPER t\u0259l\u0259b olunur."
      );
    }
  }
  const corsOrigins = data.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean);
  return {
    NODE_ENV: data.NODE_ENV,
    API_HOST: data.API_HOST,
    API_PORT: data.API_PORT,
    CORS_ORIGINS: corsOrigins.length > 0 ? corsOrigins : ["http://localhost:5173"],
    DATABASE_URL: data.DATABASE_URL,
    REDIS_URL: data.REDIS_URL,
    USE_EMBEDDED_PG: data.USE_EMBEDDED_PG ?? false,
    JWT_SECRET: data.JWT_SECRET ?? ephemeralJwtSecret,
    INVITE_CODE_PEPPER: data.INVITE_CODE_PEPPER ?? ephemeralInvitePepper,
    PIN_PEPPER: data.PIN_PEPPER ?? ephemeralPinPepper,
    AI_PROVIDER: data.AI_PROVIDER,
    AI_API_KEY: data.AI_API_KEY,
    AI_MODEL: data.AI_MODEL,
    AI_REQUEST_TIMEOUT: data.AI_REQUEST_TIMEOUT,
    LOG_LEVEL: data.LOG_LEVEL ?? (data.NODE_ENV === "test" ? "silent" : "info")
  };
}

// src/db/client.ts
import pg from "pg";
function createPgPoolAdapter(connectionString, onPoolError) {
  const pool = new pg.Pool({
    connectionString,
    max: process.env.VERCEL ? 5 : 15,
    idleTimeoutMillis: 3e4,
    connectionTimeoutMillis: 5e3,
    statement_timeout: 15e3,
    query_timeout: 15e3
  });
  pool.on("error", (err) => {
    if (onPoolError) {
      onPoolError(err);
    } else {
      console.error("Unexpected idle PostgreSQL pool client error:", err.message);
    }
  });
  return {
    kind: "pg-pool",
    async query(sql, params) {
      const res = await pool.query(sql, params);
      return { rows: res.rows };
    },
    async execMultiStatement(sql) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    },
    async withTransaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const tx = {
          async query(sql, params) {
            const res = await client.query(sql, params);
            return { rows: res.rows };
          },
          async execMultiStatement(sql) {
            await client.query(sql);
          }
        };
        const result = await fn(tx);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    },
    async ping() {
      try {
        await pool.query("SELECT 1");
        return true;
      } catch {
        return false;
      }
    },
    async close() {
      await pool.end();
    }
  };
}

// src/index.ts
var env = loadEnv();
if (!env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL t\u0259yin edilm\u0259yib. Vercel Environment Variables b\xF6lm\u0259sind\u0259 \u0259lav\u0259 edin."
  );
}
var db = createPgPoolAdapter(env.DATABASE_URL);
var app = await buildApp({ env, db });
await app.ready();
var index_default = app;
export {
  index_default as default
};

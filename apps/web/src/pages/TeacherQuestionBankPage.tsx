import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AI_QUESTION_MAX_BATCH,
  DIFFICULTY_LABELS_AZ,
  QUESTION_STATUS_LABELS_AZ,
  QUESTION_TYPE_LABELS_AZ,
  QUESTION_TYPES,
  VALIDATION_STATUS_LABELS_AZ,
  type QuestionBankStatsDto,
  type QuestionDraftDto,
  type QuestionFilterMetadataDto,
  type QuestionType,
  type TeacherQuestionDto,
  type ValidationStatus,
} from '@eduquest/shared';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  Eye,
  Pencil,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  type BadgeVariant,
  useToast,
} from '../components/ui';
import { eduquestApi } from '../services/api-client';

type TabKey = 'bank' | 'drafts' | 'generate';

const VALIDATION_BADGE: Record<ValidationStatus, BadgeVariant> = {
  valid: 'emerald',
  invalid: 'amber',
  needs_manual_review: 'gold',
};

export function TeacherQuestionBankPage() {
  const { pushToast } = useToast();
  const [tab, setTab] = useState<TabKey>('bank');
  const [loading, setLoading] = useState(true);
  const [filtersMeta, setFiltersMeta] = useState<QuestionFilterMetadataDto | null>(null);
  const [stats, setStats] = useState<QuestionBankStatsDto | null>(null);
  const [questions, setQuestions] = useState<TeacherQuestionDto[]>([]);
  const [drafts, setDrafts] = useState<QuestionDraftDto[]>([]);

  // Filter state
  const [gradeFilter, setGradeFilter] = useState<string>('');
  const [subjectFilter, setSubjectFilter] = useState<string>('');
  const [topicFilter, setTopicFilter] = useState<string>('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // AI Generator form state
  const [genGrade, setGenGrade] = useState(6);
  const [genSubject, setGenSubject] = useState('mathematics');
  const [genTopicId, setGenTopicId] = useState('');
  const [genDifficulty, setGenDifficulty] = useState(2);
  const [genCount, setGenCount] = useState(5);
  const [genType, setGenType] = useState<QuestionType>('mcq');
  const [genLanguage, setGenLanguage] = useState<'az' | 'en' | 'ru'>('az');
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Modals state
  const [previewQuestion, setPreviewQuestion] = useState<TeacherQuestionDto | null>(null);
  const [studentPreviewMode, setStudentPreviewMode] = useState(true);
  const [editingDraft, setEditingDraft] = useState<QuestionDraftDto | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [editExplanation, setEditExplanation] = useState('');
  const [rejectingDraft, setRejectingDraft] = useState<QuestionDraftDto | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [meta, st, qs, dr] = await Promise.all([
        eduquestApi.getQuestionFilters(),
        eduquestApi.getQuestionBankStats(),
        eduquestApi.listTeacherQuestions({
          grade: gradeFilter || undefined,
          subject: subjectFilter || undefined,
          topicId: topicFilter || undefined,
          difficulty: difficultyFilter || undefined,
          search: searchQuery.trim() || undefined,
        }),
        eduquestApi.listTeacherDrafts(),
      ]);
      setFiltersMeta(meta);
      setStats(st);
      setQuestions(qs.items);
      setDrafts(dr);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Sual bankı yüklənmədi',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setLoading(false);
    }
  }, [difficultyFilter, gradeFilter, pushToast, searchQuery, subjectFilter, topicFilter]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const genTopics = useMemo(() => {
    if (!filtersMeta) return [];
    return filtersMeta.topics.filter(
      (t) => t.gradeLevel === genGrade && t.subjectSlug === genSubject
    );
  }, [filtersMeta, genGrade, genSubject]);

  useEffect(() => {
    if (genTopics.length > 0 && !genTopics.some((t) => t.topicId === genTopicId)) {
      setGenTopicId(genTopics[0]?.topicId ?? '');
    }
  }, [genTopicId, genTopics]);

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    setGenError(null);
    if (!genTopicId) {
      setGenError('Zəhmət olmasa mövzu seçin.');
      return;
    }
    setGenLoading(true);
    try {
      const created = await eduquestApi.generateQuestionDrafts({
        gradeLevel: genGrade,
        subjectSlug: genSubject,
        topicId: genTopicId,
        difficulty: genDifficulty,
        count: genCount,
        questionType: genType,
        language: genLanguage,
      });
      pushToast({
        tone: 'success',
        titleAz: `${created.length} qaralama yaradıldı`,
        descriptionAz: 'Sual təsdiqlənməzdən əvvəl rəy növbəsində yoxlanmalıdır.',
      });
      setTab('drafts');
      await loadAll();
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'AI provayderi əlçatan deyil.');
    } finally {
      setGenLoading(false);
    }
  }

  async function handleApproveDraft(draftId: string) {
    try {
      await eduquestApi.approveTeacherDraft(draftId, 'teacher_private');
      pushToast({ tone: 'success', titleAz: 'Sual təsdiqləndi və banka əlavə edildi' });
      await loadAll();
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Təsdiq alınmadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası.',
      });
    }
  }

  async function handleSaveDraftEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingDraft) return;
    try {
      await eduquestApi.updateTeacherDraft(editingDraft.draftId, {
        draftPayload: { promptAz: editPrompt, explanationAz: editExplanation },
      });
      setEditingDraft(null);
      pushToast({ tone: 'success', titleAz: 'Qaralama yeniləndi və yenidən yoxlandı' });
      await loadAll();
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Redaktə saxlanmadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası.',
      });
    }
  }

  async function handleRejectDraft(e: FormEvent) {
    e.preventDefault();
    if (!rejectingDraft) return;
    try {
      await eduquestApi.rejectTeacherDraft(rejectingDraft.draftId, rejectReason);
      setRejectingDraft(null);
      setRejectReason('');
      pushToast({ tone: 'info', titleAz: 'Qaralama rədd edildi' });
      await loadAll();
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Rədd əməliyyatı alınmadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası.',
      });
    }
  }

  async function handleArchiveQuestion(questionId: string) {
    try {
      await eduquestApi.archiveQuestion(questionId);
      pushToast({ tone: 'info', titleAz: 'Sual arxivləndi' });
      await loadAll();
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Arxivləmə alınmadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası.',
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14204A]">
            Sual Bankı və AI Sual Studiyası
          </h1>
          <p className="mt-1 text-sm text-[#455373]">
            Kurikulum yönümlü sualları idarə edin, AI ilə qaralama yaradın, yoxlayın və təsdiqləyin.
          </p>
        </div>
        <Button onClick={() => setTab('generate')}>
          <Sparkles className="h-4 w-4" />
          AI ilə sual yarat
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">
            Təsdiqlənmiş suallar
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#12805C]">
            {stats?.approvedCount ?? '—'}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">
            Qaralama sayı
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#14204A]">
            {stats?.draftCount ?? '—'}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">
            Yoxlama gözləyir
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#B26A00]">
            {stats?.pendingReviewCount ?? '—'}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">
            Rədd edilmiş
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#B42318]">
            {stats?.rejectedCount ?? '—'}
          </p>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#D8E0F0] pb-3">
        {(
          [
            { key: 'bank', label: 'Sual Bankı' },
            {
              key: 'drafts',
              label: `Rəy Növbəsi (${drafts.filter((d) => d.reviewStatus === 'pending_review').length})`,
            },
            { key: 'generate', label: 'AI ilə yarat' },
          ] as { key: TabKey; label: string }[]
        ).map((item) => (
          <Button
            key={item.key}
            variant={tab === item.key ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {loading && <LoadingSkeleton lines={4} />}

      {/* TAB 1: QUESTION BANK */}
      {!loading && tab === 'bank' && (
        <div className="space-y-4">
          <Card className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[#7382A0]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Sual mətnində axtar..."
                className="w-full rounded-xl border border-[#CBD5E8] bg-white py-2 pr-3 pl-9 text-sm text-[#14204A]"
              />
            </div>
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm text-[#14204A]"
            >
              <option value="">Bütün siniflər</option>
              {[5, 6, 7, 8, 9, 10, 11].map((g) => (
                <option key={g} value={g}>
                  {g}-ci sinif
                </option>
              ))}
            </select>
            <select
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setTopicFilter('');
              }}
              className="rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm text-[#14204A]"
            >
              <option value="">Bütün fənlər</option>
              {filtersMeta?.subjects.map((s) => (
                <option key={s.subjectSlug} value={s.subjectSlug}>
                  {s.nameAz}
                </option>
              ))}
            </select>
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm text-[#14204A]"
            >
              <option value="">Bütün mövzular</option>
              {filtersMeta?.topics
                .filter(
                  (t) =>
                    (!gradeFilter || t.gradeLevel === Number(gradeFilter)) &&
                    (!subjectFilter || t.subjectSlug === subjectFilter)
                )
                .map((t) => (
                  <option key={t.topicId} value={t.topicId}>
                    {t.titleAz}
                  </option>
                ))}
            </select>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm text-[#14204A]"
            >
              <option value="">Bütün çətinliklər</option>
              {[1, 2, 3, 4, 5].map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTY_LABELS_AZ[d]}
                </option>
              ))}
            </select>
          </Card>

          {questions.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              titleAz="Sual tapılmadı"
              descriptionAz="Seçilmiş filtrlərə uyğun təsdiqlənmiş sual yoxdur."
            />
          ) : (
            <div className="grid gap-4">
              {questions.map((q) => (
                <Card key={q.questionId} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="emerald">{QUESTION_STATUS_LABELS_AZ[q.status]}</Badge>
                      <Badge variant="indigo">{QUESTION_TYPE_LABELS_AZ[q.questionType]}</Badge>
                      <Badge variant="neutral">{q.gradeLevel}-ci sinif</Badge>
                      <Badge variant="gold">{DIFFICULTY_LABELS_AZ[q.difficulty]}</Badge>
                      <span className="text-xs font-medium text-[#5B6B8C]">v{q.version}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setStudentPreviewMode(true);
                          setPreviewQuestion(q);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                        Önizlə
                      </Button>
                      {q.visibilityScope !== 'global_verified' && q.status !== 'archived' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleArchiveQuestion(q.questionId)}
                        >
                          <Archive className="h-4 w-4" />
                          Arxivlə
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="text-base font-semibold text-[#14204A]">{q.promptAz}</p>
                  <p className="text-xs text-[#5B6B8C]">Mövzu: {q.topicTitleAz}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DRAFT REVIEW QUEUE */}
      {!loading && tab === 'drafts' && (
        <div className="space-y-4">
          {drafts.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-6 w-6" />}
              titleAz="Rəy növbəsi boşdur"
              descriptionAz="AI ilə yeni sual qaralamaları yaratdıqdan sonra burada görünəcək."
            />
          ) : (
            drafts.map((d) => (
              <Card key={d.draftId} className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={VALIDATION_BADGE[d.validationStatus]}>
                      {VALIDATION_STATUS_LABELS_AZ[d.validationStatus]}
                    </Badge>
                    <Badge variant="neutral">{d.gradeLevel}-ci sinif</Badge>
                    <Badge variant="indigo">{QUESTION_TYPE_LABELS_AZ[d.questionType]}</Badge>
                    <Badge variant="neutral">{d.reviewStatus}</Badge>
                  </div>
                  <span className="text-xs text-[#5B6B8C]">Provayder: {d.llmProvider}</span>
                </div>
                <p className="text-base font-semibold text-[#14204A]">{d.draftPayload.promptAz}</p>
                {d.draftPayload.options && d.draftPayload.options.length > 0 && (
                  <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
                    {d.draftPayload.options.map((opt) => (
                      <li
                        key={opt.id}
                        className={`rounded-lg border px-3 py-1.5 ${
                          opt.id === d.draftPayload.correctOptionId
                            ? 'border-[#12805C] bg-[#ECFDF3] font-semibold text-[#0F5132]'
                            : 'border-[#E2E8F4] bg-[#F8FAFE] text-[#33415C]'
                        }`}
                      >
                        {opt.id}) {opt.textAz}
                      </li>
                    ))}
                  </ul>
                )}
                {d.mathVerifierNotes && (
                  <p className="text-xs text-[#455373]">Yoxlama qeydi: {d.mathVerifierNotes}</p>
                )}
                {d.draftPayload.explanationAz && (
                  <p className="text-xs text-[#455373]">İzah: {d.draftPayload.explanationAz}</p>
                )}
                {d.reviewStatus === 'pending_review' && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button size="sm" onClick={() => void handleApproveDraft(d.draftId)}>
                      <CheckCircle2 className="h-4 w-4" />
                      Təsdiqlə
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setEditingDraft(d);
                        setEditPrompt(d.draftPayload.promptAz);
                        setEditExplanation(d.draftPayload.explanationAz ?? '');
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                      Redaktə et
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setRejectingDraft(d);
                        setRejectReason('');
                      }}
                    >
                      <XCircle className="h-4 w-4" />
                      Rədd et
                    </Button>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {/* TAB 3: AI QUESTION GENERATOR */}
      {!loading && tab === 'generate' && (
        <Card className="max-w-2xl p-6">
          <form onSubmit={(e) => void handleGenerate(e)} className="space-y-4">
            <h2 className="text-lg font-bold text-[#14204A]">AI ilə sual yarat</h2>
            <p className="text-sm text-[#455373]">
              Yaradılan suallar avtomatik təsdiqlənmir — deterministik yoxlamadan sonra rəy
              növbəsinə düşür.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm font-medium text-[#14204A]">
                Sinif
                <select
                  value={genGrade}
                  onChange={(e) => setGenGrade(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm"
                >
                  {[5, 6, 7, 8, 9, 10, 11].map((g) => (
                    <option key={g} value={g}>
                      {g}-ci sinif
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-sm font-medium text-[#14204A]">
                Fənn
                <select
                  value={genSubject}
                  onChange={(e) => setGenSubject(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm"
                >
                  {filtersMeta?.subjects.map((s) => (
                    <option key={s.subjectSlug} value={s.subjectSlug}>
                      {s.nameAz}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-sm font-medium text-[#14204A] sm:col-span-2">
                Mövzu
                <select
                  value={genTopicId}
                  onChange={(e) => setGenTopicId(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm"
                >
                  {genTopics.length === 0 ? (
                    <option value="">Bu sinif/fənn üçün mövzu yoxdur</option>
                  ) : (
                    genTopics.map((t) => (
                      <option key={t.topicId} value={t.topicId}>
                        {t.titleAz}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label className="space-y-1 text-sm font-medium text-[#14204A]">
                Çətinlik
                <select
                  value={genDifficulty}
                  onChange={(e) => setGenDifficulty(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm"
                >
                  {[1, 2, 3, 4, 5].map((d) => (
                    <option key={d} value={d}>
                      {DIFFICULTY_LABELS_AZ[d]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-sm font-medium text-[#14204A]">
                Sual növü
                <select
                  value={genType}
                  onChange={(e) => setGenType(e.target.value as QuestionType)}
                  className="w-full rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm"
                >
                  {QUESTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {QUESTION_TYPE_LABELS_AZ[t]}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                label="Sual sayı"
                type="number"
                min={1}
                max={AI_QUESTION_MAX_BATCH}
                value={String(genCount)}
                onChange={(e) => setGenCount(Number(e.target.value))}
              />
              <label className="space-y-1 text-sm font-medium text-[#14204A]">
                Dil
                <select
                  value={genLanguage}
                  onChange={(e) => setGenLanguage(e.target.value as 'az' | 'en' | 'ru')}
                  className="w-full rounded-xl border border-[#CBD5E8] bg-white px-3 py-2 text-sm"
                >
                  <option value="az">Azərbaycan dili</option>
                  <option value="en">İngilis dili</option>
                  <option value="ru">Rus dili</option>
                </select>
              </label>
            </div>
            {genError && (
              <div className="rounded-xl border border-[#F2B8B5] bg-[#FEF3F2] p-3 text-sm text-[#B42318]">
                {genError}
              </div>
            )}
            <Button type="submit" disabled={genLoading || !genTopicId}>
              <Sparkles className="h-4 w-4" />
              {genLoading ? 'Yaradılır...' : 'AI ilə sual yarat'}
            </Button>
          </form>
        </Card>
      )}

      {/* PREVIEW MODAL (Student vs Teacher view) */}
      <Modal
        isOpen={Boolean(previewQuestion)}
        onClose={() => setPreviewQuestion(null)}
        title={studentPreviewMode ? 'Şagird görünüşü (önizləmə)' : 'Müəllim rəy görünüşü'}
      >
        {previewQuestion && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={studentPreviewMode ? 'primary' : 'ghost'}
                onClick={() => setStudentPreviewMode(true)}
              >
                Şagird görünüşü
              </Button>
              <Button
                size="sm"
                variant={!studentPreviewMode ? 'primary' : 'ghost'}
                onClick={() => setStudentPreviewMode(false)}
              >
                Müəllim görünüşü (cavabla)
              </Button>
            </div>
            <p className="text-base font-semibold text-[#14204A]">{previewQuestion.promptAz}</p>
            {previewQuestion.options && (
              <ul className="space-y-2">
                {previewQuestion.options.map((opt) => {
                  const isCorrect =
                    !studentPreviewMode &&
                    String(previewQuestion.answerKeyPayload.correctOptionId ?? '') === opt.id;
                  return (
                    <li
                      key={opt.id}
                      className={`rounded-xl border px-3 py-2 text-sm ${
                        isCorrect
                          ? 'border-[#12805C] bg-[#ECFDF3] font-semibold text-[#0F5132]'
                          : 'border-[#DCE4F4] bg-white text-[#14204A]'
                      }`}
                    >
                      {opt.id}) {opt.textAz}
                    </li>
                  );
                })}
              </ul>
            )}
            {!studentPreviewMode && (
              <div className="rounded-xl border border-[#DCE4F4] bg-[#F5F7FC] p-3 text-sm text-[#33415C]">
                <p className="font-semibold text-[#14204A]">Cavab açarı:</p>
                <pre className="mt-1 overflow-x-auto text-xs">
                  {JSON.stringify(previewQuestion.answerKeyPayload, null, 2)}
                </pre>
                {previewQuestion.explanationAz && (
                  <p className="mt-2">İzah: {previewQuestion.explanationAz}</p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* EDIT DRAFT MODAL */}
      <Modal
        isOpen={Boolean(editingDraft)}
        onClose={() => setEditingDraft(null)}
        title="Qaralamanı redaktə et"
      >
        <form onSubmit={(e) => void handleSaveDraftEdit(e)} className="space-y-4">
          <Input
            label="Sual mətni"
            value={editPrompt}
            onChange={(e) => setEditPrompt(e.target.value)}
            required
          />
          <Input
            label="İzah"
            value={editExplanation}
            onChange={(e) => setEditExplanation(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" type="button" onClick={() => setEditingDraft(null)}>
              Ləğv et
            </Button>
            <Button type="submit">Yadda saxla</Button>
          </div>
        </form>
      </Modal>

      {/* REJECT DRAFT MODAL */}
      <Modal
        isOpen={Boolean(rejectingDraft)}
        onClose={() => setRejectingDraft(null)}
        title="Qaralamanı rədd et"
      >
        <form onSubmit={(e) => void handleRejectDraft(e)} className="space-y-4">
          <Input
            label="Rədd etmə səbəbi"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Məs: Mövzuya uyğun deyil"
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" type="button" onClick={() => setRejectingDraft(null)}>
              Ləğv et
            </Button>
            <Button type="submit">Rədd et</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

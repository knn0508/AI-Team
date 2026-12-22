import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  GAME_CATALOG,
  type GameAnswerFeedbackDto,
  type GameResultDto,
  type GameSessionDto,
} from '@eduquest/shared';
import {
  ArrowLeft,
  ArrowRight,
  Castle,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Input,
  LoadingSkeleton,
  Modal,
  ProgressBar,
  useToast,
} from '../components/ui';
import { eduquestApi } from '../services/api-client';

export function StudentGamePlayPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const [session, setSession] = useState<GameSessionDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<GameAnswerFeedbackDto | null>(null);
  const [finalResult, setFinalResult] = useState<GameResultDto | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [timeLeftSec, setTimeLeftSec] = useState(30);
  const questionStartRef = useRef<number>(Date.now());

  const loadSession = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    try {
      const data = await eduquestApi.getGameSession(sessionId);
      setSession(data);
      if (data.status === 'completed') {
        const results = await eduquestApi.listStudentGameResults();
        const found = results.find((r) => r.sessionId === data.sessionId);
        if (found) setFinalResult(found);
      }
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Oyun sessiyası yüklənmədi',
        descriptionAz: err instanceof Error ? err.message : 'Xəta baş verdi.',
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast, sessionId]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const currentQuestion = useMemo(() => {
    if (!session) return null;
    return session.questions.find((q) => !q.answered) ?? null;
  }, [session]);

  const catalogMeta = useMemo(() => {
    if (!session) return null;
    return GAME_CATALOG.find((g) => g.gameType === session.gameType) ?? null;
  }, [session]);

  // Reset countdown timer whenever currentQuestion changes
  useEffect(() => {
    if (!currentQuestion || feedback || finalResult) return;
    questionStartRef.current = Date.now();
    setTimeLeftSec(currentQuestion.timeLimitSec);
    setInputValue('');

    const interval = window.setInterval(() => {
      setTimeLeftSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [currentQuestion, feedback, finalResult]);

  const submitAnswer = async (payload: {
    submittedOptionId?: string;
    submittedNumeric?: number;
    submittedText?: string;
    submittedBoolean?: boolean;
  }) => {
    if (!session || !currentQuestion || submitting || feedback) return;
    setSubmitting(true);
    const elapsedMs = Math.max(0, Date.now() - questionStartRef.current);

    try {
      const res = await eduquestApi.submitGameAnswer(session.sessionId, {
        questionId: currentQuestion.questionId,
        elapsedMs,
        ...payload,
      });
      setFeedback(res);
      setSession((prev) =>
        prev
          ? {
              ...prev,
              gameState: res.gameState,
              status: res.sessionCompleted ? 'completed' : prev.status,
              questions: prev.questions.map((q) =>
                q.questionId === currentQuestion.questionId
                  ? {
                      ...q,
                      answered: true,
                      isCorrect: res.isCorrect,
                      scoreAwarded: res.scoreAwarded,
                    }
                  : q
              ),
            }
          : prev
      );
      if (res.sessionCompleted && res.result) {
        setFinalResult(res.result);
      }
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Cavab göndərilmədi',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTextOrNumericSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!currentQuestion) return;
    if (currentQuestion.questionType === 'numeric') {
      const num = Number(inputValue.replace(',', '.'));
      if (!Number.isFinite(num)) {
        pushToast({ tone: 'info', titleAz: 'Düzgün rəqəm daxil edin' });
        return;
      }
      void submitAnswer({ submittedNumeric: num });
    } else {
      if (!inputValue.trim()) return;
      void submitAnswer({ submittedText: inputValue.trim() });
    }
  };

  const handlePlayAgain = async () => {
    if (!session) return;
    try {
      const next = await eduquestApi.startGameSession(session.gameType);
      setFeedback(null);
      setFinalResult(null);
      navigate(`/student/games/play/${next.sessionId}`, { replace: true });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Yeni oyun başlamadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası.',
      });
    }
  };

  const handleAbandon = async () => {
    if (!session) return;
    try {
      await eduquestApi.abandonGameSession(session.sessionId);
      navigate('/student/games');
    } catch {
      navigate('/student/games');
    }
  };

  if (loading) return <LoadingSkeleton lines={5} />;

  if (!session) {
    return (
      <Card className="p-8 text-center">
        <p className="text-base font-bold text-[#14204A]">Oyun sessiyası tapılmadı</p>
        <Link to="/student/games" className="mt-4 inline-block">
          <Button>Oyunlara qayıt</Button>
        </Link>
      </Card>
    );
  }

  // RESULTS SCREEN
  if (finalResult && !feedback) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card tone="navy" className="p-8 text-center">
          <div className="mx-auto mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFE15A] text-[#14204A]">
            <Trophy className="h-8 w-8" />
          </div>
          <Badge variant="gold" mono>
            {finalResult.outcome === 'victory'
              ? 'QƏLƏBƏ!'
              : finalResult.outcome === 'defeat'
                ? 'YENİDƏN CƏHD ET!'
                : 'TAMAMLANDI'}
          </Badge>
          <h1 className="mt-3 text-3xl font-bold text-white">
            {catalogMeta?.titleAz ?? 'Oyun'} bitdi!
          </h1>
          <p className="mt-2 text-sm text-[#D5DBEE]">
            Nəticələrin server tərəfindən təsdiqləndi və profilinə əlavə edildi.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-[#1F3168] p-3">
              <p className="text-[11px] text-[#C5D0EE]">Xal</p>
              <p className="font-mono-tabular text-xl font-bold text-[#FFE15A]">
                {finalResult.finalScore}
              </p>
            </div>
            <div className="rounded-xl bg-[#1F3168] p-3">
              <p className="text-[11px] text-[#C5D0EE]">Dəqiqlik</p>
              <p className="font-mono-tabular text-xl font-bold text-white">
                {Math.round(finalResult.accuracyPercent)}%
              </p>
            </div>
            <div className="rounded-xl bg-[#1F3168] p-3">
              <p className="text-[11px] text-[#C5D0EE]">XP</p>
              <p className="font-mono-tabular text-xl font-bold text-[#34D399]">
                +{finalResult.xpEarned}
              </p>
            </div>
            <div className="rounded-xl bg-[#1F3168] p-3">
              <p className="text-[11px] text-[#C5D0EE]">Sikkə</p>
              <p className="font-mono-tabular text-xl font-bold text-[#FFE15A]">
                +{finalResult.coinsEarned}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs text-[#C5D0EE]">
            Düzgün cavablar: {finalResult.correctAnswers}/{finalResult.totalQuestions} · Ən uzun
            seriya: {finalResult.maxStreak} · Ümumi vaxt:{' '}
            {Math.round(finalResult.totalTimeMs / 1000)} san
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="gold" onClick={() => void handlePlayAgain()}>
              <RotateCcw className="h-4 w-4" />
              Yenidən oyna
            </Button>
            <Link to="/student/home">
              <Button variant="secondary">Dashboard-a qayıt</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const totalQ = session.questions.length;
  const gs = session.gameState;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Shared Game Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => setExitOpen(true)}>
          <ArrowLeft className="h-4 w-4" />
          Çıx
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="indigo">{catalogMeta?.titleAz}</Badge>
          <Badge variant="gold" mono>
            Xal: {gs.currentScore}
          </Badge>
          <Badge variant="emerald" mono>
            <Flame className="mr-1 inline h-3.5 w-3.5" />
            Seriya: {gs.currentStreak}
          </Badge>
          {currentQuestion && !feedback && (
            <Badge variant={timeLeftSec <= 5 ? 'amber' : 'neutral'} mono>
              <Clock className="mr-1 inline h-3.5 w-3.5" />
              {timeLeftSec}s
            </Badge>
          )}
        </div>
      </div>

      {/* GAME-SPECIFIC VISUAL STAGE */}
      {session.gameType === 'speed_race' && (
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#455373]">
            <span>Start</span>
            <span>Mövqe: {gs.playerPosition ?? 0}%</span>
            <span>Finiş</span>
          </div>
          <div className="relative h-8 overflow-hidden rounded-full border border-[#CBD5E8] bg-[#EEF2FA]">
            <div
              className="h-full rounded-full bg-[#2845BA] transition-all duration-500 ease-out"
              style={{ width: `${Math.max(4, gs.playerPosition ?? 0)}%` }}
            />
            <div
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFE15A] px-2 py-0.5 text-[10px] font-bold text-[#14204A] shadow transition-all duration-500"
              style={{ left: `${Math.min(94, Math.max(6, gs.playerPosition ?? 0))}%` }}
            >
              SƏN
            </div>
          </div>
        </Card>
      )}

      {session.gameType === 'boss_battle' && (
        <Card tone="navy" className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7C3AED] text-white">
                <Skull className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#FFE15A]">
                  Boss Döyüşü
                </p>
                <h2 className="text-lg font-bold text-white">
                  {gs.bossNameAz ?? 'Kəsrlər Qoruyucusu'}
                </h2>
              </div>
            </div>
            <div className="text-right font-mono-tabular text-sm font-bold text-white">
              <Heart className="mr-1 inline h-4 w-4 text-[#F87171]" />
              {gs.bossHp ?? 100} / {gs.bossMaxHp ?? 100} HP
            </div>
          </div>
          <div className="mt-3">
            <ProgressBar
              value={gs.bossHp ?? 100}
              max={gs.bossMaxHp ?? 100}
              tone="coral"
              label="Boss sağlamlığı"
            />
          </div>
        </Card>
      )}

      {session.gameType === 'tower_defense' && (
        <Card className="bg-[#0F1B3D] p-5 text-white">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Castle className="h-5 w-5 text-[#FFE15A]" />
              <span className="font-bold">
                Dalğa {Math.min(gs.currentWave ?? 1, totalQ)} / {totalQ}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono-tabular">
              <span className="text-[#34D399]">
                <Shield className="mr-1 inline h-4 w-4" />
                Qüllə: {gs.towersBuilt ?? 0} (Səv. {gs.towerLevel ?? 1})
              </span>
              <span className="text-[#F87171]">
                <Heart className="mr-1 inline h-4 w-4" />
                Qala: {gs.castleHp ?? 100}%
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-1.5 rounded-xl bg-[#162652] p-3">
            {Array.from({ length: totalQ }).map((_, idx) => {
              const wr = gs.waveResults?.find((w) => w.wave === idx + 1);
              return (
                <div
                  key={idx}
                  className={`flex h-9 flex-1 items-center justify-center rounded-lg border text-xs font-bold transition-all ${
                    wr?.defended
                      ? 'border-[#34D399] bg-[#12805C] text-white'
                      : wr && !wr.defended
                        ? 'border-[#F87171] bg-[#7F1D1D] text-white'
                        : idx + 1 === (gs.currentWave ?? 1)
                          ? 'border-[#FFE15A] bg-[#2845BA] text-[#FFE15A]'
                          : 'border-[#2B4082] bg-[#1B2B5C] text-[#9FB0D8]'
                  }`}
                >
                  {wr?.defended ? '🛡' : idx + 1}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {session.gameType === 'mistake_bank' && (
        <Card className="border-[#F2D194] bg-[#FFFBEB] p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
            <Sparkles className="h-4 w-4" />
            Bu mövzuda bir az daha məşq edə bilərik — səhvlər öyrənməyin bir hissəsidir!
          </div>
        </Card>
      )}

      {/* QUESTION CARD */}
      {currentQuestion && !feedback && (
        <Card className="space-y-5 p-6">
          <div className="flex items-center justify-between text-xs text-[#5B6B8C]">
            <span>
              Sual {gs.answeredCount + 1} / {totalQ}
            </span>
            <span>{currentQuestion.topicTitleAz}</span>
          </div>
          <h2 className="text-xl font-bold leading-snug text-[#14204A]">
            {currentQuestion.promptAz}
          </h2>

          {(currentQuestion.questionType === 'mcq' ||
            currentQuestion.questionType === 'true_false') &&
            currentQuestion.options && (
              <div className="grid gap-3 sm:grid-cols-2">
                {currentQuestion.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      void submitAnswer({
                        submittedOptionId: opt.id,
                        submittedBoolean:
                          currentQuestion.questionType === 'true_false'
                            ? opt.id === 'true'
                            : undefined,
                      })
                    }
                    className="eq-pressable flex items-center gap-3 rounded-xl border border-[#CBD5E8] bg-white p-4 text-left text-sm font-semibold text-[#14204A] transition hover:border-[#2845BA] hover:bg-[#F3F6FD] disabled:opacity-60"
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FA] font-mono-tabular text-xs font-bold text-[#2845BA]">
                      {opt.id === 'true' ? 'D' : opt.id === 'false' ? 'Y' : opt.id}
                    </span>
                    <span>{opt.textAz}</span>
                  </button>
                ))}
              </div>
            )}

          {(currentQuestion.questionType === 'numeric' ||
            currentQuestion.questionType === 'short_answer') && (
            <form onSubmit={handleTextOrNumericSubmit} className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <Input
                  label={
                    currentQuestion.questionType === 'numeric' ? 'Cavabı ədədlə yaz' : 'Cavabı yaz'
                  }
                  placeholder={
                    currentQuestion.questionType === 'numeric' ? 'Məs: 5 və ya 6.15' : 'Cavab...'
                  }
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={submitting} className="sm:self-end">
                Təsdiqlə
              </Button>
            </form>
          )}
        </Card>
      )}

      {/* FEEDBACK CARD */}
      {feedback && (
        <Card
          className={`space-y-4 p-6 ${
            feedback.isCorrect ? 'border-[#34D399] bg-[#ECFDF3]' : 'border-[#F8B4B4] bg-[#FEF3F2]'
          }`}
        >
          <div className="flex items-start gap-3">
            {feedback.isCorrect ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#12805C]" />
            ) : (
              <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#B42318]" />
            )}
            <div className="space-y-1">
              <h3
                className={`text-lg font-bold ${
                  feedback.isCorrect ? 'text-[#0F5132]' : 'text-[#912018]'
                }`}
              >
                {feedback.feedbackMessageAz}
              </h3>
              {feedback.isCorrect && (
                <p className="text-xs font-semibold text-[#12805C]">
                  +{feedback.scoreAwarded} xal
                  {feedback.speedBonus > 0 ? ` (sürət bonusu: +${feedback.speedBonus})` : ''}
                </p>
              )}
              {feedback.explanationAz && (
                <p className="pt-1 text-sm text-[#33415C]">
                  <strong>İzah:</strong> {feedback.explanationAz}
                </p>
              )}
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={() => setFeedback(null)}
            >
              {feedback.sessionCompleted ? 'Nəticələrə bax' : 'Növbəti sual'}
            </Button>
          </div>
        </Card>
      )}

      <Modal
        isOpen={exitOpen}
        onClose={() => setExitOpen(false)}
        title="Oyundan çıxmaq istəyirsən?"
        description="Çıxsan bu sessiya tərk edilmiş sayılacaq və tamamlama mükafatı verilməyəcək."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setExitOpen(false)}>
            Davam et
          </Button>
          <Button variant="primary" onClick={() => void handleAbandon()}>
            Bəli, çıx
          </Button>
        </div>
      </Modal>
    </div>
  );
}

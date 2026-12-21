import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ROOM_GAME_MODE_LABELS_AZ,
  ROOM_GAME_MODES,
  ROOM_STATUS_LABELS_AZ,
  type CurriculumTopicDto,
  type RoomGameMode,
  type RoomStatus,
  type TeacherClassSummary,
  type TeacherRoomDetailDto,
  type TeacherRoomSummaryDto,
} from '@eduquest/shared';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Pause,
  Play,
  Plus,
  Radio,
  Square,
  Trophy,
  Users,
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  type BadgeVariant,
  type MascotPreset,
  useToast,
} from '../components/ui';
import { eduquestApi } from '../services/api-client';

const ROOM_STATUS_BADGE: Record<RoomStatus, BadgeVariant> = {
  WAITING: 'gold',
  STARTING: 'indigo',
  ACTIVE: 'emerald',
  PAUSED: 'amber',
  FINISHED: 'neutral',
};

function safePreset(key: string): MascotPreset {
  if (key === 'simsek_cyan' || key === 'ulduz_violet' || key === 'qala_emerald') return key;
  return 'qartal_gold';
}

export function TeacherRoomsPage() {
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState<TeacherRoomSummaryDto[]>([]);
  const [classes, setClasses] = useState<TeacherClassSummary[]>([]);
  const [topics, setTopics] = useState<CurriculumTopicDto[]>([]);
  const [loading, setLoading] = useState(true);

  // Room Creation Wizard State
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState('');
  const [classId, setClassId] = useState('');
  const [gradeLevel, setGradeLevel] = useState(6);
  const [gameMode, setGameMode] = useState<RoomGameMode>('tower_defense');
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState(10);
  const [durationMin, setDurationMin] = useState(10);
  const [isCreating, setIsCreating] = useState(false);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const [roomRes, classRes, topicRes] = await Promise.all([
        eduquestApi.listTeacherRooms(),
        eduquestApi.listTeacherClasses(),
        eduquestApi.listCurriculumTopics(),
      ]);
      setRooms(roomRes);
      setClasses(classRes);
      setTopics(topicRes);
      if (classRes[0] && !classId) {
        setClassId(classRes[0].classId);
        setGradeLevel(classRes[0].gradeLevel);
      }
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Otaqlar yüklənmədi',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setLoading(false);
    }
  }, [classId, pushToast]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const gradeTopics = topics.filter((t) => t.gradeLevel === gradeLevel);

  const toggleTopic = (id: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openWizard = () => {
    setStep(1);
    setTitle('');
    setSelectedTopicIds([]);
    if (classes[0]) {
      setClassId(classes[0].classId);
      setGradeLevel(classes[0].gradeLevel);
    }
    setWizardOpen(true);
  };

  const handleCreateRoom = async () => {
    if (!classId || selectedTopicIds.length === 0) {
      pushToast({
        tone: 'error',
        titleAz: 'Məlumatlar tamamlanmayıb',
        descriptionAz: 'Sinif və ən azı 1 mövzu seçin.',
      });
      return;
    }

    setIsCreating(true);
    try {
      const created = await eduquestApi.createTeacherRoom({
        title: title.trim() || `${gradeLevel}-ci sinif ${ROOM_GAME_MODE_LABELS_AZ[gameMode]}`,
        classId,
        gameMode,
        gradeLevel,
        topicIds: selectedTopicIds,
        questionCount,
        durationSec: durationMin * 60,
      });
      setWizardOpen(false);
      pushToast({
        tone: 'success',
        titleAz: 'Oyun otağı yaradıldı!',
        descriptionAz: `6 rəqəmli otaq PİN kodu: ${created.roomPin ?? ''}`,
      });
      navigate(`/teacher/rooms/${created.sessionId}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Otaq yaradılmadı',
        descriptionAz: err instanceof Error ? err.message : 'Xəta baş verdi.',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Oyun Otaqları</h1>
          <p className="mt-1 text-sm text-[#526080]">
            6 rəqəmli unikal PİN kodu ilə oyun otağı yaradın və sessiya axınını idarə edin.
          </p>
        </div>

        <Button
          variant="gold"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openWizard}
          disabled={classes.length === 0}
        >
          Yeni otaq yarat
        </Button>
      </div>

      {classes.length === 0 && !loading && (
        <Card tone="subtle">
          <p className="text-sm text-[#526080]">
            Oyun otağı yaratmaq üçün əvvəlcə{' '}
            <Link to="/teacher/classes" className="font-bold text-[#2845BA] underline">
              ən azı bir sinif yaradın
            </Link>
            .
          </p>
        </Card>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <LoadingSkeleton lines={4} />
          <LoadingSkeleton lines={4} />
        </div>
      ) : rooms.length === 0 ? (
        <EmptyState
          icon={<Radio className="h-6 w-6" />}
          titleAz="Hələ heç bir oyun otağı yaradılmayıb"
          descriptionAz="Otaq yaratma sehrbazı ilə oyun rejimi, mövzu, sual sayı və müddət seçərək 6 rəqəmli PİN yaradın."
          action={
            classes.length > 0 ? (
              <Button variant="gold" onClick={openWizard}>
                İlk oyun otağını yarat
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {rooms.map((room) => (
            <Card
              key={room.sessionId}
              interactive
              header={
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#14204A]">{room.title}</h2>
                    <p className="text-xs text-[#526080]">
                      {room.className ?? 'Sinif'} · {ROOM_GAME_MODE_LABELS_AZ[room.gameMode]}
                    </p>
                  </div>
                  <Badge variant={ROOM_STATUS_BADGE[room.status]}>
                    {ROOM_STATUS_LABELS_AZ[room.status]}
                  </Badge>
                </div>
              }
              footer={
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#6A7899]">
                    {room.config.questionCount} sual · {Math.round(room.config.durationSec / 60)}{' '}
                    dəq
                  </span>
                  <Link to={`/teacher/rooms/${room.sessionId}`}>
                    <Button
                      variant="primary"
                      size="sm"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      {room.status === 'FINISHED' ? 'Nəticələrə bax' : 'Otağı idarə et'}
                    </Button>
                  </Link>
                </div>
              }
            >
              <div className="flex items-center justify-between rounded-xl bg-[#14204A] px-4 py-3 text-white">
                <div>
                  <p className="text-[11px] text-[#C5D0EE]">Otaq PİN Kodu</p>
                  <p className="font-mono-tabular text-2xl font-bold tracking-widest text-[#FFE15A]">
                    {room.roomPin ?? 'BITIB'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-[#C5D0EE]">İştirakçı</p>
                  <p className="font-mono-tabular text-lg font-bold">{room.participantsCount}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* 3-Step Room Creation Wizard Modal */}
      <Modal
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        title={`Oyun otağı yarat — Addım ${step}/3`}
        description="Sinif, oyun rejimi, mövzular, sual sayı və müddəti seçin."
      >
        <div className="flex flex-col gap-5">
          {step === 1 && (
            <>
              <Input
                label="Otağın adı"
                placeholder="Məsələn: 6A — Adi kəsrlər təkrarı"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <div className="flex flex-col gap-1.5">
                <label htmlFor="wizard-class" className="text-sm font-semibold text-[#14204A]">
                  Sinif seçin
                </label>
                <select
                  id="wizard-class"
                  value={classId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setClassId(nextId);
                    const found = classes.find((c) => c.classId === nextId);
                    if (found) {
                      setGradeLevel(found.gradeLevel);
                      setSelectedTopicIds([]);
                    }
                  }}
                  className="min-h-[46px] rounded-xl border border-[#DCE2F2] bg-white px-3.5 py-2 text-base text-[#14204A]"
                >
                  {classes.map((cls) => (
                    <option key={cls.classId} value={cls.classId}>
                      {cls.name} ({cls.gradeLevel}-ci sinif)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="wizard-grade" className="text-sm font-semibold text-[#14204A]">
                  Mövzu sinfi (5–11)
                </label>
                <select
                  id="wizard-grade"
                  value={gradeLevel}
                  onChange={(e) => {
                    setGradeLevel(Number(e.target.value));
                    setSelectedTopicIds([]);
                  }}
                  className="min-h-[46px] rounded-xl border border-[#DCE2F2] bg-white px-3.5 py-2 text-base text-[#14204A]"
                >
                  {[5, 6, 7, 8, 9, 10, 11].map((g) => (
                    <option key={g} value={g}>
                      {g}-ci sinif
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <p className="mb-2 text-sm font-semibold text-[#14204A]">Oyun rejimini seçin</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {ROOM_GAME_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setGameMode(mode)}
                      className={[
                        'min-h-[44px] rounded-xl border px-3 py-2 text-sm font-semibold',
                        gameMode === mode
                          ? 'border-[#2845BA] bg-[#E7ECFF] text-[#1F3799]'
                          : 'border-[#DCE2F2] bg-white text-[#455373]',
                      ].join(' ')}
                    >
                      {ROOM_GAME_MODE_LABELS_AZ[mode]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-[#14204A]">
                  Riyaziyyat mövzuları ({gradeLevel}-ci sinif)
                </p>
                <div className="flex max-h-52 flex-col gap-2 overflow-y-auto pr-1">
                  {gradeTopics.map((topic) => {
                    const checked = selectedTopicIds.includes(topic.topicId);
                    return (
                      <button
                        key={topic.topicId}
                        type="button"
                        onClick={() => toggleTopic(topic.topicId)}
                        className={[
                          'flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm',
                          checked
                            ? 'border-[#15803D] bg-[#F0FDF4] font-semibold text-[#14204A]'
                            : 'border-[#DCE2F2] bg-white text-[#455373]',
                        ].join(' ')}
                      >
                        <span>{topic.titleAz}</span>
                        {checked && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Sual sayı (5–30)"
                  type="number"
                  min={5}
                  max={30}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                />
                <Input
                  label="Müddət (dəqiqə, 1–60)"
                  type="number"
                  min={1}
                  max={60}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                />
              </div>

              <div className="rounded-xl bg-[#EEF2FA] p-4 text-sm text-[#314168]">
                <p className="font-bold text-[#14204A]">Yekun konfiqurasiya:</p>
                <p className="mt-1">
                  Rejim: <strong>{ROOM_GAME_MODE_LABELS_AZ[gameMode]}</strong> ·{' '}
                  {selectedTopicIds.length} mövzu · {questionCount} sual · {durationMin} dəqiqə
                </p>
              </div>
            </>
          )}

          <div className="flex items-center justify-between border-t border-[#EAEEF8] pt-4">
            <Button
              variant="secondary"
              onClick={() => (step === 1 ? setWizardOpen(false) : setStep((s) => (s - 1) as 1 | 2))}
            >
              {step === 1 ? 'Ləğv et' : 'Geri'}
            </Button>

            {step < 3 ? (
              <Button
                variant="primary"
                onClick={() => {
                  if (step === 2 && selectedTopicIds.length === 0) {
                    pushToast({ tone: 'error', titleAz: 'Ən azı 1 mövzu seçin.' });
                    return;
                  }
                  setStep((s) => (s + 1) as 2 | 3);
                }}
              >
                Növbəti addım
              </Button>
            ) : (
              <Button variant="gold" isLoading={isCreating} onClick={() => void handleCreateRoom()}>
                6 rəqəmli PİN yarat
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function TeacherRoomDetailPage() {
  const { roomId = '' } = useParams<{ roomId: string }>();
  const { pushToast } = useToast();
  const [room, setRoom] = useState<TeacherRoomDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadRoom = useCallback(async () => {
    if (!roomId) return;
    setLoading(true);
    try {
      const data = await eduquestApi.getTeacherRoomDetail(roomId);
      setRoom(data);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Otaq tapılmadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setLoading(false);
    }
  }, [roomId, pushToast]);

  useEffect(() => {
    void loadRoom();
  }, [loadRoom]);

  const handleTransition = async (nextStatus: RoomStatus) => {
    if (!room) return;
    setBusy(true);
    try {
      const updated = await eduquestApi.transitionTeacherRoomStatus(room.sessionId, nextStatus);
      setRoom(updated);
      pushToast({
        tone: 'success',
        titleAz: `Otaq vəziyyəti yeniləndi: ${ROOM_STATUS_LABELS_AZ[nextStatus]}`,
        descriptionAz:
          nextStatus === 'FINISHED' ? '6 rəqəmli otaq PİN kodu avtomatik bitirildi.' : undefined,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Keçid icra olunmadı',
        descriptionAz: err instanceof Error ? err.message : 'Xəta baş verdi.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      pushToast({ tone: 'success', titleAz: 'PİN kod kopyalandı' });
    } catch {
      pushToast({ tone: 'info', titleAz: `PİN: ${pin}` });
    }
  };

  if (loading) {
    return <LoadingSkeleton lines={5} />;
  }

  if (!room) {
    return (
      <EmptyState
        icon={<Radio className="h-6 w-6" />}
        titleAz="Oyun otağı tapılmadı"
        descriptionAz="Otaq mövcud deyil və ya giriş icazəniz yoxdur."
        action={
          <Link to="/teacher/rooms">
            <Button variant="primary">Otaqlara qayıt</Button>
          </Link>
        }
      />
    );
  }

  const isFinished = room.status === 'FINISHED';

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/teacher/rooms"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2845BA] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Oyun otaqlarına qayıt</span>
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#14204A]">{room.title}</h1>
            <Badge variant={ROOM_STATUS_BADGE[room.status]}>
              {ROOM_STATUS_LABELS_AZ[room.status]}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[#526080]">
            {room.className ?? 'Sinif'} · {ROOM_GAME_MODE_LABELS_AZ[room.gameMode]} ·{' '}
            {room.config.questionCount} sual · {Math.round(room.config.durationSec / 60)} dəqiqə
          </p>
        </div>

        {/* Lifecycle Action Controls */}
        <div className="flex flex-wrap gap-2">
          {room.status === 'WAITING' && (
            <Button
              variant="gold"
              isLoading={busy}
              leftIcon={<Play className="h-4 w-4" />}
              onClick={() => void handleTransition('STARTING')}
            >
              Başlama rejimini aç
            </Button>
          )}
          {(room.status === 'STARTING' || room.status === 'PAUSED') && (
            <Button
              variant="primary"
              isLoading={busy}
              leftIcon={<Play className="h-4 w-4" />}
              onClick={() => void handleTransition('ACTIVE')}
            >
              {room.status === 'PAUSED' ? 'Davam et' : 'Oyunu başlat'}
            </Button>
          )}
          {room.status === 'ACTIVE' && (
            <Button
              variant="secondary"
              isLoading={busy}
              leftIcon={<Pause className="h-4 w-4" />}
              onClick={() => void handleTransition('PAUSED')}
            >
              Fasilə ver
            </Button>
          )}
          {!isFinished && (
            <Button
              variant="danger"
              isLoading={busy}
              leftIcon={<Square className="h-4 w-4" />}
              onClick={() => void handleTransition('FINISHED')}
            >
              Otağı bitir
            </Button>
          )}
        </div>
      </div>

      {/* Waiting / Active PIN Screen OR Finished Banner */}
      {!isFinished ? (
        <Card tone="navy" className="text-center">
          <p className="text-xs font-semibold tracking-wider text-[#C5D0EE] uppercase">
            Şagirdlərin Qoşulma PİN Kodu
          </p>
          <p className="font-mono-tabular mt-2 text-5xl font-bold tracking-[0.22em] text-[#FFE15A] sm:text-6xl">
            {room.roomPin ?? '------'}
          </p>
          {room.roomPin && (
            <div className="mt-4 flex justify-center">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Copy className="h-4 w-4" />}
                onClick={() => void handleCopyPin(room.roomPin ?? '')}
              >
                PİN kodu kopyala
              </Button>
            </div>
          )}
          <div className="mx-auto mt-6 grid max-w-2xl grid-cols-3 gap-3 text-left text-xs">
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-[#C5D0EE]">Vəziyyət</p>
              <p className="mt-0.5 font-bold text-white">{ROOM_STATUS_LABELS_AZ[room.status]}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-[#C5D0EE]">İştirakçılar</p>
              <p className="font-mono-tabular mt-0.5 font-bold text-white">
                {room.participantsCount}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <p className="text-[#C5D0EE]">Mövzular</p>
              <p className="mt-0.5 truncate font-bold text-white">
                {room.config.topicTitlesAz.length} mövzu
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <Card tone="subtle">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFE15A] text-[#14204A]">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#14204A]">Sessiya Nəticələri</h2>
                <p className="text-sm text-[#526080]">
                  Oyun bitdi və 6 rəqəmli otaq PİN kodu təhlükəsizlik üçün ləğv edildi.
                </p>
              </div>
            </div>
            <Badge variant="neutral">PIN müddəti bitib</Badge>
          </div>
        </Card>
      )}

      {/* Topics Summary */}
      <Card header={<h2 className="text-base font-bold text-[#14204A]">Seçilmiş Mövzular</h2>}>
        <div className="flex flex-wrap gap-2">
          {room.config.topicTitlesAz.map((t) => (
            <Badge key={t} variant="indigo">
              {t}
            </Badge>
          ))}
        </div>
      </Card>

      {/* Participants / Results List */}
      <Card
        header={
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#2845BA]" />
            <h2 className="text-base font-bold text-[#14204A]">
              {isFinished ? 'İştirakçı Nəticələri' : 'Qoşulan Şagirdlər'} (
              {room.participants.length})
            </h2>
          </div>
        }
      >
        {room.participants.length === 0 ? (
          <p className="text-sm text-[#526080]">
            {isFinished
              ? 'Bu sessiyada qeydə alınmış iştirakçı nəticəsi yoxdur (canlı multiplayer Faza 4-də aktivləşəcək).'
              : 'Real vaxtda şagirdlərin qoşulma sinxronizasiyası (WebSocket) Faza 4-də əlavə olunacaq.'}
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {room.participants.map((p) => (
              <div
                key={p.studentId}
                className="flex items-center justify-between rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-3.5"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={p.nickname} preset={safePreset(p.avatarKey)} size="sm" />
                  <p className="text-sm font-bold text-[#14204A]">{p.nickname}</p>
                </div>
                <div className="flex items-center gap-3 font-mono-tabular text-xs font-bold">
                  <span className="text-[#2845BA]">{p.gameScore} xal</span>
                  <Badge variant="gold">+{p.xpAwarded} XP</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MASTERY_BAND_LABELS_AZ,
  updateClassSchema,
  type EnrolledStudentProfileDto,
  type TeacherClassDetailDto,
} from '@eduquest/shared';
import { ArrowLeft, Ban, Copy, Edit3, Eye, RefreshCw, Trash2, Users } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Modal,
  ProgressBar,
  useToast,
  type MascotPreset,
} from '../components/ui';
import { useZodForm } from '../hooks/useZodForm';
import { eduquestApi } from '../services/api-client';

function safePreset(key: string): MascotPreset {
  if (key === 'simsek_cyan' || key === 'ulduz_violet' || key === 'qala_emerald') return key;
  return 'qartal_gold';
}

export function TeacherClassDetailPage() {
  const { classId = '' } = useParams<{ classId: string }>();
  const { pushToast } = useToast();

  const [detail, setDetail] = useState<TeacherClassDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<EnrolledStudentProfileDto | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const editForm = useZodForm(updateClassSchema, {
    name: '',
    gradeLevel: 6,
  });

  const loadDetail = useCallback(async () => {
    if (!classId) return;
    setLoading(true);
    try {
      const res = await eduquestApi.getTeacherClassDetail(classId);
      setDetail(res);
      editForm.setField('name', res.name);
      editForm.setField('gradeLevel', res.gradeLevel);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Sinif məlumatları yüklənmədi',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası baş verdi.',
      });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, pushToast]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleSaveEdit = async (event: FormEvent) => {
    event.preventDefault();
    const valid = editForm.validate();
    if (!valid || !detail) return;
    setBusyAction(true);
    try {
      const updated = await eduquestApi.updateTeacherClass(detail.classId, valid);
      setDetail({ ...detail, ...updated });
      setEditOpen(false);
      pushToast({ tone: 'success', titleAz: 'Sinif məlumatları yeniləndi.' });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Yeniləmə alınmadı',
        descriptionAz: err instanceof Error ? err.message : 'Xəta baş verdi.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleRegenerateCode = async () => {
    if (!detail) return;
    setBusyAction(true);
    try {
      const updated = await eduquestApi.regenerateTeacherClassCode(detail.classId);
      setDetail({ ...detail, ...updated });
      pushToast({
        tone: 'success',
        titleAz: 'Yeni sinif kodu yaradıldı',
        descriptionAz: `Köhnə kod artıq etibarsızdır. Yeni kod: ${updated.permanentClassCode}`,
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Kod yenilənmədi',
        descriptionAz: err instanceof Error ? err.message : 'Xəta baş verdi.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleRevokeCode = async () => {
    if (!detail) return;
    setBusyAction(true);
    try {
      const updated = await eduquestApi.revokeTeacherClassCode(detail.classId);
      setDetail({ ...detail, ...updated });
      pushToast({
        tone: 'info',
        titleAz: 'Sinif kodu ləğv edildi',
        descriptionAz: 'Yeni şagird qoşulması bağlandı.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Ləğv edilmədi',
        descriptionAz: err instanceof Error ? err.message : 'Xəta baş verdi.',
      });
    } finally {
      setBusyAction(false);
    }
  };

  const handleRemoveStudent = async (student: EnrolledStudentProfileDto) => {
    if (!detail) return;
    try {
      await eduquestApi.removeStudentFromClass(detail.classId, student.studentId);
      setDetail({
        ...detail,
        studentCount: Math.max(0, detail.studentCount - 1),
        students: detail.students.filter((s) => s.studentId !== student.studentId),
      });
      pushToast({
        tone: 'info',
        titleAz: `${student.nickname} sinifdən çıxarıldı`,
        descriptionAz: 'Şagirdin şəxsi hesabı və digər sinif üzvlükləri qorunur.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Şagird çıxarılmadı',
        descriptionAz: err instanceof Error ? err.message : 'Xəta baş verdi.',
      });
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      pushToast({ tone: 'success', titleAz: 'Kod kopyalandı' });
    } catch {
      pushToast({ tone: 'info', titleAz: `Kod: ${code}` });
    }
  };

  if (loading) {
    return <LoadingSkeleton lines={5} />;
  }

  if (!detail) {
    return (
      <EmptyState
        icon={<Users className="h-6 w-6" />}
        titleAz="Sinif tapılmadı"
        descriptionAz="Bu sinif mövcud deyil və ya giriş icazəniz yoxdur."
        action={
          <Link to="/teacher/classes">
            <Button variant="primary">Siniflərə qayıt</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          to="/teacher/classes"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2845BA] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Siniflər siyahısına qayıt</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#14204A]">{detail.name}</h1>
            <Badge variant={detail.isJoinLocked ? 'amber' : 'emerald'}>
              {detail.isJoinLocked ? 'Qoşulma bağlıdır' : 'Qoşulma açıqdır'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-[#526080]">
            {detail.gradeLevel}-ci sinif · {detail.studentCount} şagird · Riyaziyyat
          </p>
        </div>

        <Button
          variant="secondary"
          leftIcon={<Edit3 className="h-4 w-4" />}
          onClick={() => setEditOpen(true)}
        >
          Sinfi redaktə et
        </Button>
      </div>

      {/* Permanent Class Code Controls */}
      <Card tone="navy">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#C5D0EE]">Daimi Sinif Dəvət Kodu</p>
            <p className="font-mono-tabular mt-1 text-3xl font-bold tracking-widest text-[#FFE15A]">
              {detail.permanentClassCode}
            </p>
            <p className="mt-1 text-xs text-[#D5DBEE]">
              {detail.isJoinLocked
                ? 'Kod hazırda ləğv edilib/bağlıdır. Yeni kod yaradaraq qoşulmanı yenidən aça bilərsiniz.'
                : 'Şagirdlər bu kodla /register/student səhifəsində sinfinizə qoşula bilərlər.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="gold"
              size="sm"
              leftIcon={<Copy className="h-4 w-4" />}
              onClick={() => void handleCopy(detail.permanentClassCode)}
            >
              Kopyala
            </Button>
            <Button
              variant="secondary"
              size="sm"
              isLoading={busyAction}
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void handleRegenerateCode()}
            >
              Yeni kod yarat
            </Button>
            {!detail.isJoinLocked && (
              <Button
                variant="danger"
                size="sm"
                isLoading={busyAction}
                leftIcon={<Ban className="h-4 w-4" />}
                onClick={() => void handleRevokeCode()}
              >
                Kodu ləğv et
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Privacy-Safe Student Roster */}
      <Card
        header={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#14204A]">
              Qeydiyyatdan keçmiş şagirdlər ({detail.students.length})
            </h2>
            <span className="text-xs text-[#526080]">
              Məxfilik üçün şagirdlərin real email və əlaqə məlumatları gizlədilir
            </span>
          </div>
        }
      >
        {detail.students.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            titleAz="Bu sinifdə hələ şagird yoxdur"
            descriptionAz="Sinif dəvət kodunu şagirdlərinizlə paylaşın. Onlar qeydiyyatdan keçdikdə burada görünəcəklər."
          />
        ) : (
          <div className="flex flex-col gap-3">
            {detail.students.map((student) => (
              <div
                key={student.studentId}
                className="flex flex-col gap-3 rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    name={student.nickname}
                    preset={safePreset(student.avatarKey)}
                    size="md"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#14204A]">{student.nickname}</p>
                      <Badge variant="neutral" mono>
                        {student.studentTag}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-[#526080]">
                      {student.gradeLevel}-ci sinif ·{' '}
                      {student.classMemberships.map((m) => m.name).join(', ')}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6A7899]">
                      Son aktivlik:{' '}
                      {student.lastActiveAt
                        ? new Date(student.lastActiveAt).toLocaleString('az-AZ')
                        : 'Hələ oyun sessiyası olmayıb'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:w-56">
                  <ProgressBar
                    value={student.progressPercent}
                    showValueLabel={student.masteryBand !== 'insufficient_data'}
                    label={MASTERY_BAND_LABELS_AZ[student.masteryBand]}
                    size="sm"
                    tone={student.masteryBand === 'needs_support' ? 'coral' : 'emerald'}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedStudent(student)}
                    >
                      Profil
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#D0381E]" />}
                      onClick={() => void handleRemoveStudent(student)}
                    >
                      Çıxar
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Edit Class Modal */}
      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Sinif məlumatlarını redaktə et"
      >
        <form onSubmit={handleSaveEdit} noValidate className="flex flex-col gap-4">
          <Input
            label="Sinfin adı"
            value={editForm.values.name ?? ''}
            onChange={(e) => editForm.setField('name', e.target.value)}
            error={editForm.errors.name}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="edit-class-grade" className="text-sm font-semibold text-[#14204A]">
              Sinif səviyyəsi (5–11)
            </label>
            <select
              id="edit-class-grade"
              value={editForm.values.gradeLevel ?? 6}
              onChange={(e) => editForm.setField('gradeLevel', Number(e.target.value))}
              className="min-h-[46px] rounded-xl border border-[#DCE2F2] bg-white px-3.5 py-2 text-base text-[#14204A]"
            >
              {[5, 6, 7, 8, 9, 10, 11].map((g) => (
                <option key={g} value={g}>
                  {g}-ci sinif
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              Ləğv et
            </Button>
            <Button type="submit" variant="primary" isLoading={busyAction}>
              Yadda saxla
            </Button>
          </div>
        </form>
      </Modal>

      {/* Privacy-Safe Student Profile Modal */}
      <Modal
        isOpen={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title="Şagird Profili"
        description="Uşaq məxfiliyi qaydasına əsasən yalnız ləqəb və tədris göstəriciləri göstərilir."
      >
        {selectedStudent && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3.5">
              <Avatar
                name={selectedStudent.nickname}
                preset={safePreset(selectedStudent.avatarKey)}
                size="lg"
              />
              <div>
                <h3 className="text-lg font-bold text-[#14204A]">{selectedStudent.nickname}</h3>
                <p className="font-mono-tabular text-xs text-[#6A7899]">
                  {selectedStudent.studentTag} · {selectedStudent.gradeLevel}-ci sinif
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#EEF2FA] p-3.5 text-sm">
              <p className="font-semibold text-[#14204A]">Sinif üzvlükləri (sizin siniflər):</p>
              <p className="mt-1 text-[#526080]">
                {selectedStudent.classMemberships
                  .map((m) => `${m.name} (${m.gradeLevel})`)
                  .join(', ')}
              </p>
            </div>

            <ProgressBar
              label={`Öyrənmə irəliləyişi: ${MASTERY_BAND_LABELS_AZ[selectedStudent.masteryBand]}`}
              value={selectedStudent.progressPercent}
              showValueLabel={selectedStudent.masteryBand !== 'insufficient_data'}
            />

            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setSelectedStudent(null)}>
                Bağla
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

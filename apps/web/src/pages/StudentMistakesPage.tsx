import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MISTAKE_STATUS_LABELS_AZ, type MistakeBankOverviewDto } from '@eduquest/shared';
import { BookOpenCheck, Play, Sparkles } from 'lucide-react';
import { Badge, Button, Card, EmptyState, LoadingSkeleton, useToast } from '../components/ui';
import { eduquestApi } from '../services/api-client';

export function StudentMistakesPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const [data, setData] = useState<MistakeBankOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const overview = await eduquestApi.getStudentMistakes();
      setData(overview);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Səhvlər bankı yüklənmədi',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası.',
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStartPractice = async () => {
    setStarting(true);
    try {
      const session = await eduquestApi.startGameSession('mistake_bank', { questionCount: 6 });
      navigate(`/student/games/play/${session.sessionId}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        titleAz: 'Məşq başlamadı',
        descriptionAz: err instanceof Error ? err.message : 'Server xətası.',
      });
    } finally {
      setStarting(false);
    }
  };

  if (loading) return <LoadingSkeleton lines={4} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#14204A]">Səhvlər bankı</h1>
          <p className="mt-1 text-sm text-[#455373]">
            Bu mövzuda bir az daha məşq edə bilərik — intervallı təkrar bilikləri möhkəmləndirir.
          </p>
        </div>
        <Button onClick={() => void handleStartPractice()} isLoading={starting}>
          <Play className="h-4 w-4" />
          Məşqə başla
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">
            Ümumi qeydlər
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#14204A]">
            {data?.totalMistakes ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">
            Təkrar vaxtı çatıb
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#B26A00]">
            {data?.dueCount ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5B6B8C]">
            Mənimsənilib
          </p>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#12805C]">
            {data?.masteredCount ?? 0}
          </p>
        </Card>
      </div>

      {data && data.weakTopics.length > 0 && (
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#14204A]">
            <Sparkles className="h-4 w-4 text-[#B26A00]" />
            Əlavə məşq tövsiyə olunan mövzular
          </h2>
          <div className="flex flex-wrap gap-2">
            {data.weakTopics.map((wt) => (
              <Badge key={wt.topicId} variant="gold">
                {wt.topicTitleAz} · {wt.mistakeCount} təkrar
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {!data || data.items.length === 0 ? (
        <EmptyState
          icon={<BookOpenCheck className="h-6 w-6" />}
          titleAz="Səhvlər bankın təmizdir!"
          descriptionAz="Oyunlarda səhv etdiyin suallar avtomatik olaraq burada toplanacaq."
          action={<Button onClick={() => navigate('/student/games')}>Oyunlara keç</Button>}
        />
      ) : (
        <div className="grid gap-3">
          {data.items.map((item) => (
            <Card key={item.mistakeId} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      item.reviewStatus === 'mastered'
                        ? 'emerald'
                        : item.isDue
                          ? 'amber'
                          : 'neutral'
                    }
                  >
                    {MISTAKE_STATUS_LABELS_AZ[item.reviewStatus]}
                  </Badge>
                  <Badge variant="neutral">{item.topicTitleAz}</Badge>
                </div>
                <span className="text-xs text-[#5B6B8C]">
                  Uğurlu təkrar: {item.successfulRetries}
                </span>
              </div>
              <p className="text-sm font-semibold text-[#14204A]">{item.promptAz}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

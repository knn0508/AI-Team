import { Sparkles, TrendingUp, CheckCircle2, Lightbulb } from 'lucide-react';
import { Badge, Card, ProgressBar } from '../ui';

export interface DemoMonthlyAiReportProps {
  variant: 'parent' | 'teacher';
}

const PARENT_TOPICS = [
  {
    titleAz: 'Adi kəsrlərin müqayisəsi və ixtisarı',
    mastery: 88,
    tone: 'emerald' as const,
    noteAz: 'Əla dinamika — sabit nəticə',
  },
  {
    titleAz: 'Müxtəlif məxrəcli kəsrlərin toplanması',
    mastery: 64,
    tone: 'gold' as const,
    noteAz: 'Ortaq məxrəc tapmaqda bir az daha məşq faydalıdır',
  },
  {
    titleAz: 'Nisbət, tənasüb və faiz məsələləri',
    mastery: 52,
    tone: 'coral' as const,
    noteAz: 'Növbəti ayın əsas inkişaf hədəfi',
  },
];

const TEACHER_TOPICS = [
  {
    titleAz: 'Bölünmə əlamətləri, ƏBOB və ƏKOB',
    mastery: 84,
    tone: 'emerald' as const,
    noteAz: 'Sinfin böyük hissəsi mövzunu tam mənimsəyib',
  },
  {
    titleAz: 'Müxtəlif məxrəcli kəsrlərin toplanması',
    mastery: 61,
    tone: 'gold' as const,
    noteAz: '6 şagird — ortaq məxrəc mərhələsində əlavə izah tövsiyə olunur',
  },
  {
    titleAz: 'Nisbət, tənasüb və faiz məsələləri',
    mastery: 49,
    tone: 'coral' as const,
    noteAz: '8 şagird — real həyat məsələləri ilə praktik təkrar lazımdır',
  },
];

export function DemoMonthlyAiReport({ variant }: DemoMonthlyAiReportProps) {
  const isParent = variant === 'parent';
  const topics = isParent ? PARENT_TOPICS : TEACHER_TOPICS;

  const kpis = isParent
    ? [
        { label: 'Aktiv günlər', value: '18 / 30', sub: 'Stabil rejim' },
        { label: 'Həll edilən sual', value: '142', sub: '4 oyun rejimində' },
        { label: 'Dəqiqlik artımı', value: '+14%', sub: 'Keçən aya nisbətən' },
        { label: 'Ən uzun seriya', value: '9 gün', sub: 'Ardıcıl məşq' },
      ]
    : [
        { label: 'Orta dəqiqlik', value: '71%', sub: '+11% aylıq artım' },
        { label: 'Həftəlik aktivlik', value: '82%', sub: 'Sinif üzrə iştirak' },
        { label: 'Prioritet mövzu', value: 'Faiz', sub: '8 şagird dəstək qrupu' },
        { label: 'Səhvlər bankı təkrarı', value: '68%', sub: 'Uğurla bərpa olunan' },
      ];

  const recommendations = isParent
    ? [
        'Həftədə 3 dəfə 10–12 dəqiqəlik “Səhvlər bankı” məşqi kəsrlərdə qalıcı nəticə verəcək.',
        'Faiz mövzusunu gündəlik alış-veriş nümunələri (məs: 200-ün 25%-i) ilə birlikdə müzakirə edin.',
        'Sürət yarışında nəticələr yaxşıdır — diqqəti sürətdən çox izahların oxunmasına yönəltmək faydalıdır.',
      ]
    : [
        'Növbəti dərsin ilk 10 dəqiqəsini ortaq məxrəc üzrə 3 qısa vizual nümunəyə ayırın.',
        'Faiz məsələləri üzrə “Boss döyüşü” təyin edərək dəstək ehtiyacı olan 8 şagirdi qeyri-stresli təkrara cəlb edin.',
        'Yüksək nəticə göstərən şagirdlər üçün 3-cü və 4-cü çətinlik səviyyəsində yeni AI sual qaralamaları hazırlayın.',
      ];

  return (
    <Card className="overflow-hidden border-[#C8D4FF] bg-white p-0">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#14204A] via-[#1F3168] to-[#2845BA] p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFE15A] text-[#14204A]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">
                {isParent
                  ? 'Aylıq AI İnkişaf Hesabatı — Aylin (6-cı sinif)'
                  : 'Aylıq AI Sinif Analizi — 6A Riyaziyyat'}
              </h2>
              <p className="text-xs text-[#D5DBEE]">Dövr: Son 30 gün (Dekabr 2026 nümunəsi)</p>
            </div>
          </div>
          <Badge variant="gold" mono>
            DEMO / NÜMUNƏ AI ANALİZİ
          </Badge>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {kpis.map((item) => (
            <div key={item.label} className="rounded-xl bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-[11px] text-[#C5D0EE]">{item.label}</p>
              <p className="mt-0.5 font-mono-tabular text-xl font-bold text-[#FFE15A]">
                {item.value}
              </p>
              <p className="text-[11px] text-white/80">{item.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="space-y-5 p-5">
        {/* AI Narrative */}
        <div className="rounded-xl border border-[#DCE4F4] bg-[#F5F7FC] p-4">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#2845BA]">
            <TrendingUp className="h-4 w-4" />
            AI-nin aylıq xülasəsi
          </p>
          <p className="text-sm leading-relaxed text-[#243254]">
            {isParent
              ? 'Son 1 ay ərzində Aylin riyaziyyat üzrə sabit və müsbət irəliləyiş göstərib. Adi kəsrlərin müqayisəsində yüksək dəqiqlik (88%) əldə edib və səhv etdiyi sualları “Səhvlər bankı”nda təkrarlamaqla nəticəsini 14% yaxşılaşdırıb. Növbəti ay faiz məsələlərinə fokuslanmaq ümumi mənimsəməni ciddi artıracaq.'
              : '6A sinfində son 30 gün ərzində orta dəqiqlik 60%-dən 71%-ə yüksəlib (+11%). Şagirdlərin böyük hissəsi ƏBOB/ƏKOB mövzusunu mənimsəyib, lakin ortaq məxrəc və faiz məsələlərində təkrarlanan səhvlər müşahidə olunur. Fərdiləşdirilmiş oyun tapşırıqları ilə bu boşluqları növbəti 2 həftə ərzində azaltmaq mümkündür.'}
          </p>
        </div>

        {/* Topic Breakdown */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#14204A]">Mövzular üzrə 1 aylıq mənimsəmə</h3>
          {topics.map((t) => (
            <div key={t.titleAz} className="rounded-xl border border-[#EAEEF8] bg-[#FAFBFD] p-3.5">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#14204A]">{t.titleAz}</span>
                <span className="font-mono-tabular text-xs font-bold text-[#455373]">
                  {t.mastery}%
                </span>
              </div>
              <ProgressBar value={t.mastery} size="sm" tone={t.tone} label={t.noteAz} />
              <p className="mt-1.5 text-xs text-[#6A7899]">{t.noteAz}</p>
            </div>
          ))}
        </div>

        {/* Actionable Recommendations */}
        <div className="space-y-2">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#14204A]">
            <Lightbulb className="h-4 w-4 text-[#B26A00]" />
            Növbəti ay üçün tövsiyələr
          </h3>
          <ul className="space-y-2">
            {recommendations.map((rec) => (
              <li
                key={rec}
                className="flex items-start gap-2 rounded-xl border border-[#EAEEF8] bg-white px-3.5 py-2.5 text-sm text-[#33415C]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#12805C]" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="border-t border-[#EAEEF8] pt-3 text-xs text-[#6A7899]">
          <strong>Qeyd:</strong> Bu blok EduQuest-in 1 ayın sonunda formalaşdıracağı aylıq AI
          analizinin <strong>nümunə (demo) görünüşüdür</strong>. Real istifadədə rəqəmlər
          şagirdlərin təsdiqlənmiş sual cəhdlərindən hesablanır və şəxsi məlumatlar (email, ad,
          telefon) xarici AI provayderlərinə göndərilmir.
        </p>
      </div>
    </Card>
  );
}

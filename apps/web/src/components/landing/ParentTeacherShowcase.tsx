import {
  BarChart3,
  CheckCheck,
  FileSpreadsheet,
  GraduationCap,
  HeartHandshake,
} from 'lucide-react';

export function ParentTeacherShowcase() {
  return (
    <section
      id="muellim-valideyn"
      data-chapter="scene-5"
      className="relative mx-auto max-w-6xl px-4 py-28 sm:px-6 lg:py-40"
    >
      <div data-chapter-header className="mx-auto max-w-3xl text-center">
        <span className="font-mono-tabular inline-block rounded-full border border-[#C4B5FD]/35 bg-[#191647]/85 px-3.5 py-1 text-xs font-bold text-[#DDD6FE]">
          SƏHNƏ 05 · MÜƏLLİM VƏ VALİDEYN ANALİTİKASI
        </span>
        <h2 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-white sm:text-5xl">
          İnkişafı yalnız hiss etmə, nəticələrini gör.
        </h2>
        <p className="mt-4 text-base leading-relaxed text-[#C9D5F2] sm:text-lg">
          Oyun həyəcanının arxasında ciddi pedaqoji nəzarət dayanır: müəllimlər süni intellektin
          hazırladığı sualları təsdiqləyir, valideynlər isə övladlarının mövzu mənimsənilməsini
          şəffaf şəkildə izləyirlər.
        </p>
      </div>

      {/* 3D-Tilted Floating Analytics Panels (Explicitly labeled as Product Interface Previews) */}
      <div className="mt-14 grid gap-6 lg:grid-cols-3">
        {/* Panel 1: Teacher Approval & Class Weak Topics */}
        <article
          data-chapter-card
          id="muellimler-ucun"
          className="rounded-3xl border border-white/14 bg-[#0C173F]/88 p-6 shadow-2xl backdrop-blur-md lg:[transform:perspective(1100px)_rotateY(6deg)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#7DD3FC]">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="font-mono-tabular text-[11px] font-semibold text-[#93C5FD]">
              MÜƏLLİM PANELİ · NÜMUNƏ GÖRÜNÜŞ
            </span>
          </div>

          <h3 className="mt-4 text-xl font-bold text-white">Sual Təsdiqi və Sinif Xəritəsi</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#BCC9EC]">
            Süni intellekt mövzuya uyğun sual qaralaması hazırlayır; müəllim yoxlayıb təsdiq etmədən
            heç bir sual oyun otağına daxil olmur.
          </p>

          <div className="mt-5 flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-[#070E29]/85 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Adi kəsrlərin toplanması</span>
              <span className="rounded-full bg-[#FF5A3C]/20 px-2 py-0.5 text-[11px] font-bold text-[#FCA5A5]">
                Dəstək mövzusu
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-1/2 rounded-full bg-[#FF5A3C]" />
            </div>

            <div className="mt-1 flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Kəsrlərin müqayisəsi</span>
              <span className="rounded-full bg-[#22C55E]/20 px-2 py-0.5 text-[11px] font-bold text-[#86EFAC]">
                Mənimsənilib
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-4/5 rounded-full bg-[#22C55E]" />
            </div>
          </div>
        </article>

        {/* Panel 2: Deterministic Topic Mastery */}
        <article
          data-chapter-card
          className="rounded-3xl border border-[#FFE15A]/30 bg-[#101E52]/92 p-6 shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE15A]/15 text-[#FFE15A]">
              <BarChart3 className="h-5 w-5" />
            </div>
            <span className="font-mono-tabular text-[11px] font-semibold text-[#FFE15A]">
              DƏQİQ ÖLÇMƏ · İNTERFEYS İCMALI
            </span>
          </div>

          <h3 className="mt-4 text-xl font-bold text-white">
            Oyun xalı akademik nəticədən ayrıdır
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#CBD6F4]">
            Sürətli klikləmə və ya oyun strategiyası yalnız oyun mükafatlarına təsir edir. Mövzu
            mənimsənilməsi serverdə yalnız təsdiqlənmiş cavab dəqiqliyi əsasında hesablanır.
          </p>

          <ul className="mt-5 flex flex-col gap-2.5 text-xs text-[#D6E0FA]">
            <li className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
              <CheckCheck className="h-4 w-4 shrink-0 text-[#86EFAC]" />
              <span>Minimum cəhd həddi yanlış zəif-mövzu etiketinin qarşısını alır</span>
            </li>
            <li className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
              <CheckCheck className="h-4 w-4 shrink-0 text-[#86EFAC]" />
              <span>Rəqəmləri proqram kodu hesablayır, süni intellekt yalnız izah edir</span>
            </li>
          </ul>
        </article>

        {/* Panel 3: Parent Monthly Report */}
        <article
          data-chapter-card
          id="valideynler-ucun"
          className="rounded-3xl border border-white/14 bg-[#0C173F]/88 p-6 shadow-2xl backdrop-blur-md lg:[transform:perspective(1100px)_rotateY(-6deg)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#22C55E]/15 text-[#86EFAC]">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <span className="font-mono-tabular text-[11px] font-semibold text-[#86EFAC]">
              VALİDEYN HESABATI · NÜMUNƏ GÖRÜNÜŞ
            </span>
          </div>

          <h3 className="mt-4 text-xl font-bold text-white">Aylıq Sadə İnkişaf İcmalı</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#BCC9EC]">
            Valideynlər mürəkkəb cədvəllər əvəzinə, övladlarının hansı mövzuda irəlilədiyini və
            növbəti həftə nəyə fokuslanmalı olduğunu aydın Azərbaycan dilində oxuyurlar.
          </p>

          <div className="mt-5 rounded-2xl border border-white/10 bg-[#070E29]/85 p-3.5 text-xs leading-relaxed text-[#D0DBF5]">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-[#FFE15A]">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Fərdi Tövsiyə Nümunəsi</span>
            </div>
            “Övladınız kəsrlərin müqayisəsi mövzusunu inamla tamamlayıb. Növbəti həftənin fərdi
            planına müxtəlif məxrəcli kəsrlər üzrə qısa təkrar tapşırıqları əlavə olundu.”
          </div>
        </article>
      </div>
    </section>
  );
}

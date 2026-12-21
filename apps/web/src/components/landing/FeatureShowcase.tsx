import { BrainCircuit, Layers, Sparkles, Zap } from 'lucide-react';

export function FeatureShowcase() {
  return (
    <section
      id="kesf-et"
      data-chapter="scene-2"
      className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-36"
    >
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div data-chapter-header className="lg:col-span-6">
          <span className="font-mono-tabular inline-block rounded-full border border-[#7DD3FC]/30 bg-[#0D1E4F]/85 px-3 py-1 text-xs font-bold text-[#7DD3FC]">
            SƏHNƏ 02 · ÖYRƏNMƏ DÜNYASINA GİRİŞ
          </span>

          <h2 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-white sm:text-5xl">
            Hər sual yeni bir macəranın başlanğıcıdır.
          </h2>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#C9D5F2] sm:text-lg">
            Passiv əzbərçilik və yorucu iş vərəqləri geridə qalır. EduQuest-də hər riyazi məsələ
            şagirdi düşünməyə, qərar verməyə və dərhal rəy alaraq irəliləməyə təşviq edən canlı bir
            addıma çevrilir.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
          <article
            data-chapter-card
            data-parallax-speed="0.35"
            className="rounded-2xl border border-white/12 bg-[#0B153A]/85 p-5 shadow-xl backdrop-blur-md"
          >
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFE15A]/15 text-[#FFE15A]">
              <Zap className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">Fəal düşüncə və dərhal rəy</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#BAC8EC]">
              Şagird cavabı göndərdikdə yalnız doğru və ya yanlış nəticəni deyil, addım-addım izahı
              görərək anlayışını möhkəmləndirir.
            </p>
          </article>

          <article
            data-chapter-card
            data-parallax-speed="0.65"
            className="rounded-2xl border border-white/12 bg-[#0B153A]/85 p-5 shadow-xl backdrop-blur-md sm:mt-8"
          >
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#7DD3FC]">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">Milli kurikuluma tam uyğunluq</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#BAC8EC]">
              Mövzular Azərbaycan məktəb proqramının sinif və bölmə ardıcıllığı əsasında qurulur;
              ilk mərhələdə 5–7-ci sinif riyaziyyatını əhatə edir.
            </p>
          </article>

          <article
            data-chapter-card
            data-parallax-speed="0.25"
            className="rounded-2xl border border-white/12 bg-[#0B153A]/85 p-5 shadow-xl backdrop-blur-md"
          >
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#A78BFA]/15 text-[#C4B5FD]">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">Aralıqlı təkrar mexanizmi</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#BAC8EC]">
              Unudulan və ya səhv cavablandırılan anlayışlar itmir — fərdi təkrar dövrəsinə düşərək
              uzunmüddətli yaddaşa çevrilir.
            </p>
          </article>

          <article
            data-chapter-card
            data-parallax-speed="0.5"
            className="rounded-2xl border border-white/12 bg-[#0B153A]/85 p-5 shadow-xl backdrop-blur-md sm:mt-6"
          >
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#22C55E]/15 text-[#86EFAC]">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">Motivasiya ilə nizamlı vərdiş</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#BAC8EC]">
              Oyun enerjisi və təcrübə xalları akademik qiyməti əvəz etmir, şagirdə hər gün qısa və
              ardıcıl məşq etmək üçün sağlam stimul verir.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

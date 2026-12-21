import gsap from 'gsap';

export function runHeroIntroAnimation(
  container: HTMLElement,
  prefersReducedMotion: boolean
): gsap.Context {
  return gsap.context(() => {
    if (prefersReducedMotion) {
      gsap.set(
        '[data-hero-eyebrow], [data-hero-line], [data-hero-sub], [data-hero-cta], [data-hero-pill]',
        {
          opacity: 1,
          y: 0,
          scale: 1,
        }
      );
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.fromTo(
      '[data-hero-eyebrow]',
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.65 },
      0.1
    )
      .fromTo(
        '[data-hero-line]',
        { opacity: 0, y: 34, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.85, stagger: 0.12, ease: 'expo.out' },
        0.22
      )
      .fromTo('[data-hero-sub]', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7 }, 0.48)
      .fromTo(
        '[data-hero-cta]',
        { opacity: 0, y: 18, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.08 },
        0.62
      )
      .fromTo(
        '[data-hero-pill]',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.55, stagger: 0.07 },
        0.78
      );
  }, container);
}

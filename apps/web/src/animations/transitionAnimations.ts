import gsap from 'gsap';

export function scrollToSectionId(sectionId: string, prefersReducedMotion: boolean): void {
  const target = document.getElementById(sectionId);
  if (!target) return;

  target.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
    block: 'start',
  });
}

export function animateGameStageFocus(
  container: HTMLElement | null,
  prefersReducedMotion: boolean
): void {
  if (!container || prefersReducedMotion) return;

  gsap.fromTo(
    container,
    { opacity: 0.72, y: 10, scale: 0.985 },
    { opacity: 1, y: 0, scale: 1, duration: 0.32, ease: 'power2.out', overwrite: 'auto' }
  );
}

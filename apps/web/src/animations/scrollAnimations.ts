import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let pluginRegistered = false;

function ensureScrollTriggerRegistered(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  if (!pluginRegistered) {
    gsap.registerPlugin(ScrollTrigger);
    pluginRegistered = true;
  }
  return true;
}

export interface ScrollAnimationCallbacks {
  onUniverseProgress: (progress: number) => void;
  onActiveGameChange: (index: number) => void;
  onActiveCheckpointChange: (count: number) => void;
}

export function createMasterScrollAnimations(
  root: HTMLElement,
  prefersReducedMotion: boolean,
  callbacks: ScrollAnimationCallbacks
): gsap.Context {
  return gsap.context(() => {
    if (prefersReducedMotion || !ensureScrollTriggerRegistered()) {
      callbacks.onUniverseProgress(0);
      callbacks.onActiveCheckpointChange(5);
      return;
    }

    // 1. Single Master Universe Timeline scrubbing 3D camera travel from Scene 1 to Scene 7
    ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.45,
      onUpdate: (self) => {
        callbacks.onUniverseProgress(self.progress);
      },
    });

    // 2. Scene 1 -> Scene 2 Continuous Departure (Hero recedes into depth as camera flies forward)
    const heroContent = root.querySelector('[data-scene="hero-content"]');
    const heroSection = root.querySelector('[data-scene="hero-section"]');
    if (heroContent && heroSection) {
      gsap.to(heroContent, {
        yPercent: -22,
        scale: 0.94,
        opacity: 0.05,
        ease: 'none',
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }

    // 3. Coordinated Section Continuity Reveals & Depth Parallax Layers
    const chapters = gsap.utils.toArray<HTMLElement>('[data-chapter]', root);
    for (const chapter of chapters) {
      const header = chapter.querySelector('[data-chapter-header]');
      const cards = chapter.querySelectorAll('[data-chapter-card]');

      if (header) {
        gsap.fromTo(
          header,
          { opacity: 0, y: 42 },
          {
            opacity: 1,
            y: 0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: chapter,
              start: 'top 82%',
              end: 'top 46%',
              scrub: 0.35,
            },
          }
        );
      }

      if (cards.length > 0) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 36, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            stagger: 0.1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: chapter,
              start: 'top 76%',
              end: 'top 34%',
              scrub: 0.4,
            },
          }
        );
      }
    }

    // 4. Scene 3 — Game Universe Scroll Focus Synchronization
    const gameChapter = root.querySelector('[data-game-universe]');
    if (gameChapter) {
      ScrollTrigger.create({
        trigger: gameChapter,
        start: 'top 55%',
        end: 'bottom 45%',
        scrub: true,
        onUpdate: (self) => {
          const idx = Math.min(3, Math.max(0, Math.floor(self.progress * 4)));
          callbacks.onActiveGameChange(idx);
        },
      });
    }

    // 5. Scene 4 — Personal Learning Journey Sequential Checkpoint Activation
    const journeyChapter = root.querySelector('[data-learning-journey]');
    if (journeyChapter) {
      ScrollTrigger.create({
        trigger: journeyChapter,
        start: 'top 65%',
        end: 'bottom 45%',
        scrub: true,
        onUpdate: (self) => {
          const lit = Math.min(5, Math.max(1, Math.ceil(self.progress * 5)));
          callbacks.onActiveCheckpointChange(lit);
        },
      });
    }

    // 6. Multi-layer DOM Foreground/Midground Parallax Accents
    const parallaxNodes = gsap.utils.toArray<HTMLElement>('[data-parallax-speed]', root);
    for (const node of parallaxNodes) {
      const speed = Number(node.dataset.parallaxSpeed ?? '0');
      if (!Number.isFinite(speed) || speed === 0) continue;
      gsap.fromTo(
        node,
        { y: speed * 45 },
        {
          y: -speed * 45,
          ease: 'none',
          scrollTrigger: {
            trigger: node,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }
  }, root);
}

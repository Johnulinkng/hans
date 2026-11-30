import { gsap } from 'gsap';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

function anchorTarget(hash: string): HTMLElement | null {
  if (!hash || hash === '#') return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

function smoothAnchors(smoother: ScrollSmoother, focusControl: { jumping: boolean }) {
  const header = document.querySelector<HTMLElement>('.site-header');
  const addedTabIndex = new Set<HTMLElement>();
  const scrollTo = (target: HTMLElement, animate: boolean) => {
    const offset = Math.ceil(header?.getBoundingClientRect().height ?? 64) + 16;
    smoother.scrollTo(target, animate, `top ${offset}px`);
  };

  const onNavigate = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || !(event.target instanceof Element)) return;

    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const target = anchorTarget(link.hash);
    if (!target) return;

    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
      addedTabIndex.add(target);
    }
    focusControl.jumping = true;
    try {
      target.focus({ preventScroll: true });
    } finally {
      focusControl.jumping = false;
    }
    scrollTo(target, true);
  };

  const onHistory = () => {
    const target = anchorTarget(location.hash);
    if (target) scrollTo(target, false);
  };

  const initialHash = location.hash;
  const frame = requestAnimationFrame(() => {
    if (initialHash && initialHash === location.hash) onHistory();
  });

  document.addEventListener('click', onNavigate);
  window.addEventListener('popstate', onHistory);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('click', onNavigate);
    window.removeEventListener('popstate', onHistory);
    for (const target of addedTabIndex) target.removeAttribute('tabindex');
  };
}

function animateHero(desktop: boolean) {
  const hero = document.querySelector<HTMLElement>('.hero');
  if (!hero) return;

  const copy = hero.querySelectorAll<HTMLElement>('[data-hero-copy]');
  const portrait = hero.querySelector<HTMLElement>('[data-hero-portrait]');
  const city = hero.querySelector<HTMLElement>('[data-hero-city]');
  const cue = hero.querySelector<HTMLElement>('.scroll-cue');
  if (window.scrollY < 32) {
    const enter = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (copy.length) enter.from(copy, { y: desktop ? 24 : 12, opacity: 0.6, duration: 0.65, stagger: 0.08 }, 0);
    if (portrait) enter.from(portrait, { y: desktop ? 26 : 10, opacity: 0.68, duration: 0.85 }, 0.08);
    if (cue && desktop) enter.from(cue, { y: -6, opacity: 0.5, duration: 0.45 }, 0.48);
  }

  if (!desktop || (!city && !portrait)) return;
  const layers = gsap.timeline({
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 },
    defaults: { ease: 'none' },
  });
  if (city) layers.to(city, { yPercent: 5, scale: 1.035 }, 0);
  if (portrait) layers.to(portrait, { yPercent: -4 }, 0);
}

function animateSections(desktop: boolean) {
  for (const section of document.querySelectorAll<HTMLElement>('.site-section')) {
    const items = section.querySelectorAll<HTMLElement>('[data-reveal]');
    if (items.length) {
      gsap.from(items, {
        opacity: desktop ? 0.64 : 0.85,
        y: desktop ? 22 : 10,
        duration: desktop ? 0.56 : 0.4,
        stagger: 0.075,
        ease: 'power2.out',
        immediateRender: false,
        scrollTrigger: { trigger: section, start: 'top 88%', once: true },
      });
    }

    const line = section.querySelector<HTMLElement>('[data-flow-line]');
    if (line && desktop) {
      gsap.fromTo(line, { scaleX: 0.14, transformOrigin: 'left center' }, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top 90%', end: 'top 39%', scrub: 0.6 },
      });
    }
  }

  const progress = document.querySelector<HTMLElement>('[data-scroll-progress]');
  if (progress) {
    gsap.fromTo(progress, { scaleX: 0 }, {
      scaleX: 1,
      transformOrigin: 'left center',
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: true },
    });
  }
}

function attachTilt() {
  const cleanups: Array<() => void> = [];
  for (const visual of document.querySelectorAll<HTMLElement>('[data-tilt]')) {
    const surface = visual.parentElement ?? visual;
    const rotationX = gsap.quickTo(visual, 'rotationX', { duration: 0.4, ease: 'power2.out' });
    const rotationY = gsap.quickTo(visual, 'rotationY', { duration: 0.4, ease: 'power2.out' });
    gsap.set(visual, { transformPerspective: 900 });

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const box = surface.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = gsap.utils.clamp(-0.5, 0.5, (event.clientX - box.left) / box.width - 0.5);
      const y = gsap.utils.clamp(-0.5, 0.5, (event.clientY - box.top) / box.height - 0.5);
      rotationX(-y * 7);
      rotationY(x * 9);
    };
    const onLeave = () => {
      rotationX(0);
      rotationY(0);
    };

    surface.addEventListener('pointermove', onMove, { passive: true });
    surface.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      surface.removeEventListener('pointermove', onMove);
      surface.removeEventListener('pointerleave', onLeave);
    });
  }
  return () => cleanups.forEach(cleanup => cleanup());
}

export function initMotion() {
  const media = gsap.matchMedia();
  media.add({
    animated: '(prefers-reduced-motion: no-preference)',
    desktop: '(min-width: 900px) and (hover: hover) and (pointer: fine)',
  }, ({ conditions }) => {
    if (!conditions?.animated) return;

    const desktop = Boolean(conditions.desktop);
    const wrapper = document.querySelector<HTMLElement>('#smooth-wrapper');
    const content = document.querySelector<HTMLElement>('#smooth-content');
    const focusControl = { jumping: false };
    const smoother = desktop && wrapper && content ? ScrollSmoother.create({
      wrapper,
      content,
      smooth: 0.8,
      smoothTouch: false,
      onFocusIn: () => !focusControl.jumping,
    }) : null;
    const removeAnchors = smoother ? smoothAnchors(smoother, focusControl) : null;

    animateHero(desktop);
    animateSections(desktop);
    const removeTilt = desktop ? attachTilt() : null;

    return () => {
      removeTilt?.();
      removeAnchors?.();
      if (smoother && ScrollSmoother.get() === smoother) smoother.kill();
    };
  });

  return () => media.revert();
}

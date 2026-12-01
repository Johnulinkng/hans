import { gsap } from 'gsap';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initHero } from './hero';
import { initGuardStory } from './guard-story';

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

let panelEntrance: gsap.core.Tween | undefined;

export function animateProcessPanel(panel: HTMLElement) {
  panelEntrance?.revert();
  panelEntrance = undefined;
  if (panel.hidden || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

  panelEntrance = gsap.from(panel.children, {
    y: 14,
    opacity: 0.52,
    duration: 0.37,
    stagger: 0.055,
    ease: 'power2.out',
    clearProps: 'opacity,transform',
  });
}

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
    const target = anchorTarget(location.hash || '#top');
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

function animateSections(desktop: boolean, revealed: WeakSet<Element>, context: gsap.Context) {
  const rail = document.querySelector<HTMLElement>('.chapter-rail');
  const projectLayout = document.querySelector<HTMLElement>('.project-layout');
  if (desktop && rail && projectLayout) {
    ScrollTrigger.create({
      trigger: projectLayout,
      start: 'top top+=92',
      end: () => '+=' + Math.max(1, projectLayout.offsetHeight - rail.offsetHeight - 18),
      pin: rail,
      pinSpacing: false,
      invalidateOnRefresh: true,
    });
  }

  const scoreEvidence = document.querySelector<HTMLElement>('.challenge-evidence');
  const scoreBars = scoreEvidence?.querySelectorAll('[data-score-bar]');
  if (scoreBars?.length) {
    gsap.from(scoreBars, {
      scaleX: 0,
      duration: 0.66,
      stagger: 0.12,
      ease: 'power3.out',
      immediateRender: false,
      scrollTrigger: { trigger: scoreEvidence, start: 'top 87%', once: true },
    });
  }

  const items = Array.from(document.querySelectorAll<HTMLElement>('.site-section [data-reveal]'))
    .filter(item => !revealed.has(item) && !item.parentElement?.closest('[data-reveal]'));
  if (items.length) {
    ScrollTrigger.batch(items, {
      start: 'top 91%',
      batchMax: 4,
      once: true,
      onEnter: batch => {
        batch.forEach(item => revealed.add(item));
        context.add(() => gsap.from(batch, {
          opacity: desktop ? 0.6 : 0.78,
          y: desktop ? 23 : 14,
          duration: desktop ? 0.62 : 0.44,
          stagger: 0.088,
          ease: 'power2.out',
          overwrite: 'auto',
        }));
      },
    });
  }

  for (const section of document.querySelectorAll<HTMLElement>('.site-section')) {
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

  const chapters = document.querySelector<HTMLElement>('#work');
  for (const fill of document.querySelectorAll<HTMLElement>('[data-chapter-progress]')) {
    if (!chapters) break;
    const vertical = fill.dataset.chapterProgress === 'y';
    const axis = vertical ? 'scaleY' : 'scaleX';
    gsap.fromTo(fill, { [axis]: 0 }, {
      [axis]: 1,
      transformOrigin: vertical ? 'center top' : 'left center',
      ease: 'none',
      scrollTrigger: { trigger: chapters, start: 'top 54%', end: 'bottom 54%', scrub: desktop ? 0.62 : true },
    });
  }
}

function trackReadingPosition() {
  const groups: { links: HTMLAnchorElement[]; markers: ScrollTrigger[]; current: Element | null; root?: ScrollTrigger }[] = [];
  for (const selector of ['.header-nav a[href^="#"]', 'a[data-chapter-link][href^="#"]']) {
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(selector))
      .filter(link => anchorTarget(link.hash));
    const targets = new Set(links.map(link => anchorTarget(link.hash)!));
    const isChapter = selector.includes('data-chapter-link');
    if (isChapter) {
      document.querySelectorAll<HTMLElement>('[data-project-chapter][id]').forEach(chapter => targets.add(chapter));
    }
    if (!targets.size) continue;
    const markers = Array.from(targets, target => ScrollTrigger.create({
      trigger: target,
      start: isChapter ? 'top 55%' : 'top 42%',
      end: 'bottom 42%',
    }));
    const work = isChapter ? document.getElementById('work') : null;
    const root = work ? ScrollTrigger.create({ trigger: work, start: 'top 55%', end: 'bottom 45%' }) : undefined;
    groups.push({ links, markers, current: null, root });
  }
  if (!groups.length) return;

  const update = (tracker: ScrollTrigger) => {
    const position = tracker.scroll();
    for (const group of groups) {
      let next: ScrollTrigger | undefined;
      if (!group.root || position <= group.root.end) {
        for (const marker of group.markers) {
          if (marker.start <= position && (!next || marker.start > next.start)) next = marker;
        }
      }
      const target = next?.trigger ?? null;
      if (target === group.current) continue;
      if (group.current?.hasAttribute('data-project-chapter')) group.current.removeAttribute('data-active');
      if (target?.hasAttribute('data-project-chapter')) target.setAttribute('data-active', 'true');
      group.current = target;
      for (const link of group.links) {
        if (target && link.hash === '#' + target.id) {
          link.setAttribute('aria-current', 'location');
          link.setAttribute('data-active', 'true');
        } else {
          link.removeAttribute('aria-current');
          link.removeAttribute('data-active');
        }
      }
    }
  };

  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: update });
  return () => {
    for (const { current, links } of groups) {
      if (current?.hasAttribute('data-project-chapter')) current.removeAttribute('data-active');
      for (const link of links) {
        link.removeAttribute('aria-current');
        link.removeAttribute('data-active');
      }
    }
  };
}

function attachTilt() {
  const cleanups: Array<() => void> = [];
  for (const visual of document.querySelectorAll<HTMLElement>('[data-tilt]')) {
    const surface = visual.parentElement ?? visual;
    const rotationX = gsap.quickTo(visual, 'rotationX', { duration: 0.4, ease: 'power2.out' });
    const rotationY = gsap.quickTo(visual, 'rotationY', { duration: 0.4, ease: 'power2.out' });
    gsap.set(visual, { transformPerspective: 900 });
    let box: DOMRect | undefined;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      box ??= surface.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = gsap.utils.clamp(-0.5, 0.5, (event.clientX - box.left) / box.width - 0.5);
      const y = gsap.utils.clamp(-0.5, 0.5, (event.clientY - box.top) / box.height - 0.5);
      rotationX(-y * 7);
      rotationY(x * 9);
    };
    const onLeave = () => {
      box = undefined;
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
  const revealed = new WeakSet<Element>();
  media.add({
    animated: '(prefers-reduced-motion: no-preference)',
    reduced: '(prefers-reduced-motion: reduce)',
    desktop: '(min-width: 901px) and (hover: hover) and (pointer: fine)',
  }, context => {
    const animated = Boolean(context.conditions?.animated);
    const desktop = animated && Boolean(context.conditions?.desktop);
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

    if (animated) initHero(desktop);
    const removeGuard = animated ? initGuardStory(desktop) : undefined;
    if (animated) {
      animateSections(desktop, revealed, context);
    }
    const removeTracking = trackReadingPosition();
    const removeTilt = desktop ? attachTilt() : null;
    const processBoard = document.querySelector<HTMLElement>('.process-board');
    const latest = document.querySelector('[data-latest-link]');
    let refreshFrame = 0;
    const resize = new ResizeObserver(() => {
      if (refreshFrame) return;
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = 0;
        ScrollTrigger.refresh();
      });
    });
    if (processBoard) resize.observe(processBoard);
    if (latest) resize.observe(latest);

    return () => {
      resize.disconnect();
      cancelAnimationFrame(refreshFrame);
      panelEntrance?.revert();
      panelEntrance = undefined;
      removeTracking?.();
      removeGuard?.();
      removeTilt?.();
      removeAnchors?.();
      if (smoother && ScrollSmoother.get() === smoother) smoother.kill();
    };
  });

  return () => media.revert();
}

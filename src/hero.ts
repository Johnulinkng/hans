import { gsap } from 'gsap';

export function initHero(desktop: boolean) {
  const hero = document.querySelector<HTMLElement>('.blue-hero');
  const stage = hero?.querySelector<HTMLElement>('[data-blue-stage]');
  const frame = stage?.querySelector<HTMLElement>('.blue-plate');
  const left = stage?.querySelector<HTMLElement>('.blue-ha');
  const right = stage?.querySelector<HTMLElement>('.blue-ns');
  const image = frame?.querySelector('img');
  if (!hero || !stage || !frame || !left || !right || !image) return;

  // Anchor both halves to the edges of the aperture. Keep every glyph on screen even at phone widths.
  const inset = 26;
  const gap = () => desktop ? 12 : 5;
  const distance = (open: boolean) => frame.offsetWidth * (open ? .5 : (.5 - inset / 100)) + gap();
  const letterScale = (half: HTMLElement, open: boolean) => {
    const space = stage.clientWidth / 2 - distance(open) - 4;
    return Math.min(1, Math.max(.2, space / Math.max(1, half.offsetWidth)));
  };

  gsap.set(stage, { attr: { 'data-aperture': 'scroll' } });
  const timeline = gsap.timeline({
    defaults: { ease: 'none', duration: 1 },
    scrollTrigger: {
      id: 'hans-portrait',
      trigger: hero,
      start: 'top top',
      end: () => '+=' + Math.round(stage.offsetHeight * (desktop ? .94 : .7)),
      pin: hero,
      scrub: true,
      invalidateOnRefresh: true,
    },
  });
  timeline
    .fromTo(frame, { clipPath: 'inset(8% 26% 8% 26%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }, 0)
    .fromTo(image, { scale: 1.06 }, { scale: 1 }, 0);
  for (const [half, direction] of [[left, -1], [right, 1]] as const) {
    timeline.fromTo(half,
      { x: () => direction * distance(false), scale: () => letterScale(half, false) },
      { x: () => direction * distance(true), scale: () => letterScale(half, true) },
      0,
    );
  }
}

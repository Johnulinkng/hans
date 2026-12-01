import { gsap } from 'gsap';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import './guard-story.css';

export function initGuardStory(desktop: boolean) {
  const story = document.querySelector<HTMLElement>('.guard-story');
  if (!desktop || !story) return;

  const track = story.querySelector<HTMLElement>('.guard-track');
  const deck = story.querySelector<HTMLElement>('.guard-deck');
  const frames = Array.from(story.querySelectorAll<HTMLElement>('.guard-frame'));
  const steps = Array.from(story.querySelectorAll<HTMLButtonElement>('.guard-steps button'));
  if (!track || !deck || frames.length !== 3 || steps.length !== frames.length) return;

  const media = gsap.matchMedia();
  media.add('(min-height: 660px) and (prefers-reduced-motion: no-preference)', () => {
    story.classList.add('guard-cinematic');
    const travel = () => track.offsetHeight - deck.offsetHeight;
    const stops = [0.04, 0.5, 0.96];
    const abort = new AbortController();
    let activeIndex = -1;

    const setStage = (progress: number) => {
      const current = progress < 0.29 ? 0 : progress < 0.73 ? 1 : 2;
      if (current === activeIndex) return;
      activeIndex = current;
      steps.forEach((step, index) => {
        if (index === current) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
    };

    // Moving the deck by the scrolled distance holds it beside the existing pinned chapter rail.
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: track,
        start: () => 'top ' + Math.max(80, (window.innerHeight - deck.offsetHeight) * 0.45) + 'px',
        end: () => '+=' + travel(),
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: self => setStage(self.progress),
        onRefresh: self => setStage(self.progress),
      },
    });
    timeline.fromTo(deck, { y: 0 }, { y: travel, duration: 1 }, 0);
    frames.slice(1).forEach((frame, index) => {
      timeline.fromTo(frame, { clipPath: 'inset(100% 0 0 0)' }, {
        clipPath: 'inset(0% 0 0 0)', duration: 0.24, ease: 'power1.inOut',
      }, index === 0 ? 0.17 : 0.61);
    });

    setStage(timeline.scrollTrigger?.progress ?? 0);
    steps.forEach((step, index) => step.addEventListener('click', () => {
      const trigger = timeline.scrollTrigger;
      if (!trigger) return;
      const position = trigger.start + (trigger.end - trigger.start) * stops[index];
      const smoother = ScrollSmoother.get();
      if (smoother) smoother.scrollTo(position, true);
      else window.scrollTo({ top: position, behavior: 'smooth' });
    }, { signal: abort.signal }));

    return () => {
      abort.abort();
      story.classList.remove('guard-cinematic');
      steps.forEach(step => step.removeAttribute('aria-current'));
    };
  });

  return () => media.revert();
}

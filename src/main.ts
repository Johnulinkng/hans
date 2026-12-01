import '@fontsource/archivo-black/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import './styles.css';
import './hero.css';
import { animateProcessPanel, initMotion } from './motion';

const tabList = document.querySelector<HTMLElement>('[data-process-tabs]');
const steps = Array.from(tabList?.querySelectorAll('button') ?? []);

if (tabList && steps.length > 0) {
  tabList.setAttribute('role', 'tablist');

  let currentStep = -1;
  const activate = (index: number, focus = false) => {
    for (const [stepIndex, button] of steps.entries()) {
      const selected = index === stepIndex;
      button.tabIndex = selected ? 0 : -1;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(selected));

      const panelId = button.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) {
        panel.hidden = !selected;
        panel.tabIndex = 0;
        panel.setAttribute('role', 'tabpanel');
        if (selected && currentStep >= 0 && currentStep !== index) animateProcessPanel(panel);
      }
    }
    currentStep = index;
    if (focus) steps[index].focus();
  };

  steps.forEach((button, index) => {
    button.addEventListener('click', () => activate(index));
    button.addEventListener('keydown', event => {
      const keys: Record<string, number> = {
        ArrowRight: (index + 1) % steps.length,
        ArrowLeft: (index + steps.length - 1) % steps.length,
        Home: 0,
        End: steps.length - 1,
      };
      const next = keys[event.key];
      if (next === undefined) return;
      event.preventDefault();
      activate(next, true);
    });
  });
  activate(0);
}

const knowledgeBase = 'https://johnulinkng.github.io/-ai-update-/';

async function loadLatestRecord() {
  const link = document.querySelector<HTMLAnchorElement>('[data-latest-link]');
  const date = document.querySelector<HTMLElement>('[data-latest-date]');
  const title = document.querySelector<HTMLElement>('[data-latest-title]');
  if (!link || !date || !title) return;

  try {
    const response = await fetch(new URL('data/records/index.json', knowledgeBase), {
      signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) return;
    const { records } = await response.json() as { records?: { date?: unknown; title?: unknown }[] };
    const latest = records?.[0];
    if (typeof latest?.date !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(latest.date) ||
        typeof latest.title !== 'string' || !latest.title.trim()) return;

    const next = new URL(knowledgeBase);
    next.searchParams.set('date', latest.date);
    link.href = next.href;
    date.textContent = latest.date.replaceAll('-', '.') + ' · 最新日报';
    title.textContent = latest.title.replace(/^AI 观察室日报[｜|]\s*/, '');
  } catch {
    // The static knowledge-base link stays available when its index cannot be read.
  }
}

void loadLatestRecord();
initMotion();

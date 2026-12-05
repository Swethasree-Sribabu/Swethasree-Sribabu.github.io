/* In-memory read and video events for the author's existing GoatCounter account.
   Link clicks use the existing tag's data-goatcounter-click binding. */
(() => {
  'use strict';
  if (window.__portfolioReadMarkers) return;
  window.__portfolioReadMarkers = true;

  const pending = new Map();
  const sent = new Set();
  const flush = () => {
    const counter = window.goatcounter;
    if (!counter || typeof counter.count !== 'function') return;
    for (const [path, title] of pending) {
      if (sent.has(path)) continue;
      sent.add(path);
      pending.delete(path);
      try {
        counter.count({ path, title, event: true });
      } catch (_) {
        sent.delete(path);
        pending.set(path, title);
        return;
      }
    }
  };

  const script = document.querySelector('script[data-goatcounter]');
  if (script) script.addEventListener('load', flush, { once: true });
  const queue = (path, title) => {
    if (!sent.has(path)) pending.set(path, title);
    flush();
  };

  document.querySelectorAll('video[data-video-event]').forEach(video => {
    const slug = video.dataset.videoEvent;
    video.addEventListener('play', () => queue(`video-${slug}-play`, `${slug}: play`));
    const progress = () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      // played is the union of ranges actually played: seeking past a section
      // does not count that section, and replays do not inflate coverage.
      let watched = 0;
      for (let i = 0; i < video.played.length; i++) {
        watched += video.played.end(i) - video.played.start(i);
      }
      for (const percent of [25, 50, 75, 100]) {
        const reached = percent === 100
          ? video.ended && watched >= video.duration - 0.5
          : watched / video.duration >= percent / 100;
        if (reached) queue(`video-${slug}-${percent}`, `${slug}: ${percent}% watched`);
      }
    };
    video.addEventListener('timeupdate', progress);
    video.addEventListener('ended', progress);
  });

  if (!('IntersectionObserver' in window)) { flush(); return; }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.5) continue;
      const target = entry.target;
      const path = target.dataset.readEvent;
      observer.unobserve(target);
      if (!sent.has(path)) pending.set(path, target.textContent.trim());
    }
    flush();
  }, { threshold: 0.5 });

  document.querySelectorAll('[data-read-event]').forEach(target => observer.observe(target));
  flush();
})();

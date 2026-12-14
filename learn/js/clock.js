/** Timers that freeze while a lesson is paused. */

export function createClock() {
  let paused = false;
  const timers = new Set();

  function arm(rec) {
    rec.start = performance.now();
    rec.armed = true;
    rec.id = setTimeout(() => {
      timers.delete(rec);
      rec.fn();
    }, Math.max(0, rec.remain));
  }

  return {
    after(ms, fn) {
      const rec = { remain: ms, fn, id: 0, start: 0, armed: false };
      rec.cancel = () => {
        clearTimeout(rec.id);
        timers.delete(rec);
      };
      timers.add(rec);
      if (!paused) arm(rec);
      return rec;
    },
    pause() {
      if (paused) return;
      paused = true;
      const now = performance.now();
      timers.forEach((rec) => {
        if (!rec.armed) return;
        clearTimeout(rec.id);
        rec.remain -= now - rec.start;
        if (rec.remain < 0) rec.remain = 0;
        rec.armed = false;
      });
    },
    resume() {
      if (!paused) return;
      paused = false;
      timers.forEach((rec) => arm(rec));
    },
    clear() {
      timers.forEach((rec) => clearTimeout(rec.id));
      timers.clear();
    },
    get paused() {
      return paused;
    },
  };
}

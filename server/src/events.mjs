// The tiny event bus behind ctx.on and ctx.emit. Listeners run straight away, in the order they were added; one that
// throws is logged and doesn't stop the rest. emit returns a promise that settles once async listeners are done.
export function createEvents(log) {
  const listeners = new Map();
  return {
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, []);
      listeners.get(event).push(fn);
    },
    emit(event, ...args) {
      const failed = (e) => log.error(`A listener for "${event}" failed`, e);
      const waits = [];
      for (const fn of [...(listeners.get(event) || [])]) {
        try {
          const r = fn(...args);
          if (typeof r?.then === 'function') waits.push(Promise.resolve(r).catch(failed));
        } catch (e) { failed(e); }
      }
      return Promise.all(waits).then(() => {});
    },
  };
}

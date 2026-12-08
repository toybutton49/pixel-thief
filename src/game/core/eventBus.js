/**
 * Decoupled EventBus for cross-system event communication.
 * Single source of truth for live telemetry, debug signals, and game events.
 */
class EventBus {
  constructor() {
    this.listeners = {};
    this.recentLog = [];
  }

  on(event, listener) {
    if (!this.listeners[event]) {
      this.listeners[event] = new Set();
    }
    this.listeners[event].add(listener);
    return () => {
      if (this.listeners[event]) {
        this.listeners[event].delete(listener);
      }
    };
  }

  emit(event, payload) {
    this.recentLog.push({
      event,
      timestamp: Date.now(),
      summary: `${event}: ${JSON.stringify(payload).slice(0, 72)}`,
    });
    if (this.recentLog.length > 24) {
      this.recentLog.shift();
    }
    const set = this.listeners[event];
    if (!set) return;
    for (const listener of set) {
      listener(payload);
    }
  }

  getRecentSignals() {
    return this.recentLog;
  }

  clear() {
    this.listeners = {};
    this.recentLog = [];
  }
}

export const gameEventBus = new EventBus();

import type { ComponentInstance } from '../shared/types';

/**
 * Async update scheduler — batches multiple setState calls into
 * a single reconciliation cycle using microtasks.
 *
 * This mirrors React's automatic batching behavior:
 *   setState(); setState(); setState(); → ONE rerender
 */

type FlushCallback = () => void;

let isFlushing = false;
let isScheduled = false;

/** Components queued for update */
const updateQueue = new Set<ComponentInstance>();

/** Post-render effect flush callbacks */
const effectFlushQueue: FlushCallback[] = [];

/** Schedule a component for batched update */
export function scheduleUpdate(component: ComponentInstance): void {
  if (component._destroyed) return;

  updateQueue.add(component);

  if (!isScheduled) {
    isScheduled = true;
    queueMicrotask(flushUpdates);
  }
}

/** Schedule post-render effect flush */
export function scheduleEffectFlush(callback: FlushCallback): void {
  effectFlushQueue.push(callback);
}

/** Flush all pending component updates */
function flushUpdates(): void {
  isScheduled = false;
  if (updateQueue.size === 0) return;

  isFlushing = true;

  const queue = Array.from(updateQueue);
  updateQueue.clear();

  for (const component of queue) {
    if (!component._destroyed) {
      component._rerender();
    }
  }

  isFlushing = false;

  // Flush effects after all renders complete
  flushEffects();
}

/** Flush pending useEffect callbacks */
function flushEffects(): void {
  const callbacks = effectFlushQueue.splice(0);
  for (const cb of callbacks) {
    cb();
  }
}

/** Check if we're currently inside a flush cycle */
export function isFlushScheduled(): boolean {
  return isScheduled || isFlushing;
}

/** Reset scheduler state (for testing) */
export function resetScheduler(): void {
  updateQueue.clear();
  effectFlushQueue.length = 0;
  isFlushing = false;
  isScheduled = false;
}

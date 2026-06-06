import type { EffectRecord } from '../shared/types';
import { shallowEqual } from '../shared/utils';
import { getCurrentComponent, getHookState } from './hookState';

/**
 * useEffect hook — runs side effects after render, with optional cleanup.
 *
 * Mirrors React's useEffect:
 *   useEffect(() => { ... return () => cleanup }, [deps])
 */
export function useEffect(
  effect: () => void | (() => void),
  deps?: unknown[],
): void {
  const component = getCurrentComponent();
  if (!component) {
    throw new Error('useEffect can only be called inside a component');
  }

  const hook = getHookState('effect');
  const hookIndex = component._hookIndex - 1;

  // Run on first mount (hook.deps unset) or when deps change
  const hasChanged = hook.deps === undefined || !shallowEqual(hook.deps, deps);

  if (hasChanged) {
    // Schedule effect for after render
    const record: EffectRecord = {
      hookIndex,
      create: effect,
      deps,
    };

    component._pendingEffects.push(record);
    hook.deps = deps;
  }
}

/** Flush pending effects for a component after render */
export function flushComponentEffects(component: import('../shared/types').ComponentInstance): void {
  const pending = component._pendingEffects.splice(0);

  for (const record of pending) {
    const hook = component._hooks[record.hookIndex];
    if (!hook) continue;

    // Run previous cleanup
    if (hook.cleanup) {
      hook.cleanup();
      hook.cleanup = undefined;
    }

    // Run new effect
    const cleanup = record.create();
    if (typeof cleanup === 'function') {
      hook.cleanup = cleanup;
    }
  }
}

/** Run all effect cleanups on component destroy */
export function cleanupComponentEffects(component: import('../shared/types').ComponentInstance): void {
  for (const hook of component._hooks) {
    if (hook?.type === 'effect' && hook.cleanup) {
      hook.cleanup();
      hook.cleanup = undefined;
    }
  }
}

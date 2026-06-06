import { getCurrentComponent, getHookState } from './hookState';
import { scheduleUpdate } from '../core/scheduler';

/**
 * useState hook — returns a state value and setter function.
 * State is stored per hook index on the component instance.
 */
export function useState<T>(initial: T): [T, (value: T | ((prev: T) => T)) => void] {
  const hook = getHookState('state');

  if (hook.value === undefined) {
    hook.value = initial;
  }

  const component = getCurrentComponent()!;

  const setValue = (value: T | ((prev: T) => T)) => {
    const next = typeof value === 'function'
      ? (value as (prev: T) => T)(hook.value as T)
      : value;

    if (!Object.is(hook.value, next)) {
      hook.value = next;
      scheduleUpdate(component);
    }
  };

  return [hook.value as T, setValue];
}

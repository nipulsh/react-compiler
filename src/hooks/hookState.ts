import type { ComponentInstance, HookState } from '../shared/types';

/** Current component being rendered — set during render phase */
let currentComponent: ComponentInstance | null = null;

/** Set the active component context for hooks */
export function setCurrentComponent(component: ComponentInstance | null): void {
  currentComponent = component;
}

/** Get the active component context */
export function getCurrentComponent(): ComponentInstance | null {
  return currentComponent;
}

/** Get or create hook state at the current index, advancing the cursor */
export function getHookState(type: HookState['type']): HookState {
  if (!currentComponent) {
    throw new Error('Hooks can only be called inside a component render');
  }

  const index = currentComponent._hookIndex;
  let hook = currentComponent._hooks[index];

  if (!hook) {
    hook = { type, value: undefined };
    currentComponent._hooks[index] = hook;
  }

  currentComponent._hookIndex++;
  return hook;
}

/** Reset hook index at the start of each render */
export function resetHookIndex(component: ComponentInstance): void {
  component._hookIndex = 0;
}

/** Run all effect cleanups for a component */
export function runHookCleanups(component: ComponentInstance): void {
  for (const hook of component._hooks) {
    if (hook?.cleanup) {
      hook.cleanup();
      hook.cleanup = undefined;
    }
  }
}

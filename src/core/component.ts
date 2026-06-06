import { cleanupComponentEffects, flushComponentEffects } from '../hooks/useEffect';
import { resetHookIndex, runHookCleanups, setCurrentComponent } from '../hooks/hookState';
import type { ComponentInstance, VNode, VNodeProps } from '../shared/types';
import { scheduleUpdate } from './scheduler';

/** Global rerender callback — set by reconciler */
let rerenderFn: ((instance: ComponentInstance) => void) | null = null;

export function setRerenderFn(fn: (instance: ComponentInstance) => void): void {
  rerenderFn = fn;
}

/**
 * Base Component class for stateful class components.
 *
 * Provides:
 *   - state management via setState()
 *   - lifecycle hooks (onMount, onUpdate, onDestroy)
 *   - automatic batched rerendering
 */
export class Component implements ComponentInstance {
  props: VNodeProps;
  state: Record<string, unknown> = {};
  _vnode?: VNode;
  _mounted = false;
  _destroyed = false;
  _hookIndex = 0;
  _hooks: import('../shared/types').HookState[] = [];
  _effects: import('../shared/types').EffectRecord[] = [];
  _pendingEffects: import('../shared/types').EffectRecord[] = [];

  _onMount?: () => void;
  _onUpdate?: (prevProps: VNodeProps, prevState: Record<string, unknown>) => void;
  _onDestroy?: () => void;
  _prevStateSnapshot: Record<string, unknown> | undefined;

  constructor(props: VNodeProps) {
    this.props = props;
  }

  setState(
    partial: Record<string, unknown> | ((prev: Record<string, unknown>) => Record<string, unknown>),
  ): void {
    if (this._destroyed) return;

    this._prevStateSnapshot = { ...this.state };
    const nextState = typeof partial === 'function'
      ? partial(this.state)
      : { ...this.state, ...partial };

    this.state = nextState;
    scheduleUpdate(this);
  }

  /** Override in subclasses */
  render(): VNode {
    throw new Error('Component.render() must be implemented');
  }

  /** Internal rerender triggered by scheduler */
  _rerender(): void {
    if (this._destroyed || !rerenderFn) return;
    rerenderFn(this);
  }

  /** Lifecycle: called after first mount */
  onMount(): void {
    this._onMount?.();
  }

  /** Lifecycle: called after each update */
  onUpdate(prevProps: VNodeProps, prevState: Record<string, unknown>): void {
    this._onUpdate?.(prevProps, prevState);
  }

  /** Lifecycle: called before unmount */
  onDestroy(): void {
    this._onDestroy?.();
    cleanupComponentEffects(this);
    runHookCleanups(this);
  }
}

/** Render a component instance and return its VNode tree */
export function renderComponent(instance: ComponentInstance): VNode {
  resetHookIndex(instance);
  setCurrentComponent(instance);
  const vnode = instance.render();
  setCurrentComponent(null);
  return vnode;
}

/** Check if a type is a class component */
export function isClassComponent(type: unknown): type is new (props: VNodeProps) => Component {
  return (
    typeof type === 'function' &&
    type.prototype instanceof Component
  );
}

/** Mount lifecycle for a component instance */
export function mountComponent(instance: ComponentInstance): void {
  if (!instance._mounted) {
    instance._mounted = true;
    instance.onMount?.();
    flushComponentEffects(instance);
  }
}

/** Update lifecycle for a component instance */
export function updateComponent(
  instance: ComponentInstance,
  prevProps: VNodeProps,
  prevState: Record<string, unknown>,
): void {
  const snapshot = instance._prevStateSnapshot ?? prevState;
  instance.onUpdate?.(prevProps, snapshot);
  instance._prevStateSnapshot = undefined;
  flushComponentEffects(instance);
}

/** Destroy lifecycle for a component instance */
export function destroyComponent(instance: ComponentInstance): void {
  if (!instance._destroyed) {
    instance._destroyed = true;
    instance.onDestroy?.();
  }
}

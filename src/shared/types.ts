import type { Component } from '../core/component';

/** Props bag attached to every VNode */
export type VNodeProps = Record<string, unknown>;

/** A virtual DOM node — the central data structure of the engine */
export interface VNode {
  type: string | symbol | ComponentType | typeof Component;
  props: VNodeProps;
  children: VNode[];
  key?: string | number;
  /** Reference to the real DOM node after mounting */
  el?: Node;
  /** Reference to the component instance (class or functional) */
  component?: ComponentInstance;
  /** Cached DOM anchor for fragments (first child) */
  anchor?: Node;
}

/** Functional component signature */
export type FunctionalComponent<P = VNodeProps> = (props: P) => VNode;

/** Class component constructor */
export type ClassComponent<P = VNodeProps> = new (props: P) => Component;

export type ComponentType<P = VNodeProps> =
  | FunctionalComponent<P>
  | ClassComponent<P>;

/** Unified component instance interface */
export interface ComponentInstance {
  props: VNodeProps;
  state: Record<string, unknown>;
  _vnode?: VNode;
  _mounted: boolean;
  _destroyed: boolean;
  _hookIndex: number;
  _hooks: HookState[];
  _effects: EffectRecord[];
  _pendingEffects: EffectRecord[];
  _onMount?: () => void;
  _onUpdate?: (prevProps: VNodeProps, prevState: Record<string, unknown>) => void;
  _onDestroy?: () => void;
  _prevStateSnapshot?: Record<string, unknown>;
  onMount?(): void;
  onUpdate?(prevProps: VNodeProps, prevState: Record<string, unknown>): void;
  onDestroy?(): void;
  setState(partial: Record<string, unknown> | ((prev: Record<string, unknown>) => Record<string, unknown>)): void;
  render(): VNode;
  _rerender(): void;
}

/** Internal hook state stored per component instance */
export interface HookState {
  type: 'effect' | 'state' | 'ref';
  value: unknown;
  deps?: unknown[];
  cleanup?: () => void;
}

/** Effect record for scheduling useEffect runs */
export interface EffectRecord {
  hookIndex: number;
  create: () => void | (() => void);
  deps?: unknown[];
  cleanup?: () => void;
}

/** Patch operation result */
export interface PatchResult {
  vnode: VNode;
  replaced: boolean;
}

/** Child reconciliation patch flags */
export const enum PatchFlags {
  TEXT = 1,
  PROPS = 2,
  FULL = 4,
  KEYED = 8,
}

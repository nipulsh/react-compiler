import { TEXT } from './constants';
import type { VNode } from './types';

/** Flatten nested arrays and filter out nullish children */
export function normalizeChildren(children: unknown[]): VNode[] {
  const result: VNode[] = [];

  for (const child of children) {
    if (child == null || child === false || child === true) continue;

    if (Array.isArray(child)) {
      result.push(...normalizeChildren(child));
    } else if (isVNode(child)) {
      result.push(child);
    } else {
      // Coerce primitives to text VNodes
      result.push({
        type: TEXT,
        props: { nodeValue: String(child) },
        children: [],
      } as VNode);
    }
  }

  return result;
}

/** Type guard for VNode objects */
export function isVNode(value: unknown): value is VNode {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    'props' in value &&
    'children' in value
  );
}

/** Shallow equality check for dependency arrays */
export function shallowEqual(a: unknown[] | undefined, b: unknown[] | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) return false;
  }
  return true;
}

/** Shallow merge two objects */
export function assign<T extends Record<string, unknown>>(target: T, source: Record<string, unknown>): T {
  return Object.assign(target, source);
}

/** Check if a vnode type is a component (function or class) */
export function isComponentType(type: VNode['type']): boolean {
  return typeof type === 'function';
}

/** Check if vnode represents a text node */
export function isTextVNode(vnode: VNode): boolean {
  return vnode.type === TEXT;
}

/** Get the DOM parent for a vnode, handling fragments */
export function getParentEl(vnode: VNode): Element | null {
  if (!vnode.el) return null;
  const parent = vnode.el.parentNode;
  return parent instanceof Element ? parent : null;
}

/**
 * Compute the longest increasing subsequence of indices.
 * Used in keyed reconciliation to minimize DOM moves.
 */
export function longestIncreasingSubsequence(arr: number[]): number[] {
  const n = arr.length;
  if (n === 0) return [];

  const p = new Array<number>(n).fill(-1);
  const result: number[] = [];

  for (let i = 0; i < n; i++) {
    const x = arr[i];
    if (result.length === 0 || arr[result[result.length - 1]] < x) {
      p[i] = result.length > 0 ? result[result.length - 1] : -1;
      result.push(i);
    } else {
      let lo = 0;
      let hi = result.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (arr[result[mid]] < x) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }
      if (arr[result[lo]] >= x) {
        if (lo > 0) p[i] = result[lo - 1];
        result[lo] = i;
      }
    }
  }

  // Reconstruct LIS
  let k = result[result.length - 1];
  const lis: number[] = [];
  while (k >= 0) {
    lis.unshift(k);
    k = p[k];
  }
  return lis;
}

/** Escape HTML for SSR */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Check if a tag is an SVG element */
export function isSvgTag(tag: string): boolean {
  const SVG_TAGS = new Set([
    'svg', 'path', 'circle', 'rect', 'line', 'polyline',
    'polygon', 'ellipse', 'g', 'defs', 'clipPath', 'use', 'text', 'tspan',
  ]);
  return SVG_TAGS.has(tag);
}

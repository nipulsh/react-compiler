import { FRAGMENT } from '../shared/constants';
import type { VNode, VNodeProps } from '../shared/types';
import { createVNode } from './vnode';

/**
 * Hyperscript factory — creates VNodes from tag, props, and children.
 *
 * Usage:
 *   h('div', { class: 'box' }, h('h1', {}, 'Hello'))
 *   h('div', { class: 'box' }, ['child1', 'child2'])
 *   h(MyComponent, { name: 'world' })
 */
export function h(
  type: VNode['type'],
  props?: VNodeProps | null,
  ...children: unknown[]
): VNode {
  // Handle overloaded call: h(type, props, child1, child2, ...)
  // Also handle: h(type, props, [child1, child2])
  let normalizedChildren: unknown[];

  if (children.length === 1 && Array.isArray(children[0])) {
    normalizedChildren = children[0] as unknown[];
  } else {
    normalizedChildren = children;
  }

  return createVNode(type, props ?? null, normalizedChildren);
}

/** JSX Fragment factory */
export function Fragment(props: { children?: unknown }): VNode {
  const children = props.children;
  if (Array.isArray(children)) {
    return createVNode(FRAGMENT, {}, children);
  }
  return createVNode(FRAGMENT, {}, children != null ? [children] : []);
}

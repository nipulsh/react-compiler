import { FRAGMENT, TEXT } from '../shared/constants';
import type { VNode, VNodeProps } from '../shared/types';
import { normalizeChildren } from '../shared/utils';

/**
 * Create a virtual DOM node.
 * This is the fundamental building block — every element, component,
 * text node, and fragment is represented as a VNode.
 */
export function createVNode(
  type: VNode['type'],
  props: VNodeProps | null,
  children: unknown[],
  key?: string | number,
): VNode {
  const normalizedProps = props ?? {};
  const normalizedChildren = normalizeChildren(children);

  // Extract key from props if not passed explicitly
  const vnodeKey = key ?? (normalizedProps.key as string | number | undefined);
  if (vnodeKey !== undefined) {
    delete normalizedProps.key;
  }

  return {
    type,
    props: normalizedProps,
    children: normalizedChildren,
    key: vnodeKey,
  };
}

/** Create a text VNode from a string */
export function createTextVNode(text: string): VNode {
  return createVNode(TEXT, { nodeValue: text }, []);
}

/** Create a fragment VNode (no wrapper DOM element) */
export function createFragment(children: unknown[]): VNode {
  return createVNode(FRAGMENT, {}, children);
}

/** Clone a VNode (shallow — children are shared) */
export function cloneVNode(vnode: VNode, extraProps?: VNodeProps): VNode {
  return {
    ...vnode,
    props: { ...vnode.props, ...extraProps },
    children: vnode.children,
    el: undefined,
    component: undefined,
    anchor: undefined,
  };
}

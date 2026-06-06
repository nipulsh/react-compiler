import type { VNode } from '../shared/types';
import { EventDelegator } from '../dom/events';
import { patch, setRootContainer, setRootVNode } from './reconciler';

/** Root event delegator instance */
let delegator: EventDelegator | null = null;

export function getDelegator(): EventDelegator | null {
  return delegator;
}

/**
 * Mount a VNode tree into a container DOM element.
 * Creates real DOM nodes, attaches props/events, and recurses into children.
 */
export function mount(vnode: VNode, container: Element): VNode {
  if (!delegator) {
    delegator = new EventDelegator(container);
  }

  setRootContainer(container);
  const result = patch(null, vnode, container) ?? vnode;
  setRootVNode(result);
  return result;
}

/** Re-export unmount from reconciler internals */
export { patch as unmountPatch } from './reconciler';

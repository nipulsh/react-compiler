import { FRAGMENT, TEXT } from '../shared/constants';
import type { ComponentInstance, VNode } from '../shared/types';
import { isComponentType, isSvgTag } from '../shared/utils';
import { EventDelegator } from '../dom/events';
import { createDomElement } from '../dom/createElement';
import { attachEvents } from '../dom/events';
import { patchProps } from '../dom/props';
import {
  destroyComponent,
  isClassComponent,
  mountComponent,
  renderComponent,
  setRerenderFn,
  updateComponent,
} from './component';
import { reconcileChildren, isSameVNodeType, isTextNode, isFragment } from './diff';
import { scheduleUpdate } from './scheduler';
import { cleanupComponentEffects } from '../hooks/useEffect';
import { runHookCleanups } from '../hooks/hookState';

/** Previously rendered VNode tree at root */
let rootVNode: VNode | null = null;

/** Set root container reference */
export function setRootContainer(_container: Element): void {
  // Reserved for future root-level features (SSR hydration, etc.)
}

/** Get current root vnode */
export function getRootVNode(): VNode | null {
  return rootVNode;
}

/** Set root vnode after render */
export function setRootVNode(vnode: VNode | null): void {
  rootVNode = vnode;
}

// Wire up component rerender to reconciler
setRerenderFn(rerenderComponent);

/**
 * Rerender a component instance in-place.
 * Called by the scheduler after batched setState calls.
 */
export function rerenderComponent(instance: ComponentInstance): void {
  const vnode = instance._vnode;
  if (!vnode || !vnode.el) return;

  const container = vnode.el.parentNode;
  if (!container) return;

  const prevProps = { ...instance.props };
  const prevState = { ...instance.state };

  const newRendered = renderComponent(instance);
  const oldChild = vnode.children[0] ?? null;

  const patched = patch(oldChild, newRendered, container);
  vnode.children = patched ? [patched] : [];
  vnode.el = patched?.el ?? vnode.el;

  if (instance._mounted) {
    updateComponent(instance, prevProps, prevState);
  } else {
    mountComponent(instance);
  }
}

/**
 * Core patch function — diffs old vs new VNode and applies minimal DOM updates.
 */
export function patch(
  oldVNode: VNode | null,
  newVNode: VNode | null,
  container: Node,
): VNode | null {
  // Unmount
  if (newVNode === null) {
    if (oldVNode) unmountVNode(oldVNode);
    return null;
  }

  // Mount
  if (oldVNode === null) {
    return mountVNode(newVNode, container);
  }

  // Different types — replace
  if (!isSameVNodeType(oldVNode, newVNode)) {
    unmountVNode(oldVNode);
    return mountVNode(newVNode, container);
  }

  // Same type — patch in place
  return patchVNode(oldVNode, newVNode, container);
}

function patchVNode(oldVNode: VNode, newVNode: VNode, container: Node): VNode {
  // Component
  if (isComponentType(oldVNode.type)) {
    return patchComponent(oldVNode, newVNode, container);
  }

  // Text
  if (isTextNode(oldVNode)) {
    const el = oldVNode.el as Text;
    if (el && oldVNode.props.nodeValue !== newVNode.props.nodeValue) {
      el.nodeValue = String(newVNode.props.nodeValue ?? '');
    }
    newVNode.el = oldVNode.el;
    return newVNode;
  }

  // Fragment
  if (isFragment(oldVNode)) {
    newVNode.el = oldVNode.el;
    newVNode.anchor = oldVNode.anchor;
    newVNode.children = reconcileChildren(
      container,
      oldVNode.children,
      newVNode.children,
      patch,
    );
    return newVNode;
  }

  // Element
  if (typeof oldVNode.type === 'string') {
    const el = oldVNode.el as Element;
    const isSvg = isSvgTag(oldVNode.type);

    newVNode.el = el;
    patchProps(el, oldVNode, newVNode, isSvg);
    attachEvents(newVNode, el);

    newVNode.children = reconcileChildren(
      el,
      oldVNode.children,
      newVNode.children,
      patch,
    );

    return newVNode;
  }

  return newVNode;
}

function patchComponent(oldVNode: VNode, newVNode: VNode, container: Node): VNode {
  const instance = oldVNode.component!;
  const prevProps = { ...instance.props };
  const prevState = { ...instance.state };

  instance.props = newVNode.props;
  newVNode.component = instance;
  instance._vnode = newVNode;

  const newRendered = renderComponent(instance);
  const oldChild = oldVNode.children[0] ?? null;

  const patched = patch(oldChild, newRendered, container);
  newVNode.children = patched ? [patched] : [];
  newVNode.el = patched?.el ?? oldVNode.el;

  updateComponent(instance, prevProps, prevState);
  return newVNode;
}

function mountVNode(vnode: VNode, container: Node, isSvgContext = false): VNode {
  if (isComponentType(vnode.type)) {
    return mountComponentVNode(vnode, container);
  }

  if (vnode.type === TEXT) {
    const el = createDomElement(vnode);
    container.appendChild(el);
    return vnode;
  }

  if (vnode.type === FRAGMENT) {
    const anchor = createDomElement(vnode);
    container.appendChild(anchor);
    for (const child of vnode.children) {
      mountVNode(child, container, isSvgContext);
    }
    return vnode;
  }

  if (typeof vnode.type === 'string') {
    const isSvg = isSvgContext || isSvgTag(vnode.type);
    const el = createDomElement(vnode, isSvg);
    container.appendChild(el);
    for (const child of vnode.children) {
      mountVNode(child, el, isSvg);
    }
    return vnode;
  }

  return vnode;
}

function mountComponentVNode(vnode: VNode, container: Node): VNode {
  const { type, props } = vnode;

  let instance: ComponentInstance;

  if (isClassComponent(type)) {
    instance = new type(props);
  } else if (typeof type === 'function') {
    instance = createFunctionalInstance(type as (props: import('../shared/types').VNodeProps) => VNode, props);
  } else {
    return vnode;
  }

  vnode.component = instance;
  instance._vnode = vnode;
  instance._rerender = () => rerenderComponent(instance);

  const rendered = renderComponent(instance);
  const mounted = mountVNode(rendered, container);

  vnode.children = mounted ? [mounted] : [];
  vnode.el = mounted?.el;

  mountComponent(instance);
  return vnode;
}

function createFunctionalInstance(
  fn: (props: import('../shared/types').VNodeProps) => VNode,
  props: import('../shared/types').VNodeProps,
): ComponentInstance {
  const instance: ComponentInstance = {
    props,
    state: {},
    _mounted: false,
    _destroyed: false,
    _hookIndex: 0,
    _hooks: [],
    _effects: [],
    _pendingEffects: [],
    onMount() {},
    onUpdate() {},
    onDestroy() {
      cleanupComponentEffects(instance);
      runHookCleanups(instance);
    },
    setState(partial) {
      this._prevStateSnapshot = { ...this.state };
      const next = typeof partial === 'function'
        ? partial(this.state)
        : { ...this.state, ...partial };
      this.state = next;
      scheduleUpdate(this);
    },
    render() {
      return fn(this.props);
    },
    _rerender() {
      rerenderComponent(instance);
    },
  };
  return instance;
}

function unmountVNode(vnode: VNode): void {
  if (vnode.component) {
    destroyComponent(vnode.component);
  }

  if (vnode.type === FRAGMENT) {
    for (const child of vnode.children) {
      unmountVNode(child);
    }
    if (vnode.el?.parentNode) {
      vnode.el.parentNode.removeChild(vnode.el);
    }
    return;
  }

  if (vnode.type === TEXT) {
    if (vnode.el?.parentNode) {
      vnode.el.parentNode.removeChild(vnode.el);
    }
    return;
  }

  if (isComponentType(vnode.type)) {
    for (const child of vnode.children) {
      unmountVNode(child);
    }
    return;
  }

  if (typeof vnode.type === 'string') {
    for (const child of vnode.children) {
      unmountVNode(child);
    }
    if (vnode.el) {
      EventDelegator.removeHandlers(vnode.el);
      vnode.el.parentNode?.removeChild(vnode.el);
    }
  }
}

import { FRAGMENT, SVG_NAMESPACE, TEXT } from '../shared/constants';
import type { VNode } from '../shared/types';
import { isSvgTag } from '../shared/utils';
import { attachEvents } from './events';
import { setProps } from './props';

/**
 * Create a real DOM node from a VNode.
 * Handles HTML elements, SVG elements, text nodes, and fragments.
 */
export function createDomElement(vnode: VNode, isSvgContext = false): Node {
  const { type, props } = vnode;

  // Text node
  if (type === TEXT) {
    const text = document.createTextNode(String(props.nodeValue ?? ''));
    vnode.el = text;
    return text;
  }

  // Fragment — no DOM node, return a comment anchor
  if (type === FRAGMENT) {
    const anchor = document.createComment('fragment');
    vnode.el = anchor;
    vnode.anchor = anchor;
    return anchor;
  }

  if (typeof type !== 'string') {
    throw new Error(`createDomElement: invalid element type ${String(type)}`);
  }

  const isSvg = isSvgContext || isSvgTag(type);
  let el: Element;

  if (isSvg) {
    el = document.createElementNS(SVG_NAMESPACE, type);
  } else {
    el = document.createElement(type);
  }

  setProps(el, vnode, isSvg);
  attachEvents(vnode, el);
  vnode.el = el;

  return el;
}

/** Create DOM for all children and append to parent */
export function createChildren(
  parentVnode: VNode,
  container: Node,
  isSvgContext = false,
): void {
  for (const child of parentVnode.children) {
    const childEl = createDomElement(child, isSvgContext);
    const childIsSvg = isSvgContext || (typeof child.type === 'string' && isSvgTag(child.type));

    if (child.type === FRAGMENT) {
      mountFragmentChildren(child, container, childIsSvg);
    } else if (child.type === TEXT) {
      container.appendChild(childEl);
    } else if (typeof child.type === 'string') {
      container.appendChild(childEl);
      if (child.children.length > 0) {
        createChildren(child, childEl, childIsSvg);
      }
    }
  }
}

/** Mount fragment children into a container */
export function mountFragmentChildren(
  fragment: VNode,
  container: Node,
  isSvgContext = false,
): void {
  for (const child of fragment.children) {
    const childEl = createDomElement(child, isSvgContext);
    const childIsSvg = isSvgContext || (typeof child.type === 'string' && isSvgTag(child.type));

    if (child.type === FRAGMENT) {
      mountFragmentChildren(child, container, childIsSvg);
    } else {
      container.appendChild(childEl);
      if (typeof child.type === 'string' && child.children.length > 0) {
        createChildren(child, childEl, childIsSvg);
      }
    }
  }
}

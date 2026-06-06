import type { VNode } from '../shared/types';
import { mount, getDelegator } from './mount';
import { patch, getRootVNode, setRootVNode, setRootContainer } from './reconciler';
import { escapeHtml, isComponentType, isSvgTag } from '../shared/utils';
import { FRAGMENT, TEXT } from '../shared/constants';
import { isClassComponent } from './component';

/**
 * Render entry point — mounts or updates a VNode tree in a container.
 *
 * First call: full mount
 * Subsequent calls: patch existing tree
 */
export function render(vnode: VNode, container: Element): void {
  setRootContainer(container);

  const prevVNode = getRootVNode();

  if (prevVNode === null) {
    const mounted = mount(vnode, container);
    setRootVNode(mounted);
  } else {
    const patched = patch(prevVNode, vnode, container);
    setRootVNode(patched);
  }
}

/**
 * Server-side rendering — serialize a VNode tree to an HTML string.
 * Stretch goal implementation.
 */
export function renderToString(vnode: VNode): string {
  return serializeVNode(vnode);
}

function serializeVNode(vnode: VNode): string {
  if (isComponentType(vnode.type)) {
    let rendered: VNode;
    if (isClassComponent(vnode.type)) {
      const instance = new vnode.type(vnode.props);
      rendered = instance.render();
    } else if (typeof vnode.type === 'function') {
      rendered = (vnode.type as (props: import('../shared/types').VNodeProps) => VNode)(vnode.props);
    } else {
      return '';
    }
    return serializeVNode(rendered);
  }

  if (vnode.type === TEXT) {
    return escapeHtml(String(vnode.props.nodeValue ?? ''));
  }

  if (vnode.type === FRAGMENT) {
    return vnode.children.map(serializeVNode).join('');
  }

  if (typeof vnode.type !== 'string') return '';

  const tag = vnode.type;
  const isSvg = isSvgTag(tag);
  const propsStr = serializeProps(vnode.props, isSvg);
  const childrenStr = vnode.children.map(serializeVNode).join('');

  const voidElements = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img',
    'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
  ]);

  if (voidElements.has(tag)) {
    return `<${tag}${propsStr} />`;
  }

  return `<${tag}${propsStr}>${childrenStr}</${tag}>`;
}

function serializeProps(props: Record<string, unknown>, _isSvg: boolean): string {
  const parts: string[] = [];

  for (const [key, value] of Object.entries(props)) {
    if (key === 'children' || key === 'key' || key.startsWith('on')) continue;
    if (value == null || value === false) continue;

    const attrName = key === 'className' ? 'class' : key === 'htmlFor' ? 'for' : key;

    if (value === true) {
      parts.push(` ${attrName}`);
    } else if (key === 'style' && typeof value === 'object') {
      const styleStr = Object.entries(value as Record<string, string>)
        .map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}:${v}`)
        .join(';');
      parts.push(` style="${escapeHtml(styleStr)}"`);
    } else {
      parts.push(` ${attrName}="${escapeHtml(String(value))}"`);
    }
  }

  return parts.join('');
}

/** Destroy the renderer — cleanup event delegation */
export function destroy(_container: Element): void {
  getDelegator()?.destroy();
  setRootVNode(null);
}

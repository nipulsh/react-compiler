import { XLINK_NAMESPACE } from '../shared/constants';
import type { VNode } from '../shared/types';
import { isEventProp } from './events';

/** Map JSX/React-style prop names to DOM attribute names */
const ATTR_ALIASES: Record<string, string> = {
  className: 'class',
  htmlFor: 'for',
  tabIndex: 'tabindex',
};

/** SVG attribute names that use camelCase in JSX but lowercase in DOM */
const SVG_ATTR_MAP: Record<string, string> = {
  viewBox: 'viewBox',
  preserveAspectRatio: 'preserveAspectRatio',
  clipPath: 'clip-path',
  fillOpacity: 'fill-opacity',
  strokeWidth: 'stroke-width',
  strokeOpacity: 'stroke-opacity',
  xlinkHref: 'href',
};

/** Set a single property/attribute on a DOM element */
export function setProp(el: Element, key: string, value: unknown, isSvg = false): void {
  // Skip event handlers — handled by event delegation
  if (isEventProp(key)) return;

  // Handle ref callback
  if (key === 'ref') {
    if (typeof value === 'function') {
      (value as (el: Element) => void)(el);
    }
    return;
  }

  // Handle style object
  if (key === 'style' && typeof value === 'object' && value !== null) {
    const style = (el as HTMLElement).style;
    const styleObj = value as Record<string, string>;
    for (const [prop, val] of Object.entries(styleObj)) {
      style.setProperty(
        prop.replace(/([A-Z])/g, '-$1').toLowerCase(),
        val,
      );
    }
    return;
  }

  const attrName = isSvg
    ? (SVG_ATTR_MAP[key] ?? key)
    : (ATTR_ALIASES[key] ?? key);

  if (value == null || value === false) {
    removeProp(el, key, isSvg);
    return;
  }

  if (key === 'dangerouslySetInnerHTML' && typeof value === 'object' && value !== null) {
    (el as HTMLElement).innerHTML = (value as { __html: string }).__html;
    return;
  }

  // Boolean attributes
  if (value === true) {
    el.setAttribute(attrName, '');
    if (attrName in el) {
      (el as unknown as Record<string, unknown>)[attrName] = true;
    }
    return;
  }

  // SVG xlink:href
  if (isSvg && key === 'xlinkHref') {
    el.setAttributeNS(XLINK_NAMESPACE, 'href', String(value));
    return;
  }

  // Properties that exist on the element object
  if (!isSvg && attrName in el) {
    try {
      (el as unknown as Record<string, unknown>)[attrName] = value;
      return;
    } catch {
      // fall through to setAttribute
    }
  }

  el.setAttribute(attrName, String(value));
}

/** Remove a property/attribute from a DOM element */
export function removeProp(el: Element, key: string, isSvg = false): void {
  if (isEventProp(key) || key === 'ref') return;

  const attrName = isSvg
    ? (SVG_ATTR_MAP[key] ?? key)
    : (ATTR_ALIASES[key] ?? key);

  if (key === 'style') {
    (el as HTMLElement).style.cssText = '';
    return;
  }

  if (!isSvg && attrName in el) {
    try {
      (el as unknown as Record<string, unknown>)[attrName] = '';
    } catch {
      // ignore
    }
  }

  el.removeAttribute(attrName);
}

/** Apply all props from a vnode to a DOM element */
export function setProps(el: Element, vnode: VNode, isSvg = false): void {
  for (const [key, value] of Object.entries(vnode.props)) {
    if (key === 'children' || key === 'key') continue;
    setProp(el, key, value, isSvg);
  }
}

/** Diff and patch props between old and new vnodes */
export function patchProps(el: Element, oldVNode: VNode, newVNode: VNode, isSvg = false): void {
  const oldProps = oldVNode.props;
  const newProps = newVNode.props;

  // Remove or update changed props
  for (const key of Object.keys(oldProps)) {
    if (key === 'children' || key === 'key') continue;
    if (!(key in newProps)) {
      removeProp(el, key, isSvg);
    }
  }

  // Add or update new props
  for (const [key, value] of Object.entries(newProps)) {
    if (key === 'children' || key === 'key') continue;
    if (oldProps[key] !== value) {
      setProp(el, key, value, isSvg);
    }
  }
}

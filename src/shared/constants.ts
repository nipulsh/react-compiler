/** Fragment sentinel type — groups children without a wrapper DOM node */
export const FRAGMENT = Symbol('fragment');

/** Text node sentinel type */
export const TEXT = Symbol('text');

/** SVG namespace URI for createElementNS */
export const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** XLink namespace for SVG xlink:href */
export const XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink';

/** Known SVG tag names that require createElementNS */
export const SVG_TAGS = new Set([
  'svg',
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'ellipse',
  'g',
  'defs',
  'clipPath',
  'use',
  'text',
  'tspan',
]);

/** Event types we delegate at the root container */
export const DELEGATED_EVENTS = new Set([
  'click',
  'input',
  'change',
  'keydown',
  'keyup',
  'keypress',
  'mousedown',
  'mouseup',
  'focus',
  'blur',
  'submit',
]);

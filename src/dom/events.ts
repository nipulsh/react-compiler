import { DELEGATED_EVENTS } from '../shared/constants';
import type { VNode } from '../shared/types';

/** Map from DOM node → event type → handler */
type HandlerMap = WeakMap<Node, Map<string, EventListener>>;

/** Root container → delegated listener registry */
const rootListeners = new WeakMap<Element, Map<string, EventListener>>();
const nodeHandlers: HandlerMap = new WeakMap();

/**
 * Centralized event delegation system.
 * Instead of attaching a listener per element, we attach ONE listener
 * per event type on the root container and dispatch manually.
 */
export class EventDelegator {
  private root: Element;

  constructor(root: Element) {
    this.root = root;
    this.setupDelegation();
  }

  private setupDelegation(): void {
    const listeners = new Map<string, EventListener>();

    for (const eventType of DELEGATED_EVENTS) {
      const listener = (nativeEvent: Event) => {
        this.dispatch(nativeEvent);
      };
      this.root.addEventListener(eventType, listener, false);
      listeners.set(eventType, listener);
    }

    rootListeners.set(this.root, listeners);
  }

  /** Walk up from target to root, invoking matching handlers */
  private dispatch(nativeEvent: Event): void {
    let target = nativeEvent.target as Node | null;

    while (target && target !== this.root) {
      const handlers = nodeHandlers.get(target);
      if (handlers) {
        const handler = handlers.get(nativeEvent.type);
        if (handler) {
          handler.call(target, nativeEvent);
        }
      }
      target = target.parentNode;
    }
  }

  /** Register an event handler on a specific DOM node */
  static setHandler(node: Node, eventType: string, handler: EventListener): void {
    let handlers = nodeHandlers.get(node);
    if (!handlers) {
      handlers = new Map();
      nodeHandlers.set(node, handlers);
    }
    handlers.set(eventType, handler);
  }

  /** Remove all handlers for a node (on unmount) */
  static removeHandlers(node: Node): void {
    nodeHandlers.delete(node);
  }

  /** Tear down root listeners */
  destroy(): void {
    const listeners = rootListeners.get(this.root);
    if (listeners) {
      for (const [eventType, listener] of listeners) {
        this.root.removeEventListener(eventType, listener, false);
      }
      rootListeners.delete(this.root);
    }
  }
}

/** Extract event prop name → native event type (onClick → click) */
export function getEventName(prop: string): string | null {
  if (!prop.startsWith('on') || prop.length < 3) return null;
  const event = prop.slice(2);
  // onClick → click, onKeyDown → keydown
  return event.charAt(0).toLowerCase() + event.slice(1);
}

/** Check if a prop is an event handler */
export function isEventProp(prop: string): boolean {
  return prop.startsWith('on') && prop.length > 2 && prop[2] === prop[2].toUpperCase();
}

/** Attach event handlers from vnode props to a DOM node */
export function attachEvents(vnode: VNode, el: Node): void {
  const props = vnode.props;
  for (const key of Object.keys(props)) {
    if (isEventProp(key)) {
      const eventType = getEventName(key);
      const handler = props[key];
      if (eventType && typeof handler === 'function') {
        EventDelegator.setHandler(el, eventType, handler as EventListener);
      }
    }
  }
}

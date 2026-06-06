import { h } from '../core/h';
import type { VNode, VNodeProps } from '../shared/types';
import { Component } from '../core/component';

export type RouteConfig = {
  path: string;
  component: (props: VNodeProps) => VNode;
};

/**
 * Tiny client-side router using the History API.
 * Stretch goal — swaps components on navigation without full page reload.
 */
export class Router extends Component {
  private routes: RouteConfig[];
  private currentPath: string;

  constructor(props: VNodeProps & { routes: RouteConfig[] }) {
    super(props);
    this.routes = props.routes;
    this.currentPath = window.location.pathname;
    this.handlePopState = this.handlePopState.bind(this);
  }

  onMount(): void {
    window.addEventListener('popstate', this.handlePopState);
  }

  onDestroy(): void {
    window.removeEventListener('popstate', this.handlePopState);
  }

  private handlePopState(): void {
    this.currentPath = window.location.pathname;
    this.setState({ _path: this.currentPath });
  }

  navigate(path: string): void {
    window.history.pushState({}, '', path);
    this.currentPath = path;
    this.setState({ _path: path });
  }

  render(): VNode {
    const path = (this.state._path as string) ?? this.currentPath;
    const route = this.routes.find(r => matchRoute(r.path, path));

    if (!route) {
      return h('div', { class: 'not-found' }, ['404 — Not Found']);
    }

    return route.component({ ...this.props, router: this });
  }
}

/** Simple path matching with :param support */
function matchRoute(pattern: string, path: string): boolean {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = path.split('/').filter(Boolean);

  if (patternParts.length !== pathParts.length) return false;

  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) continue;
    if (patternParts[i] !== pathParts[i]) return false;
  }

  return true;
}

/** Link component for navigation */
export function Link(props: VNodeProps & { to: string; router: Router }): VNode {
  const { to, router, children } = props;
  return h('a', {
    href: to,
    onClick: (e: Event) => {
      e.preventDefault();
      router.navigate(to);
    },
  }, Array.isArray(children) ? children : [children]);
}

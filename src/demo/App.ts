import { h } from '../core/h';
import { Component } from '../core/component';
import { Counter, CounterFC } from './Counter';
import { TodoApp } from './TodoApp';

/** Root application component */
export class App extends Component {
  state = { tab: 'todo' as 'todo' | 'counter' | 'svg' };

  setTab(tab: 'todo' | 'counter' | 'svg'): void {
    this.setState({ tab });
  }

  render() {
    const tab = this.state.tab as string;

    return h('div', { class: 'app' }, [
      h('header', { class: 'app-header' }, [
        h('h1', {}, ['⚛ My Own React']),
        h('p', { class: 'subtitle' }, ['A Virtual DOM engine built from scratch']),
        h('nav', { class: 'nav-tabs' }, [
          h('button', {
            class: tab === 'todo' ? 'tab active' : 'tab',
            onClick: () => this.setTab('todo'),
          }, ['Todo App']),
          h('button', {
            class: tab === 'counter' ? 'tab active' : 'tab',
            onClick: () => this.setTab('counter'),
          }, ['Counters']),
          h('button', {
            class: tab === 'svg' ? 'tab active' : 'tab',
            onClick: () => this.setTab('svg'),
          }, ['SVG Demo']),
        ]),
      ]),
      h('main', { class: 'app-main' }, [
        tab === 'todo' ? h(TodoApp, {}) : null,
        tab === 'counter' ? h('div', { class: 'counters-grid' }, [
          h(Counter, {}),
          h(CounterFC, { initial: 10 }),
        ]) : null,
        tab === 'svg' ? h(SvgDemo, {}) : null,
      ]),
      h('footer', { class: 'app-footer' }, [
        'Built with a custom Virtual DOM engine — no React used',
      ]),
    ]);
  }
}

/** SVG rendering demo */
function SvgDemo() {
  return h('div', { class: 'svg-demo' }, [
    h('h2', {}, ['SVG Support']),
    h('p', {}, ['Rendered with createElementNS:']),
    h('svg', {
      viewBox: '0 0 200 200',
      width: '200',
      height: '200',
      class: 'demo-svg',
    }, [
      h('circle', { cx: '100', cy: '100', r: '80', fill: '#61dafb', opacity: '0.3' }),
      h('circle', { cx: '100', cy: '100', r: '50', fill: 'none', stroke: '#61dafb', strokeWidth: '3' }),
      h('path', {
        d: 'M 60 100 L 90 130 L 140 70',
        fill: 'none',
        stroke: '#61dafb',
        strokeWidth: '4',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }),
    ]),
  ]);
}

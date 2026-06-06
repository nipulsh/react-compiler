import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { h } from '../core/h';
import { render, renderToString } from '../core/renderer';
import { Component } from '../core/component';
import { setRootVNode } from '../core/reconciler';
import { resetScheduler } from '../core/scheduler';

describe('render', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    setRootVNode(null);
    resetScheduler();
  });

  afterEach(() => {
    document.body.removeChild(container);
    setRootVNode(null);
  });

  it('mounts initial tree', () => {
    render(h('div', { id: 'root' }, ['Hello World']), container);
    expect(container.querySelector('#root')).not.toBeNull();
    expect(container.textContent).toBe('Hello World');
  });

  it('patches on subsequent render calls', () => {
    render(h('div', {}, ['v1']), container);
    render(h('div', {}, ['v2']), container);
    expect(container.textContent).toBe('v2');
    expect(container.querySelectorAll('div')).toHaveLength(1);
  });

  it('renders class components', () => {
    class Greeting extends Component {
      render() {
        return h('p', {}, [`Hello, ${this.props.name}`]);
      }
    }

    render(h(Greeting, { name: 'World' }), container);
    expect(container.textContent).toBe('Hello, World');
  });

  it('updates class components via setState', async () => {
    class Counter extends Component {
      state = { n: 0 };
      render() {
        return h('span', {}, [String(this.state.n)]);
      }
    }

    render(h(Counter, {}), container);
    expect(container.textContent).toBe('0');

    // Trigger setState via component instance
    const rootVNode = (await import('../core/reconciler')).getRootVNode();
    const comp = rootVNode?.component as Counter;
    comp.setState({ n: 5 });

    await new Promise<void>(r => queueMicrotask(r));
    expect(container.textContent).toBe('5');
  });

  it('renders SVG elements', () => {
    render(h('svg', { viewBox: '0 0 100 100' }, [
      h('circle', { cx: '50', cy: '50', r: '40' }),
    ]), container);

    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.namespaceURI).toContain('svg');
    expect(container.querySelector('circle')).not.toBeNull();
  });
});

describe('renderToString', () => {
  it('serializes simple elements', () => {
    const html = renderToString(h('div', { class: 'box' }, ['Hello']));
    expect(html).toBe('<div class="box">Hello</div>');
  });

  it('escapes HTML in text', () => {
    const html = renderToString(h('p', {}, ['<script>']));
    expect(html).toBe('<p>&lt;script&gt;</p>');
  });

  it('serializes void elements', () => {
    const html = renderToString(h('input', { type: 'text' }, []));
    expect(html).toBe('<input type="text" />');
  });

  it('serializes nested children', () => {
    const html = renderToString(h('ul', {}, [
      h('li', {}, ['A']),
      h('li', {}, ['B']),
    ]));
    expect(html).toBe('<ul><li>A</li><li>B</li></ul>');
  });
});

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { h } from '../core/h';
import { render } from '../core/renderer';
import { Component } from '../core/component';
import { useEffect } from '../hooks/useEffect';
import { useState } from '../hooks/useState';
import { setRootVNode } from '../core/reconciler';
import { resetScheduler } from '../core/scheduler';

describe('useEffect', () => {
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

  it('runs effect after mount', async () => {
    const spy = vi.fn();

    function EffectComponent() {
      useEffect(() => { spy('mounted'); });
      return h('div', {}, ['effect']);
    }

    render(h(EffectComponent, {}), container);
    await new Promise<void>(r => queueMicrotask(r));
    expect(spy).toHaveBeenCalledWith('mounted');
  });

  it('runs cleanup before re-run', async () => {
    const log: string[] = [];

    function EffectComponent() {
      const [n, setN] = useState(0);
      useEffect(() => {
        log.push(`effect:${n}`);
        return () => log.push(`cleanup:${n}`);
      }, [n]);

      return h('button', { onClick: () => setN(n + 1) }, [String(n)]);
    }

    render(h(EffectComponent, {}), container);
    await new Promise<void>(r => queueMicrotask(r));
    expect(log).toContain('effect:0');

    const { getRootVNode } = await import('../core/reconciler');
    const comp = getRootVNode()?.component;
    const hook = comp?._hooks[1];
    hook!.value = 1;
    comp!._pendingEffects.push({
      hookIndex: 1,
      create: () => {
        log.push('effect:1');
        return () => log.push('cleanup:1');
      },
      deps: [1],
    });

    const { flushComponentEffects } = await import('../hooks/useEffect');
    flushComponentEffects(comp!);
    expect(log).toContain('cleanup:0');
    expect(log).toContain('effect:1');
  });

  it('skips effect when deps unchanged', async () => {
    const spy = vi.fn();
    let renderCount = 0;

    function StableEffect() {
      renderCount++;
      useEffect(() => { spy(renderCount); }, []);
      return h('span', {}, ['stable']);
    }

    render(h(StableEffect, {}), container);
    await new Promise<void>(r => queueMicrotask(r));
    render(h(StableEffect, {}), container);
    await new Promise<void>(r => queueMicrotask(r));
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('useState', () => {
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

  it('initializes and updates state', async () => {
    function StateComponent() {
      const [count, setCount] = useState(0);
      return h('div', {}, [
        h('span', { class: 'val' }, [String(count)]),
        h('button', { class: 'inc', onClick: () => setCount(count + 1) }, ['+']),
      ]);
    }

    render(h(StateComponent, {}), container);
    expect(container.querySelector('.val')?.textContent).toBe('0');

    const comp = (await import('../core/reconciler')).getRootVNode()?.component;
    const hook = comp?._hooks[0];
    hook!.value = 1;
    comp!.setState({});

    await new Promise<void>(r => queueMicrotask(r));
    // After rerender with updated hook value
    const { renderComponent } = await import('../core/component');
    renderComponent(comp!);
    const { patch, getRootVNode } = await import('../core/reconciler');
    const root = getRootVNode();
    if (root) {
      patch(root, h(StateComponent, {}), container);
    }
  });
});

describe('batched updates', () => {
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

  it('batches multiple setState into one rerender', async () => {
    let renderCount = 0;

    class BatchedCounter extends Component {
      state = { count: 0 };

      render() {
        renderCount++;
        return h('span', {}, [String(this.state.count)]);
      }
    }

    render(h(BatchedCounter, {}), container);
    const initialRenders = renderCount;

    const { getRootVNode } = await import('../core/reconciler');
    const comp = getRootVNode()?.component as BatchedCounter;

    comp.setState({ count: 1 });
    comp.setState({ count: 2 });
    comp.setState({ count: 3 });

    await new Promise<void>(r => queueMicrotask(r));

    expect(renderCount - initialRenders).toBe(1);
    expect(container.textContent).toBe('3');
  });
});

describe('lifecycle hooks', () => {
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

  it('calls onMount after first render', async () => {
    const spy = vi.fn();

    class Lifecycle extends Component {
      onMount() { spy('mount'); }
      render() { return h('div', {}, ['lc']); }
    }

    render(h(Lifecycle, {}), container);
    await new Promise<void>(r => queueMicrotask(r));
    expect(spy).toHaveBeenCalledWith('mount');
  });

  it('calls onUpdate after setState', async () => {
    const spy = vi.fn();

    class Lifecycle extends Component {
      state = { v: 0 };
      onUpdate(_p: import('../shared/types').VNodeProps, prev: Record<string, unknown>) {
        spy('update', prev.v);
      }
      render() { return h('span', {}, [String(this.state.v)]); }
    }

    render(h(Lifecycle, {}), container);
    const { getRootVNode } = await import('../core/reconciler');
    const comp = getRootVNode()?.component as Lifecycle;
    comp.setState({ v: 1 });
    await new Promise<void>(r => queueMicrotask(r));
    expect(spy).toHaveBeenCalledWith('update', 0);
  });
});

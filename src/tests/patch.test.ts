import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { h } from '../core/h';
import { patch } from '../core/patch';
import { setRootVNode } from '../core/reconciler';
import { resetScheduler } from '../core/scheduler';

describe('patch', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    setRootVNode(null);
    resetScheduler();
  });

  afterEach(() => {
    document.body.removeChild(container);
    container.innerHTML = '';
    setRootVNode(null);
  });

  it('mounts a new vnode', () => {
    const vnode = h('div', { class: 'box' }, ['Hello']);
    const result = patch(null, vnode, container);
    expect(container.querySelector('.box')).not.toBeNull();
    expect(container.textContent).toBe('Hello');
    expect(result?.el).toBeDefined();
  });

  it('updates text content', () => {
    const old = patch(null, h('p', {}, ['Hello']), container);
    patch(old, h('p', {}, ['World']), container);
    expect(container.textContent).toBe('World');
  });

  it('updates props', () => {
    const old = patch(null, h('div', { class: 'a' }, []), container);
    patch(old, h('div', { class: 'b' }, []), container);
    expect(container.querySelector('.b')).not.toBeNull();
    expect(container.querySelector('.a')).toBeNull();
  });

  it('removes props', () => {
    const old = patch(null, h('div', { id: 'test' }, []), container);
    patch(old, h('div', {}, []), container);
    expect(container.querySelector('#test')).toBeNull();
  });

  it('replaces different node types', () => {
    const old = patch(null, h('div', {}, ['div']), container);
    patch(old, h('span', {}, ['span']), container);
    expect(container.querySelector('span')).not.toBeNull();
    expect(container.querySelector('div')).toBeNull();
  });

  it('unmounts when newVNode is null', () => {
    const old = patch(null, h('div', {}, ['content']), container);
    patch(old, null, container);
    expect(container.innerHTML).toBe('');
  });

  it('adds children', () => {
    const old = patch(null, h('ul', {}, []), container);
    patch(old, h('ul', {}, [
      h('li', {}, ['A']),
      h('li', {}, ['B']),
    ]), container);
    expect(container.querySelectorAll('li')).toHaveLength(2);
  });

  it('removes children', () => {
    const old = patch(null, h('ul', {}, [
      h('li', {}, ['A']),
      h('li', {}, ['B']),
      h('li', {}, ['C']),
    ]), container);
    patch(old, h('ul', {}, [
      h('li', {}, ['A']),
    ]), container);
    expect(container.querySelectorAll('li')).toHaveLength(1);
  });
});

describe('keyed reconciliation', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    setRootVNode(null);
  });

  afterEach(() => {
    document.body.removeChild(container);
    setRootVNode(null);
  });

  it('reorders keyed list items', () => {
    const old = patch(null, h('ul', {}, [
      h('li', { key: 'a' }, ['A']),
      h('li', { key: 'b' }, ['B']),
      h('li', { key: 'c' }, ['C']),
    ]), container);

    patch(old, h('ul', {}, [
      h('li', { key: 'c' }, ['C']),
      h('li', { key: 'a' }, ['A']),
      h('li', { key: 'b' }, ['B']),
    ]), container);

    const items = container.querySelectorAll('li');
    expect(items[0].textContent).toBe('C');
    expect(items[1].textContent).toBe('A');
    expect(items[2].textContent).toBe('B');
  });

  it('inserts keyed items', () => {
    const old = patch(null, h('ul', {}, [
      h('li', { key: 'a' }, ['A']),
      h('li', { key: 'c' }, ['C']),
    ]), container);

    patch(old, h('ul', {}, [
      h('li', { key: 'a' }, ['A']),
      h('li', { key: 'b' }, ['B']),
      h('li', { key: 'c' }, ['C']),
    ]), container);

    const items = container.querySelectorAll('li');
    expect(items).toHaveLength(3);
    expect(items[1].textContent).toBe('B');
  });

  it('deletes keyed items', () => {
    const old = patch(null, h('ul', {}, [
      h('li', { key: 'a' }, ['A']),
      h('li', { key: 'b' }, ['B']),
      h('li', { key: 'c' }, ['C']),
    ]), container);

    patch(old, h('ul', {}, [
      h('li', { key: 'a' }, ['A']),
    ]), container);

    expect(container.querySelectorAll('li')).toHaveLength(1);
  });
});

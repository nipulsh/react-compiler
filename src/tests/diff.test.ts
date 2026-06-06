import { describe, it, expect } from 'vitest';
import { h } from '../core/h';
import { isSameVNodeType, getPatchFlag } from '../core/diff';
import { createVNode } from '../core/vnode';
import { TEXT } from '../shared/constants';

describe('VNode creation', () => {
  it('creates element vnodes', () => {
    const vnode = h('div', { class: 'box' }, ['Hello']);
    expect(vnode.type).toBe('div');
    expect(vnode.props.class).toBe('box');
    expect(vnode.children).toHaveLength(1);
    expect(vnode.children[0].props.nodeValue).toBe('Hello');
  });

  it('normalizes nested children', () => {
    const vnode = h('ul', {}, [
      h('li', { key: 1 }, ['A']),
      h('li', { key: 2 }, ['B']),
    ]);
    expect(vnode.children).toHaveLength(2);
    expect(vnode.children[0].key).toBe(1);
  });

  it('extracts key from props', () => {
    const vnode = h('div', { key: 'abc' }, []);
    expect(vnode.key).toBe('abc');
    expect(vnode.props.key).toBeUndefined();
  });

  it('creates text vnodes from primitives', () => {
    const vnode = h('span', {}, ['hello']);
    expect(vnode.children[0].type).toBe(TEXT);
    expect(vnode.children[0].props.nodeValue).toBe('hello');
  });

  it('filters null/false children', () => {
    const vnode = h('div', {}, ['a', null, false, 'b']);
    expect(vnode.children).toHaveLength(2);
  });
});

describe('isSameVNodeType', () => {
  it('matches same tag', () => {
    const a = h('div', {}, []);
    const b = h('div', {}, []);
    expect(isSameVNodeType(a, b)).toBe(true);
  });

  it('rejects different tags', () => {
    const a = h('div', {}, []);
    const b = h('span', {}, []);
    expect(isSameVNodeType(a, b)).toBe(false);
  });

  it('matches keyed nodes with same key', () => {
    const a = h('li', { key: 1 }, ['a']);
    const b = h('li', { key: 1 }, ['b']);
    expect(isSameVNodeType(a, b)).toBe(true);
  });

  it('rejects keyed nodes with different keys', () => {
    const a = h('li', { key: 1 }, ['a']);
    const b = h('li', { key: 2 }, ['a']);
    expect(isSameVNodeType(a, b)).toBe(false);
  });
});

describe('getPatchFlag', () => {
  it('detects text changes', () => {
    const old = createVNode(TEXT, { nodeValue: 'hello' }, []);
    const neo = createVNode(TEXT, { nodeValue: 'world' }, []);
    expect(getPatchFlag(old, neo)).toBe('text');
  });

  it('detects no change for identical text', () => {
    const old = createVNode(TEXT, { nodeValue: 'hello' }, []);
    const neo = createVNode(TEXT, { nodeValue: 'hello' }, []);
    expect(getPatchFlag(old, neo)).toBe('none');
  });

  it('detects prop changes', () => {
    const old = h('div', { class: 'a' }, []);
    const neo = h('div', { class: 'b' }, []);
    expect(getPatchFlag(old, neo)).toBe('props');
  });
});

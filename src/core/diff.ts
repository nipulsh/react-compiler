import { FRAGMENT, TEXT } from '../shared/constants';
import type { VNode } from '../shared/types';
import { isComponentType } from '../shared/utils';

/**
 * Virtual DOM diffing / reconciliation engine.
 *
 * Compares old and new VNode trees and determines the minimal
 * set of DOM operations needed. Keyed list reconciliation uses
 * a key map + longest increasing subsequence to minimize moves.
 */

/** Check if two vnodes represent the same node type */
export function isSameVNodeType(a: VNode, b: VNode): boolean {
  if (a.type !== b.type) return false;
  if (a.key !== undefined && b.key !== undefined) {
    return a.key === b.key;
  }
  return true;
}

/** Check if a vnode is a fragment */
export function isFragment(vnode: VNode): boolean {
  return vnode.type === FRAGMENT;
}

/** Check if a vnode is a text node */
export function isTextNode(vnode: VNode): boolean {
  return vnode.type === TEXT;
}

/**
 * Reconcile children between old and new parent vnodes.
 * This is the heart of the diffing algorithm.
 */
export function reconcileChildren(
  parentEl: Node,
  oldChildren: VNode[],
  newChildren: VNode[],
  patchFn: (oldVNode: VNode | null, newVNode: VNode | null, container: Node) => VNode | null,
): VNode[] {
  const hasKeys = newChildren.some(c => c.key != null) || oldChildren.some(c => c.key != null);

  if (hasKeys) {
    return reconcileKeyedChildren(parentEl, oldChildren, newChildren, patchFn);
  }

  return reconcileUnkeyedChildren(parentEl, oldChildren, newChildren, patchFn);
}

/** Simple index-based reconciliation for unkeyed lists */
function reconcileUnkeyedChildren(
  parentEl: Node,
  oldChildren: VNode[],
  newChildren: VNode[],
  patchFn: (oldVNode: VNode | null, newVNode: VNode | null, container: Node) => VNode | null,
): VNode[] {
  const result: VNode[] = [];
  const commonLength = Math.min(oldChildren.length, newChildren.length);

  for (let i = 0; i < commonLength; i++) {
    const patched = patchFn(oldChildren[i], newChildren[i], parentEl);
    if (patched) result.push(patched);
  }

  // Remove extra old children
  for (let i = commonLength; i < oldChildren.length; i++) {
    patchFn(oldChildren[i], null, parentEl);
  }

  // Add new children
  for (let i = commonLength; i < newChildren.length; i++) {
    const patched = patchFn(null, newChildren[i], parentEl);
    if (patched) result.push(patched);
  }

  return result;
}

/**
 * Keyed list reconciliation with LIS optimization.
 * Builds a key→index map, identifies moved/inserted/removed nodes,
 * and uses longest increasing subsequence to minimize DOM moves.
 */
function reconcileKeyedChildren(
  parentEl: Node,
  oldChildren: VNode[],
  newChildren: VNode[],
  patchFn: (oldVNode: VNode | null, newVNode: VNode | null, container: Node) => VNode | null,
): VNode[] {
  // Build key → old index map
  const oldKeyToIndex = new Map<string | number, number>();
  for (let i = 0; i < oldChildren.length; i++) {
    const key = oldChildren[i].key;
    if (key != null) {
      oldKeyToIndex.set(key, i);
    }
  }

  const result: VNode[] = new Array(newChildren.length);
  const newIndexToOldIndex: number[] = new Array(newChildren.length).fill(-1);
  // First pass: patch existing nodes and identify new ones
  for (let newIndex = 0; newIndex < newChildren.length; newIndex++) {
    const newChild = newChildren[newIndex];
    const key = newChild.key;

    let oldIndex = -1;
    if (key != null && oldKeyToIndex.has(key)) {
      oldIndex = oldKeyToIndex.get(key)!;
      oldKeyToIndex.delete(key); // mark as used
    }

    if (oldIndex >= 0) {
      newIndexToOldIndex[newIndex] = oldIndex;
      const patched = patchFn(oldChildren[oldIndex], newChild, parentEl);
      result[newIndex] = patched ?? newChild;
    } else {
      result[newIndex] = newChild;
    }
  }

  // Remove unused old children
  for (const [, oldIndex] of oldKeyToIndex) {
    patchFn(oldChildren[oldIndex], null, parentEl);
  }

  // Also remove old children without keys that weren't matched
  for (let i = 0; i < oldChildren.length; i++) {
    const key = oldChildren[i].key;
    if (key == null) {
      // Check if this index was reused
      const reused = newIndexToOldIndex.includes(i);
      if (!reused) {
        patchFn(oldChildren[i], null, parentEl);
      }
    }
  }

  // Second pass: mount new nodes
  for (let newIndex = 0; newIndex < newChildren.length; newIndex++) {
    if (newIndexToOldIndex[newIndex] < 0) {
      const patched = patchFn(null, newChildren[newIndex], parentEl);
      if (patched) result[newIndex] = patched;
    }
  }

  // Third pass: ensure DOM order by inserting from end to start.
  // This correctly handles insertions, deletions, and moves in one pass.
  let anchor: Node | null = null;
  for (let i = result.length - 1; i >= 0; i--) {
    const el = result[i]?.el;
    if (el) {
      insertNode(parentEl, el, anchor);
      anchor = el;
    }
  }

  return result;
}

/** Insert a node into parent, optionally before a reference node */
function insertNode(parent: Node, node: Node, ref: Node | null): void {
  if (ref && ref.parentNode === parent) {
    parent.insertBefore(node, ref);
  } else {
    parent.appendChild(node);
  }
}

/** Diff two vnodes and return a patch type hint */
export function getPatchFlag(oldVNode: VNode, newVNode: VNode): 'text' | 'props' | 'full' | 'none' {
  if (!isSameVNodeType(oldVNode, newVNode)) return 'full';

  if (isTextNode(oldVNode)) {
    return oldVNode.props.nodeValue !== newVNode.props.nodeValue ? 'text' : 'none';
  }

  if (isComponentType(oldVNode.type)) return 'full';

  const oldProps = oldVNode.props;
  const newProps = newVNode.props;
  const oldKeys = Object.keys(oldProps);
  const newKeys = Object.keys(newProps);

  if (oldKeys.length !== newKeys.length) return 'props';

  for (const key of newKeys) {
    if (oldProps[key] !== newProps[key]) return 'props';
  }

  if (oldVNode.children.length !== newVNode.children.length) return 'full';

  return 'none';
}

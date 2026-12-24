/* Pure helpers over the form tree: steps[].fields[] and node.columns[][].
   A "container id" is `step:<stepId>` or `col:<nodeId>:<columnIndex>`.
   Functions mutate, so call them on Immer drafts or clones. */
import { uid } from './fieldTypes';

export const clone = (v) => JSON.parse(JSON.stringify(v));

export function walk(list, fn) {
  list.forEach((node, index) => {
    fn(node, list, index);
    node.columns?.forEach((col) => walk(col, fn));
  });
}

export const allNodes = (form) => {
  const out = [];
  form.steps.forEach((s) => walk(s.fields, (n) => out.push(n)));
  return out;
};

export function findNode(form, id) {
  let found = null;
  form.steps.forEach((s) => walk(s.fields, (node, list, index) => {
    if (node.id === id) found = { node, list, index };
  }));
  return found;
}

export function getContainer(form, containerId) {
  const [kind, id, col] = containerId.split(':');
  if (kind === 'step') return form.steps.find((s) => s.id === id)?.fields || null;
  return findNode(form, id)?.node.columns?.[Number(col)] || null;
}

const contains = (node, id) => node.id === id
  || !!node.columns?.some((c) => c.some((child) => contains(child, id)));

export function insertNode(form, containerId, index, node) {
  const list = getContainer(form, containerId);
  if (!list) return false;
  list.splice(Math.max(0, Math.min(index ?? list.length, list.length)), 0, node);
  return true;
}

/** Move a node; `index` refers to the target list *before* the node is removed. */
export function moveNode(form, id, containerId, index) {
  const src = findNode(form, id);
  if (!src) return false;
  const [kind, ownerId] = containerId.split(':');
  if (kind === 'col' && contains(src.node, ownerId)) return false; // no dropping into itself
  const target = getContainer(form, containerId);
  if (!target) return false;
  let at = index ?? target.length;
  if (target === src.list && src.index < at) at -= 1;
  src.list.splice(src.index, 1);
  target.splice(Math.max(0, Math.min(at, target.length)), 0, src.node);
  return true;
}

export function reassignIds(node) {
  node.id = uid();
  node.columns?.forEach((c) => c.forEach(reassignIds));
  return node;
}

export function cloneSteps(steps) {
  return clone(steps).map((s) => ({ ...s, id: uid('step'), fields: s.fields.map(reassignIds) }));
}

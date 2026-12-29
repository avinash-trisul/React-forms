import { describe, it, expect } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { JSDOM, VirtualConsole } from 'jsdom';
import { formBuilderReducer, editorActions as ed, createForm, openForm, saveForm, duplicateForm, deleteForm, saveTemplate } from '../src/features/formBuilder/store';
import { configureFormsApi, createMockApi } from '../src/features/formBuilder/api/formsApi';
import { createField, FIELD_TYPES } from '../src/features/formBuilder/model/fieldTypes';
import { validateValue } from '../src/features/formBuilder/model/validation';
import { BUILTIN_TEMPLATES } from '../src/features/formBuilder/model/templates';
import { allNodes, findNode } from '../src/features/formBuilder/model/tree';
import { generateHtml } from '../src/features/formBuilder/render/exportHtml';
import { dropTarget } from '../src/features/formBuilder/editor/DesignWorkspace';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const setup = async (source) => {
  configureFormsApi(createMockApi({ storage: memory(), delay: 0 }));
  const store = configureStore({ reducer: { formBuilder: formBuilderReducer } });
  const { payload } = await store.dispatch(createForm(source));
  await store.dispatch(openForm(payload.id));
  const form = () => store.getState().formBuilder.editor.present;
  return { store, form, root: () => form().steps[0].fields };
};

describe('store and tree', () => {
  it('adds, nests, moves, duplicates, deletes, undoes and redoes', async () => {
    const { store, form, root } = await setup();
    const d = store.dispatch;
    d(ed.addField({ type: 'text' }));
    d(ed.addField({ type: 'columns2' }));
    const [text, cols] = root();
    d(ed.moveField({ id: text.id, containerId: `col:${cols.id}:1` }));
    expect(root()).toHaveLength(1);
    expect(root()[0].columns[1][0].id).toBe(text.id);
    // a container cannot be dropped inside itself
    d(ed.moveField({ id: cols.id, containerId: `col:${cols.id}:0` }));
    expect(root()[0].id).toBe(cols.id);
    d(ed.duplicateField(cols.id));
    expect(new Set(allNodes(form()).map((n) => n.id)).size).toBe(4);
    d(ed.deleteField(cols.id));
    expect(root()).toHaveLength(1);
    d(ed.undo()); expect(root()).toHaveLength(2);
    d(ed.redo()); expect(root()).toHaveLength(1);
  });
  it('reorders in one list and keeps typing as a single undo step', async () => {
    const { store, form, root } = await setup();
    const d = store.dispatch;
    ['text', 'email', 'date'].forEach((type) => d(ed.addField({ type })));
    const [a, b, c] = root().map((n) => n.id);
    d(ed.moveField({ id: a, containerId: `step:${form().steps[0].id}`, index: 3 }));
    expect(root().map((n) => n.id)).toEqual([b, c, a]);
    ['H', 'He', 'Hel'].forEach((label) => d(ed.updateField({ id: a, patch: { label } })));
    d(ed.undo());
    expect(findNode(form(), a).node.label).toBe('Single Line Text');
  });
  it('handles steps', async () => {
    const { store, form, root } = await setup();
    store.dispatch(ed.addField({ type: 'text' }));
    const id = root()[0].id;
    store.dispatch(ed.addStep());
    store.dispatch(ed.setStepIndex(0));
    store.dispatch(ed.moveFieldToStep({ id, stepId: form().steps[1].id }));
    expect(form().steps[1].fields[0].id).toBe(id);
  });
  it('saves, reopens, duplicates, templates and deletes', async () => {
    const { store, form } = await setup();
    const id = form().id;
    store.dispatch(ed.addField({ type: 'rating' }));
    store.dispatch(ed.setName('Saved one'));
    await store.dispatch(saveForm({ status: 'published' }));
    expect(store.getState().formBuilder.editor.dirty).toBe(false);
    await store.dispatch(openForm(id));
    expect(form().name).toBe('Saved one');
    expect(form().status).toBe('published');
    expect(form().steps[0].fields[0].type).toBe('rating');
    const copy = await store.dispatch(duplicateForm(id));
    expect(copy.payload.status).toBe('draft');
    const tpl = await store.dispatch(saveTemplate({ name: 'T', form: form() }));
    expect(tpl.payload.form.steps[0].fields).toHaveLength(1);
    await store.dispatch(deleteForm(id));
    expect(store.getState().formBuilder.library.forms.map((f) => f.id)).toEqual([copy.payload.id]);
  });
});

describe('drop position', () => {
  const rect = { top: 100, height: 40 };
  it('goes before or after by pointer half', () => {
    const data = { kind: 'node', id: 'x', containerId: 'step:s', index: 2 };
    expect(dropTarget(data, 105, rect).index).toBe(2);
    expect(dropTarget(data, 135, rect).index).toBe(3);
    expect(dropTarget({ kind: 'container', containerId: 'col:a:0' }, 0, rect).containerId).toBe('col:a:0');
  });
});

describe('validation', () => {
  const f = (type, extra) => createField(type, extra);
  it('checks each rule', () => {
    expect(validateValue(f('email', { required: true }), '')).toBe('This field is required');
    expect(validateValue(f('email'), 'nope')).toMatch(/valid email/);
    expect(validateValue(f('email'), '')).toBe('');
    expect(validateValue(f('url'), 'javascript:alert(1)')).toMatch(/valid URL/);
    expect(validateValue(f('text', { validation: { minLength: 3 } }), 'ab')).toMatch(/at least 3/);
    expect(validateValue(f('number', { validation: { max: 5 } }), '9')).toMatch(/at most 5/);
    expect(validateValue(f('checkbox', { validation: { maxSelect: 1 } }), ['a', 'b'])).toMatch(/no more than 1/);
    expect(validateValue(f('file', { accept: '.pdf' }), [{ name: 'a.exe', size: 1, type: '' }])).toMatch(/accepted/);
    expect(validateValue(f('name', { required: true }), { first: 'A', last: '' })).toMatch(/both/);
  });
});

/** Run exported HTML the way a browser would. */
export function open(html) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => errors.push(e.message));
  const dom = new JSDOM(html, { runScripts: 'dangerously', virtualConsole: vc });
  return { doc: dom.window.document, win: dom.window, errors };
}

describe('exported HTML', () => {
  it('renders every element type and every template without script errors', async () => {
    const { store, form } = await setup();
    Object.keys(FIELD_TYPES).forEach((type) => store.dispatch(ed.addField({ type })));
    const forms = [form(), ...BUILTIN_TEMPLATES.map((t) => ({ ...t.build(), customHtml: null }))];
    forms.forEach((one) => {
      const { doc, errors } = open(generateHtml(one));
      expect(errors).toEqual([]);
      expect(doc.querySelector('[data-submit]')).not.toBeNull();
    });
  });
  it('validates, pages through steps and submits', () => {
    const job = BUILTIN_TEMPLATES.find((t) => t.id === 'builtin_job').build();
    job.steps[1].fields = job.steps[1].fields.filter((n) => n.type !== 'file');
    const { doc, errors } = open(generateHtml(job));
    const next = doc.querySelector('[data-next]');
    next.click();
    expect(doc.querySelector('[data-step="0"]').hidden).toBe(false);
    expect(doc.body.textContent).toContain('This field is required');
    const set = (selector, value) => { doc.querySelector(selector).value = value; };
    const [name, , phone] = job.steps[0].fields.flatMap((n) => (n.columns ? [n.columns[0][0], n.columns[1][0]] : [n])).slice(0, 3);
    const email = job.steps[0].fields[1].columns[0][0];
    set(`[name="${name.id}.first"]`, 'Asha'); set(`[name="${name.id}.last"]`, 'Rao');
    set(`[name="${email.id}"]`, 'asha@example.com'); set(`[name="${job.steps[0].fields[1].columns[1][0].id}"]`, '+91 98765 43210');
    next.click();
    expect(doc.querySelector('[data-step="1"]').hidden).toBe(false);
    set('select', 'Developer');
    doc.querySelector('[data-submit]').click();
    expect(doc.getElementById('fb-success').hidden).toBe(false);
    expect(errors).toEqual([]);
  });
  it('escapes hostile content', () => {
    const form = BUILTIN_TEMPLATES[0].build();
    form.name = '</title><script>window.x=1</script>';
    form.design.customCss = '</style><script>window.y=1</script>';
    form.design.bgColor = '</style><img>';
    form.settings.successMessage = '</script><script>window.z=1</script>';
    form.settings.redirectUrl = '</script><script>window.w=1</script>';
    const { win } = open(generateHtml(form));
    expect([win.x, win.y, win.z, win.w]).toEqual([undefined, undefined, undefined, undefined]);
  });
});

import { createSlice, createAsyncThunk, current, combineReducers } from '@reduxjs/toolkit';
import { getApi } from '../api/formsApi';
import { createField, uid, DEFAULT_SETTINGS } from '../model/fieldTypes';
import { DEFAULT_DESIGN, applyTheme } from '../model/themes';
import { clone, cloneSteps, findNode, insertNode, moveNode, reassignIds, walk } from '../model/tree';

const HISTORY_LIMIT = 100;
const COALESCE_MS = 1000;

export const newFormData = (source = {}) => ({
  name: source.name || 'Untitled form',
  status: 'draft',
  steps: source.steps ? cloneSteps(source.steps) : [{ id: uid('step'), title: 'Page 1', fields: [] }],
  design: { ...DEFAULT_DESIGN, ...clone(source.design || {}) },
  settings: { ...clone(DEFAULT_SETTINGS), ...clone(source.settings || {}) },
  customHtml: source.customHtml ?? null,
  templateId: source.templateId ?? null,
});

/* ---------- library: forms, templates, themes (server data) ---------- */
export const loadLibrary = createAsyncThunk('fb/loadLibrary', async () => {
  const api = getApi();
  const [forms, templates, themes] = await Promise.all([api.forms.list(), api.templates.list(), api.themes.list()]);
  return { forms, templates, themes };
});
export const createForm = createAsyncThunk('fb/createForm', (source) => getApi().forms.create(newFormData(source)));
export const openForm = createAsyncThunk('fb/openForm', (id) => getApi().forms.get(id));
export const renameForm = createAsyncThunk('fb/renameForm', ({ id, name }) => getApi().forms.update(id, { name }));
export const duplicateForm = createAsyncThunk('fb/duplicateForm', async (id) => {
  const src = await getApi().forms.get(id);
  return getApi().forms.create(newFormData({ ...src, name: `${src.name} (copy)` }));
});
export const deleteForm = createAsyncThunk('fb/deleteForm', (id) => getApi().forms.remove(id));
export const saveForm = createAsyncThunk('fb/saveForm', async (patch, { getState }) => {
  const { present } = getState().formBuilder.editor;
  const sent = { ...present, ...(patch || {}) };
  const saved = await getApi().forms.update(sent.id, sent);
  return { saved, snapshot: present };
});
export const saveTemplate = createAsyncThunk('fb/saveTemplate', ({ id, name, form }) => {
  const data = { name, description: form.settings.description, form: clone(form) };
  return id ? getApi().templates.update(id, data) : getApi().templates.create(data);
});
export const deleteTemplate = createAsyncThunk('fb/deleteTemplate', (id) => getApi().templates.remove(id));
export const saveTheme = createAsyncThunk('fb/saveTheme', ({ name, design }) => getApi().themes.create({ name, design }));
export const deleteTheme = createAsyncThunk('fb/deleteTheme', (id) => getApi().themes.remove(id));

const upsert = (list, item) => {
  const i = list.findIndex((x) => x.id === item.id);
  if (i < 0) list.push(item); else list[i] = item;
};
const drop = (list, id) => list.filter((x) => x.id !== id);

const library = createSlice({
  name: 'fb/library',
  initialState: { forms: [], templates: [], themes: [], loading: false, error: null },
  reducers: { clearLibraryError: (s) => { s.error = null; } },
  extraReducers: (b) => {
    b.addCase(loadLibrary.pending, (s) => { s.loading = true; s.error = null; })
      .addCase(loadLibrary.fulfilled, (s, a) => { Object.assign(s, a.payload, { loading: false }); })
      .addCase(createForm.fulfilled, (s, a) => { upsert(s.forms, a.payload); })
      .addCase(renameForm.fulfilled, (s, a) => { upsert(s.forms, a.payload); })
      .addCase(duplicateForm.fulfilled, (s, a) => { upsert(s.forms, a.payload); })
      .addCase(saveForm.fulfilled, (s, a) => { upsert(s.forms, a.payload.saved); })
      .addCase(deleteForm.fulfilled, (s, a) => { s.forms = drop(s.forms, a.payload); })
      .addCase(saveTemplate.fulfilled, (s, a) => { upsert(s.templates, a.payload); })
      .addCase(deleteTemplate.fulfilled, (s, a) => { s.templates = drop(s.templates, a.payload); })
      .addCase(saveTheme.fulfilled, (s, a) => { upsert(s.themes, a.payload); })
      .addCase(deleteTheme.fulfilled, (s, a) => { s.themes = drop(s.themes, a.payload); })
      .addMatcher((a) => a.type.startsWith('fb/') && a.type.endsWith('/rejected'), (s, a) => {
        s.loading = false; s.error = a.error?.message || 'Request failed';
      });
  },
});

/* ---------- editor: the open form, selection, history ---------- */
const emptyEditor = () => ({
  present: null, past: [], future: [], selectedId: null, stepIndex: 0,
  dirty: false, saving: false, loading: false, loadError: null, lastKey: null, lastAt: 0,
});

/** Snapshot before a change. Rapid edits sharing a key become one undo step. */
function commit(state, key) {
  const now = Date.now();
  if (!(key && key === state.lastKey && now - state.lastAt < COALESCE_MS)) {
    state.past.push(current(state.present));
    if (state.past.length > HISTORY_LIMIT) state.past.shift();
  }
  state.lastKey = key || null;
  state.lastAt = now;
  state.future = [];
  state.dirty = true;
}

const clampStep = (s) => { s.stepIndex = Math.max(0, Math.min(s.stepIndex, s.present.steps.length - 1)); };

const editor = createSlice({
  name: 'fb/editor',
  initialState: emptyEditor(),
  reducers: {
    closeEditor: () => emptyEditor(),
    selectField: (s, a) => { s.selectedId = a.payload; },
    setStepIndex: (s, a) => { s.stepIndex = a.payload; s.selectedId = null; },
    addField: (s, { payload }) => {
      commit(s);
      const node = createField(payload.type, payload.props);
      const containerId = payload.containerId || `step:${s.present.steps[s.stepIndex].id}`;
      if (insertNode(s.present, containerId, payload.index, node)) s.selectedId = node.id;
    },
    moveField: (s, { payload }) => {
      commit(s);
      moveNode(s.present, payload.id, payload.containerId, payload.index);
      s.selectedId = payload.id;
    },
    nudgeField: (s, { payload }) => {
      const found = findNode(s.present, payload.id);
      const to = found && found.index + payload.delta;
      if (!found || to < 0 || to >= found.list.length) return;
      commit(s);
      const f = findNode(s.present, payload.id);
      const [n] = f.list.splice(f.index, 1);
      f.list.splice(to, 0, n);
    },
    moveFieldToStep: (s, { payload }) => {
      commit(s);
      moveNode(s.present, payload.id, `step:${payload.stepId}`);
    },
    updateField: (s, { payload }) => {
      commit(s, `field:${payload.id}:${Object.keys(payload.patch).join()}`);
      const found = findNode(s.present, payload.id);
      if (found) Object.assign(found.node, payload.patch);
    },
    duplicateField: (s, { payload }) => {
      commit(s);
      const found = findNode(s.present, payload);
      if (!found) return;
      const copy = reassignIds(clone(current(found.node)));
      found.list.splice(found.index + 1, 0, copy);
      s.selectedId = copy.id;
    },
    deleteField: (s, { payload }) => {
      commit(s);
      const found = findNode(s.present, payload);
      if (found) found.list.splice(found.index, 1);
      if (s.selectedId && !findNode(s.present, s.selectedId)) s.selectedId = null;
    },
    requireAll: (s, { payload }) => {
      commit(s);
      s.present.steps.forEach((st) => walk(st.fields, (n) => { if ('required' in n && n.type !== 'hidden') n.required = payload; }));
    },
    addStep: (s) => {
      commit(s);
      s.present.steps.push({ id: uid('step'), title: `Page ${s.present.steps.length + 1}`, fields: [] });
      s.stepIndex = s.present.steps.length - 1;
      s.selectedId = null;
    },
    renameStep: (s, { payload }) => {
      commit(s, `step:${payload.id}`);
      s.present.steps.find((x) => x.id === payload.id).title = payload.title;
    },
    moveStep: (s, { payload }) => {
      const to = s.stepIndex + payload;
      if (to < 0 || to >= s.present.steps.length) return;
      commit(s);
      const [st] = s.present.steps.splice(s.stepIndex, 1);
      s.present.steps.splice(to, 0, st);
      s.stepIndex = to;
    },
    deleteStep: (s) => {
      if (s.present.steps.length < 2) return;
      commit(s);
      s.present.steps.splice(s.stepIndex, 1);
      s.selectedId = null;
      clampStep(s);
    },
    setName: (s, a) => { commit(s, 'name'); s.present.name = a.payload; },
    updateDesign: (s, a) => { commit(s, `design:${Object.keys(a.payload).join()}`); Object.assign(s.present.design, a.payload); },
    applyThemeDesign: (s, a) => { commit(s); s.present.design = applyTheme(s.present.design, a.payload); },
    updateSettings: (s, a) => { commit(s, `settings:${Object.keys(a.payload).join()}`); Object.assign(s.present.settings, a.payload); },
    setCustomHtml: (s, a) => { commit(s, a.payload === null ? null : 'html'); s.present.customHtml = a.payload; },
    importForm: (s, { payload }) => {
      commit(s);
      const { name, steps, design, settings } = payload;
      // A template form keeps its own name; the imported title becomes the heading.
      const fromTemplate = !!s.present.templateId;
      Object.assign(s.present, { name: fromTemplate ? s.present.name : name, steps, design, customHtml: null });
      const { submission, ...rest } = settings;
      if (fromTemplate) rest.heading = name;
      Object.assign(s.present.settings, rest);
      if (submission) Object.assign(s.present.settings.submission, submission);
      s.stepIndex = 0;
      s.selectedId = null;
    },
    undo: (s) => {
      if (!s.past.length) return;
      s.future.push(current(s.present));
      s.present = s.past.pop();
      s.dirty = true; s.lastKey = null; clampStep(s);
    },
    redo: (s) => {
      if (!s.future.length) return;
      s.past.push(current(s.present));
      s.present = s.future.pop();
      s.dirty = true; s.lastKey = null; clampStep(s);
    },
  },
  extraReducers: (b) => {
    b.addCase(openForm.pending, () => ({ ...emptyEditor(), loading: true }))
      .addCase(openForm.fulfilled, (s, a) => {
        // Fill gaps in records saved by older versions or a sparse backend.
        const p = a.payload;
        return {
          ...emptyEditor(),
          present: { ...p, design: { ...DEFAULT_DESIGN, ...p.design }, settings: { ...clone(DEFAULT_SETTINGS), ...p.settings } },
        };
      })
      .addCase(openForm.rejected, (s, a) => ({ ...emptyEditor(), loadError: a.error.message }))
      .addCase(saveForm.pending, (s) => { s.saving = true; })
      .addCase(saveForm.rejected, (s) => { s.saving = false; })
      .addCase(saveForm.fulfilled, (s, { payload }) => {
        s.saving = false;
        if (!s.present || s.present.id !== payload.saved.id) return;
        // Keep edits typed while the request was in flight.
        const unchanged = current(s.present) === payload.snapshot;
        s.present.updatedAt = payload.saved.updatedAt;
        s.present.status = payload.saved.status;
        s.dirty = !unchanged;
        s.lastKey = null;
      });
  },
});

/* ---------- transient UI: drag state and preview ---------- */
const ui = createSlice({
  name: 'fb/ui',
  initialState: { drag: null, over: null, device: 'desktop', previewRun: 0 },
  reducers: {
    dragStart: (s, a) => { s.drag = a.payload; s.over = null; },
    dragOver: (s, a) => { s.over = a.payload; },
    dragEnd: (s) => { s.drag = null; s.over = null; },
    setDevice: (s, a) => { s.device = a.payload; },
    resetPreview: (s) => { s.previewRun += 1; },
  },
});

export const editorActions = editor.actions;
export const uiActions = ui.actions;
export const { clearLibraryError } = library.actions;
export const formBuilderReducer = combineReducers({ library: library.reducer, editor: editor.reducer, ui: ui.reducer });

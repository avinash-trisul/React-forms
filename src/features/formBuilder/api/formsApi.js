/* API integration layer. The UI only talks to the object returned by getApi().
   Swap the mock for your backend with configureFormsApi(createRestApi({ baseUrl, request })). */
import { uid } from '../model/fieldTypes';

const clone = (v) => JSON.parse(JSON.stringify(v));

function defaultStorage() {
  try {
    const s = window.localStorage;
    s.setItem('__fb', '1'); s.removeItem('__fb');
    return s;
  } catch {
    const mem = new Map();
    return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  }
}

/** Temporary mock backend persisted in localStorage (falls back to memory). */
export function createMockApi({ storage = defaultStorage(), delay = 150 } = {}) {
  const read = (key) => { try { return JSON.parse(storage.getItem(key)) || []; } catch { return []; } };
  const write = (key, value) => {
    try { storage.setItem(key, JSON.stringify(value)); } catch {
      throw new Error('Browser storage is full. Use smaller images or connect a real backend.');
    }
  };
  const wait = (v) => new Promise((res) => setTimeout(() => res(v === undefined ? v : clone(v)), delay));
  const run = async (fn) => { const out = fn(); return wait(out); };

  const collection = (key, prefix) => ({
    list: () => run(() => read(key)),
    get: (id) => run(() => {
      const item = read(key).find((x) => x.id === id);
      if (!item) throw new Error('Not found');
      return item;
    }),
    create: (data) => run(() => {
      const now = new Date().toISOString();
      const item = { ...data, id: uid(prefix), createdAt: now, updatedAt: now };
      write(key, [...read(key), item]);
      return item;
    }),
    update: (id, data) => run(() => {
      const items = read(key);
      const i = items.findIndex((x) => x.id === id);
      if (i < 0) throw new Error('Not found');
      items[i] = { ...items[i], ...data, id, updatedAt: new Date().toISOString() };
      write(key, items);
      return items[i];
    }),
    remove: (id) => run(() => { write(key, read(key).filter((x) => x.id !== id)); return id; }),
  });

  const submissions = collection('fb.submissions', 'sub');
  return {
    forms: collection('fb.forms', 'form'),
    templates: collection('fb.templates', 'tpl'),
    themes: collection('fb.themes', 'theme'),
    // The mock never writes passwords to storage and keeps only file metadata.
    submissions: {
      create: (formId, data, { secretKeys = [] } = {}) => submissions.create({
        formId,
        data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k,
          secretKeys.includes(k) ? '[not stored]' : Array.isArray(v) ? v.map((x) => (x?.size !== undefined ? { name: x.name, size: x.size, type: x.type } : x)) : v])),
      }),
    },
  };
}

/**
 * REST adapter. Pass your own `request(method, path, body)` to reuse the app's
 * axios instance / auth headers; otherwise fetch is used.
 */
export function createRestApi({ baseUrl = '/api', request } = {}) {
  const call = request || (async (method, path, body) => {
    const multipart = typeof FormData !== 'undefined' && body instanceof FormData;
    const res = await fetch(baseUrl + path, {
      method, credentials: 'include',
      headers: body && !multipart ? { 'Content-Type': 'application/json' } : undefined,
      body: body && !multipart ? JSON.stringify(body) : body,
    });
    if (!res.ok) throw new Error(`${method} ${path} failed (${res.status})`);
    return res.status === 204 ? null : res.json();
  });
  const resource = (path) => ({
    list: () => call('GET', path),
    get: (id) => call('GET', `${path}/${encodeURIComponent(id)}`),
    create: (data) => call('POST', path, data),
    update: (id, data) => call('PUT', `${path}/${encodeURIComponent(id)}`, data),
    remove: async (id) => { await call('DELETE', `${path}/${encodeURIComponent(id)}`); return id; },
  });
  return {
    forms: resource('/forms'),
    templates: resource('/form-templates'),
    themes: resource('/form-themes'),
    // JSON normally; multipart (`data` as JSON plus one part per file) when files are attached.
    submissions: {
      create: (formId, data) => {
        const path = `/forms/${encodeURIComponent(formId)}/submissions`;
        const isFiles = (v) => Array.isArray(v) && v.length > 0 && typeof Blob !== 'undefined' && v[0] instanceof Blob;
        const files = Object.entries(data).filter(([, v]) => isFiles(v));
        if (!files.length) return call('POST', path, { data });
        const body = new FormData();
        body.append('data', JSON.stringify(Object.fromEntries(Object.entries(data).filter(([, v]) => !isFiles(v)))));
        files.forEach(([key, list]) => list.forEach((file) => body.append(key, file)));
        return call('POST', path, body);
      },
    },
  };
}

let api = null;
export const configureFormsApi = (next) => { api = next; };
export const getApi = () => { if (!api) api = createMockApi(); return api; };

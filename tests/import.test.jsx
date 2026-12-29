import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { importHtml, colour } from '../src/features/formBuilder/model/importHtml';
import { generateHtml } from '../src/features/formBuilder/render/exportHtml';
import { FormBuilderModule, formBuilderReducer, configureFormsApi, createMockApi } from '../src/features/formBuilder';

afterEach(cleanup);

// A look-alike of the form in the screenshot.
export const SAMPLE = `<!DOCTYPE html><html><head><title>x</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans">
<style>
body { background-color: rgb(10, 14, 23); font-family: 'Plus Jakarta Sans', sans-serif; }
.card { background-color: rgb(16, 23, 41); max-width: 670px; padding: 48px; border-radius: 20px; color: rgb(226, 232, 240); }
.header { text-align: center; }
.badge { background-color: rgb(46, 35, 82); color: rgb(216, 180, 254); }
h1 { color: rgb(255, 255, 255); font-size: 32px; }
.row { display: grid; grid-template-columns: 1fr 1fr; }
input, select, textarea { background-color: rgb(27, 36, 56); border-radius: 8px; }
button { background-image: linear-gradient(90deg, rgb(147, 51, 234), rgb(219, 39, 119)); width: 100%; }
</style></head><body><div class="card">
<div class="header"><span class="badge">Private Beta Access</span><h1>Join the Next-Gen AI Beta</h1><p>Apply for early access.</p></div>
<form id="f">
 <div class="row"><div><label for="a">First Name *</label><input id="a" name="firstName" placeholder="Jane"></div>
 <div><label for="b">Last Name *</label><input id="b" name="lastName" placeholder="Doe"></div></div>
 <div><label for="c">Work Email Address *</label><input id="c" type="email" name="email" required></div>
 <div class="row"><div><label for="d">Primary AI Use Case *</label><select id="d" name="useCase" required><option value="">Select Primary Use Case...</option><option>Agents</option><option>Research</option></select></div>
 <div><label for="e">GitHub / Company Handle</label><input id="e" name="handle"></div></div>
 <div><label for="g">Tell us about your project</label><textarea id="g" name="project" rows="4"></textarea></div>
 <button type="submit">Request Early Beta Key</button>
</form></div><script>window.ran = 1</script></body></html>`;

const parse = (html) => { const w = new JSDOM(html).window; return importHtml(w.document, w); };

describe('import HTML', () => {
  it('reads fields, rows, header and styles', () => {
    const r = parse(SAMPLE);
    expect(r.name).toBe('Join the Next-Gen AI Beta');
    expect(r.settings).toMatchObject({ badge: 'Private Beta Access', description: 'Apply for early access.', submitText: 'Request Early Beta Key' });
    const f = r.steps[0].fields;
    expect(f.map((n) => n.type)).toEqual(['columns2', 'email', 'columns2', 'textarea']);
    expect(f[0].columns[0][0]).toMatchObject({ label: 'First Name', required: true, key: 'firstName', placeholder: 'Jane' });
    expect(f[2].columns[0][0]).toMatchObject({ type: 'dropdown', options: ['Agents', 'Research'], placeholder: 'Select Primary Use Case...' });
    expect(r.design).toMatchObject({ bgColor: '#0a0e17', containerBg: '#101729', formWidth: 670, padding: 48, inputBg: '#1b2438', headerColor: '#ffffff', buttonBg: '#9333ea' });
    expect(r.design.customCss).toContain('linear-gradient');
    expect(r.design.customCss).toContain('width: 100%');
  });
  it('generates working HTML from the result, with the font import first', () => {
    const r = parse(SAMPLE);
    const html = generateHtml({ name: r.name, steps: r.steps, design: r.design, settings: { ...parseDefaults(), ...r.settings }, customHtml: null });
    expect(html.indexOf('@import')).toBeLessThan(html.indexOf('.fb-page'));
    const again = parse(html);
    expect(again.fieldCount).toBe(6);
    expect(html).toContain('name="_website"');
    expect(html).toContain('"key":"firstName"');
  });
  it('handles choice groups and rejects HTML without fields', () => {
    const r = parse('<form><fieldset><legend>Plan</legend><label><input type="radio" name="p" value="a" checked>Free</label><label><input type="radio" name="p" value="b">Pro</label></fieldset><label><input type="checkbox" name="t" required> I agree</label></form>');
    expect(r.steps[0].fields[0]).toMatchObject({ type: 'radio', label: 'Plan', options: ['Free', 'Pro'], defaultValue: 'Free' });
    expect(r.steps[0].fields[1]).toMatchObject({ type: 'checkbox', options: ['I agree'], required: true });
    expect(() => parse('<p>hi</p>')).toThrow(/No form fields/);
    expect(colour('rgba(0, 0, 0, 0)')).toBeNull();
  });
  it('store: converting replaces the hand-edited HTML and can be undone', async () => {
    const m = new Map();
    const api = createMockApi({ storage: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, delay: 0 });
    configureFormsApi(api);
    const made = await api.forms.create({ ...blank(), customHtml: SAMPLE });
    const store = configureStore({ reducer: { formBuilder: formBuilderReducer } });
    render(<Provider store={store}><MemoryRouter initialEntries={[`/forms/${made.id}`]}><Routes><Route path="/forms/*" element={<FormBuilderModule />} /></Routes></MemoryRouter></Provider>);
    await screen.findByRole('button', { name: 'Edit as form fields' });
    const { warnings, fieldCount, ...imported } = parse(SAMPLE);
    store.dispatch(editorActions.importForm(imported));
    expect((await screen.findAllByRole('textbox', { name: 'Field label' })).length).toBe(6);
    expect(screen.queryByRole('button', { name: 'Edit as form fields' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Settings and more' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Undo' }));
    await screen.findByRole('button', { name: 'Edit as form fields' });
  });
});

import { editorActions, newFormData } from '../src/features/formBuilder/store';
function blank() { return newFormData(); }
function parseDefaults() { return newFormData().settings; }

describe('snapshot of script-styled pages', () => {
  it('returns markup including styles added by scripts, without the scripts', async () => {
    const { snapshot } = await import('../src/features/formBuilder/model/importHtml');
    const dom = new JSDOM(`<head></head><body><div class="row">x</div><script>
      var s = document.createElement('style'); s.textContent = '.row{display:grid}'; document.head.appendChild(s);
    </script></body>`, { runScripts: 'dangerously' });
    const sent = new Promise((resolve) => { dom.window.parent.postMessage = resolve; });
    dom.window.eval(`(${snapshot.toString()})('t', 0)`);
    const msg = await sent;
    expect(msg.fbSnapshot).toBe('t');
    expect(msg.html).toContain('.row{display:grid}');
    expect(msg.html).not.toContain('<script');
  });
});

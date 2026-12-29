import React from 'react';
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { FormBuilderModule, formBuilderReducer, configureFormsApi, createMockApi } from '../src/features/formBuilder';
import PreviewForm from '../src/features/formBuilder/render/PreviewForm';
import { BUILTIN_TEMPLATES } from '../src/features/formBuilder/model/templates';

afterEach(cleanup);
let api;
beforeEach(() => {
  const m = new Map();
  api = createMockApi({ storage: { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, delay: 0 });
  configureFormsApi(api);
});

const mount = () => {
  const store = configureStore({ reducer: { formBuilder: formBuilderReducer } });
  render(<Provider store={store}><MemoryRouter initialEntries={['/forms']}><Routes><Route path="/forms/*" element={<FormBuilderModule />} /></Routes></MemoryRouter></Provider>);
  return store;
};
const click = (name, role = 'button') => fireEvent.click(screen.getByRole(role, { name }));

const menu = (item) => { click('Settings and more'); click(item, 'menuitem'); };

describe('builder UI', () => {
  it('creates a form, edits fields, saves and reopens it', async () => {
    const store = mount();
    click('Create New Form');
    await screen.findByRole('navigation', { name: 'Form elements' });
    const palette = within(screen.getByRole('navigation', { name: 'Form elements' }));
    fireEvent.click(palette.getByText('Email'));
    fireEvent.click(palette.getByText('Dropdown'));
    click('Grids', 'tab');
    fireEvent.click(screen.getByText('Two-Column Layout'));
    const labels = () => screen.getAllByRole('textbox', { name: 'Field label' });
    expect(labels()).toHaveLength(2);
    fireEvent.change(labels()[0], { target: { value: 'Work email' } });
    fireEvent.click(labels()[0]);
    fireEvent.change(screen.getByRole('textbox', { name: 'Placeholder' }), { target: { value: 'you@work.com' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Required' }));
    menu('Undo');
    expect(screen.getByRole('checkbox', { name: 'Required' }).checked).toBe(false);
    menu('Redo');
    fireEvent.click(screen.getAllByRole('button', { name: 'Duplicate' })[0]);
    expect(labels()).toHaveLength(3);
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[1]);
    expect(labels()).toHaveLength(2);

    for (const tab of ['Thank You Settings', 'Settings', 'Design']) click(tab, 'tab');
    click('Body Settings', 'tab');
    fireEvent.click(screen.getByText('Dark'));
    expect(store.getState().formBuilder.editor.present.design.containerBg).toBe('#151b2e');
    click('Publish');
    await screen.findByText('Published', { selector: 'p' });
    click('Back to dashboard');
    fireEvent.click(await screen.findByRole('button', { name: /My Forms/ }));
    const open = await screen.findByRole('button', { name: 'Actions for Untitled form' });
    expect(screen.getByText('Published')).toBeTruthy();
    fireEvent.click(open);
    click('Rename', 'menuitem');
    fireEvent.change(screen.getByRole('textbox', { name: 'Form name' }), { target: { value: 'Leads' } });
    click('Save');
    await screen.findByRole('button', { name: 'Leads' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: 'zzz' } });
    expect(screen.getByText('No forms match your search.')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Leads' }));
    expect((await screen.findAllByRole('textbox', { name: 'Field label' }))[0].value).toBe('Work email');
  });

  it('opens a used template on the live preview, then fields or HTML', async () => {
    const store = mount();
    click('Use Contact Information Collection Form');
    const frame = await screen.findByTitle('HTML preview');
    expect(frame.getAttribute('srcdoc')).toContain('Get in touch');
    expect(screen.getByRole('textbox', { name: 'Form name' }).value).toBe('Contact Information Collection Form');
    click('Edit as form fields');
    expect(screen.getAllByRole('textbox', { name: 'Field label' })).toHaveLength(4);
    click('Code');
    expect(document.querySelector('.cm-content').textContent).toContain('<!DOCTYPE html>');
    click('Preview');
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Form elements' })).getByText('First Name'));
    const fields = store.getState().formBuilder.editor.present.steps[0].fields;
    expect(fields.at(-1)).toMatchObject({ type: 'text', label: 'First Name' });
  });
});

describe('gallery', () => {
  it('shows template cards first and filters them by category', async () => {
    mount();
    expect(screen.getAllByRole('button', { name: /^Use / })).toHaveLength(BUILTIN_TEMPLATES.length);
    click('Preview Contact Information Collection Form');
    expect(screen.getByTitle('Template preview').getAttribute('srcdoc')).toContain('Send Message');
    expect(screen.getByRole('button', { name: 'Use Template' })).toBeTruthy();
    click('Close');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    click('RSVP');
    expect(screen.getAllByRole('button', { name: /^Use / })).toHaveLength(2);
    click('Order');
    expect(screen.getByText('No templates in this category yet.')).toBeTruthy();
  });
});

describe('live preview', () => {
  it('validates with Zod, moves between steps and submits', async () => {
    const form = { ...BUILTIN_TEMPLATES.find((t) => t.id === 'builtin_newsletter').build(), customHtml: null };
    let got;
    render(<PreviewForm form={form} onSubmitted={(safe) => { got = safe; }} />);
    await act(async () => { click('Subscribe'); });
    await screen.findByText('This field is required');
    fireEvent.change(screen.getByRole('textbox', { name: /Email address/ }), { target: { value: 'bad' } });
    await screen.findByText('Enter a valid email address');
    fireEvent.change(screen.getByRole('textbox', { name: /Email address/ }), { target: { value: 'a@b.co' } });
    await waitFor(() => expect(screen.queryByText('Enter a valid email address')).toBeNull());
    await act(async () => { click('Subscribe'); });
    await screen.findByText('You are subscribed!');
    expect(got).toEqual({ first_name: '', email_address: 'a@b.co' });
  });
});

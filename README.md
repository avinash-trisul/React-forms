# Form Builder module (React, Redux Toolkit, MUI, dnd-kit)

`src/features/formBuilder/` is the feature. Everything else is a demo host and tests.

    npm install
    npm run dev                  # demo app
    npm test                     # unit and simulated-DOM tests
    bash tests/minified.sh       # exported HTML still works after minification
    npm run build                # dist/index.html, a single-file demo

## Add it to your app

1. Copy `src/features/formBuilder` into your source tree.
2. Install what you do not already have:

       npm i @reduxjs/toolkit react-redux react-router-dom @mui/material @mui/icons-material @emotion/react @emotion/styled @dnd-kit/core @dnd-kit/utilities react-hook-form zod@3 @hookform/resolvers@3 @uiw/react-codemirror @codemirror/lang-html js-beautify

3. Add the reducer under the key `formBuilder` (the selectors rely on that name):

       import { formBuilderReducer } from './features/formBuilder';
       configureStore({ reducer: { ...yourReducers, formBuilder: formBuilderReducer } });

4. Add a route (React Router v6). `height` is the space left under your own header:

       <Route path="/forms/*" element={<FormBuilderModule height="calc(100vh - 64px)" />} />

It uses your MUI theme. Written against React 18, MUI 6, React Router 6, zod 3.

## Connect your backend

Without configuration it uses a temporary mock stored in localStorage. Once, at start-up:

    import { configureFormsApi, createRestApi } from './features/formBuilder';
    configureFormsApi(createRestApi({ baseUrl: '/api' }));
    // or reuse your own client and auth:
    configureFormsApi(createRestApi({ request: (method, url, data) => axios({ method, url, data }).then((r) => r.data) }));

A custom `request` receives `FormData` for submissions that contain files.

| Method | Path | Body |
|---|---|---|
| GET, POST | /forms | form JSON |
| GET, PUT, DELETE | /forms/:id | form JSON (PUT may be partial, e.g. `{name}`) |
| GET, POST | /form-templates | `{name, description, form}` |
| PUT, DELETE | /form-templates/:id | |
| GET, POST | /form-themes | `{name, design}` |
| DELETE | /form-themes/:id | |
| POST | /forms/:id/submissions | `{data}`, or multipart: a `data` JSON part plus one part per file |

The server assigns `id`, `createdAt`, `updatedAt` (ISO strings).

Form record: `{id, name, status, createdAt, updatedAt, templateId, customHtml, design, settings, steps:[{id,title,fields:[node]}]}`.
Containers (`section`, `columns2`, `columns3`) hold `columns: [[node]]`.

## Behaviour to know about

- **HTML editing is one-way.** Hand edits are saved as `customHtml` and replace the generated page for preview,
  download and the live view. They are not parsed back into visual fields. "Discard HTML edits" returns to the design.
- **Downloaded HTML needs a submission endpoint** (Settings) to send data anywhere. That endpoint must allow CORS
  and receives multipart form data, keyed by the field label in snake_case.
- **The server must validate everything.** Browser validation and spam checks can be bypassed.
- **Email notifications** are only saved as settings; your backend has to send them.
- **The live view** (`/forms/:id/view`) is inside your app, so your route guards apply. For anonymous visitors,
  expose a public route that renders it, or host the downloaded HTML.
- **Hand-edited HTML runs scripts** in a sandboxed iframe. Do not serve stored `customHtml` from your app's own origin.
- Uploaded background and content images are stored inline as data URLs (1.5 MB limit). Move them to file storage for production.
- There is no permission model: add ownership checks in your API.

## Not verified

No real browser was used. Mouse and touch dragging, visual layout, responsive widths, the iframe preview,
signature drawing, file download and clipboard copy need a manual pass.

/* Turns a form into one standalone HTML document using the same components as the preview. */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import beautify from 'js-beautify';
import { FieldView, LayoutView, wrapperStyle, itemStyle } from './FieldView';
import { fullCss } from './css';
import { runtime } from './runtime';
import { validateValue, inputNodes } from '../model/validation';
import { isLayout } from '../model/fieldTypes';

export function NodeList({ nodes, renderField }) {
  return (
    <div className="fb-list">
      {nodes.map((node) => (node.type === 'hidden' ? <React.Fragment key={node.id}>{renderField(node)}</React.Fragment> : (
        <div key={node.id} className="fb-item" style={{ ...itemStyle(node), ...wrapperStyle(node) }}>
          {isLayout(node.type)
            ? <LayoutView node={node} renderColumn={(col) => <NodeList nodes={col} renderField={renderField} />} />
            : renderField(node)}
        </div>
      )))}
    </div>
  );
}

export const dataKey = (label) => String(label || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'field';

/** JSON that is safe to inline inside a <script> element. */
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function Body({ form }) {
  const { design, settings, steps, name } = form;
  if (!settings.enabled) return <div className="fb-form"><div className="fb-message">{settings.disabledMessage}</div></div>;
  const multi = steps.length > 1;
  return (
    <div className="fb-form">
      <div className="fb-header">{settings.badge && <div><span className="fb-badge">{settings.badge}</span></div>}<h1>{settings.heading || name}</h1>{settings.description && <p>{settings.description}</p>}</div>
      <div className="fb-body">
        <form id="fb-form" noValidate>
          {multi && <div className="fb-progress" data-progress="" />}
          {steps.map((s, i) => (
            <section key={s.id} data-step={i} hidden={i > 0} aria-label={s.title}>
              {multi && <h2 className="fb-h">{s.title}</h2>}
              <NodeList nodes={s.fields} renderField={(node) => <FieldView node={node} design={design} settings={settings} />} />
            </section>
          ))}
          {settings.spam.honeypot && <input className="fb-hp" name="_website" tabIndex={-1} autoComplete="off" aria-hidden="true" />}
          {settings.spam.mathChallenge && (
            <div className="fb-field"><label className="fb-label" htmlFor="fb-math" data-math-label="">Security question</label>
              <input id="fb-math" name="_math" className="fb-input" inputMode="numeric" /></div>
          )}
          <div className="fb-error" role="alert" data-status="" />
          <div className="fb-actions">
            {multi && <button type="button" className="fb-button fb-secondary" data-back="" hidden>Back</button>}
            {multi && <button type="button" className="fb-button" data-next="">Next</button>}
            <button type="submit" className="fb-button" data-submit="" hidden={multi}>{settings.submitText}</button>
          </div>
        </form>
        <div id="fb-success" className="fb-message" role="status" hidden>
          <p>{settings.successMessage}</p>
          {settings.submission.showAnother && <button type="button" className="fb-button" data-again="">Submit another response</button>}
        </div>
      </div>
    </div>
  );
}

export function runtimeConfig(form) {
  const { settings, steps } = form;
  return {
    requiredMessage: settings.requiredMessage,
    redirectUrl: settings.redirectUrl,
    endpoint: settings.submission.endpoint,
    method: settings.submission.method,
    reset: settings.submission.resetAfterSubmit,
    minSeconds: Number(settings.spam.minSeconds) || 0,
    webhookUrl: settings.notifications.webhookUrl,
    fields: steps.flatMap((s, step) => inputNodes(s.fields).map((f) => ({
      id: f.id, type: f.type, key: f.key || dataKey(f.label), step, required: f.required, multiple: f.multiple,
      validation: f.validation, accept: f.accept, maxSizeMB: f.maxSizeMB,
    }))),
  };
}

export function generateHtml(form) {
  const markup = renderToStaticMarkup(<Body form={form} />);
  const body = beautify.html(markup, { indent_size: 2, wrap_line_length: 0, preserve_newlines: false })
    .replace(/^/gm, '    ');
  const script = form.settings.enabled
    ? `  <script>\n(${runtime.toString()})(\n${json(runtimeConfig(form))},\n${validateValue.toString()}\n);\n  </script>\n`
    : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeText(form.name)}</title>
  <style>
body { margin: 0; }
${fullCss(form.design)}  </style>
</head>
<body>
  <main class="fb-page">
${body}
  </main>
${script}</body>
</html>
`;
}

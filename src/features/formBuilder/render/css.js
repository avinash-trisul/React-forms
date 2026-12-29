const SHADOWS = { none: 'none', soft: '0 8px 30px rgba(15,23,42,.08)', medium: '0 12px 32px rgba(15,23,42,.16)', strong: '0 20px 50px rgba(0,0,0,.35)' };

/* Design values end up inside a <style> tag, so strip anything that could close a rule or the tag. */
export const safe = (v) => String(v ?? '').replace(/[<>{};]/g, '');
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
export const safeImage = (u) => (/^(https?:\/\/|data:image\/)[^"'()\s\\<>]+$/i.test(u || '') ? u : '');

/** One stylesheet for canvas, preview and exported HTML. `scope` prefixes every selector. */
export function buildCss(d, scope = '') {
  const s = scope ? `${scope} ` : '';
  const margin = { left: '0 auto 0 0', center: '0 auto', right: '0 0 0 auto' }[d.formAlign] || '0 auto';
  const bg = safeImage(d.bgImage);
  return `${s}.fb-page {
  min-height: 100vh; margin: 0; padding: 32px 16px; box-sizing: border-box;
  background-color: ${safe(d.bgColor)};${bg ? `\n  background-image: url("${bg}"); background-size: cover; background-position: center;` : ''}
  font-family: ${safe(d.fontFamily)}; font-size: ${num(d.fontSize, 15)}px; color: ${safe(d.textColor)};
}
${s}.fb-page *, ${s}.fb-page *::before, ${s}.fb-page *::after { box-sizing: border-box; }
${s}.fb-form {
  max-width: ${num(d.formWidth, 720)}px; min-height: ${num(d.formMinHeight)}px; margin: ${margin}; overflow: hidden;
  background: ${safe(d.containerBg)}; border: ${num(d.borderWidth)}px ${safe(d.borderStyle)} ${safe(d.borderColor)};
  border-radius: ${num(d.borderRadius)}px; box-shadow: ${SHADOWS[d.shadow] || 'none'};
}
${s}.fb-header { background: ${safe(d.headerBg)}; color: ${safe(d.headerColor)}; padding: ${num(d.padding)}px ${num(d.padding)}px 16px; }
${s}.fb-badge { display: inline-block; margin-bottom: 12px; padding: 4px 12px; border: 1px solid currentColor; border-radius: 999px; font-size: .8em; }
${s}.fb-header h1 { margin: 0; font-size: 1.7em; }
${s}.fb-header p { margin: 8px 0 0; opacity: .8; }
${s}.fb-body { padding: 16px ${num(d.padding)}px ${num(d.padding)}px; }
${s}.fb-list { display: flex; flex-wrap: wrap; align-items: flex-start; margin: 0 -8px; }
${s}.fb-item { width: 100%; padding: 8px; min-width: 0; }
${s}.fb-field { display: flex; flex-direction: column; gap: 6px; border: 0; margin: 0; padding: 0; min-width: 0; }
${s}.fb-field.fb-left { flex-direction: row; gap: 12px; }
${s}.fb-field.fb-left > .fb-label { width: 30%; flex: none; padding-top: 9px; }
${s}.fb-control { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
${s}.fb-label { font-weight: 600; color: var(--fb-label, ${safe(d.labelColor)}); }
${s}.fb-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
${s}.fb-req { color: #dc2626; margin-left: 3px; font-weight: 400; }
${s}.fb-desc, ${s}.fb-help { font-size: .85em; opacity: .75; }
${s}.fb-error { font-size: .85em; color: #ef4444; min-height: 0; }
${s}.fb-input {
  width: 100%; font: inherit; font-size: var(--fb-size, 1em); color: ${safe(d.textColor)}; padding: 9px 12px;
  background: var(--fb-input-bg, ${safe(d.inputBg)}); border: 1px solid var(--fb-border, ${safe(d.inputBorderColor)});
  border-radius: var(--fb-radius, ${num(d.inputRadius)}px);
}
${s}.fb-input:focus { outline: 2px solid ${safe(d.buttonBg)}; outline-offset: 1px; }
${s}.fb-invalid .fb-input { border-color: #ef4444; }
${s}.fb-split { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
${s}.fb-split .fb-full { grid-column: 1 / -1; }
${s}.fb-options { display: flex; flex-direction: column; gap: 6px; }
${s}.fb-options.fb-inline { flex-direction: row; flex-wrap: wrap; gap: 16px; }
${s}.fb-options label { display: flex; gap: 8px; align-items: center; cursor: pointer; }
${s}.fb-options input { accent-color: ${safe(d.buttonBg)}; }
${s}.fb-choices { display: flex; flex-wrap: wrap; gap: 8px; }
${s}.fb-choices label { cursor: pointer; position: relative; }
${s}.fb-choices input { position: absolute; opacity: 0; }
${s}.fb-choices span { display: block; padding: 8px 16px; background: var(--fb-input-bg, ${safe(d.inputBg)}); border: 1px solid var(--fb-border, ${safe(d.inputBorderColor)}); border-radius: var(--fb-radius, ${num(d.inputRadius)}px); }
${s}.fb-choices input:checked + span { background: ${safe(d.buttonBg)}; color: ${safe(d.buttonColor)}; border-color: ${safe(d.buttonBg)}; }
${s}.fb-choices input:focus-visible + span { outline: 2px solid ${safe(d.buttonBg)}; outline-offset: 2px; }
${s}.fb-rating { display: flex; flex-direction: row-reverse; justify-content: flex-end; }
${s}.fb-rating input { position: absolute; opacity: 0; width: 1px; }
${s}.fb-rating label { font-size: 1.9em; line-height: 1; color: #cbd5e1; cursor: pointer; padding: 0 2px; }
${s}.fb-rating input:checked ~ label, ${s}.fb-rating label:hover, ${s}.fb-rating label:hover ~ label { color: #f59e0b; }
${s}.fb-signature { width: 100%; height: 140px; touch-action: none; cursor: crosshair; display: block; }
${s}.fb-files { font-size: .85em; margin: 0; padding-left: 18px; }
${s}.fb-thumb { max-height: 80px; max-width: 120px; margin: 4px 8px 0 0; border-radius: 6px; }
${s}.fb-content-image { max-width: 100%; border-radius: 6px; }
${s}.fb-placeholder-image { padding: 32px; border: 1px dashed #94a3b8; text-align: center; opacity: .7; }
${s}.fb-section { border: 1px solid var(--fb-border, ${safe(d.inputBorderColor)}); border-radius: ${num(d.inputRadius)}px; padding: 12px 16px; }
${s}.fb-section h3 { margin: 0 0 4px; }
${s}.fb-columns { display: flex; gap: 0; align-items: flex-start; }
${s}.fb-column { flex: 1; min-width: 0; padding: 0 8px; }
${s}.fb-h { margin: 0; }
${s}.fb-p { margin: 0; white-space: pre-wrap; }
${s}hr.fb-divider { border: 0; border-top: 1px solid var(--fb-border, ${safe(d.inputBorderColor)}); margin: 4px 0; }
${s}.fb-actions { display: flex; gap: 10px; margin-top: 16px; flex-wrap: wrap; }
${s}.fb-button { font: inherit; font-weight: 600; cursor: pointer; padding: 11px 24px; border: 0; border-radius: ${num(d.inputRadius)}px; background: ${safe(d.buttonBg)}; color: ${safe(d.buttonColor)}; }
${s}.fb-button:hover { filter: brightness(1.08); }
${s}.fb-button:disabled { opacity: .6; cursor: wait; }
${s}.fb-button.fb-secondary { background: transparent; color: inherit; border: 1px solid ${safe(d.inputBorderColor)}; }
${s}.fb-progress { font-size: .85em; opacity: .7; margin-bottom: 8px; }
${s}.fb-message { padding: 24px; text-align: center; font-size: 1.1em; }
${s}.fb-hp { position: absolute !important; left: -9999px !important; }
${s}[hidden] { display: none !important; }
@media (max-width: 600px) {
  ${s}.fb-page { padding: 12px 8px; }
  ${s}.fb-item { width: 100% !important; }
  ${s}.fb-columns { flex-direction: column; }
  ${s}.fb-column { width: 100%; }
  ${s}.fb-field.fb-left { flex-direction: column; }
  ${s}.fb-field.fb-left > .fb-label { width: auto; padding-top: 0; }
  ${s}.fb-split { grid-template-columns: 1fr; }
}
`;
}

export function splitImports(css = '') {
  const imports = [];
  const rest = css.replace(/@import\s+url\("[^"<>]*"\);[ \t]*\n?/g, (m) => { imports.push(m.trim()); return ''; });
  return [imports.length ? `${imports.join('\n')}\n` : '', rest];
}

/** Full CSS including the author's custom CSS (which cannot break out of the style tag). */
export const fullCss = (design) => {
  const [imports, custom] = splitImports(design.customCss);
  return `${imports}${buildCss(design)}${custom ? `\n/* Custom CSS */\n${custom.replace(/<\/style/gi, '<\\/style')}\n` : ''}`;
};

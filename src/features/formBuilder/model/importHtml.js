/* Turns hand-written form HTML into builder fields plus styles.
   Reads the document's computed styles, so it works with any class names. */
import { createField, uid } from './fieldTypes';
import { DEFAULT_DESIGN } from './themes';

const SKIP_TYPES = ['submit', 'button', 'reset', 'image'];
const INPUT_TYPES = { email: 'email', tel: 'phone', number: 'number', url: 'url', password: 'password', date: 'date', time: 'time', file: 'file', range: 'range', hidden: 'hidden' };

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const stripMarker = (s) => clean(s).replace(/\s*(\*|\(required\))$/i, '').trim();
const textOf = (el) => {
  if (!el) return '';
  const copy = el.cloneNode(true);
  copy.querySelectorAll('input,select,textarea,option,script,style').forEach((n) => n.remove());
  return clean(copy.textContent);
};
const px = (v) => (/^-?[\d.]+px$/.test(v || '') ? Math.round(parseFloat(v)) : null);

/** rgb() to #hex; translucent colours stay as rgba(); fully transparent gives null. */
export function colour(value) {
  if (!value || value === 'transparent') return null;
  const m = value.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/);
  if (!m) return value;
  if (m[4] !== undefined && Number(m[4]) === 0) return null;
  if (m[4] !== undefined && Number(m[4]) < 1) return value;
  return `#${[1, 2, 3].map((i) => Number(m[i]).toString(16).padStart(2, '0')).join('')}`;
}

const usable = (v) => v && !['none', 'normal', 'auto', '0px'].includes(v) && !/[{}<>]/.test(v) && (!v.includes(';') || v.includes('url('));

function rule(selector, style, props, extra = []) {
  const lines = [...extra];
  if (style) props.forEach((p) => { const v = style.getPropertyValue(p); if (usable(v)) lines.push(`${p}: ${v};`); });
  return lines.length ? `${selector} { ${lines.join(' ')} }` : '';
}

function labelFor(doc, el) {
  const byId = el.id ? [...doc.querySelectorAll('label[for]')].find((l) => l.getAttribute('for') === el.id) : null;
  return byId || el.closest('label');
}

export function importHtml(doc, win) {
  const warnings = [];
  const css = (el, pseudo) => { try { return el ? win.getComputedStyle(el, pseudo) : null; } catch { return null; } };
  const forms = [...doc.querySelectorAll('form')];
  const count = (el) => el.querySelectorAll('input,select,textarea').length;
  const root = forms.sort((a, b) => count(b) - count(a))[0] || doc.body;

  const controls = [...root.querySelectorAll('input,select,textarea')].filter((el) => !SKIP_TYPES.includes(el.type)
    && !['_website', '_math'].includes(el.name) && !el.classList.contains('fb-hp'));
  if (!controls.length) throw new Error('No form fields were found in this HTML.');

  // Radios and checkboxes sharing a name are one field.
  const groups = [];
  const seen = new Map();
  controls.forEach((el) => {
    const key = ['radio', 'checkbox'].includes(el.type) && el.name ? `${el.type}:${el.name}` : null;
    if (key && seen.has(key)) { seen.get(key).push(el); return; }
    const group = [el];
    if (key) seen.set(key, group);
    groups.push(group);
  });

  // A field's wrapper is its largest ancestor that holds no other field.
  const wrapperOf = (group) => {
    let node = group[0];
    while (node.parentElement && node.parentElement !== root) {
      if (![...node.parentElement.querySelectorAll('input,select,textarea')].every((c) => group.includes(c) || !controls.includes(c))) break;
      node = node.parentElement;
    }
    return node;
  };

  const items = groups.map((group) => {
    const el = group[0];
    const wrap = wrapperOf(group);
    const tag = el.tagName.toLowerCase();
    const choice = el.type === 'radio' || el.type === 'checkbox';
    let type = tag === 'textarea' ? 'textarea' : tag === 'select' ? 'dropdown' : INPUT_TYPES[el.type] || 'text';
    if (el.type === 'radio') type = 'radio';
    if (el.type === 'checkbox') type = 'checkbox';
    if (el.type === 'file' && /image/.test(el.accept)) type = 'image';

    const own = choice ? null : labelFor(doc, el) || wrap.querySelector('label');
    const heading = choice ? [...wrap.querySelectorAll('legend,label,p,span,div')].find((n) => !n.querySelector('input') && !group.some((c) => labelFor(doc, c) === n) && textOf(n)) : null;
    const options = choice ? group.map((c) => textOf(labelFor(doc, c)) || c.value) : null;
    const rawLabel = textOf(choice ? heading : own) || el.getAttribute('aria-label') || el.placeholder || el.name || 'Field';
    const node = createField(type, {
      label: stripMarker(choice && !heading ? options[0] : rawLabel),
      required: group.some((c) => c.required) || /(\*|\(required\))\s*$/i.test(rawLabel),
    });
    if (el.name && !/^f_/.test(el.name)) node.key = el.name.replace(/\[\]$/, '');
    if (el.placeholder) node.placeholder = el.placeholder;

    if (choice) {
      node.options = options;
      if (!heading) node.labelPosition = 'hidden';
      const on = group.find((c) => c.defaultChecked);
      if (on && type === 'radio') node.defaultValue = options[group.indexOf(on)];
    } else if (type === 'dropdown') {
      const all = [...el.options];
      const blank = all.find((o) => o.value === '');
      if (blank) node.placeholder = clean(blank.textContent);
      const real = all.filter((o) => o !== blank);
      node.options = real.map((o) => clean(o.textContent));
      if (real.some((o) => o.hasAttribute('value') && o.value !== clean(o.textContent))) warnings.push(`"${node.label}": option values are replaced by their visible text.`);
      const chosen = real.find((o) => o.defaultSelected);
      if (chosen) node.defaultValue = clean(chosen.textContent);
    } else if (el.type !== 'file' && el.defaultValue) node.defaultValue = el.defaultValue;

    if (type === 'hidden') { node.label = el.name || 'hidden_value'; node.required = false; }
    if (type === 'textarea') node.rows = Number(el.getAttribute('rows')) || 4;
    if (type === 'file' || type === 'image') Object.assign(node, { accept: el.accept || (type === 'image' ? 'image/*' : ''), multiple: el.multiple });
    if (type === 'range') Object.assign(node, { min: Number(el.min || 0), max: Number(el.max || 100), step: Number(el.step || 1) });
    [['minlength', 'minLength'], ['maxlength', 'maxLength'], ['pattern', 'pattern'], ['min', type === 'date' ? 'minDate' : 'min'], ['max', type === 'date' ? 'maxDate' : 'max']].forEach(([attr, key]) => {
      if (el.hasAttribute(attr) && type !== 'range') node.validation[key] = el.getAttribute(attr);
    });
    const help = [...wrap.querySelectorAll('small,.help,.hint,.help-text')].find((n) => textOf(n) && !n.contains(el));
    if (help && help !== own) node.helpText = textOf(help);
    return { node, wrap, el };
  });

  // Page header
  const title = doc.querySelector('h1') || doc.querySelector('h2');
  const noFields = (n) => n && !n.querySelector('input,select,textarea,button') && !n.matches('input,select,textarea,button,form');
  const before = title?.previousElementSibling;
  const badge = noFields(before) && textOf(before).length > 0 && textOf(before).length <= 50 ? before : null;
  const after = title?.nextElementSibling;
  const description = noFields(after) && textOf(after) ? after : null;

  // Other text inside the form (section headings, notes) keeps its position.
  const header = [title, badge, description].filter(Boolean);
  const texts = [...root.querySelectorAll('h2,h3,h4,h5,h6,p')].filter((n) => noFields(n) && textOf(n)
    && !header.some((h) => h.contains(n)) && !items.some((i) => i.wrap.contains(n)))
    .map((n) => ({ wrap: n, node: createField(n.tagName === 'P' ? 'paragraph' : 'heading', { content: textOf(n) }) }));
  const ordered = [...items, ...texts].sort((a, b) => (a.wrap.compareDocumentPosition(b.wrap) & 4 ? -1 : 1));

  // Fields laid out side by side become column layouts.
  const fields = [];
  for (let i = 0; i < ordered.length;) {
    const parent = ordered[i].wrap.parentElement;
    let j = i + 1;
    while (j < ordered.length && ordered[j].wrap.parentElement === parent) j += 1;
    const style = css(parent);
    const sideBySide = parent !== root && style && (style.display.includes('grid') || (style.display.includes('flex') && !style.flexDirection.startsWith('column')));
    const size = j - i;
    if (sideBySide && (size === 2 || size === 3) && parent.children.length === size) {
      fields.push(createField(size === 2 ? 'columns2' : 'columns3', { columns: ordered.slice(i, j).map((x) => [x.node]) }));
      i = j;
    } else { fields.push(ordered[i].node); i += 1; }
  }

  // Styles
  const painted = (el) => { const s = css(el); return s && (colour(s.backgroundColor) || usable(s.backgroundImage) || usable(s.boxShadow)); };
  let card = root;
  while (card && card !== doc.body && !painted(card)) card = card.parentElement;
  if (!card || card === doc.body) card = root.parentElement === doc.body ? root : root.parentElement;
  let page = card.parentElement;
  while (page && page !== doc.body && !painted(page)) page = page.parentElement;
  page = page || doc.body;

  const sample = items.find((i) => !['radio', 'checkbox', 'file', 'range', 'hidden'].includes(i.el.type))?.el;
  const label = items.map((i) => (['radio', 'checkbox'].includes(i.el.type) ? null : labelFor(doc, i.el) || i.wrap.querySelector('label'))).find(Boolean);
  const button = root.querySelector('button[type=submit],input[type=submit],button:not([type])');
  const headerBox = title && title.parentElement !== card && !title.parentElement.querySelector('input,select,textarea') ? title.parentElement : null;
  const s = { header: css(headerBox), page: css(page), body: css(doc.body), card: css(card), title: css(title), desc: css(description), badge: css(badge), label: css(label), input: css(sample), button: css(button) };

  const design = { ...DEFAULT_DESIGN, shadow: 'none', borderWidth: 0, borderRadius: 0, formMinHeight: 0, customCss: '', bgImage: '', headerBg: 'transparent' };
  const set = (key, value) => { if (value !== null && value !== undefined && value !== '' && !/[{}<>;]/.test(String(value))) design[key] = value; };
  set('bgColor', colour(s.page?.backgroundColor) || colour(s.body?.backgroundColor) || colour(css(doc.documentElement)?.backgroundColor) || '#ffffff');
  set('containerBg', colour(s.card?.backgroundColor) || 'transparent');
  set('textColor', colour(s.card?.color));
  set('headerColor', colour(s.title?.color));
  set('labelColor', colour(s.label?.color));
  set('inputBg', colour(s.input?.backgroundColor));
  set('inputBorderColor', colour(s.input?.borderTopColor));
  set('inputRadius', px(s.input?.borderTopLeftRadius));
  const gradient = s.button?.backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{6}/i)?.[0];
  set('buttonBg', colour(gradient) || colour(s.button?.backgroundColor));
  set('buttonColor', colour(s.button?.color));
  set('fontFamily', s.card?.fontFamily || s.body?.fontFamily);
  set('fontSize', px(s.body?.fontSize));
  set('formWidth', px(s.card?.maxWidth) || px(s.card?.width));
  set('padding', px(s.card?.paddingLeft));
  set('borderRadius', px(s.card?.borderTopLeftRadius));
  set('borderWidth', px(s.card?.borderTopWidth));
  if (design.borderWidth) { set('borderColor', colour(s.card?.borderTopColor)); set('borderStyle', s.card?.borderTopStyle); }

  const imports = [...new Set([
    ...[...doc.querySelectorAll('link[rel=stylesheet][href^="https://"]')].map((l) => l.getAttribute('href')),
    ...[...doc.querySelectorAll('style')].flatMap((st) => [...st.textContent.matchAll(/@import\s+(?:url\()?\s*["']([^"']+)["']/g)].map((m) => m[1])),
  ])].filter((u) => /^https:\/\/[^"'()\s<>\\]+$/.test(u)).map((u) => `@import url("${u}");`);
  const fullWidth = button && root.offsetWidth && button.offsetWidth >= root.offsetWidth * 0.9;
  const wide = fullWidth || s.button?.width === '100%';
  const placeholder = colour(css(sample, '::placeholder')?.color);

  design.customCss = [
    ...imports,
    rule('.fb-page', s.page, ['background-image', 'background-size', 'background-position']),
    rule('.fb-form', s.card, ['background-image', 'box-shadow']),
    rule('.fb-header', s.title, ['text-align']),
    rule('.fb-header h1', s.title, ['font-family', 'font-size', 'font-weight', 'letter-spacing', 'line-height']),
    rule('.fb-header p', s.desc, ['color', 'font-size', 'line-height'], description ? ['opacity: 1;'] : []),
    rule('.fb-header', s.header, ['border-bottom']),
    rule('.fb-badge', s.badge, ['color', 'background-color', 'background-image', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'padding', 'font-size', 'font-weight', 'letter-spacing', 'text-transform']),
    rule('.fb-label', s.label, ['font-size', 'font-weight', 'letter-spacing', 'text-transform']),
    rule('.fb-input', s.input, ['padding', 'font-size']),
    placeholder && sample?.placeholder ? `.fb-input::placeholder { color: ${placeholder}; }` : '',
    rule('.fb-actions .fb-button:not(.fb-secondary)', s.button, ['background-image', 'padding', 'font-size', 'font-weight', 'letter-spacing', 'text-transform', 'border-radius', 'box-shadow'], wide ? ['width: 100%;'] : []),
  ].filter(Boolean).join('\n');

  const settings = {
    badge: badge ? textOf(badge) : '',
    description: description ? textOf(description) : '',
    submitText: clean(button?.value && button.tagName === 'INPUT' ? button.value : button?.textContent) || 'Submit',
  };
  const action = root.getAttribute?.('action');
  if (/^https?:\/\//i.test(action || '')) {
    settings.submission = { endpoint: action, method: (root.getAttribute('method') || 'GET').toUpperCase() === 'POST' ? 'POST' : 'GET' };
  } else if (action && action !== '#') warnings.push(`Form action "${action}" is not a full URL. Set the endpoint in Settings.`);
  if (doc.querySelector('script')) warnings.push('Your JavaScript is not carried over. The builder adds its own validation and submit handling.');
  warnings.push('Content outside the heading and fields, hover effects and custom animations may be lost.');

  return {
    name: title ? textOf(title) : doc.title || 'Imported form',
    steps: [{ id: uid('step'), title: 'Page 1', fields }],
    design, settings, warnings, fieldCount: items.length,
  };
}

/* Injected into the page, so it must stay self-contained. Once the page's own scripts have
   styled it (Tailwind CDN and the like), send the finished markup back without any scripts. */
export function snapshot(token, wait) {
  var send = function () {
    setTimeout(function () {
      // Rules added through the CSSOM are not part of the markup; write them out.
      Array.prototype.forEach.call(document.querySelectorAll('style'), function (el) {
        if (el.textContent.trim() || !el.sheet) return;
        try { el.textContent = Array.prototype.map.call(el.sheet.cssRules, function (r) { return r.cssText; }).join('\n'); } catch (e) { /* unreadable */ }
      });
      var copy = document.documentElement.cloneNode(true);
      Array.prototype.forEach.call(copy.querySelectorAll('script'), function (el) { el.parentNode.removeChild(el); });
      parent.postMessage({ fbSnapshot: token, html: '<!DOCTYPE html>' + copy.outerHTML }, '*');
    }, wait);
  };
  if (document.readyState === 'complete') send(); else window.addEventListener('load', send);
}

function offscreen(sandbox, html) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', sandbox);
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1200px;height:900px;border:0';
  frame.srcdoc = html;
  return frame;
}

/** Run the page's scripts in an isolated frame (no access to this app) and return the styled result. */
function runScripts(html) {
  if (!/<script\b(?![^>]*application\/(ld\+)?json)/i.test(html)) return Promise.resolve(html);
  return new Promise((resolve) => {
    const token = uid('snap');
    const tag = `<script>(${snapshot.toString()})(${JSON.stringify(token)}, 1500)</` + 'script>';
    const at = html.lastIndexOf('</body>');
    const frame = offscreen('allow-scripts', at < 0 ? html + tag : html.slice(0, at) + tag + html.slice(at));
    const finish = (result) => { clearTimeout(timer); window.removeEventListener('message', receive); frame.remove(); resolve(result); };
    const receive = (e) => { if (e.source === frame.contentWindow && e.data?.fbSnapshot === token) finish(String(e.data.html)); };
    const timer = setTimeout(() => finish(html), 15000);
    window.addEventListener('message', receive);
    document.body.appendChild(frame);
  });
}

/** Render the finished HTML with scripts disabled so its styles can be read, then import it. */
export async function readHtml(html) {
  const styled = await runScripts(html);
  const result = await new Promise((resolve, reject) => {
    const frame = offscreen('allow-same-origin', styled);
    const timer = setTimeout(() => { frame.remove(); reject(new Error('The HTML took too long to load.')); }, 15000);
    frame.onload = () => {
      clearTimeout(timer);
      try { resolve(importHtml(frame.contentDocument, frame.contentWindow)); } catch (e) { reject(e); } finally { frame.remove(); }
    };
    document.body.appendChild(frame);
  });
  // The scripts were removed from the snapshot, so say so here.
  if (styled !== html) result.warnings.unshift('Your JavaScript is not carried over. The builder adds its own validation and submit handling.');
  return result;
}

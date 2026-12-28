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

/* Scripts do not run during import, so Tailwind's CDN never styles the page.
   Read its layout classes directly instead. */
const gridCols = (el) => {
  const found = [...(el?.classList || [])].map((c) => c.match(/^(?:(?:sm|md|lg|xl):)?grid-cols-(\d+)$/)).filter(Boolean);
  return found.length ? Math.max(...found.map((m) => Number(m[1]))) : 0;
};
const colSpan = (el) => Number([...el.classList].map((c) => c.match(/(?:^|:)col-span-(\d+)$/)).find(Boolean)?.[1] || 1);

/** Text of a rich label: "<div>VIP</div><div>$899</div>" becomes "VIP – $899". */
const cardText = (el) => {
  const parts = [...(el?.querySelectorAll('*') || [])].filter((n) => !n.children.length).map((n) => clean(n.textContent)).filter(Boolean);
  return parts.length > 1 ? parts.join(' – ') : textOf(el);
};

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

  // Checkboxes with different names under one group title are one field.
  const listOf = (g) => (g[0].type === 'checkbox' ? g[0].closest('label')?.parentElement : null);
  for (let i = groups.length - 1; i > 0; i -= 1) {
    const list = listOf(groups[i]);
    if (list && list === listOf(groups[i - 1]) && list.previousElementSibling?.matches('label,legend,p')
      && !list.previousElementSibling.querySelector('input')) {
      groups[i - 1].push(...groups[i]);
      groups.splice(i, 1);
    }
  }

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
    const cards = el.type === 'radio' && group.every((c) => {
      const l = labelFor(doc, c);
      return l && (css(c)?.display === 'none' || parseFloat(css(l)?.borderTopWidth) > 0);
    });
    if (cards) type = 'multiplechoice';
    // A switch has no text in its own label, so the text beside it is the option.
    const bare = el.type === 'checkbox' && group.length === 1 && !textOf(labelFor(doc, el));
    const options = choice ? group.map((c) => (cards ? cardText(labelFor(doc, c)) : textOf(labelFor(doc, c))) || (bare && textOf(heading)) || c.value) : null;
    const rawLabel = textOf(choice ? heading : own) || el.getAttribute('aria-label') || el.placeholder || el.name || 'Field';
    const node = createField(type, {
      label: stripMarker(choice && (!heading || bare) ? options[0] : rawLabel),
      required: group.some((c) => c.required) || /(\*|\(required\))\s*$/i.test(rawLabel),
    });
    if (el.name && !/^f_/.test(el.name)) node.key = el.name.replace(/\[\]$/, '');
    if (el.placeholder) node.placeholder = el.placeholder;

    if (choice) {
      node.options = options;
      if (!heading || bare) node.labelPosition = 'hidden';
      if (el.closest('label')?.parentElement?.classList.contains('flex-wrap')) node.inlineOptions = true;
      const on = group.find((c) => c.defaultChecked);
      if (on && el.type === 'radio') node.defaultValue = options[group.indexOf(on)];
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
  const isSection = (n) => /(section|group)[-_]?(title|header|heading)/i.test(n.getAttribute('class') || '');
  const sectionText = (n) => {
    const first = n.firstElementChild;
    const num = first && /^\d+$/.test(clean(first.textContent)) ? clean(first.textContent) : '';
    return num ? `${num}. ${textOf(n).slice(num.length).trim()}` : textOf(n);
  };
  const texts = [...root.querySelectorAll('h2,h3,h4,h5,h6,p,div')].filter((n) => (n.tagName !== 'DIV' || isSection(n))
    && noFields(n) && textOf(n) && !header.some((h) => h.contains(n)) && !items.some((i) => i.wrap.contains(n)))
    .map((n) => ({ wrap: n, node: createField(n.tagName === 'P' ? 'paragraph' : 'heading', { content: sectionText(n) }) }));
  const ordered = [...items, ...texts].sort((a, b) => (a.wrap.compareDocumentPosition(b.wrap) & 4 ? -1 : 1));

  // Tailwind grids become field widths; the builder wraps them in the same order.
  items.forEach(({ node, wrap }) => {
    const cols = gridCols(wrap.parentElement);
    if (cols !== 2 && cols !== 3) return;
    const span = Math.min(colSpan(wrap), cols);
    node.width = span === cols ? 100 : cols === 2 ? 50 : span === 2 ? 66 : 33;
  });

  // Other fields laid out side by side become column layouts.
  const fields = [];
  for (let i = 0; i < ordered.length;) {
    const parent = ordered[i].wrap.parentElement;
    let j = i + 1;
    while (j < ordered.length && ordered[j].wrap.parentElement === parent) j += 1;
    const style = css(parent);
    const sideBySide = parent !== root && !gridCols(parent) && style && (style.display.includes('grid') || (style.display.includes('flex') && !style.flexDirection.startsWith('column')));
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
  const section = texts.find((t) => isSection(t.wrap))?.wrap;
  const optionText = root.querySelector('input[type=checkbox] + span');
  const optionColour = optionText?.className.match(/text-\[(#[0-9a-f]{3,8})\]/i)?.[1];
  const s = { section: css(section), page: css(page), body: css(doc.body), card: css(card), title: css(title), desc: css(description), badge: css(badge), label: css(label), input: css(sample), button: css(button) };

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
    rule('.fb-badge', s.badge, ['color', 'background-color', 'background-image', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'padding', 'font-size', 'font-weight', 'letter-spacing', 'text-transform']),
    rule('.fb-h', s.section, ['color', 'font-size', 'font-weight', 'border-bottom', 'padding-bottom']),
    optionColour ? `.fb-options label { color: ${optionColour}; }` : '',
    rule('.fb-label', s.label, ['font-size', 'font-weight', 'letter-spacing', 'text-transform']),
    rule('.fb-input', s.input, ['padding', 'font-size']),
    placeholder && sample?.placeholder ? `.fb-input::placeholder { color: ${placeholder}; }` : '',
    rule('.fb-actions .fb-button:not(.fb-secondary)', s.button, ['background-image', 'padding', 'font-size', 'font-weight', 'border-radius', 'box-shadow'], wide ? ['width: 100%;'] : []),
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

/** Render the HTML off screen with scripts disabled, then import it. */
export function readHtml(html) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1200px;height:900px;border:0';
    const timer = setTimeout(() => { frame.remove(); reject(new Error('The HTML took too long to load.')); }, 15000);
    frame.onload = () => {
      clearTimeout(timer);
      try { resolve(importHtml(frame.contentDocument, frame.contentWindow)); } catch (e) { reject(e); } finally { frame.remove(); }
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}
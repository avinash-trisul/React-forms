/* Presentational markup shared by the canvas, the live preview and the HTML export.
   With `ctl` ({value,onChange,error}) inputs are controlled; without it they are
   uncontrolled and carry `name` attributes for the standalone HTML. */
import React, { useEffect, useRef, useState } from 'react';
import { safeImage } from './css';
import { defaultValueFor } from '../model/validation';

export function wrapperStyle(node) {
  const s = node.style || {};
  const out = {};
  if (s.inputBg) out['--fb-input-bg'] = s.inputBg;
  if (s.borderColor) out['--fb-border'] = s.borderColor;
  if (s.radius !== undefined && s.radius !== '') out['--fb-radius'] = `${s.radius}px`;
  if (s.fontSize) { out['--fb-size'] = `${s.fontSize}px`; out.fontSize = `${s.fontSize}px`; }
  if (s.labelColor) out['--fb-label'] = s.labelColor;
  if (node.align && node.align !== 'left') out.textAlign = node.align;
  return out;
}

export const itemStyle = (node) => ({ width: `${node.width === 33 ? 33.333 : node.width === 66 ? 66.666 : node.width || 100}%` });

/** Signature pad for the React preview. The exported HTML has its own handler. */
function Signature({ onChange, value }) {
  const ref = useRef(null);
  const drawing = useRef(false);
  const point = (e) => {
    const c = ref.current;
    const r = c.getBoundingClientRect();
    return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)];
  };
  useEffect(() => {
    if (!value) ref.current?.getContext?.('2d')?.clearRect(0, 0, 600, 140);
  }, [value]);
  const down = (e) => {
    drawing.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const g = ref.current.getContext('2d');
    g.lineWidth = 2; g.lineCap = 'round'; g.strokeStyle = '#2563eb';
    g.beginPath(); g.moveTo(...point(e));
  };
  const move = (e) => {
    if (!drawing.current) return;
    const g = ref.current.getContext('2d');
    g.lineTo(...point(e)); g.stroke();
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    onChange(ref.current.toDataURL('image/png'));
  };
  return (
    <>
      <canvas ref={ref} width={600} height={140} className="fb-input fb-signature" aria-label="Signature pad"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div><button type="button" className="fb-button fb-secondary" onClick={() => onChange('')}>Clear</button></div>
    </>
  );
}

function FileInput({ node, id, ctl }) {
  const files = ctl?.value || [];
  const [urls, setUrls] = useState([]);
  const ref = useRef(null);
  useEffect(() => {
    if (node.type !== 'image' || !URL.createObjectURL) return undefined;
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [ctl?.value]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ctl && !files.length && ref.current) ref.current.value = ''; }, [ctl?.value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <input ref={ref} id={id} name={node.id} type="file" className="fb-input" accept={node.accept || undefined}
        multiple={!!node.multiple} onChange={ctl ? (e) => ctl.onChange(Array.from(e.target.files)) : undefined} />
      <div data-preview={node.id}>
        {node.type === 'image'
          ? urls.map((u, i) => <img key={u} className="fb-thumb" src={u} alt={files[i]?.name || ''} />)
          : files.length > 0 && <ul className="fb-files">{files.map((f) => <li key={f.name}>{f.name}</li>)}</ul>}
      </div>
    </>
  );
}

function Control({ node, id, ctl }) {
  const name = node.id;
  const dv = ctl ? undefined : defaultValueFor(node);
  const text = (value, set) => (ctl ? { value: value ?? '', onChange: (e) => set(e.target.value) } : { defaultValue: value ?? '' });
  const plain = text(ctl ? ctl.value : dv, ctl?.onChange);
  const check = (on, set) => (ctl ? { checked: on, onChange: set } : { defaultChecked: on });
  const value = ctl ? ctl.value : dv;

  switch (node.type) {
    case 'textarea':
      return <textarea id={id} name={name} className="fb-input" rows={node.rows || 4} placeholder={node.placeholder} {...plain} />;
    case 'dropdown':
      return (
        <select id={id} name={name} className="fb-input" {...plain}>
          <option value="">{node.placeholder || 'Select…'}</option>
          {node.options.map((o, i) => <option key={i} value={o}>{o}</option>)}
        </select>
      );
    case 'radio': case 'yesno': case 'checkbox': case 'multiplechoice': {
      const options = node.type === 'yesno' ? ['Yes', 'No'] : node.options;
      const multi = node.type === 'checkbox' || (node.type === 'multiplechoice' && node.multiple);
      const cards = node.type === 'multiplechoice' || node.type === 'yesno';
      return (
        <div className={cards ? 'fb-choices' : `fb-options${node.inlineOptions ? ' fb-inline' : ''}`}>
          {options.map((o, i) => {
            const on = multi ? (value || []).includes(o) : value === o;
            const set = () => ctl.onChange(multi ? (on ? value.filter((x) => x !== o) : [...(value || []), o]) : o);
            return (
              <label key={i}>
                <input type={multi ? 'checkbox' : 'radio'} name={name} value={o} {...check(on, set)} />
                <span>{o}</span>
              </label>
            );
          })}
        </div>
      );
    }
    case 'name':
      return (
        <div className="fb-split">
          {[['first', 'First name'], ['last', 'Last name']].map(([k, l]) => (
            <input key={k} id={k === 'first' ? id : undefined} name={`${name}.${k}`} className="fb-input" placeholder={l} aria-label={l}
              {...text(value?.[k], (v) => ctl.onChange({ ...value, [k]: v }))} />
          ))}
        </div>
      );
    case 'address':
      return (
        <div className="fb-split">
          {[['street', 'Street address'], ['city', 'City'], ['state', 'State / Province'], ['zip', 'Postal code'], ['country', 'Country']].map(([k, l]) => (
            <input key={k} id={k === 'street' ? id : undefined} name={`${name}.${k}`} placeholder={l} aria-label={l}
              className={`fb-input${k === 'street' ? ' fb-full' : ''}`} {...text(value?.[k], (v) => ctl.onChange({ ...value, [k]: v }))} />
          ))}
        </div>
      );
    case 'file': case 'image':
      return <FileInput node={node} id={id} ctl={ctl} />;
    case 'signature':
      return ctl ? <Signature value={ctl.value} onChange={ctl.onChange} />
        : (
          <>
            <canvas width="600" height="140" className="fb-input fb-signature" data-signature={name} aria-label="Signature pad" />
            <input type="hidden" name={name} id={id} />
            <div><button type="button" className="fb-button fb-secondary" data-clear={name}>Clear</button></div>
          </>
        );
    case 'rating': {
      const max = Math.min(10, Math.max(2, Number(node.max) || 5));
      return (
        <div className="fb-rating" role="radiogroup">
          {Array.from({ length: max }, (_, i) => max - i).map((n) => (
            <React.Fragment key={n}>
              <input type="radio" id={`${id}-${n}`} name={name} value={n} {...check(Number(value) === n, () => ctl.onChange(n))} />
              <label htmlFor={`${id}-${n}`} title={`${n} of ${max}`}>★</label>
            </React.Fragment>
          ))}
        </div>
      );
    }
    case 'range':
      return (
        <div className="fb-control">
          <input id={id} name={name} type="range" min={node.min} max={node.max} step={node.step} {...plain} />
          <output data-output={name}>{String(value)}</output>
        </div>
      );
    default: {
      const type = { email: 'email', phone: 'tel', number: 'number', url: 'url', password: 'password', date: 'date', time: 'time' }[node.type] || 'text';
      const v = node.validation || {};
      return (
        <input id={id} name={name} type={type} className="fb-input" placeholder={node.placeholder} {...plain}
          min={node.type === 'date' ? v.minDate || undefined : v.min !== '' ? v.min : undefined}
          max={node.type === 'date' ? v.maxDate || undefined : v.max !== '' ? v.max : undefined} />
      );
    }
  }
}

export function FieldView({ node, design, settings, ctl, labelSlot, idPrefix = 'fb' }) {
  const id = `${idPrefix}-${node.id}`;
  if (node.type === 'hidden') {
    return <input type="hidden" name={node.id} data-field={node.id} defaultValue={node.defaultValue} />;
  }
  const position = node.labelPosition || design.labelPosition;
  const marker = node.required && settings.requiredMarker !== 'none'
    && <span className="fb-req">{settings.requiredMarker === 'text' ? '(required)' : '*'}</span>;
  const grouped = ['radio', 'checkbox', 'multiplechoice', 'yesno', 'rating', 'name', 'address'].includes(node.type);
  const Label = grouped ? 'div' : 'label';
  return (
    <div className={`fb-field${position === 'left' ? ' fb-left' : ''}${ctl?.error ? ' fb-invalid' : ''}`}
      data-field={node.id} role={grouped ? 'group' : undefined} aria-label={grouped ? node.label : undefined}>
      {labelSlot ? <div className="fb-label">{labelSlot}{marker}</div> : (
        <Label className={`fb-label${position === 'hidden' ? ' fb-sr' : ''}`} htmlFor={grouped ? undefined : id}>{node.label}{marker}</Label>
      )}
      <div className="fb-control">
        {node.description && <div className="fb-desc">{node.description}</div>}
        <Control node={node} id={id} ctl={ctl} />
        {node.helpText && <div className="fb-help">{node.helpText}</div>}
        <div className="fb-error" role="alert" data-error={node.id}>{ctl?.error || ''}</div>
      </div>
    </div>
  );
}

/** Non-input layout blocks. Containers get their children through `renderColumn`. */
export function LayoutView({ node, renderColumn }) {
  const align = { textAlign: node.align || 'left' };
  switch (node.type) {
    case 'heading': {
      const H = `h${[1, 2, 3, 4].includes(Number(node.level)) ? node.level : 2}`;
      return <H className="fb-h" style={align}>{node.content}</H>;
    }
    case 'paragraph': return <p className="fb-p" style={align}>{node.content}</p>;
    case 'imageblock':
      return (
        <div style={align}>
          {safeImage(node.src) ? <img className="fb-content-image" src={node.src} alt={node.alt} /> : <div className="fb-placeholder-image">No image selected</div>}
        </div>
      );
    case 'divider': return <hr className="fb-divider" />;
    case 'spacer': return <div style={{ height: Number(node.height) || 0 }} aria-hidden="true" />;
    case 'section':
      return <div className="fb-section">{node.content && <h3>{node.content}</h3>}{renderColumn(node.columns[0], 0)}</div>;
    default:
      return (
        <div className="fb-columns">
          {node.columns.map((col, i) => <div key={i} className="fb-column">{renderColumn(col, i)}</div>)}
        </div>
      );
  }
}

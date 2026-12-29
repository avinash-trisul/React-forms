/* Live preview: React Hook Form + Zod over the shared field markup. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FieldView } from './FieldView';
import { NodeList, dataKey } from './exportHtml';
import { buildSchema, defaultValues, inputNodes } from '../model/validation';

const newSum = () => [1 + Math.floor(Math.random() * 9), 1 + Math.floor(Math.random() * 9)];

/** One unique data key per field, in field order. */
function payloadKeys(fields) {
  const used = new Set();
  return fields.map((f) => {
    const base = f.key || dataKey(f.label);
    let key = base;
    for (let n = 2; used.has(key); n += 1) key = `${base}_${n}`;
    used.add(key);
    return key;
  });
}

/** `raw` keeps files, signature and password for real submission; the default is safe to display. */
export function toPayload(fields, values, raw = false) {
  const out = {};
  const keys = payloadKeys(fields);
  fields.forEach((f, i) => {
    const key = keys[i];
    const v = values[f.id];
    if (raw) out[key] = v;
    else if (f.type === 'file' || f.type === 'image') out[key] = (v || []).map((x) => ({ name: x.name, size: x.size, type: x.type }));
    else if (f.type === 'signature') out[key] = v ? '[signature image]' : '';
    else if (f.type === 'password') out[key] = v ? '••••••' : '';
    else out[key] = v;
  });
  return out;
}

export default function PreviewForm({ form, onSubmitted }) {
  const { design, settings, steps, name } = form;
  const fields = useMemo(() => steps.flatMap((s) => inputNodes(s.fields)), [steps]);
  const schema = useMemo(() => buildSchema(fields, settings.requiredMessage), [fields, settings.requiredMessage]);
  const { control, trigger, handleSubmit, reset, getValues, setValue } = useForm({
    defaultValues: defaultValues(fields), resolver: zodResolver(schema), 
  });
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [status, setStatus] = useState('');
  const [sum, setSum] = useState(newSum);
  const answer = useRef('');
  const trap = useRef('');
  const started = useRef(Date.now());
  const current = Math.min(step, steps.length - 1);
  const last = current === steps.length - 1;

  // When the author changes a default value or adds a field, reflect it immediately.
  const previous = useRef({});
  useEffect(() => {
    const next = defaultValues(fields);
    Object.entries(next).forEach(([id, value]) => {
      const sig = JSON.stringify(value);
      if (previous.current[id] !== sig) { setValue(id, value); previous.current[id] = sig; }
    });
  }, [fields, setValue]);

  const restart = () => {
    reset(defaultValues(fields)); setStep(0); setDone(false); setStatus(''); setSum(newSum()); started.current = Date.now();
  };

  const goNext = async () => {
    if (await trigger(inputNodes(steps[current].fields).map((f) => f.id), { shouldFocus: true })) setStep(current + 1);
  };

  const [sending, setSending] = useState(false);
  const succeed = async (values) => {
    setSending(true);
    try {
      await onSubmitted?.(toPayload(fields, values), {
        data: toPayload(fields, values, true),
        secretKeys: payloadKeys(fields).filter((_, i) => fields[i].type === 'password'),
      });
    } catch {
      setStatus('Submission failed. Please try again.');
      return;
    } finally {
      setSending(false);
    }
    if (settings.submission.resetAfterSubmit) reset(defaultValues(fields));
    setStep(0); setDone(true);
  };

  const onValid = (values) => {
    setStatus('');
    if (trap.current) { setDone(true); return; }
    if (Date.now() - started.current < (Number(settings.spam.minSeconds) || 0) * 1000) { setStatus('Please take a moment before submitting.'); return; }
    if (settings.spam.mathChallenge && Number(answer.current) !== sum[0] + sum[1]) {
      setStatus('The security answer is not correct.'); setSum(newSum()); return;
    }
    succeed(values);
  };

  const onInvalid = (errors) => {
    const index = steps.findIndex((s) => inputNodes(s.fields).some((f) => errors[f.id]));
    if (index >= 0) setStep(index);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (!last) { goNext(); return; }
    handleSubmit(onValid, onInvalid)(e);
  };

  const renderField = (node) => (
    <Controller key={node.id} name={node.id} control={control} render={({ field, fieldState }) => (
      node.type === 'hidden'
        ? <input type="hidden" name={node.id} value={getValues(node.id) ?? ''} readOnly />
        : <FieldView node={node} design={design} settings={settings} ctl={{ value: field.value, onChange: (v) => { field.onChange(v); if (fieldState.error) trigger(node.id); }, error: fieldState.error?.message }} />
    )} />
  );

  if (!settings.enabled) {
    return <main className="fb-page"><div className="fb-form"><div className="fb-message">{settings.disabledMessage}</div></div></main>;
  }

  return (
    <main className="fb-page">
      <div className="fb-form">
        <div className="fb-header">{settings.badge && <div><span className="fb-badge">{settings.badge}</span></div>}<h1>{form.settings.heading || form.name}</h1>{settings.description && <p>{settings.description}</p>}</div>
        <div className="fb-body">
          {done ? (
            <div className="fb-message" role="status">
              <p>{settings.successMessage}</p>
              {settings.redirectUrl && <p className="fb-help">A published form would now redirect to {settings.redirectUrl}</p>}
              {settings.submission.showAnother && <button type="button" className="fb-button" onClick={restart}>Submit another response</button>}
            </div>
          ) : (
            <form noValidate onSubmit={onSubmit}>
              {steps.length > 1 && <><div className="fb-progress">Step {current + 1} of {steps.length}</div><h2 className="fb-h">{steps[current].title}</h2></>}
              {steps.map((s, i) => <section key={s.id} hidden={i !== current}><NodeList nodes={s.fields} renderField={renderField} /></section>)}
              {settings.spam.honeypot && <input className="fb-hp" tabIndex={-1} aria-hidden="true" autoComplete="off" onChange={(e) => { trap.current = e.target.value; }} />}
              {settings.spam.mathChallenge && last && (
                <label className="fb-field"><span className="fb-label">What is {sum[0]} + {sum[1]}?</span>
                  <input className="fb-input" inputMode="numeric" onChange={(e) => { answer.current = e.target.value; }} /></label>
              )}
              <div className="fb-error" role="alert">{status}</div>
              <div className="fb-actions">
                {current > 0 && <button type="button" className="fb-button fb-secondary" onClick={() => setStep(current - 1)}>Back</button>}
                <button type="submit" className="fb-button" disabled={sending}>{last ? settings.submitText : 'Next'}</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

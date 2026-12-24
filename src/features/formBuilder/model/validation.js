import { z } from 'zod';
import { allNodes } from './tree';
import { isLayout } from './fieldTypes';

/* IMPORTANT: validateValue is serialised into exported HTML with toString().
   It must stay self-contained: no imports or outer variables inside its body. */
export function validateValue(field, value, requiredMessage) {
  var v = field.validation || {};
  var type = field.type;
  var req = requiredMessage || 'This field is required';
  var str = function (x) { return x === undefined || x === null ? '' : String(x).trim(); };
  var empty;
  if (type === 'name') empty = !value || (!str(value.first) && !str(value.last));
  else if (type === 'address') empty = !value || (!str(value.street) && !str(value.city) && !str(value.state) && !str(value.zip) && !str(value.country));
  else if (type === 'checkbox' || type === 'file' || type === 'image' || (type === 'multiplechoice' && field.multiple)) empty = !value || value.length === 0;
  else empty = str(value) === '';

  if (type === 'hidden') return '';
  if (empty) return field.required ? req : '';
  if (field.required && type === 'name' && (!str(value.first) || !str(value.last))) return 'Enter both first and last name';
  if (field.required && type === 'address' && (!str(value.street) || !str(value.city))) return 'Enter at least street and city';

  var text = type === 'name' ? (str(value.first) + ' ' + str(value.last)).trim() : str(value);
  var isText = ['text', 'textarea', 'name', 'email', 'phone', 'url', 'password'].indexOf(type) > -1;
  if (isText && v.minLength && text.length < Number(v.minLength)) return 'Enter at least ' + v.minLength + ' characters';
  if (isText && v.maxLength && text.length > Number(v.maxLength)) return 'Enter no more than ' + v.maxLength + ' characters';
  if (type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'Enter a valid email address';
  if (type === 'url' && !/^https?:\/\/[^\s/$.?#][^\s]*$/i.test(text)) return 'Enter a valid URL starting with http:// or https://';
  if (type === 'phone' && (!/^\+?[0-9\s().-]+$/.test(text) || text.replace(/\D/g, '').length < 7)) return 'Enter a valid phone number';
  if (isText && v.pattern) {
    var re = null;
    try { re = new RegExp('^(?:' + v.pattern + ')$'); } catch (e) { re = null; }
    if (re && !re.test(text)) return v.patternMessage || 'Invalid format';
  }
  if (type === 'number') {
    var n = Number(value);
    if (!isFinite(n)) return 'Enter a number';
    if (v.min !== undefined && v.min !== '' && n < Number(v.min)) return 'Must be at least ' + v.min;
    if (v.max !== undefined && v.max !== '' && n > Number(v.max)) return 'Must be at most ' + v.max;
  }
  if (type === 'date') {
    if (v.minDate && text < v.minDate) return 'Date must be on or after ' + v.minDate;
    if (v.maxDate && text > v.maxDate) return 'Date must be on or before ' + v.maxDate;
  }
  if (Array.isArray(value) && type !== 'file' && type !== 'image') {
    if (v.minSelect && value.length < Number(v.minSelect)) return 'Select at least ' + v.minSelect;
    if (v.maxSelect && value.length > Number(v.maxSelect)) return 'Select no more than ' + v.maxSelect;
  }
  if (type === 'file' || type === 'image') {
    var accept = str(field.accept).toLowerCase().split(',').map(function (a) { return a.trim(); }).filter(Boolean);
    for (var i = 0; i < value.length; i++) {
      var f = value[i];
      if (field.maxSizeMB && f.size > Number(field.maxSizeMB) * 1048576) return f.name + ' is larger than ' + field.maxSizeMB + ' MB';
      var name = String(f.name).toLowerCase();
      var mime = String(f.type).toLowerCase();
      var ok = !accept.length || accept.some(function (a) {
        if (a.charAt(0) === '.') return name.slice(-a.length) === a;
        if (a.slice(-2) === '/*') return mime.indexOf(a.slice(0, -1)) === 0;
        return mime === a;
      });
      if (!ok) return f.name + ' is not an accepted file type';
    }
  }
  return '';
}

export const inputNodes = (nodes) => {
  const form = { steps: [{ fields: nodes }] };
  return allNodes(form).filter((n) => !isLayout(n.type));
};

export function buildSchema(fields, requiredMessage) {
  const shape = {};
  fields.forEach((field) => {
    shape[field.id] = z.any().superRefine((value, ctx) => {
      const message = validateValue(field, value, requiredMessage);
      if (message) ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    });
  });
  return z.object(shape);
}

export function defaultValueFor(field) {
  const d = field.defaultValue;
  switch (field.type) {
    case 'name': return { first: '', last: '' };
    case 'address': return { street: '', city: '', state: '', zip: '', country: '' };
    case 'checkbox': return [];
    case 'multiplechoice': return field.multiple ? [] : '';
    case 'file': case 'image': return [];
    case 'range': return d === '' || d === undefined ? field.min : d;
    default: return d ?? '';
  }
}

export const defaultValues = (fields) => Object.fromEntries(fields.map((f) => [f.id, defaultValueFor(f)]));

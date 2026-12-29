export const uid = (p = 'f') => `${p}_${Math.random().toString(36).slice(2, 9)}`;

const opts = () => ['Option 1', 'Option 2', 'Option 3'];

/** Registry of every element the builder supports. `caps` drives which property editors are shown. */
export const FIELD_TYPES = {
  text: { group: 'Basic Fields', label: 'Single Line Text', caps: ['placeholder', 'default', 'length', 'pattern'] },
  textarea: { group: 'Basic Fields', label: 'Multi-line Text', caps: ['placeholder', 'default', 'length', 'pattern', 'rows'] },
  name: { group: 'Basic Fields', label: 'Name', caps: ['length'] },
  email: { group: 'Basic Fields', label: 'Email', caps: ['placeholder', 'default', 'length', 'pattern'] },
  phone: { group: 'Basic Fields', label: 'Phone Number', caps: ['placeholder', 'default', 'length', 'pattern'] },
  number: { group: 'Basic Fields', label: 'Number', caps: ['placeholder', 'default', 'minmax'] },
  address: { group: 'Basic Fields', label: 'Address', caps: [] },
  url: { group: 'Basic Fields', label: 'Website URL', caps: ['placeholder', 'default', 'length'] },
  password: { group: 'Basic Fields', label: 'Password', caps: ['placeholder', 'length', 'pattern'] },

  dropdown: { group: 'Choice Fields', label: 'Dropdown', caps: ['options', 'placeholder', 'default'] },
  radio: { group: 'Choice Fields', label: 'Radio Buttons', caps: ['options', 'default', 'inlineOptions'] },
  checkbox: { group: 'Choice Fields', label: 'Checkboxes', caps: ['options', 'select', 'inlineOptions'] },
  yesno: { group: 'Choice Fields', label: 'Yes/No', caps: ['default'] },
  multiplechoice: { group: 'Choice Fields', label: 'Multiple Choice', caps: ['options', 'multiple'] },

  date: { group: 'Advanced Fields', label: 'Date Picker', caps: ['default', 'daterange'] },
  time: { group: 'Advanced Fields', label: 'Time Picker', caps: ['default'] },
  file: { group: 'Advanced Fields', label: 'File Upload', caps: ['upload'] },
  image: { group: 'Advanced Fields', label: 'Image Upload', caps: ['upload'] },
  signature: { group: 'Advanced Fields', label: 'Signature', caps: [] },
  hidden: { group: 'Advanced Fields', label: 'Hidden Field', caps: ['default'] },
  rating: { group: 'Advanced Fields', label: 'Rating', caps: ['rating', 'default'] },
  range: { group: 'Advanced Fields', label: 'Range Slider', caps: ['range', 'default'] },

  heading: { group: 'Layout Elements', label: 'Heading', layout: true, caps: ['content', 'level'] },
  paragraph: { group: 'Layout Elements', label: 'Paragraph', layout: true, caps: ['content'] },
  imageblock: { group: 'Layout Elements', label: 'Image', layout: true, caps: ['imageSrc'] },
  divider: { group: 'Layout Elements', label: 'Divider', layout: true, caps: [] },
  spacer: { group: 'Layout Elements', label: 'Spacer', layout: true, caps: ['height'] },
  section: { group: 'Layout Elements', label: 'Section', layout: true, columns: 1, caps: ['content'] },
  columns2: { group: 'Layout Elements', label: 'Two-Column Layout', layout: true, columns: 2, caps: [] },
  columns3: { group: 'Layout Elements', label: 'Three-Column Layout', layout: true, columns: 3, caps: [] },
};

export const isLayout = (type) => !!FIELD_TYPES[type]?.layout;

export function createField(type, extra = {}) {
  const def = FIELD_TYPES[type];
  if (!def) throw new Error(`Unknown field type: ${type}`);
  const node = { id: uid(), type, width: 100, style: {} };
  if (!def.layout) {
    Object.assign(node, {
      label: def.label, placeholder: '', defaultValue: '', required: false,
      helpText: '', description: '', validation: {}, align: 'left', labelPosition: '',
    });
  }
  if (def.caps.includes('options')) node.options = opts();
  if (type === 'heading') Object.assign(node, { content: 'Heading', level: 2, align: 'left' });
  if (type === 'paragraph') Object.assign(node, { content: 'Write some helpful text here.', align: 'left' });
  if (type === 'imageblock') Object.assign(node, { src: '', alt: '', align: 'center' });
  if (type === 'spacer') node.height = 24;
  if (type === 'section') node.content = 'Section title';
  if (type === 'textarea') node.rows = 4;
  if (type === 'rating') node.max = 5;
  if (type === 'range') Object.assign(node, { min: 0, max: 100, step: 1, defaultValue: 50 });
  if (type === 'file') Object.assign(node, { accept: '', maxSizeMB: 10, multiple: false });
  if (type === 'image') Object.assign(node, { accept: 'image/*', maxSizeMB: 5, multiple: false });
  if (type === 'multiplechoice') node.multiple = false;
  if (type === 'hidden') node.label = 'hidden_value';
  if (def.columns) node.columns = Array.from({ length: def.columns }, () => []);
  return { ...node, ...extra };
}

export const DEFAULT_SETTINGS = {
  heading: '',
  badge: '',
  description: '',
  submitText: 'Submit',
  successMessage: 'Thank you! Your response has been recorded.',
  redirectUrl: '',
  enabled: true,
  disabledMessage: 'This form is not accepting responses right now.',
  requiredMarker: 'asterisk',
  requiredMessage: 'This field is required',
  spam: { honeypot: true, minSeconds: 0, mathChallenge: false },
  submission: { endpoint: '', method: 'POST', store: true, resetAfterSubmit: true, showAnother: true },
  notifications: { enabled: false, emails: '', subject: 'New form submission', webhookUrl: '' },
};

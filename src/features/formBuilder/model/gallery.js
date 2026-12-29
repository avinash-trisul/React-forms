/* The sample forms shown first on the gallery page. */
import { createField as f, uid, DEFAULT_SETTINGS } from './fieldTypes';
import { DEFAULT_DESIGN } from './themes';

const req = (type, label, extra = {}) => f(type, { label, required: true, ...extra });
const opt = (type, label, extra = {}) => f(type, { label, ...extra });
const two = (a, b) => f('columns2', { columns: [[a], [b]] });
const three = (a, b, c) => f('columns3', { columns: [[a], [b], [c]] });
const part = (content) => f('heading', { content, level: 3 });
const pick = (label, options) => req('dropdown', label, { options, placeholder: 'Select...' });

const make = (key, title, label, category, look, fields) => ({
  id: `builtin_${key}`, name: title, description: look.about, label, category, builtin: true,
  build: () => ({
    name: title,
    steps: [{ id: uid('step'), title: 'Page 1', fields: fields() }],
    design: { ...DEFAULT_DESIGN, formWidth: 680, ...look.design },
    settings: { ...structuredClone(DEFAULT_SETTINGS), description: look.about, heading: look.heading || '', badge: look.badge || '', submitText: look.button || 'Submit', ...look.settings },
  }),
});

const CONTACT_CSS = `.fb-page { padding: 16px 24px 32px; background: linear-gradient(135deg, #f5f0e8, #ddd0bf 60%, #ece3d6); }
.fb-form { border: 1px solid #fff; }
.fb-header h1 { font-size: 25px; }
.fb-header p { margin-top: 10px; color: #8a7a6b; opacity: 1; }
.fb-header { padding-bottom: 0; }
.fb-header::after { content: ""; display: block; margin-top: 24px; border-top: 1px solid #efe8de; }
.fb-label { font-weight: 500; font-size: 13px; }
.fb-item { padding-top: 6px; padding-bottom: 6px; }
.fb-input { padding: 12px 16px; }
.fb-input::placeholder { color: #c9c0b5; }
.fb-actions { margin-top: 14px; }
.fb-actions .fb-button { flex: 1; padding: 14px; font-size: 16px; background: linear-gradient(135deg, #b8956a, #a07c55); }
.fb-actions .fb-button::after { content: ""; display: inline-block; width: 16px; height: 16px; margin-left: 9px; vertical-align: -2px; background: currentColor; -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linejoin='round'%3E%3Cpath d='M5 3l15 9-15 9 3-9zM8 12h12'/%3E%3C/svg%3E") center / contain no-repeat; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linejoin='round'%3E%3Cpath d='M5 3l15 9-15 9 3-9zM8 12h12'/%3E%3C/svg%3E") center / contain no-repeat; }`;
const CENTER = '.fb-header { text-align: center; }';
const WIDE_BUTTON = '.fb-actions .fb-button { flex: 1; }';
const dark = (bg, box, input, border, button) => ({
  bgColor: bg, containerBg: box, headerBg: box, headerColor: '#f8fafc', textColor: '#e2e8f0', labelColor: '#cbd5e1',
  inputBg: input, inputBorderColor: border, buttonBg: button,
});

export const GALLERY_TEMPLATES = [
  make('contact_info', 'Contact Information Collection Form', 'Contact Forms', 'contact', {
    heading: 'Get in touch', button: 'Send Message', settings: { requiredMarker: 'none' },
    about: "We'd love to hear from you. Please fill out this simple form.",
    design: {
      formWidth: 590, padding: 40, borderRadius: 28, inputRadius: 12, bgColor: '#ece3d6', containerBg: '#fefbf7', headerBg: '#fefbf7',
      headerColor: '#4a3426', textColor: '#4a3426', labelColor: '#8a7a6b', inputBg: '#fffbf7', inputBorderColor: '#efe8de', buttonBg: '#ab8760',
      customCss: CONTACT_CSS,
    },
  }, () => [req('text', 'Full Name', { placeholder: 'John Doe' }), req('email', 'Email Address', { placeholder: 'john@example.com' }),
    opt('text', 'Subject', { placeholder: 'How can we help?' }), req('textarea', 'Message', { placeholder: 'Type your message here...', rows: 5 })]),

  make('saas_demo', 'SaaS Enterprise Demo Booking & ROI Form', 'SaaS & Tech', 'lead', {
    heading: 'Schedule a 1-on-1 Demo', badge: 'Live product walkthrough', button: 'Book My Live Demo',
    about: 'See how our platform can accelerate your revenue pipeline.',
    design: { bgColor: '#f3ece3', containerBg: '#fffdfa', headerBg: '#fffdfa', buttonBg: '#a67c52', inputBorderColor: '#e7ddd0', customCss: `.fb-page { background: linear-gradient(135deg, #faf6f0, #d9c7b3); }\n${WIDE_BUTTON}` },
  }, () => [two(req('text', 'First name'), req('text', 'Last name')), two(req('email', 'Work email'), req('phone', 'Phone number')),
    two(req('text', 'Company name'), pick('Team size', ['1-10', '11-50', '51-200', '200+'])), opt('textarea', 'What is your primary goal?', { rows: 3 })]),

  make('ai_beta', 'Exclusive AI Platform Beta Access Request', 'AI & Innovation', 'requests', {
    heading: 'Join the Next-Gen AI Beta', badge: 'PRIVATE BETA ACCESS', button: 'Request Early Beta Key',
    about: 'Apply for early access to our autonomous agent runtime.',
    design: { ...dark('#1b1440', '#0f1426', '#141b30', '#28314d', '#a21caf'), customCss: `.fb-page { background: linear-gradient(135deg, #2a1b52, #0b1020); }\n${CENTER}\n.fb-actions .fb-button { flex: 1; background: linear-gradient(90deg, #9333ea, #db2777); }` },
  }, () => [two(req('text', 'First Name'), req('text', 'Last Name')), req('email', 'Work Email Address'),
    two(pick('Primary AI Use Case', ['Agents', 'Search', 'Automation']), opt('text', 'GitHub / Company Handle')), opt('textarea', 'Tell us about your project', { rows: 3 })]),

  make('summit_vip', 'VIP Executive Leadership Summit RSVP', 'Events & RSVPs', 'rsvp', {
    heading: 'Global Leadership Summit 2026', badge: 'BY INVITATION ONLY', button: 'CONFIRM VIP DELEGATION RSVP',
    about: 'VIP Executive RSVP & Private Delegation Confirmation',
    design: { ...dark('#1e293b', '#172033', '#111a2b', '#2b3750', '#fbbf24'), buttonColor: '#111827', customCss: `${CENTER}\n.fb-header h1 { font-family: Georgia, serif; }\n${WIDE_BUTTON}` },
  }, () => [two(req('text', 'First Name'), req('text', 'Last Name')), two(req('text', 'Executive Title'), req('text', 'Organization / Company')),
    two(req('email', 'Work Email'), req('phone', 'Direct Phone')), pick('Keynote & Roundtable Track', ['Strategy', 'Technology', 'Finance'])]),

  make('tech_summit', "Global Tech Summit '26 Delegate Registration", 'Events & Marriage', 'registration', {
    heading: 'Delegate Registration', badge: 'GLOBAL TECH SUMMIT 26', button: 'Register',
    about: 'Join industry leaders, innovators and creators for three days of deep dives.',
    design: { bgColor: '#fbcfe8', containerBg: '#fdf5f9', headerBg: '#fdf5f9', headerColor: '#9d174d', labelColor: '#831843', inputBg: '#fce7f3', inputBorderColor: '#fbcfe8', buttonBg: '#db2777' },
  }, () => [part('Personal Details'), two(pick('Prefix', ['Mr', 'Ms', 'Dr']), req('text', 'First name')), two(req('text', 'Last name'), req('text', 'Job title')), req('text', 'Organization'),
    part('Contact Information'), two(req('email', 'Work email'), req('phone', 'Phone')), two(pick('Country', ['India', 'United States', 'United Kingdom']), opt('text', 'City'))]),

  make('patient', 'New Patient Intake Form', 'Healthcare & Patient', 'business', {
    heading: 'Patient Intake Form', button: 'Submit intake',
    about: 'Please complete all fields below. Your information is kept strictly confidential.',
    design: { bgColor: '#2e2b5f', containerBg: '#f8fafc', headerBg: '#f8fafc', headerColor: '#0284c7', buttonBg: '#0284c7', inputRadius: 4, borderRadius: 8 },
  }, () => [part('Patient Information'), three(req('text', 'First Name'), opt('text', 'Middle Initial'), req('text', 'Last Name')),
    three(req('date', 'Date of Birth'), pick('Gender', ['Female', 'Male', 'Other']), pick('Marital Status', ['Single', 'Married', 'Other'])),
    three(req('email', 'Email'), req('phone', 'Phone'), opt('text', 'Insurance ID')),
    part('Residential Address'), req('text', 'Street Address'), two(req('text', 'City'), req('text', 'State')), two(req('text', 'ZIP'), pick('Country', ['India', 'United States']))]),

  make('vendor', 'Vendor Registration Portal', 'Registration', 'registration', {
    heading: 'Vendor Registration', badge: 'SUPPLIER NETWORK', button: 'Register as vendor',
    about: 'Apply to become an approved supplier.',
    design: { bgColor: '#bbf7d0', buttonBg: '#16a34a', customCss: `.fb-page { background: linear-gradient(90deg, #f0fdf4, #bbf7d0, #f0fdf4); }\n${CENTER}` },
  }, () => [req('text', 'Company name'), two(req('name', 'Contact person'), req('email', 'Business email')), two(req('phone', 'Phone'), opt('url', 'Website')),
    pick('Category', ['Goods', 'Services', 'Logistics']), opt('file', 'Business licence')]),

  make('volunteer', 'Volunteer Application Form', 'Registration', 'registration', {
    heading: 'Join Our Volunteer Team', button: 'Apply to volunteer',
    about: 'Help make a difference in our community. Fill out the application below.',
    design: { bgColor: '#f0fdf4', headerBg: '#f0fdf4', buttonBg: '#22c55e', customCss: `.fb-form { border-top: 5px solid #22c55e; }\n${CENTER}` },
  }, () => [part('1. Personal Details'), two(req('text', 'First Name'), req('text', 'Last Name')), two(req('date', 'Date of Birth'), req('email', 'Email Address')),
    two(req('phone', 'Primary Phone'), pick('T-Shirt Size', ['S', 'M', 'L', 'XL'])), two(part('2. Home Address'), part('3. Emergency Contact'))]),
];

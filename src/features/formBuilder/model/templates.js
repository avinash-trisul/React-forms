import { createField as f, uid, DEFAULT_SETTINGS } from './fieldTypes';
import { DEFAULT_DESIGN, THEMES } from './themes';
import { GALLERY_TEMPLATES } from './gallery';

const req = (type, label, extra = {}) => f(type, { label, required: true, ...extra });
const opt = (type, label, extra = {}) => f(type, { label, ...extra });
const cols = (...groups) => f(groups.length === 3 ? 'columns3' : 'columns2', { columns: groups });
const step = (title, fields) => ({ id: uid('step'), title, fields });

const make = (key, name, description, theme, steps, settings = {}) => ({
  id: `builtin_${key}`, name, description, builtin: true,
  build: () => ({
    name,
    steps: steps(),
    design: { ...DEFAULT_DESIGN, ...THEMES[theme].design },
    settings: { ...structuredClone(DEFAULT_SETTINGS), description, ...settings },
  }),
});

// Gallery category and card subtitle for the basic templates.
const GROUPS = {
  contact: ['contact', 'Contact Forms'], registration: ['registration', 'Registration'], login: ['working', 'Account'],
  feedback: ['feedback', 'Feedback'], job: ['business', 'Business'], lead: ['lead', 'Lead Generation'], support: ['requests', 'Support'],
  survey: ['feedback', 'Survey'], event: ['rsvp', 'Events & RSVPs'], booking: ['requests', 'Bookings'], newsletter: ['lead', 'Marketing'],
};

const BASIC_TEMPLATES = [
  make('contact', 'Contact Form', 'Let visitors send you a message.', 'modern', () => [step('Page 1', [
    req('name', 'Your name'), cols([req('email', 'Email')], [opt('phone', 'Phone')]),
    req('text', 'Subject'), req('textarea', 'Message', { validation: { minLength: 10 } })])], { submitText: 'Send message' }),
  make('registration', 'Registration Form', 'Create a new account.', 'professional', () => [step('Page 1', [
    req('name', 'Full name'), req('email', 'Email'),
    cols([req('password', 'Password', { validation: { minLength: 8 } })], [opt('phone', 'Phone')]),
    opt('date', 'Date of birth'), req('checkbox', 'Terms', { options: ['I accept the terms and conditions'] })])], { submitText: 'Register' }),
  make('login', 'Login Form', 'Sign in to continue.', 'minimal', () => [step('Page 1', [
    req('email', 'Email'), req('password', 'Password'), opt('checkbox', 'Session', { options: ['Remember me'] })])],
  { submitText: 'Sign in', successMessage: 'Signed in.', submission: { ...DEFAULT_SETTINGS.submission, store: false } }),
  make('feedback', 'Feedback Form', 'Tell us how we did.', 'colorful', () => [step('Page 1', [
    req('rating', 'Overall experience'), req('radio', 'Would you recommend us?', { options: ['Definitely', 'Maybe', 'No'] }),
    opt('textarea', 'What could we improve?')])]),
  make('job', 'Job Application Form', 'Apply for an open position.', 'corporate', () => [
    step('About you', [req('name', 'Full name'), cols([req('email', 'Email')], [req('phone', 'Phone')]), opt('address', 'Address')]),
    step('Application', [req('dropdown', 'Position', { options: ['Developer', 'Designer', 'Product Manager'] }),
      opt('url', 'Portfolio URL'), req('file', 'Resume', { accept: '.pdf,.doc,.docx' }), opt('textarea', 'Cover letter')])], { submitText: 'Apply' }),
  make('lead', 'Lead Generation Form', 'Get a free consultation.', 'modern', () => [step('Page 1', [
    cols([req('text', 'First name')], [req('text', 'Last name')]), req('email', 'Work email'), opt('text', 'Company'),
    opt('dropdown', 'Company size', { options: ['1-10', '11-50', '51-200', '200+'] })])], { submitText: 'Get started' }),
  make('support', 'Customer Support Form', 'Open a support ticket.', 'professional', () => [step('Page 1', [
    req('email', 'Email'), cols([req('dropdown', 'Category', { options: ['Billing', 'Technical', 'Account', 'Other'] })], [req('radio', 'Priority', { options: ['Low', 'Medium', 'High'], inlineOptions: true })]),
    req('textarea', 'Describe the problem'), opt('image', 'Screenshot')])], { submitText: 'Submit ticket' }),
  make('survey', 'Survey Form', 'A short survey.', 'colorful', () => [step('Page 1', [
    req('multiplechoice', 'How did you hear about us?', { options: ['Search', 'Social media', 'Friend', 'Advert'] }),
    opt('checkbox', 'Features you use', { options: ['Dashboard', 'Reports', 'Integrations'] }),
    opt('range', 'Satisfaction', { min: 0, max: 10, defaultValue: 5 }), opt('yesno', 'May we contact you?')])]),
  make('event', 'Event Registration Form', 'Reserve your seat.', 'dark', () => [step('Page 1', [
    req('name', 'Attendee name'), req('email', 'Email'),
    cols([req('dropdown', 'Ticket type', { options: ['General', 'VIP', 'Student'] })], [req('number', 'Tickets', { defaultValue: 1, validation: { min: 1, max: 10 } })]),
    opt('checkbox', 'Dietary needs', { options: ['Vegetarian', 'Vegan', 'Gluten free'], inlineOptions: true })])], { submitText: 'Register' }),
  make('booking', 'Booking Form', 'Book an appointment.', 'corporate', () => [step('Page 1', [
    req('name', 'Name'), cols([req('email', 'Email')], [req('phone', 'Phone')]),
    cols([req('date', 'Preferred date')], [req('time', 'Preferred time')]), opt('textarea', 'Notes')])], { submitText: 'Book now' }),
  make('newsletter', 'Newsletter Subscription Form', 'Get updates in your inbox.', 'modern', () => [step('Page 1', [
    opt('text', 'First name'), req('email', 'Email address')])], { submitText: 'Subscribe', successMessage: 'You are subscribed!' }),
];

export const BUILTIN_TEMPLATES = [
  ...GALLERY_TEMPLATES,
  ...BASIC_TEMPLATES.map((t) => {
    const [category, label] = GROUPS[t.id.replace('builtin_', '')];
    return { ...t, category, label };
  }),
];

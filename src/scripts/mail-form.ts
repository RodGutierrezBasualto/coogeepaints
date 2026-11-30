// Enquiry forms (Private Events, Corporate & Teams, Venue Collaborations) and the Contact form. The site is static (GitHub Pages), so there's no server to post to: a
// valid form opens the visitor's email app with a tidy, ready-to-send email to Tonya (mailto:). Nothing is sent or
// stored anywhere else. Without JavaScript, the form's own action="mailto:…" is a plain fallback.
//   <form data-mail-form="private|enquiry|contact" data-to="email">, a [data-form-success] panel right after it.
//   "enquiry" forms describe themselves: data-subject (e.g. "Corporate enquiry"), data-intro (the email's first line),
//   data-summary (names of up to three fields for the subject line); every other filled-in field is listed by its label.
//   Testing: add data-dry-run to the form to build the email without opening it (the link is left in data-mailto).

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const messages: Partial<Record<keyof ValidityState, string>> = {
  valueMissing: 'Please fill this in.',
  typeMismatch: 'Please check this email address (like name@example.com).',
  rangeUnderflow: 'That number looks too small.',
  rangeOverflow: 'That number looks too big. For really big groups, mention it in your message.',
  stepMismatch: 'Please use a whole number.',
  badInput: 'Please check this.',
  tooLong: 'That’s a little long. Could you shorten it?',
  patternMismatch: 'Please check this.',
};

function validate(field: Field) {
  const error = document.getElementById(`${field.id}-error`);
  let msg = '';
  if (field.type === 'date' && field.value && (field as HTMLInputElement).min && field.value < (field as HTMLInputElement).min) {
    msg = 'Please choose a date from today onwards.';
  } else if (!field.validity.valid) {
    const key = (Object.keys(messages) as (keyof ValidityState)[]).find((k) => field.validity[k]);
    msg = (key && messages[key]) || 'Please check this.';
  }
  field.setAttribute('aria-invalid', String(Boolean(msg)));
  if (error) error.textContent = msg;
  return !msg;
}

const val = (form: HTMLFormElement, name: string) => {
  const el = form.elements.namedItem(name) as Field | null;
  if (!el) return '';
  if (el instanceof HTMLSelectElement) return el.value ? el.selectedOptions[0]?.text.trim() ?? '' : '';
  return el.value.trim();
};

/** "2026-12-12" → "Saturday 12 December 2026" */
const niceDate = (iso: string) =>
  iso ? new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${iso}T00:00:00Z`)) : '';

const lines = (pairs: [string, string][]) => pairs.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
const SIGN = '(Sent from the Coogee Paints website)';

function buildPrivate(form: HTMLFormElement) {
  const occasion = val(form, 'occasion');
  const guests = val(form, 'guests');
  const date = niceDate(val(form, 'date'));
  const name = val(form, 'name');
  const subject = ['Private event enquiry', [occasion, guests && `${guests} guests`, date].filter(Boolean).join(', ')]
    .filter(Boolean)
    .join(': ');
  const body = [
    'Hi Tonya,',
    '',
    'I’d love to book a private paint and sip event.',
    '',
    lines([
      ['Occasion', occasion],
      ['Preferred date', date],
      ['Number of guests', guests],
      ['Package', val(form, 'package')],
    ]),
    '',
    val(form, 'message'),
    '',
    lines([
      ['Name', name],
      ['Email', val(form, 'email')],
      ['Phone', val(form, 'phone')],
    ]),
    '',
    SIGN,
  ];
  return { subject, body: body.join('\n').replace(/\n{3,}/g, '\n\n') };
}

/** A field's label without "(optional)". */
const labelOf = (form: HTMLFormElement, el: Field) =>
  (form.querySelector(`label[for="${el.id}"]`)?.textContent ?? el.name).replace(/\(optional\)/i, '').trim();

function buildEnquiry(form: HTMLFormElement) {
  const name = val(form, 'name');
  const own = new Set(['name', 'email', 'phone', 'message']);
  const details: [string, string][] = [...form.querySelectorAll<Field>('input, select, textarea')]
    .filter((el) => el.name && !own.has(el.name))
    .map((el) => [labelOf(form, el), el.type === 'date' ? niceDate(el.value) : val(form, el.name)]);
  const summary = (form.dataset.summary || '').split(',').map((n) => n.trim()).filter(Boolean)
    .map((n) => (n === 'date' ? niceDate(val(form, n)) : val(form, n))).filter(Boolean).join(', ');
  const subject = [form.dataset.subject || 'Enquiry', summary].filter(Boolean).join(': ');
  const body = [
    'Hi Tonya,',
    '',
    form.dataset.intro || '',
    '',
    lines(details),
    '',
    val(form, 'message'),
    '',
    lines([
      ['Name', name],
      ['Email', val(form, 'email')],
      ['Phone', val(form, 'phone')],
    ]),
    '',
    SIGN,
  ];
  return { subject, body: body.join('\n').replace(/\n{3,}/g, '\n\n') };
}

function buildContact(form: HTMLFormElement) {
  const topic = val(form, 'topic') || 'Message';
  const name = val(form, 'name');
  const body = [
    'Hi Tonya,',
    '',
    val(form, 'message'),
    '',
    lines([
      ['Name', name],
      ['Email', val(form, 'email')],
    ]),
    '',
    SIGN,
  ];
  return { subject: `${topic}: message from ${name}`, body: body.join('\n').replace(/\n{3,}/g, '\n\n') };
}

export const mailtoHref = (to: string, subject: string, body: string) =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

function prefill(form: HTMLFormElement) {
  // Links like /contact/?topic=Little%20Paints&subject=Sunset%20print pre-select the topic and start the message.
  const params = new URLSearchParams(location.search);
  const topic = params.get('topic');
  const subject = params.get('subject');
  const select = form.elements.namedItem('topic') as HTMLSelectElement | null;
  if (topic && select) {
    const opt = [...select.options].find((o) => o.text.toLowerCase() === topic.toLowerCase());
    if (opt) select.value = opt.value;
  }
  const message = form.elements.namedItem('message') as HTMLTextAreaElement | null;
  if (subject && message && !message.value) message.value = `About “${subject.slice(0, 120)}”: `;
}

function setup(form: HTMLFormElement) {
  if (form.dataset.ready) return;
  form.dataset.ready = '1';
  form.noValidate = true; // we show our own friendly messages
  const success = form.nextElementSibling as HTMLElement | null;
  const status = form.querySelector<HTMLElement>('[data-form-status]');
  const fields = [...form.querySelectorAll<Field>('input, select, textarea')];
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  form.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach((d) => (d.min = iso));
  if (form.dataset.mailForm === 'contact') prefill(form);

  // Check a field when leaving it (only once it has something in it, or after a first submit).
  let tried = false;
  fields.forEach((f) => {
    f.addEventListener('blur', () => { if (tried || f.value) validate(f); });
    f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true') validate(f); });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    tried = true;
    const ok = fields.map(validate).every(Boolean);
    if (!ok) {
      fields.find((f) => f.getAttribute('aria-invalid') === 'true')?.focus();
      if (status) {
        status.dataset.state = 'error';
        status.textContent = 'Almost there: please check the highlighted fields.';
      }
      return;
    }
    if (status) { status.textContent = ''; delete status.dataset.state; }
    const kind = form.dataset.mailForm;
    const { subject, body } = kind === 'private' ? buildPrivate(form) : kind === 'enquiry' ? buildEnquiry(form) : buildContact(form);
    const href = mailtoHref(form.dataset.to || '', subject, body);
    form.dataset.mailto = href;
    if (!form.hasAttribute('data-dry-run')) window.location.href = href;
    if (success) {
      form.hidden = true;
      success.hidden = false;
      success.querySelector<HTMLElement>('[tabindex="-1"]')?.focus();
    }
  });

  success?.querySelector('[data-form-edit]')?.addEventListener('click', () => {
    success.hidden = true;
    form.hidden = false;
    fields[0]?.focus();
  });
  success?.querySelector('[data-form-reopen]')?.addEventListener('click', () => {
    if (form.dataset.mailto && !form.hasAttribute('data-dry-run')) window.location.href = form.dataset.mailto;
  });
}

// "Copy email address" buttons.
document.addEventListener('click', async (e) => {
  const btn = (e.target as Element | null)?.closest<HTMLButtonElement>('[data-copy]');
  if (!btn) return;
  const label = btn.querySelector('[data-copy-label]') ?? btn;
  const before = label.textContent;
  try {
    await navigator.clipboard.writeText(btn.dataset.copy || '');
    label.textContent = 'Copied!';
  } catch {
    label.textContent = btn.dataset.copy || '';
  }
  setTimeout(() => (label.textContent = before), 2200);
});

document.addEventListener('astro:page-load', () => {
  document.querySelectorAll<HTMLFormElement>('form[data-mail-form]').forEach(setup);
});

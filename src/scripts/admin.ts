import {
  $, $$, h, icon, toast, confirmDialog, api, errorText, fmtBytes, adminUrl, cropImage, compressImage,
  uploadPhotos, chooseFromLibrary, forgetLibrary, videoPoster, uploadVideo, MAX_VIDEO_BYTES, type Processed,
} from './admin-shared';

/**
 * Admin behaviour: photo pickers, the classes list, editors (classes and pages), the Cheers gallery and the
 * Little Paints shop managers. Loaded on every admin screen by AdminLayout.astro.
 */

/* ===================================================================== */
/* Photo picker (see ImagePicker.astro; cards in the gallery/shop use the same data attributes) */
/* ===================================================================== */
interface PickerOptions { onChange?: (name: string, url: string) => void; hint?: () => string }

function nameHint(from: Element) {
  const form = from.closest('form');
  return (form?.querySelector<HTMLInputElement>('[name="title"]')?.value || form?.dataset.nameHint || '').slice(0, 40);
}

/** Shows a chosen photo in a picker and stores its file name. */
function setPicker(root: HTMLElement, name: string, url: string) {
  const value = $<HTMLInputElement>('[data-picker-value]', root);
  const drop = $('[data-picker-drop]', root)!;
  drop.classList.add('has-image');
  $('[data-picker-empty]', drop)?.remove();
  let img = $<HTMLImageElement>('img', drop);
  if (!img) { img = h('img', { alt: '' }); drop.prepend(img); }
  img.src = url;
  const choose = $('[data-picker-choose]', root);
  if (choose && !choose.dataset.keepLabel) choose.textContent = 'Change photo';
  if (value) {
    value.value = name;
    value.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/** Puts a picker back to "no photo". */
function resetPicker(root: HTMLElement) {
  const value = $<HTMLInputElement>('[data-picker-value]', root);
  if (value) value.value = '';
  const drop = $('[data-picker-drop]', root)!;
  drop.classList.remove('has-image');
  $('img', drop)?.remove();
  if (!$('[data-picker-empty]', drop)) drop.prepend(h('div', { class: 'picker__empty', 'data-picker-empty': true }, icon('photo', 30), h('b', {}, 'Add a photo'), h('br'), h('small', {}, 'Tap to choose')));
  const choose = $('[data-picker-choose]', root);
  if (choose && !choose.dataset.keepLabel) choose.textContent = 'Upload a photo';
  const note = $('[data-picker-note]', root);
  if (note) note.hidden = true;
}

function bindPicker(root: HTMLElement, opts: PickerOptions = {}) {
  if (root.dataset.bound) return;
  root.dataset.bound = '1';
  const file = $<HTMLInputElement>('[data-picker-file]', root)!;
  const drop = $('[data-picker-drop]', root)!;
  const note = $('[data-picker-note]', root);
  const ratio = root.dataset.ratio && root.dataset.ratio !== 'free' ? Number(root.dataset.ratio) : 'free';
  const kind = root.dataset.kind || 'photo';
  const open = () => file.click();

  const handle = async (f?: File | null) => {
    if (!f) return;
    const cropped = await cropImage(f, ratio);
    if (!cropped) return;
    const busy = h('div', { class: 'picker__busy' }, 'Uploading…');
    drop.append(busy);
    try {
      const { files } = await uploadPhotos([cropped], kind, opts.hint?.() ?? nameHint(root));
      setPicker(root, files[0].name, files[0].url);
      forgetLibrary();
      if (note) {
        note.hidden = false;
        note.textContent = `✓ Ready: made smaller from ${fmtBytes(cropped.originalSize)} to ${fmtBytes(cropped.blob.size)}`;
      }
      opts.onChange?.(files[0].name, files[0].url);
    } catch (err) {
      toast(errorText(err, 'The upload didn’t work. Please try again.'), true);
    } finally {
      busy.remove();
      file.value = '';
    }
  };

  $('[data-picker-choose]', root)?.addEventListener('click', open);
  drop.addEventListener('click', open);
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  file.addEventListener('change', () => handle(file.files?.[0]));
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('drop-hover'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('drop-hover'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('drop-hover');
    handle(e.dataTransfer?.files?.[0]);
  });
  $('[data-picker-library]', root)?.addEventListener('click', async () => {
    const picked = await chooseFromLibrary();
    if (!picked) return;
    setPicker(root, picked.name, picked.url);
    if (note) note.hidden = true;
    opts.onChange?.(picked.name, picked.url);
  });
}

/* ===================================================================== */
/* Classes list                                                          */
/* ===================================================================== */
function initList(root: HTMLElement) {
  const rows = $$('[data-row]', root);
  const empty = $('[data-empty]', root)!;
  const search = $<HTMLInputElement>('[data-list-search]', root);
  const filters = $$('[data-list-filter]', root);
  const hash = location.hash.slice(1);
  let filter = filters.some((b) => b.dataset.listFilter === hash) ? hash : root.dataset.defaultFilter || 'all';

  const apply = () => {
    const q = search?.value.trim().toLowerCase() ?? '';
    rows.forEach((r) => (r.hidden = !((filter === 'all' || r.dataset.status === filter) && (!q || r.dataset.search!.includes(q)))));
    empty.hidden = rows.some((r) => !r.hidden);
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.listFilter === filter)));
  };
  filters.forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.listFilter!;
    history.replaceState(null, '', `#${filter}`);
    apply();
  }));
  search?.addEventListener('input', apply);

  $$('[data-row-delete]', root).forEach((b) =>
    b.addEventListener('click', async () => {
      const slug = b.closest<HTMLElement>('[data-row]')!.dataset.slug!;
      if (!(await confirmDialog(`Delete “${b.dataset.title}”?`, deleteText(!!b.dataset.past)))) return;
      try {
        const { deleted } = await api('DELETE', 'sessions', { slugs: [slug] });
        location.href = `${adminUrl('classes/')}?deleted=${deleted}${location.hash}`;
      } catch (err) {
        toast(errorText(err, 'Delete didn’t work.'), true);
      }
    }),
  );
  apply();
}

const deleteText = (past: boolean) =>
  past
    ? 'It will disappear from the Past themes wall too. This can’t be undone (but you can always add it again).'
    : 'It will be removed from the website. This can’t be undone.';

/* ===================================================================== */
/* Lists inside the page editors: add, remove and reorder items          */
/* ===================================================================== */
/** Spare (hidden) rows wait at the end of each list: "Add" shows the next one, "Remove" empties a row and moves it back there. */
function initLists(form: HTMLFormElement, markDirty: () => void) {
  $$('[data-list-items]', form).forEach((list) => {
    const add = list.parentElement?.querySelector<HTMLButtonElement>(':scope > [data-list-add]');
    const rows = () => $$(':scope > [data-list-row]', list);
    const visible = () => rows().filter((r) => !r.hidden);
    const sync = () => {
      if (add) add.disabled = !rows().some((r) => r.hidden);
      const vis = visible();
      vis.forEach((r, i) => {
        const up = $<HTMLButtonElement>(':scope > .list-row__tools [data-list-up]', r);
        const down = $<HTMLButtonElement>(':scope > .list-row__tools [data-list-down]', r);
        if (up) up.disabled = i === 0;
        if (down) down.disabled = i === vis.length - 1;
      });
    };
    add?.addEventListener('click', () => {
      const row = rows().find((r) => r.hidden);
      if (!row) return;
      const last = visible().pop();
      if (last) last.after(row);
      row.hidden = false;
      $<HTMLElement>('input[type="text"], textarea', row)?.focus();
      sync();
      markDirty();
    });
    list.addEventListener('click', (e) => {
      const btn = (e.target as Element).closest<HTMLElement>('[data-list-remove], [data-list-up], [data-list-down]');
      const row = btn?.closest<HTMLElement>('[data-list-row]');
      if (!btn || !row || row.parentElement !== list) return;
      if (btn.matches('[data-list-remove]')) {
        $$<HTMLInputElement>('input:not([type="file"]), textarea', row).forEach((el) => { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); });
        $$('[data-image-picker]', row).forEach(resetPicker);
        row.hidden = true;
        list.append(row);
      } else {
        const vis = visible();
        const i = vis.indexOf(row);
        if (btn.matches('[data-list-up]') && i > 0) vis[i - 1].before(row);
        if (btn.matches('[data-list-down]') && i < vis.length - 1) vis[i + 1].after(row);
        btn.focus();
      }
      sync();
      markDirty();
    });
    sync();
  });
}

/** Numbers each list's items in the order they're shown, so the website shows them in that order. */
function renumberLists(form: HTMLFormElement) {
  // Innermost lists don't exist on these screens, so one level is enough.
  $$('[data-list-items]', form).forEach((list) => {
    const prefix = list.dataset.listItems!;
    const re = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.\\d+(?=\\.|$)`);
    $$(':scope > [data-list-row]', list).forEach((row, i) => {
      $$<HTMLInputElement>('[name]', row).forEach((el) => (el.name = el.name.replace(re, `${prefix}.${i}`)));
    });
  });
}

/** Turns fields named like "hero.title" or "faq.items.0.q" into nested objects and lists. Tickboxes become true/false. */
function nestedValues(form: HTMLFormElement) {
  const out: Record<string, unknown> = {};
  for (const el of $$<HTMLInputElement>('input[name], textarea[name], select[name]', form)) {
    if (el.type === 'file' || (el.type === 'radio' && !el.checked)) continue;
    const keys = el.name.split('.');
    let node = out as Record<string, unknown>;
    keys.forEach((k, i) => {
      if (i === keys.length - 1) node[k] = el.type === 'checkbox' ? el.checked : el.value;
      else node = (node[k] ??= /^\d+$/.test(keys[i + 1]) ? [] : {}) as Record<string, unknown>;
    });
  }
  return out;
}

/** Highlights boxes that still say "TO CONFIRM", until Tonya replaces it. */
function initTodo(form: HTMLFormElement) {
  const check = (el: HTMLInputElement | HTMLTextAreaElement) => {
    const wrap = el.closest<HTMLElement>('[data-field]');
    if (!wrap) return;
    const on = /TO CONFIRM/.test(el.value);
    wrap.classList.toggle('is-todo', on);
    const label = $(':scope > label, :scope > .label', wrap);
    let flag = $(':scope > label .todo-flag, :scope > .label .todo-flag', wrap);
    if (on && label && !flag) label.append(' ', (flag = h('span', { class: 'todo-flag' }, '⚠ Please check')));
    if (!on) flag?.remove();
  };
  $$<HTMLInputElement | HTMLTextAreaElement>('input[type="text"], textarea', form).forEach((el) => {
    check(el);
    el.addEventListener('input', () => check(el));
  });
}

/* ===================================================================== */
/* Editors: a class, or a page                                          */
/* ===================================================================== */
function showErrors(box: HTMLElement, errs: string[]) {
  box.replaceChildren(h('b', {}, 'Nearly there! Please fix this first:'), h('ul', {}, ...errs.map((e) => h('li', {}, e))));
  box.hidden = false;
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function initEditor(form: HTMLFormElement) {
  const kind = form.dataset.editor!;
  const nested = 'nested' in form.dataset;
  const originalSlug = form.dataset.originalSlug || undefined;
  const errorsBox = $('[data-errors]')!;
  const note = $('[data-save-note]', form);
  let dirty = false;
  const markDirty = () => {
    if (dirty) return;
    dirty = true;
    if (note) { note.textContent = 'You have changes that aren’t saved yet.'; note.classList.add('is-dirty'); }
  };
  form.addEventListener('input', markDirty);
  form.addEventListener('change', markDirty);
  window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

  $$('[data-image-picker]', form).forEach((p) => bindPicker(p));
  initLists(form, markDirty);
  if (nested) initTodo(form);

  let saving = false;
  const save = async () => {
    if (saving) return;
    saving = true;
    const submit = $<HTMLButtonElement>('button[type="submit"]', form)!;
    const label = submit.textContent;
    submit.disabled = true;
    submit.textContent = 'Saving…';
    errorsBox.hidden = true;
    if (nested) renumberLists(form);
    const item = nested ? nestedValues(form) : Object.fromEntries(new FormData(form));
    try {
      const { slug, redirect } = await api('POST', kind, { item, originalSlug });
      dirty = false;
      location.href = redirect ?? `${adminUrl(`classes/${slug}/`)}?saved=1`;
    } catch (err) {
      const errs = (err as { errors?: string[] }).errors;
      if (errs) showErrors(errorsBox, errs);
      submit.disabled = false;
      submit.textContent = label;
      saving = false;
    }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); save(); });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
  });

  $('[data-editor-delete]', form)?.addEventListener('click', async (e) => {
    const b = e.currentTarget as HTMLElement;
    if (!(await confirmDialog(`Delete “${b.dataset.title}”?`, deleteText(!!b.dataset.past)))) return;
    try {
      await api('DELETE', kind, { slugs: [originalSlug] });
      dirty = false;
      location.href = `${adminUrl('classes/')}?deleted=1`;
    } catch (err) {
      toast(errorText(err, 'Delete didn’t work.'), true);
    }
  });

  if ('sessionEditor' in form.dataset) initSessionPreview(form);
}

/* The class editor's live preview and date check */
const longDate = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', ...opts }).format(new Date(`${iso}T00:00:00Z`)) : '';
const niceTime = (t: string) => {
  if (!/^\d{2}:\d{2}$/.test(t)) return '';
  const [hh, mm] = t.split(':').map(Number);
  return `${((hh + 11) % 12) + 1}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${hh < 12 ? 'am' : 'pm'}`;
};

function initSessionPreview(form: HTMLFormElement) {
  const val = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | null)?.value.trim() ?? '';
  const checked = (n: string, v?: string) => $$<HTMLInputElement>(`[name="${n}"]`, form).some((el) => el.checked && (v === undefined || el.value === v));
  const p = (k: string) => $(`[data-p-${k}]`, form)!;
  const dateNote = $('[data-date-note]', form)!;
  const today = form.dataset.today ?? '';

  const update = () => {
    const date = val('date');
    const day = longDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const isTuesday = day.startsWith('Tuesday');
    dateNote.textContent = !day ? '' : date < today ? `${day}: that date has passed.` : isTuesday ? day : `${day}: not a Tuesday (fine for a special class).`;
    dateNote.classList.toggle('is-warn', !!day && (!isTuesday || date < today));

    const src = $<HTMLImageElement>('[data-image-picker] [data-picker-drop] img', form)?.src;
    const imgBox = p('img');
    const current = $<HTMLImageElement>('img', imgBox);
    if (src && current?.src !== src) imgBox.replaceChildren(h('img', { src, alt: '' }));
    else if (!src) imgBox.textContent = 'Add the painting';
    p('date').textContent = [longDate(date, { weekday: 'short', day: 'numeric', month: 'short' }), niceTime(val('startTime'))].filter(Boolean).join(' · ');
    p('title').textContent = val('title') || 'Name of the painting';
    p('blurb').textContent = val('blurb');
    p('where').textContent = val('venue');
    const price = val('priceFrom').replace(/[^\d.]/g, '');
    p('price').textContent = price ? `From $${price}` : '';
    const sold = checked('soldOut');
    p('book').textContent = sold ? 'Sold out' : 'Book';
    p('book').classList.toggle('is-sold', sold);
    p('badges').replaceChildren(
      ...(checked('kind', 'special') ? [h('span', { class: 'badge badge--special' }, 'Special')] : []),
      ...(checked('draft', 'true') ? [h('span', { class: 'badge badge--draft' }, 'Draft (hidden)')] : []),
    );
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
}

/* ===================================================================== */
/* Cheers gallery and Little Paints shop: a list of cards, saved together */
/* ===================================================================== */
type Item = Record<string, unknown> & { image?: string; draft?: boolean };
interface CollData { kind: 'gallery' | 'products'; items: Item[]; tags?: string[][]; statuses?: string[][]; uploads: string }

function initCollection(root: HTMLElement) {
  const data = JSON.parse($('[data-coll-json]')!.textContent || '{}') as CollData;
  const isGallery = data.kind === 'gallery';
  let items = data.items;
  const errorsBox = $('[data-errors]')!;
  const emptyNote = $('[data-coll-empty]');
  const note = $('[data-save-note]')!;
  const saveBtn = $<HTMLButtonElement>('[data-coll-save]')!;
  let dirty = false;
  const setDirty = (d: boolean) => {
    dirty = d;
    note.textContent = d ? 'You have changes that aren’t saved yet.' : 'All saved.';
    note.classList.toggle('is-dirty', d);
  };
  window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

  const field = (item: Item, key: string, label: string, attrs: Record<string, string> = {}, hint?: string) => {
    const id = `c-${key}-${Math.random().toString(36).slice(2, 8)}`;
    const input = h('input', { id, type: 'text', value: String(item[key] ?? ''), ...attrs }) as HTMLInputElement;
    input.addEventListener('input', () => { item[key] = input.value; setDirty(true); });
    const box = attrs.inputmode === 'decimal' ? h('div', { class: 'money' }, input) : input;
    return h('div', { class: 'field' }, h('label', { for: id }, label), box, hint ? h('span', { class: 'hint' }, hint) : null);
  };
  const select = (item: Item, key: string, label: string, options: string[][]) => {
    const id = `c-${key}-${Math.random().toString(36).slice(2, 8)}`;
    const el = h('select', { id }, ...options.map(([v, l]) => h('option', { value: v, selected: item[key] === v ? true : undefined }, l))) as HTMLSelectElement;
    el.value = String(item[key] ?? options[0][0]);
    el.addEventListener('change', () => { item[key] = el.value; setDirty(true); });
    return h('div', { class: 'field' }, h('label', { for: id }, label), el);
  };

  const move = (i: number, by: number) => {
    const j = i + by;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    setDirty(true);
    render();
    $<HTMLButtonElement>(`[data-card="${j}"] [data-move="${by}"]`, root)?.focus();
  };

  const card = (item: Item, i: number) => {
    const isVideo = item.type === 'video';
    const thumb = h('div', { class: 'coll-card__media', 'data-picker-drop': true, role: 'button', tabindex: '0', 'aria-label': isVideo ? 'Change the cover photo' : 'Change the photo' });
    if (item.image) thumb.append(h('img', { src: data.uploads + item.image, alt: '', loading: 'lazy' }));
    else thumb.append(h('div', { class: 'picker__empty', 'data-picker-empty': true }, icon('photo', 30), h('b', {}, 'Add a photo')));
    if (isVideo) thumb.append(h('div', { class: 'coll-card__play', 'aria-hidden': 'true' }, h('span', {}, icon('play', 22))));

    const hide = h('input', { type: 'checkbox', checked: !!item.draft }) as HTMLInputElement;
    hide.addEventListener('change', () => { item.draft = hide.checked || undefined; el.classList.toggle('is-hidden', hide.checked); setDirty(true); });
    const hideBox = h('label', { class: 'choice' }, hide, h('span', {}, h('b', {}, 'Hide from the website'), h('small', {}, 'Keep it here without showing it.')));
    const photoActions = h('div', { class: 'picker__actions' },
      h('button', { class: 'button button-small', type: 'button', 'data-picker-choose': true, 'data-keep-label': isVideo ? '1' : undefined }, isVideo ? 'Change cover photo' : item.image ? 'Change photo' : 'Upload a photo'),
      h('button', { class: 'button button-small', type: 'button', 'data-picker-library': true }, 'Choose from my photos'));

    const fields = isGallery
      ? [field(item, 'caption', 'Caption', { maxlength: '200', placeholder: 'e.g. Hens night at Cafe Rafaele' }), select(item, 'tag', 'From a', data.tags!)]
      : [field(item, 'title', 'Name', { maxlength: '100', placeholder: 'e.g. Coogee at Sunset' }), field(item, 'price', 'Price', { inputmode: 'decimal', placeholder: '120', maxlength: '10' }), select(item, 'status', 'Status', data.statuses!)];
    const more = isGallery
      ? [
          field(item, 'imageAlt', 'Describe the photo', { maxlength: '200', placeholder: 'e.g. Four friends holding up their flamingo paintings' }, 'For people who can’t see it.'),
          field(item, 'date', 'Date taken (optional)', { type: 'date' }),
          isVideo ? h('p', { class: 'video-src' }, `Video: ${String(item.video ?? '').endsWith('.mp4') ? 'uploaded from your phone' : item.video}`) : null,
        ]
      : [
          field(item, 'details', 'Size and materials', { maxlength: '200', placeholder: 'e.g. Acrylic on canvas · 30 × 40 cm' }),
          field(item, 'buyUrl', 'Buy link (optional)', { type: 'url', inputmode: 'url', placeholder: 'https://buy.stripe.com/…', autocapitalize: 'none' }, 'A Stripe Payment Link. Without one, the button sends you an enquiry.'),
          field(item, 'imageAlt', 'Describe the photo', { maxlength: '200', placeholder: 'e.g. A small painting of Coogee Beach at sunset' }, 'For people who can’t see it.'),
        ];
    const details = h('details', {}, h('summary', {}, isGallery ? 'More: description, date, hide' : 'More: size, buy link, hide'),
      h('div', { class: 'fields' }, ...more, hideBox, photoActions, h('p', { class: 'picker__note', 'data-picker-note': true, hidden: true })));
    if (!isGallery && !item.title) details.open = true;

    const tools = h('div', { class: 'coll-card__tools' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Move up', title: 'Move up', 'data-move': '-1', disabled: i === 0, onclick: () => move(i, -1) }, icon('up')),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Move down', title: 'Move down', 'data-move': '1', disabled: i === items.length - 1, onclick: () => move(i, 1) }, icon('down')),
      h('span', { class: 'spacer' }),
      h('button', {
        class: 'icon-btn icon-btn--danger', type: 'button', 'aria-label': 'Delete', title: 'Delete',
        onclick: async () => {
          const what = isGallery ? (isVideo ? 'this video' : 'this photo') : `“${item.title || 'this painting'}”`;
          if (!(await confirmDialog(`Delete ${what}?`, 'It will be removed from the website when you save.', 'Delete'))) return;
          items = items.filter((x) => x !== item);
          setDirty(true);
          render();
        },
      }, icon('trash')));

    const el = h('article', {
      class: `coll-card${item.draft ? ' is-hidden' : ''}`, 'data-card': String(i), 'data-image-picker': true,
      'data-ratio': 'free', 'data-kind': isGallery ? (isVideo ? 'poster' : 'photo') : 'product',
    },
      h('input', { type: 'hidden', 'data-picker-value': true, value: item.image ?? '' }),
      h('input', { type: 'file', accept: 'image/*', hidden: true, 'data-picker-file': true }),
      h('div', { class: 'coll-card__top' }, thumb, h('div', { class: 'coll-card__fields' }, ...fields)),
      details, tools);
    bindPicker(el, {
      hint: () => String(item.title || item.caption || ''),
      onChange: (name) => { item.image = name; setDirty(true); },
    });
    return el;
  };

  const render = () => {
    root.replaceChildren(...items.map(card));
    if (emptyNote) emptyNote.hidden = items.length > 0;
  };

  const saveAll = async (message = 'Saved! The website will update in about a minute.') => {
    saveBtn.disabled = true;
    const label = saveBtn.textContent;
    saveBtn.textContent = 'Saving…';
    errorsBox.hidden = true;
    try {
      const res = await api('PUT', isGallery ? 'gallery' : 'products', { items });
      items = res.items;
      render();
      setDirty(false);
      toast(message);
      return true;
    } catch (err) {
      showErrors(errorsBox, (err as { errors?: string[] }).errors ?? ['Saving didn’t work. Please try again.']);
      return false;
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = label;
    }
  };
  saveBtn.addEventListener('click', () => saveAll());
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveAll(); }
  });
  render();

  if (isGallery) initGalleryAdding({ add: (added) => { items = [...added, ...items]; render(); }, addVideo: async (v) => { items = [v, ...items]; render(); return saveAll('Video added! It’ll be on the website in about a minute.'); } });
  else {
    $('[data-add-product]')?.addEventListener('click', () => {
      items = [{ slug: '', title: '', image: '', imageAlt: '', status: 'available' }, ...items];
      render();
      setDirty(true);
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      $<HTMLInputElement>('[data-card="0"] input[type="text"]', root)?.focus({ preventScroll: true });
    });
  }
}

/* Adding to the Cheers gallery: several photos at once, or a video */
function initGalleryAdding(hooks: { add: (items: Item[]) => void; addVideo: (item: Item) => Promise<boolean> }) {
  const tagEl = $<HTMLSelectElement>('[data-add-tag]')!;
  const fileEl = $<HTMLInputElement>('[data-add-photos-file]')!;
  const progress = $('[data-progress]')!;
  const addBtn = $<HTMLButtonElement>('[data-add-photos]')!;
  const say = (text: string) => { progress.hidden = !text; progress.textContent = text; };
  const BATCH = 5; // photos per upload (keeps each request small for Cloudflare's free plan)

  addBtn.addEventListener('click', () => fileEl.click());
  fileEl.addEventListener('change', async () => {
    const files = [...(fileEl.files ?? [])].filter((f) => f.type.startsWith('image/'));
    fileEl.value = '';
    if (!files.length) return;
    addBtn.disabled = true;
    let added = 0;
    try {
      for (let start = 0; start < files.length; start += BATCH) {
        const batch = files.slice(start, start + BATCH);
        const ready: Processed[] = [];
        for (const [k, f] of batch.entries()) {
          say(`Getting photo ${start + k + 1} of ${files.length} ready…`);
          const p = await compressImage(f);
          if (p) ready.push(p);
        }
        if (!ready.length) continue;
        say(files.length > 1 ? `Uploading photos ${start + 1}–${start + batch.length} of ${files.length}…` : 'Uploading…');
        const res = await uploadPhotos(ready, 'photo', 'cheers', 'gallery', { tag: tagEl.value });
        hooks.add(res.added);
        added += res.added.length;
      }
      forgetLibrary();
      say('');
      if (added) toast(`${added === 1 ? 'Photo' : `${added} photos`} added! They’ll be on the website in about a minute. Add captions below if you like.`);
    } catch (err) {
      say('');
      toast(errorText(err, 'The upload didn’t work. Please try again.'), true);
      if (added) toast(`${added} photo${added > 1 ? 's were' : ' was'} added before the problem. Please try the rest again.`, true);
    } finally {
      addBtn.disabled = false;
    }
  });

  // ---- Video dialog ----
  const dialog = $<HTMLDialogElement>('[data-video-dialog]')!;
  const posterRoot = $('[data-video-poster] [data-image-picker]', dialog)!;
  const posterValue = $<HTMLInputElement>('[data-picker-value]', posterRoot)!;
  const status = $('[data-video-status]', dialog)!;
  const fileInput = $<HTMLInputElement>('[data-video-file]', dialog)!;
  const fileNote = $('[data-video-file-note]', dialog)!;
  const fileNoteText = fileNote.textContent;
  const urlInput = $<HTMLInputElement>('[data-video-url]', dialog)!;
  const caption = $<HTMLInputElement>('[data-video-caption]', dialog)!;
  const addVideoBtn = $<HTMLButtonElement>('[data-video-add]', dialog)!;
  let videoFile: File | null = null;
  let autoPoster: Processed | null = null;
  const source = () => $<HTMLInputElement>('[name="videoSource"]:checked', dialog)!.value;
  const sayV = (text: string) => { status.hidden = !text; status.textContent = text; };
  const syncSource = () => {
    $('[data-src-file]', dialog)!.hidden = source() !== 'file';
    $('[data-src-link]', dialog)!.hidden = source() !== 'link';
  };
  bindPicker(posterRoot, { hint: () => caption.value || 'video', onChange: () => { autoPoster = null; } });
  $$('[name="videoSource"]', dialog).forEach((r) => r.addEventListener('change', syncSource));

  $('[data-add-video]')!.addEventListener('click', () => {
    videoFile = null;
    autoPoster = null;
    fileInput.value = '';
    urlInput.value = '';
    caption.value = '';
    fileNote.textContent = fileNoteText;
    resetPicker(posterRoot);
    sayV('');
    syncSource();
    dialog.showModal();
  });
  $('[data-video-choose]', dialog)!.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    const isMp4 = f.type === 'video/mp4' || /\.mp4$/i.test(f.name);
    if (!isMp4) {
      videoFile = null;
      fileNote.textContent = 'Please choose an MP4 video. (Or post it on Instagram or YouTube and use the link option.)';
      return;
    }
    if (f.size > MAX_VIDEO_BYTES) {
      videoFile = null;
      fileNote.textContent = `That video is ${fmtBytes(f.size)}, and the limit is 25 MB. Trim it on your phone (Photos → Edit), or post it on Instagram or YouTube and use the link option.`;
      return;
    }
    videoFile = f;
    fileNote.textContent = `✓ ${f.name} (${fmtBytes(f.size)})`;
    if (!posterValue.value) {
      sayV('Taking a cover photo from the video…');
      autoPoster = await videoPoster(f);
      sayV(autoPoster ? '' : 'Couldn’t take a cover photo from this video. Please add one below.');
      if (autoPoster) setPicker(posterRoot, '', URL.createObjectURL(autoPoster.blob));
    }
  });

  addVideoBtn.addEventListener('click', async () => {
    const isFile = source() === 'file';
    const link = urlInput.value.trim();
    if (isFile && !videoFile) return sayV('Please choose a video first.');
    if (!isFile && !/^(https:\/\/)?(www\.|m\.)?(youtube\.com|youtu\.be|instagram\.com)\//i.test(link)) return sayV('Please paste a YouTube or Instagram link.');
    if (!posterValue.value && !autoPoster) return sayV('Please add a cover photo (a screenshot of the video works well).');
    addVideoBtn.disabled = true;
    try {
      let image = posterValue.value;
      if (!image && autoPoster) {
        sayV('Uploading the cover photo…');
        image = (await uploadPhotos([autoPoster], 'poster', caption.value || 'video')).files[0].name;
      }
      let video = link;
      if (isFile && videoFile) {
        sayV('Getting the video ready…');
        video = (await uploadVideo(videoFile, caption.value || 'video', (p) => sayV(`Uploading the video… ${Math.round(p * 100)}%`))).name;
      }
      sayV('Adding it to the gallery…');
      const ok = await hooks.addVideo({ id: '', type: 'video', image, video, caption: caption.value.trim(), tag: tagEl.value, imageAlt: caption.value.trim() });
      if (ok) dialog.close();
      sayV('');
    } catch (err) {
      sayV(errorText(err, 'Something went wrong. Please try again.'));
    } finally {
      addVideoBtn.disabled = false;
    }
  });
}

/* ===================================================================== */
/* Boot                                                                  */
/* ===================================================================== */
$$('[data-list]').forEach(initList);
const editorForm = $<HTMLFormElement>('form[data-editor]');
if (editorForm) initEditor(editorForm);
const coll = $('[data-coll]');
if (coll) initCollection(coll);
// Open the "add" box straight away when coming from a dashboard shortcut.
if (location.hash === '#add') $('#add')?.scrollIntoView({ block: 'start' });

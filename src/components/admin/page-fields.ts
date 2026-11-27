/** Describes the boxes on an admin "edit page" screen (drawn by PageEditor.astro, defined in src/data/admin-pages.ts). */
import type { PageName } from '../../lib/content';

/** Photo crop shape: width ÷ height, or 'free' to let Tonya choose (keeps the photo's own shape by default). */
export type Ratio = number | 'free';

export type Field =
  /** One line of text (`text`) or a bigger box (`textarea`). `path` is the dotted place in the page's content, e.g. "hero.title". */
  | { type: 'text' | 'textarea'; path: string; label: string; hint?: string; placeholder?: string; width?: 'half' }
  /** Several paragraphs in one box (an empty line starts a new paragraph). */
  | { type: 'paragraphs'; path: string; label: string; hint?: string }
  | { type: 'photo'; path: string; altPath: string; label: string; ratio?: Ratio; hint?: string }
  /** A list of short lines, each in its own box, with Add and Remove buttons. */
  | { type: 'lines'; path: string; label: string; itemLabel: string; hint?: string; placeholder?: string }
  /** A list of items with several boxes each, with Add and Remove buttons. */
  | { type: 'list'; path: string; label: string; itemLabel: string; hint?: string; fields: ListField[] }
  | { type: 'note'; text: string };

export interface ListField {
  key: string;
  label: string;
  placeholder?: string;
  /** text (default), a bigger box, one-per-line list in a box, or a photo (its description saved under altKey). */
  type?: 'text' | 'textarea' | 'lines' | 'photo';
  altKey?: string;
  ratio?: Ratio;
  width?: 'half';
}

export interface Section { title: string; intro?: string; fields: Field[] }

export interface PageDef {
  name: PageName;
  /** Shown in the menu and as the screen title. */
  title: string;
  /** One line on the Pages list. */
  summary: string;
  intro: string;
  /** The public page it changes. */
  viewPath: string;
  sections: Section[];
}

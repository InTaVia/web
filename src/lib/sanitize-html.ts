import type { IOptions } from 'sanitize-html';
import sanitize from 'sanitize-html';

const options: IOptions = {
  allowedTags: [
    ...sanitize.defaults.allowedTags,
    'audio',
    'del',
    'embed',
    'iframe',
    'img',
    'ins',
    'source',
    'video',
  ],
  allowedAttributes: {
    '*': ['class', 'dir', 'lang', 'style', 'title'],
    a: ['href', 'name', 'rel', 'target'],
    audio: ['controls', 'src'],
    embed: ['height', 'src', 'type', 'width'],
    /** Must not include `srcdoc`, which runs scripts with access to the page. */
    iframe: [
      'allow',
      'allowfullscreen',
      'frameborder',
      'height',
      'loading',
      'referrerpolicy',
      'scrolling',
      'src',
      'width',
    ],
    img: ['alt', 'height', 'loading', 'src', 'width'],
    source: ['src', 'type'],
    td: ['colspan', 'rowspan'],
    th: ['colspan', 'rowspan', 'scope'],
    video: ['controls', 'height', 'poster', 'src', 'width'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https', 'data'] },
  allowedSchemesAppliedToAttributes: ['href', 'poster', 'src'],
  /** Keep styles as is, instead of parsing them with `postcss` in the browser. */
  parseStyleAttributes: false,
};

/**
 * Removes scripts from html which was provided by users, or the backend. Embedded contents, like
 * 3d models or videos, are allowed when loaded from a url.
 */
export function sanitizeHtml(html: string): string {
  return sanitize(html, options);
}

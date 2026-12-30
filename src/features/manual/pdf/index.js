import { screenUrl } from '../api';

/** Every chapter has its own document with its own layout (docs/10 §11). The writer is loaded when the first PDF is made. */
const MAKERS = {
  'software-features': () => import('./features'), 'system-flow': () => import('./system'), 'modules-flows': () => import('./flows'),
  'system-features-details': () => import('./guide'), database: () => import('./database'),
};
export const hasPdf = (slug) => Object.hasOwn(MAKERS, slug);

export async function buildPdf(slug, data, options, report) {
  const { default: make } = await MAKERS[slug]();
  const doc = await make(data, { urlOf: screenUrl, ...options }, report);
  return { blob: doc.output('blob'), pages: doc.getNumberOfPages() };
}

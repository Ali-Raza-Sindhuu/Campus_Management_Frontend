import regular from './fonts/Geist-Regular.ttf?url';
import semibold from './fonts/Geist-SemiBold.ttf?url';

/** Geist as TrueType, two weights, Latin letters only: PDF files cannot use the woff2 files of the website. */
const read = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error('The fonts of the PDF could not be loaded.');
  const bytes = new Uint8Array(await response.arrayBuffer()); let text = '';
  for (let n = 0; n < bytes.length; n += 8192) text += String.fromCharCode(...bytes.subarray(n, n + 8192));
  return btoa(text);
};
let memory;
export const loadFonts = () => (memory ??= Promise.all([read(regular), read(semibold)]).catch((error) => { memory = undefined; throw error; }));

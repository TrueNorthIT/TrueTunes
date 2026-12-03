// Saving the Wrapped summary PNG. The renderer is sandboxed, so it never writes a file itself: it hands the browser (or
// Electron's Chromium) a blob and lets the platform's own download handling do the rest. In Electron an anchor download
// triggers the session's `will-download`, whose default is the native Save As dialog; nav-guard only watches navigation
// and window.open, and a `download` anchor is neither.

export const WRAPPED_YEAR = 2026;
export const WRAPPED_FILENAME = `truetunes-wrapped-${WRAPPED_YEAR}.png`;

export type SaveMethod = 'download' | 'share';

export interface SaveEnv {
  /** `navigator.canShare` for a file, already answered for this blob. */
  canShareFile: boolean;
  /** `HTMLAnchorElement.download` exists. */
  canDownload: boolean;
}

/** Download is the primary action everywhere it works; sharing is only offered as an extra where the OS can take a file. */
export function saveMethods(env: SaveEnv): SaveMethod[] {
  const methods: SaveMethod[] = [];
  if (env.canDownload) methods.push('download');
  if (env.canShareFile) methods.push('share');
  return methods;
}

export function makeWrappedFile(blob: Blob): File {
  return new File([blob], WRAPPED_FILENAME, { type: 'image/png' });
}

/** What this browser can do with a PNG file of the card. */
export function detectSaveEnv(file: File): SaveEnv {
  const canShareFile =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    safely(() => navigator.canShare({ files: [file] }));
  const canDownload = typeof document !== 'undefined' && 'download' in document.createElement('a');
  return { canShareFile, canDownload };
}

function safely(fn: () => boolean): boolean {
  try {
    return fn();
  } catch {
    return false;
  }
}

/** Anchor download of the blob. The object URL is released after the click has been handled. */
export function downloadBlob(blob: Blob, filename = WRAPPED_FILENAME): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** True when the user closed the share sheet: not a failure. */
export function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

/** Opens the system share sheet with the PNG. Resolves false if the person dismissed it. */
export async function shareFile(file: File): Promise<boolean> {
  try {
    await navigator.share({ files: [file], title: `TrueTunes Wrapped ${WRAPPED_YEAR}` });
    return true;
  } catch (err) {
    if (isAbort(err)) return false;
    throw err;
  }
}

// The export flow, with its collaborators injectable so the choices and the failure path test without a canvas.
import type { SummaryModel } from '../cardTypes';
import { renderSummaryPng } from './renderSummaryPng';
import {
  detectSaveEnv,
  downloadBlob,
  makeWrappedFile,
  saveMethods,
  shareFile,
  type SaveEnv,
  type SaveMethod,
} from './saveWrapped';

export type ExportResult = { ok: true; method: SaveMethod | 'cancelled' } | { ok: false; error: Error };

export interface ExportDeps {
  render: (model: SummaryModel) => Promise<Blob>;
  env: (file: File) => SaveEnv;
  download: (blob: Blob) => void;
  share: (file: File) => Promise<boolean>;
}

export const defaultDeps: ExportDeps = {
  render: renderSummaryPng,
  env: detectSaveEnv,
  download: (blob) => downloadBlob(blob),
  share: shareFile,
};

/** Whether this runtime can produce a PNG at all (a 2D canvas) and hand it to the person (download or share). */
export function canExportHere(): boolean {
  try {
    if (typeof document === 'undefined') return false;
    const canvas = document.createElement('canvas');
    if (typeof canvas.getContext !== 'function' || typeof canvas.toBlob !== 'function') return false;
    const probe = makeWrappedFile(new Blob([], { type: 'image/png' }));
    return saveMethods(detectSaveEnv(probe)).length > 0;
  } catch {
    return false;
  }
}

/** Whether the system share sheet can take the PNG here (a mobile PWA, mostly). */
export function canShareHere(): boolean {
  try {
    return detectSaveEnv(makeWrappedFile(new Blob([], { type: 'image/png' }))).canShareFile;
  } catch {
    return false;
  }
}

/** Never throws: a failure comes back as `{ ok: false }` so the caller can say so politely and carry on. */
export async function exportSummary(
  model: SummaryModel,
  action: SaveMethod,
  deps: ExportDeps = defaultDeps,
  prerendered?: Promise<Blob> | null
): Promise<ExportResult> {
  try {
    const blob = await (prerendered ?? deps.render(model));
    const file = makeWrappedFile(blob);
    const methods = saveMethods(deps.env(file));
    if (!methods.includes(action)) throw new Error(`This device cannot ${action} the image`);
    if (action === 'download') {
      deps.download(blob);
      return { ok: true, method: 'download' };
    }
    const shared = await deps.share(file);
    return { ok: true, method: shared ? 'share' : 'cancelled' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err : new Error('Export failed') };
  }
}

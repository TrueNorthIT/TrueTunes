import { useEffect, useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { PillButton } from '../../common/PillButton';
import type { SummaryModel } from '../cardTypes';
import { canExportHere, canShareHere, defaultDeps, exportSummary, type ExportDeps } from './exportSummary';
import styles from './DownloadButton.module.css';

export type ExportStatus = 'idle' | 'exporting' | 'error';

interface Props {
  model: SummaryModel;
  /** Seams for stories and tests; the app uses the real renderer and saver. */
  deps?: ExportDeps;
  /** Story/test override of the platform checks. */
  support?: { export: boolean; share: boolean };
  /** Story override: start in this state (the error message shows without a failed run). */
  initialStatus?: ExportStatus;
}

const ERROR_TEXT = 'Sorry, the picture could not be saved. Please try again.';

/**
 * Saves the Wrapped summary as truetunes-wrapped-2026.png. Hidden when the runtime cannot make or hand over a PNG;
 * a failure shows a polite message and leaves the rest of the app working. "Share" is added where the system share
 * sheet takes files (mobile PWA).
 */
export function DownloadButton({ model, deps = defaultDeps, support, initialStatus = 'idle' }: Props) {
  const [status, setStatus] = useState<ExportStatus>(initialStatus);
  const canExport = support ? support.export : canExportHere();
  const canShare = support ? support.share : canShareHere();

  // Draw ahead of the click so a share sheet is opened while the tap still counts as a user gesture.
  const prerender = useRef<{ model: SummaryModel; blob: Promise<Blob> } | null>(null);
  useEffect(() => {
    if (!canExport) return;
    const blob = deps.render(model);
    blob.catch(() => undefined);
    prerender.current = { model, blob };
    return () => {
      prerender.current = null;
    };
  }, [model, deps, canExport]);

  if (!canExport) return null;

  const run = async (action: 'download' | 'share') => {
    if (status === 'exporting') return;
    setStatus('exporting');
    const pre = prerender.current?.model === model ? prerender.current.blob : null;
    const result = await exportSummary(model, action, deps, pre);
    if (result.ok) {
      setStatus('idle');
    } else {
      prerender.current = null; // draw afresh next time
      setStatus('error');
    }
  };

  const busy = status === 'exporting';
  return (
    <div className={styles.wrap}>
      <div className={styles.actions}>
        <PillButton variant="primary" onClick={() => void run('download')} disabled={busy} aria-busy={busy}>
          <Download size={16} aria-hidden="true" />
          {busy ? 'Saving…' : 'Download image'}
        </PillButton>
        {canShare && (
          <PillButton variant="ghost" onClick={() => void run('share')} disabled={busy}>
            <Share2 size={16} aria-hidden="true" />
            Share
          </PillButton>
        )}
      </div>
      <p className={styles.error} role="alert" hidden={status !== 'error'}>
        {status === 'error' ? ERROR_TEXT : ''}
      </p>
    </div>
  );
}

export { DownloadButton as DownloadWrappedButton };

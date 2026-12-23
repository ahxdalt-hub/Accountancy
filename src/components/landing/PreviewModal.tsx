'use client';

import { useEffect, useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { CloseIcon, PlayIcon, SpinnerIcon, LockIcon } from '@/components/ui/Icons';

type PreviewState =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'ready'; src: string; hls: boolean };

/**
 * Free preview modal. Fetches only the short public preview clip from
 * /api/preview — never a full lesson. Video source stays server-configured.
 */
export function PreviewModal({
  open,
  onClose,
  onBuy,
}: {
  open: boolean;
  onClose: () => void;
  onBuy: () => void;
}) {
  const [state, setState] = useState<PreviewState>({ status: 'loading' });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setState({ status: 'loading' });
    fetch('/api/preview')
      .then((res) => res.json() as Promise<{ available: boolean; mp4?: string | null }>)
      .then((data) => {
        if (cancelled) return;
        if (data.available && data.mp4) {
          setState({ status: 'ready', src: data.mp4, hls: false });
        } else {
          setState({ status: 'empty' });
        }
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'empty' });
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  return (
    <Dialog open={open} onClose={onClose} titleId="preview-title" className="sm:max-w-2xl">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 id="preview-title" className="font-display text-[16px] font-semibold text-ink">
            Free preview
          </h2>
          <p className="text-[12.5px] text-muted">A short excerpt from an actual lesson</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="btn-quiet -mr-1 rounded p-1.5">
          <CloseIcon className="h-[18px] w-[18px]" />
        </button>
      </div>

      <div className="relative aspect-video w-full bg-ink">
        {state.status === 'ready' ? (
          <video
            key={state.src}
            src={state.src}
            controls
            playsInline
            preload="metadata"
            controlsList="nodownload"
            className="h-full w-full object-contain"
            aria-label="Free preview lesson excerpt"
          />
        ) : state.status === 'loading' ? (
          <div className="grid h-full place-items-center">
            <SpinnerIcon className="h-6 w-6 animate-spin text-white/70" />
          </div>
        ) : (
          <div className="grid h-full place-items-center px-6 text-center">
            <div>
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white/10">
                <PlayIcon className="h-5 w-5 translate-x-[1px] text-white/80" />
              </div>
              <p className="mt-3 text-[14px] font-medium text-white">Preview coming soon</p>
              <p className="mx-auto mt-1 max-w-[36ch] text-[12.5px] leading-relaxed text-white/60">
                The preview clip isn&apos;t published yet. The full course contains
                every chapter, lesson by lesson.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12.5px] leading-relaxed text-muted">
          The rest of the course is <span className="font-medium text-ink-soft">locked</span> until you enroll.
        </p>
        <button type="button" onClick={onBuy} className="btn-primary shrink-0 px-4 py-2 text-[13.5px]">
          <LockIcon className="h-3.5 w-3.5" />
          Unlock the full course
        </button>
      </div>
    </Dialog>
  );
}

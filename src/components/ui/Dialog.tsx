'use client';

import { useEffect, useRef, type ReactNode } from 'react';

type DialogProps = {
  open: boolean;
  onClose: () => void;
  titleId: string;
  children: ReactNode;
  className?: string;
};

/**
 * Native <dialog> modal: focus trap, Esc close and backdrop come from the browser.
 */
export function Dialog({ open, onClose, titleId, children, className = '' }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOnBackdrop = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onMouseDown={(event) => {
        pressedOnBackdrop.current = event.target === ref.current;
      }}
      onClick={(event) => {
        // Close only when the press started and ended on the backdrop itself.
        if (pressedOnBackdrop.current && event.target === ref.current) onClose();
      }}
      className={className}
    >
      {open ? children : null}
    </dialog>
  );
}

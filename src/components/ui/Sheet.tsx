'use client';

import { useEffect, useRef } from 'react';

/** Bottom sheet built on the native <dialog> element (focus trap + Escape for free). */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-3xl bg-white p-0 backdrop:bg-black/45 sm:mx-auto sm:mb-auto sm:max-w-md sm:rounded-3xl"
    >
      <div className="flex flex-col gap-4 p-5 pb-8">
        <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-stone-300 sm:hidden" />
        {children}
      </div>
    </dialog>
  );
}

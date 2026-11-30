'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cx } from './index';

/**
 * A list that scrolls on its own once it is long (`scroll`), so the controls around it stay put.
 * Shows a thin scrollbar and a "Scroll for more" strip that hides once the end is reached.
 * `resetKey` changing (e.g. a new search) jumps back to the top.
 */
export function ScrollBox({
  scroll,
  resetKey,
  moreLabel,
  className,
  maxHeightClass = 'max-h-[min(45dvh,22rem)]',
  children,
}: {
  scroll: boolean;
  resetKey?: unknown;
  moreLabel: string;
  className?: string;
  maxHeightClass?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(true);

  const check = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 8);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = 0;
    check();
  }, [resetKey, scroll, check]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [check]);

  return (
    <div className={cx('relative rounded-2xl border border-line bg-white', className)}>
      <div
        ref={ref}
        onScroll={check}
        className={cx(scroll && cx(maxHeightClass, 'overflow-y-auto overscroll-contain [scrollbar-width:thin]'), 'rounded-2xl')}
      >
        <div className="p-3">{children}</div>
      </div>
      {scroll && !atEnd && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 flex h-9 items-center justify-center gap-1 rounded-b-2xl border-t border-line bg-white/95 text-xs text-muted">
          <span>⌄</span> {moreLabel}
        </div>
      )}
    </div>
  );
}

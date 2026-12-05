import Link from 'next/link';
import { forwardRef } from 'react';

/** Small, consistent building blocks. Big touch targets (≥48px) for first-time smartphone users. */

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
const variants: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-slate-400',
  secondary: 'bg-white text-ink border border-slate-300 hover:bg-slate-50 disabled:text-slate-400',
  ghost: 'bg-transparent text-muted hover:bg-slate-100',
  danger: 'bg-red-700 text-white hover:bg-red-800',
  success: 'bg-green-700 text-white hover:bg-green-800',
};

export const Button = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; full?: boolean; size?: 'md' | 'lg' }>(
  function Button({ variant = 'primary', full, size = 'md', className, ...props }, ref) {
    return (
      <button
        ref={ref}
        className={cx(
          'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed',
          size === 'lg' ? 'h-14 px-5 text-[17px]' : 'h-12 px-4 text-[15px]',
          variants[variant],
          full && 'w-full',
          className,
        )}
        {...props}
      />
    );
  },
);

export function ButtonLink({ href, variant = 'primary', full, size = 'md', className, children }: { href: string; variant?: Variant; full?: boolean; size?: 'md' | 'lg'; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cx('inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition', size === 'lg' ? 'h-14 px-5 text-[17px]' : 'h-12 px-4 text-[15px]', variants[variant], full && 'w-full', className)}
    >
      {children}
    </Link>
  );
}

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('rounded-[14px] border border-line bg-white p-4', className)} {...props}>
      {children}
    </div>
  );
}

/** Small grey uppercase label above a group ("WORK", "REVIEWS", "THIS WEEK"). */
export function SectionTitle({ id, children, className }: { id?: string; children: React.ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cx('mb-2 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted', className)}>
      {children}
    </h2>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-[15px] font-semibold">
      <span>
        {label} {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

const inputBase = 'h-13 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base font-normal outline-none focus:border-brand-600';

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cx(inputBase, className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, ...props }, ref) {
  return <select ref={ref} className={cx(inputBase, 'appearance-auto', className)} {...props} />;
});

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx('w-full rounded-xl border border-slate-300 bg-white p-3 text-base outline-none focus:border-brand-600', props.className)} />;
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'brand' | 'success' | 'warning'; children: React.ReactNode }) {
  const tones = {
    neutral: 'bg-slate-100 text-slate-700',
    brand: 'bg-brand-100 text-brand-700',
    success: 'bg-green-100 text-green-800',
    warning: 'bg-amber-100 text-amber-900',
  };
  return <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone])}>{children}</span>;
}

export function Chip({ active, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cx('h-10 rounded-full border px-4 text-sm font-medium', active ? 'border-brand-600 bg-brand-50 font-semibold text-brand-700' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400')}
      {...props}
    >
      {children}
    </button>
  );
}

export function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'lg' }) {
  return (
    <span className={cx('font-bold text-ink', size === 'lg' ? 'text-2xl' : 'text-sm')} aria-label={`${value} out of 5`}>
      {value ? value.toFixed(1) : '—'} <span className="text-amber-500">★</span>
    </span>
  );
}

export function Alert({ tone = 'error', children }: { tone?: 'error' | 'info' | 'success'; children: React.ReactNode }) {
  const tones = { error: 'bg-red-50 text-red-800 border-red-200', info: 'bg-brand-50 text-brand-700 border-brand-200', success: 'bg-green-50 text-green-800 border-green-200' };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('rounded-xl border px-4 py-3 text-sm', tones[tone])}>
      {children}
    </div>
  );
}

export function EmptyState({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[14px] border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-muted">
      <p>{title}</p>
      {action}
    </div>
  );
}

export function Avatar({ name, src, size = 48 }: { name?: string | null; src?: string | null; size?: number }) {
  const initial = (name ?? '?').trim().charAt(0).toUpperCase();
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-2xl bg-slate-200 font-bold text-slate-600" style={{ width: size, height: size, fontSize: size / 2.6 }}>
      {initial}
    </span>
  );
}

export function Spinner() {
  return <span aria-hidden className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

export { cx };

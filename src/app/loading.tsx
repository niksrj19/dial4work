/** Instant skeleton while a page's server data loads (streams with React Suspense). */
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="mx-auto max-w-3xl animate-pulse px-4 py-6">
      <div className="mb-6 h-8 w-2/3 rounded-lg bg-stone-200" />
      <div className="mb-4 h-14 rounded-2xl bg-stone-200" />
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-28 rounded-2xl bg-stone-200" />)}
      </div>
    </div>
  );
}

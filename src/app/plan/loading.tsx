/** Shown the instant someone opens My plan, before the frame arrives. */
export default function Loading() {
  return (
    <div aria-busy="true" className="mx-auto max-w-3xl animate-pulse px-4 py-6">
      <div className="mb-6 h-8 w-1/2 rounded-lg bg-stone-200" />
      <div className="mb-4 h-28 rounded-2xl bg-stone-200" />
      <div className="mb-4 h-20 rounded-2xl bg-stone-200" />
      <div className="h-20 rounded-2xl bg-stone-200" />
    </div>
  );
}

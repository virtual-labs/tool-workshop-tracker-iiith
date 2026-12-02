/**
 * Shown the moment a page link is clicked, while the next page loads,
 * so a click never looks like nothing happened.
 */
export default function Loading() {
  return (
    <section className="section" aria-busy="true" aria-live="polite">
      <div className="section-head">
        <span className="section-title">Loading…</span>
      </div>
      <div className="section-body space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-4 animate-pulse rounded bg-vl-tertiary" style={{ width: `${90 - i * 20}%` }} />
        ))}
      </div>
    </section>
  );
}

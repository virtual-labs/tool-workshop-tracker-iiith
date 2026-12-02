export function ComingSoon({ title, what }: { title: string; what: string }) {
  return (
    <section className="section">
      <div className="section-head">
        <h1 className="section-title">{title}</h1>
      </div>
      <div className="section-body">
        <p className="muted">{what} This page arrives in a later Phase 2 pull request.</p>
      </div>
    </section>
  );
}

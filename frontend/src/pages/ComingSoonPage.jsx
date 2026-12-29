export function ComingSoonPage({ title, phase, description }) {
  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p className="page-subtitle">Planned for {phase}</p>
        </div>
      </div>
      <div className="card state-card">
        <h3>{title} is coming next</h3>
        <p>{description}</p>
      </div>
    </div>
  );
}

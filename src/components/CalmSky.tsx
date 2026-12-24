export function CalmSky() {
  return (
    <div className="calm-sky" aria-hidden="true">
      <span className="sky-wash" />
      <span className="sky-blob blob-avo" />
      <span className="sky-blob blob-ciano" />
      <span className="sky-blob blob-magenta" />
      <span className="sky-blob blob-oro" />
      {Array.from({ length: 18 }, (_, index) => (
        <span key={index} className={`sky-guac guac-${index + 1}`} />
      ))}
    </div>
  );
}

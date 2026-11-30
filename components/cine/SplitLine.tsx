/** A masked line whose words rise in sequence when an ancestor gets its reveal state. */
export default function SplitLine({
  text,
  index = 0,
  accent = false,
  className = "",
}: {
  text: string;
  index?: number;
  accent?: boolean;
  className?: string;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span className={`split-line${accent ? " split-line--accent" : ""} ${className}`} style={{ ["--line" as string]: index }}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`}>
          <span className="split-word">
            <span className="split-word__in" style={{ ["--w" as string]: i }}>
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

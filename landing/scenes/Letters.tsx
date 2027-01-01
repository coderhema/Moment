/** A line split into letters. Screen readers get the plain line. */
export function Letters({ text, className = "", enter }: { text: string; className?: string; enter?: number }) {
  let i = 0;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, w) => (
          <span key={w} className="inline-block whitespace-nowrap">
            {[...word].map((letter, k) => (
              <span
                key={k}
                data-letter
                className={`inline-block ${enter === undefined ? "" : "enter"}`}
                style={enter === undefined ? undefined : ({ "--wait": `${enter + i++ * 0.028}s` } as React.CSSProperties)}
              >
                {letter}
              </span>
            ))}
            {w < text.split(" ").length - 1 ? "\u00a0" : ""}
          </span>
        ))}
      </span>
    </span>
  );
}

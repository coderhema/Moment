import { MARK } from "../lib/mark";

export function Mark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="currentColor" aria-hidden="true">
      <path d={MARK} />
    </svg>
  );
}

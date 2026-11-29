/** Small line drawing for each part of the course. */
const PATHS: Record<string, React.ReactNode> = {
  // Atom: nucleus and three orbits
  A: (
    <>
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" />
    </>
  ),
  // Energy bands with a gap, an electron above and a hole below
  B: (
    <>
      <path d="M3 6h18M3 9h18M3 15h18M3 18h18" />
      <circle cx="9" cy="7.5" r="1.2" fill="currentColor" />
      <circle cx="15" cy="16.5" r="1.2" />
    </>
  ),
  // A stack of thin layers
  C: (
    <>
      <path d="m12 4 9 4-9 4-9-4z" />
      <path d="m3 12 9 4 9-4M3 16l9 4 9-4" />
    </>
  ),
  // Wafer with dies
  D: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 6v12M12 3v18M16 6v12M6 8h12M3 12h18M6 16h12" opacity=".55" />
    </>
  ),
  // Probe tip scanning a surface
  E: (
    <>
      <path d="M3 19c2-3 3 1 5-2s3 1 5-2 3 1 5-2 2 0 3-1" />
      <path d="M12 3v6l-2 3h4l-2-3" />
    </>
  ),
};

/** The part's icon on a tile tinted with the part colour (set data-part on an ancestor). */
export function PartIcon({ id, size = "md" }: { id: string; size?: "sm" | "md" }) {
  const tile = size === "sm" ? "size-8 rounded-lg" : "size-11 rounded-xl";
  const icon = size === "sm" ? "size-5" : "size-6";
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center bg-part/15 text-part ${tile}`}>
      <svg
        viewBox="0 0 24 24"
        className={icon}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {PATHS[id]}
      </svg>
    </span>
  );
}

import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/** Open Graph / Twitter metadata pointing at a generated og.png route. */
export const ogMetadata = (path: string, alt: string) => ({
  openGraph: { images: [{ url: path, ...OG_SIZE, alt }] },
  twitter: { card: "summary_large_image" as const, images: [path] },
});

/** A field of atoms in the diamond-lattice projection, as decoration. */
function Lattice() {
  const dots = [];
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 6; col++) {
      const x = 40 + col * 70 + (row % 2) * 35;
      const y = 40 + row * 70;
      dots.push(<circle key={`${row}-${col}`} cx={x} cy={y} r={row % 2 ? 9 : 12} fill={row % 2 ? "#5ad1ff" : "#8296ff"} />);
    }
  }
  return (
    <svg width="460" height="520" viewBox="0 0 460 520" style={{ position: "absolute", right: 40, top: 55, opacity: 0.55 }}>
      {dots}
    </svg>
  );
}

/** Social preview card (1200×630) in the site's dark scene style. */
export function ogImage({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #0b1020 0%, #121a35 100%)",
          color: "#e8ecf4",
          position: "relative",
        }}
      >
        <Lattice />
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, fontWeight: 700 }}>
          <div style={{ width: 22, height: 22, borderRadius: 6, background: "#8296ff" }} />
          SemiLab
        </div>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 640 }}>
          <div style={{ fontSize: 30, color: "#8296ff", fontWeight: 700, letterSpacing: 1 }}>{eyebrow}</div>
          <div style={{ fontSize: title.length > 28 ? 64 : 78, fontWeight: 700, lineHeight: 1.08, marginTop: 14 }}>
            {title}
          </div>
          <div style={{ fontSize: 32, color: "#9aa4b8", marginTop: 22, lineHeight: 1.35 }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#9aa4b8" }}>
          Belajar semikonduktor dan thin film dengan model 3D interaktif
        </div>
      </div>
    ),
    OG_SIZE,
  );
}

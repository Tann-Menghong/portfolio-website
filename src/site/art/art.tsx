import type { CSSProperties, ReactNode } from "react";
import type { ArtStyle } from "@/lib/theme/schema";
import { columnsForName, composeName, composeShapes, type ArtColor, type ArtPair, type Tile } from "./mosaic";
import { between, createRng, pick, type Rng } from "./random";

/** Pictures drawn from words. Same words, same picture; new theme, new colours. */

const fill = (role: ArtColor) => `var(--art-${role})`;

function TileView({ tile, index }: { tile: Tile; index: number }) {
  return (
    <span
      className={`tile g-${tile.ground} f-${tile.figure}`}
      data-letter={tile.letter || undefined}
      style={{ "--i": index } as CSSProperties}
    >
      {tile.path ? (
        <svg viewBox="0 0 100 100" className={tile.rotate ? `r${tile.rotate}` : undefined}>
          <path fillRule="evenodd" d={tile.path} />
        </svg>
      ) : (
        <span className="tile-text">{tile.text}</span>
      )}
    </span>
  );
}

export function NamePoster({
  name,
  pairs,
  wide = false,
  spareRows = 0,
  className = "",
}: {
  name: string;
  pairs: readonly ArtPair[];
  /** Spread the letters over fewer rows. */
  wide?: boolean;
  /** Rows of shapes below the name, for a place that may be taller. They take up no room, so it has to clip them. */
  spareRows?: number;
  className?: string;
}) {
  const cols = columnsForName(name, wide ? "band" : "poster");
  const { rows, tiles, spare } = composeName(name, { cols, minRows: wide ? 2 : 3, spareRows, pairs });
  const size = { "--cols": cols, "--rows": rows } as CSSProperties;
  return (
    <>
      <div className={`poster ${className}`} aria-hidden="true" style={size}>
        {tiles.map((tile, i) => (
          <TileView key={i} tile={tile} index={i} />
        ))}
      </div>
      {spare.length > 0 && (
        <div className={`poster spare ${className}`} aria-hidden="true" style={size}>
          {spare.map((tile, i) => (
            <TileView key={i} tile={tile} index={tiles.length + i} />
          ))}
        </div>
      )}
    </>
  );
}

/** The name across the full width of the page. Phones get the poster, whose letters are bigger. */
export function NameBand(poster: { name: string; pairs: readonly ArtPair[]; spareRows?: number }) {
  return (
    <>
      <NamePoster {...poster} wide className="band-wide" />
      <NamePoster {...poster} className="band-narrow" />
    </>
  );
}

const VIEW = { w: 400, h: 300 };

function Frame({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      className={`art ${className}`}
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      shapeRendering="geometricPrecision"
    >
      {children}
    </svg>
  );
}

function shuffled(rng: Rng): ArtColor[] {
  const roles: ArtColor[] = ["paper", "ink", "accent", "support", "highlight"];
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }
  return roles;
}

const round = (n: number) => Math.round(n * 10) / 10;

function Tiles({ seed, pairs }: { seed: string; pairs: readonly ArtPair[] }) {
  const cols = 4;
  const size = VIEW.w / cols;
  const tiles = composeShapes(seed, { cols, rows: 3, pairs });
  return (
    <Frame>
      {tiles.map((tile, i) => (
        <g key={i} transform={`translate(${(i % cols) * size} ${Math.floor(i / cols) * size})`}>
          {/* Both parts overlap the neighbours by a hair, which hides the seams browsers draw between them. */}
          <rect width={size + 0.5} height={size + 0.5} fill={fill(tile.ground)} />
          <path
            fillRule="evenodd"
            d={tile.path ?? ""}
            fill={fill(tile.figure)}
            transform={`translate(${size / 2} ${size / 2}) rotate(${tile.rotate}) scale(1.004) translate(${-size / 2} ${-size / 2})`}
          />
        </g>
      ))}
    </Frame>
  );
}

function Weave({ seed }: { seed: string }) {
  const rng = createRng(seed);
  const [ground, ...threads] = shuffled(rng);
  const bands = (total: number, count: number) => {
    const step = total / count;
    return Array.from({ length: count }, (_, i) => {
      const thickness = between(rng, step * 0.42, step * 0.86);
      return { at: round(i * step + (step - thickness) / 2), size: round(thickness), color: pick(rng, threads) };
    });
  };
  const warp = bands(VIEW.w, pick(rng, [6, 7, 8]));
  const weft = bands(VIEW.h, pick(rng, [5, 6]));
  return (
    <Frame>
      <rect width={VIEW.w} height={VIEW.h} fill={fill(ground)} />
      {warp.map((b, i) => (
        <rect key={`v${i}`} x={b.at} width={b.size} height={VIEW.h} fill={fill(b.color)} />
      ))}
      {weft.map((b, i) => (
        <rect key={`h${i}`} y={b.at} height={b.size} width={VIEW.w} fill={fill(b.color)} />
      ))}
      {warp.flatMap((v, i) =>
        weft.flatMap((h, j) =>
          (i + j) % 2 ? (
            <rect key={`${i}-${j}`} x={v.at} y={h.at - 1} width={v.size} height={h.size + 2} fill={fill(v.color)} />
          ) : (
            []
          ),
        ),
      )}
    </Frame>
  );
}

function Arcs({ seed }: { seed: string }) {
  const rng = createRng(seed);
  const cell = 200;
  const cells = [0, 1, 2, 3].map((i) => {
    const roles = shuffled(rng);
    return {
      x: (i % 2) * cell,
      y: Math.floor(i / 2) * cell - 50,
      cx: pick(rng, [0, cell]),
      cy: pick(rng, [0, cell]),
      rings: pick(rng, [4, 5]),
      roles,
    };
  });
  return (
    <Frame>
      {cells.map((c, i) => (
        <svg key={i} x={c.x} y={c.y} width={cell + 0.5} height={cell + 0.5} viewBox={`0 0 ${cell} ${cell}`}>
          <rect width={cell} height={cell} fill={fill(c.roles[0])} />
          {Array.from({ length: c.rings }, (_, r) => (
            <circle
              key={r}
              cx={c.cx}
              cy={c.cy}
              r={round((cell * (c.rings - r)) / c.rings)}
              fill={fill(r === c.rings - 1 ? c.roles[3] : c.roles[1 + (r % 2)])}
            />
          ))}
        </svg>
      ))}
    </Frame>
  );
}

function composeBars(seed: string) {
  const rng = createRng(seed);
  const [ground, disc, ...rest] = shuffled(rng);
  const count = pick(rng, [7, 8, 9]);
  const width = VIEW.w / count;
  const phase = between(rng, 0, Math.PI * 2);
  const bars: { x: number; height: number; color: ArtColor; round: boolean }[] = [];
  for (let i = 0; i < count; i++) {
    const wave = (Math.sin(phase + i * 0.9) + Math.sin(phase * 2 + i * 0.37)) / 4 + 0.5;
    const height = round(60 + wave * 170 + rng() * 30);
    const color = pick(rng, rest.filter((c) => c !== bars.at(-1)?.color));
    bars.push({ x: round(i * width), height, color, round: rng() > 0.45 });
  }
  const sun = { x: round(between(rng, 110, 290)), y: round(between(rng, 90, 140)), r: round(between(rng, 56, 86)) };
  return { ground, disc, width, bars, sun };
}

function Bars({ seed }: { seed: string }) {
  const { ground, disc, width, bars, sun } = composeBars(seed);
  return (
    <Frame>
      <rect width={VIEW.w} height={VIEW.h} fill={fill(ground)} />
      <circle cx={sun.x} cy={sun.y} r={sun.r} fill={fill(disc)} />
      {bars.map((b, i) => {
        const top = VIEW.h - b.height;
        const r = width / 2;
        return (
          <path
            key={i}
            fill={fill(b.color)}
            d={
              b.round
                ? `M${b.x} ${VIEW.h}V${round(top + r)}a${round(r)} ${round(r)} 0 0 1 ${round(width)} 0V${VIEW.h}Z`
                : `M${b.x} ${VIEW.h}V${round(top)}h${round(width + 0.4)}V${VIEW.h}Z`
            }
          />
        );
      })}
    </Frame>
  );
}

function Dots({ seed, pairs }: { seed: string; pairs: readonly ArtPair[] }) {
  const rng = createRng(seed);
  const [ground, figure] = pick(rng, pairs);
  const second = shuffled(rng).find((c) => c !== ground && c !== figure) ?? figure;
  const step = 25;
  const [px, py, qx, qy] = [between(rng, 0, 6), between(rng, 0, 6), between(rng, 0.12, 0.42), between(rng, 0.12, 0.42)];
  const dots = Array.from({ length: 16 * 12 }, (_, i) => {
    const x = i % 16;
    const y = Math.floor(i / 16);
    const field = (Math.sin(px + x * qx) + Math.cos(py + y * qy) + Math.sin((x + y) * qx * 0.7 + py)) / 6 + 0.5;
    return { x: x * step + step / 2, y: y * step + step / 2, r: round(1.5 + field * 11), hot: field > 0.74 };
  });
  return (
    <Frame>
      <rect width={VIEW.w} height={VIEW.h} fill={fill(ground)} />
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={fill(d.hot ? second : figure)} />
      ))}
    </Frame>
  );
}

function Waves({ seed }: { seed: string }) {
  const rng = createRng(seed);
  const roles = shuffled(rng);
  const count = pick(rng, [6, 7, 8]);
  const [phase, stretch] = [between(rng, 0, 6), between(rng, 0.9, 1.7)];
  const paths = Array.from({ length: count }, (_, i) => {
    const base = 28 + (i * (VIEW.h - 20)) / count;
    const height = between(rng, 9, 26);
    const points = Array.from({ length: 5 }, (_, p) => ({
      x: p * 100,
      y: round(base + Math.sin(phase + p * stretch + i * 0.55) * height),
    }));
    const curve = points
      .slice(1)
      .map((p, k) => `C${points[k].x + 50} ${points[k].y} ${p.x - 50} ${p.y} ${p.x} ${p.y}`)
      .join("");
    return { d: `M0 ${points[0].y}${curve}V${VIEW.h}H0Z`, color: roles[1 + (i % 4)] };
  });
  return (
    <Frame>
      <rect width={VIEW.w} height={VIEW.h} fill={fill(roles[0])} />
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill={fill(p.color)} />
      ))}
    </Frame>
  );
}

/** Artwork for anything that has no picture of its own yet. */
export function Pattern({ seed, style, pairs }: { seed: string; style: ArtStyle; pairs: readonly ArtPair[] }) {
  switch (style) {
    case "weave":
      return <Weave seed={seed} />;
    case "arcs":
      return <Arcs seed={seed} />;
    case "bars":
      return <Bars seed={seed} />;
    case "dots":
      return <Dots seed={seed} pairs={pairs} />;
    case "waves":
      return <Waves seed={seed} />;
    default:
      return <Tiles seed={seed} pairs={pairs} />;
  }
}

/** One small shape on its own, to set things apart. */
export function Shape({ seed, pairs }: { seed: string; pairs: readonly ArtPair[] }) {
  const [tile] = composeShapes(seed, { cols: 1, rows: 1, pairs });
  return (
    <span className="shape" aria-hidden="true">
      <TileView tile={tile} index={0} />
    </span>
  );
}

/** A thin row of shapes for dividers. */
export function PatternStrip({ seed, pairs, count = 24 }: { seed: string; pairs: readonly ArtPair[]; count?: number }) {
  return (
    <div className="strip" aria-hidden="true">
      {composeShapes(seed, { cols: count, rows: 1, pairs }).map((tile, i) => (
        <TileView key={i} tile={tile} index={i} />
      ))}
    </div>
  );
}

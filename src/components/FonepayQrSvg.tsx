interface FonepayQrSvgProps {
  payload: string;
  size?: number;
}

/**
 * Generates a deterministic high-contrast 25x25 QR-style matrix SVG
 * anchored with standard three-corner finder patterns for Fonepay checkout.
 */
export function FonepayQrSvg({ payload, size = 184 }: FonepayQrSvgProps) {
  const grid = 25;
  const cells: boolean[][] = Array.from({ length: grid }, () => Array(grid).fill(false));

  const drawFinder = (startR: number, startC: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        cells[startR + r][startC + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, grid - 7);
  drawFinder(grid - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= grid - 8;
      const inBottomLeft = r >= grid - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      if (r === 6 || c === 6) {
        cells[r][c] = (r + c) % 2 === 0;
        continue;
      }

      hash ^= (r * 31 + c * 17 + 13) & 0xff;
      hash = Math.imul(hash, 16777619);
      cells[r][c] = (hash >>> 0) % 10 < 5;
    }
  }

  return (
    <div className="inline-flex flex-col items-center p-3 bg-white border border-slate-200 rounded-xl">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${grid} ${grid}`}
        className="block"
        role="img"
        aria-label="Fonepay QR payment code"
      >
        <rect width={grid} height={grid} fill="#FFFFFF" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0F172A" /> : null
          )
        )}
      </svg>
      <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#D9232E]">
        <span>FONEPAY QR</span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span className="text-slate-600 font-normal">Scan with Banking App</span>
      </div>
    </div>
  );
}

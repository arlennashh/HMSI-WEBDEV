import React from "react";

interface LinearBarcodeVisualProps {
  code: string;
  label?: string;
}

// Deterministic Code-128 style crisp vector visual derived from the 6-digit rotating code
export function LinearBarcodeVisual({ code, label }: LinearBarcodeVisualProps) {
  const digits = code.replace(/\D/g, "").padStart(6, "0");
  const bars: { x: number; w: number }[] = [];
  let cursor = 6;

  // Start guard
  bars.push({ x: cursor, w: 2 });
  cursor += 4;
  bars.push({ x: cursor, w: 1 });
  cursor += 3;

  for (let i = 0; i < digits.length; i++) {
    const val = parseInt(digits[i], 10);
    const pattern = [
      (val % 3) + 1,
      ((val + 1) % 2) + 1,
      ((val + 2) % 3) + 1,
      (val % 2) + 1,
    ];
    for (let j = 0; j < pattern.length; j++) {
      const width = pattern[j] * 1.4;
      if (j % 2 === 0) {
        bars.push({ x: cursor, w: width });
      }
      cursor += width + 1.4;
    }
  }

  // End guard
  bars.push({ x: cursor, w: 1.5 });
  cursor += 3.5;
  bars.push({ x: cursor, w: 2 });
  const totalWidth = cursor + 8;

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${totalWidth} 38`}
        className="h-9 w-full max-w-[210px]"
        aria-label={`Barcode ${code}`}
      >
        {bars.map((b, idx) => (
          <rect
            key={idx}
            x={b.x}
            y={2}
            width={b.w}
            height={34}
            rx={0.5}
            fill="#2e1065"
          />
        ))}
      </svg>
      <span className="mt-1 font-mono text-xs font-bold tracking-[0.26em] text-violet-950">
        {digits.slice(0, 3)} {digits.slice(3, 6)}
      </span>
      {label && (
        <span className="font-mono text-[10px] text-slate-500">{label}</span>
      )}
    </div>
  );
}

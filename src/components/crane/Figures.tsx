/** Folded paper people for the party picker. Each sits in a 64 x 110 box, feet on y = 104. */

export type FigureKind = "adult" | "child" | "elder" | "wheelchair";

export function figureKind(option: string): FigureKind {
  const s = option.toLowerCase();
  if (/wheel/.test(s)) return "wheelchair";
  if (/child|kid|baby|teen|bambin/.test(s)) return "child";
  if (/grand|nonn|elder|senior/.test(s)) return "elder";
  return "adult";
}

function Body({ kind }: { kind: FigureKind }) {
  if (kind === "wheelchair")
    return (
      <>
        <polygon className="fig__a" points="22,6 32,18 22,30 12,18" />
        <polygon className="fig__a" points="13,34 31,34 37,70 15,70" />
        <polygon className="fig__b" points="31,34 37,70 27,70 24,48" />
        <polygon className="fig__b" points="15,70 37,70 56,76 53,92 44,90 43,80 17,80" />
        <polygon className="fig__wheel" points="26,62 39.4,67.6 45,81 39.4,94.4 26,100 12.6,94.4 7,81 12.6,67.6" />
        <polygon className="fig__hub" points="26,76 31,81 26,86 21,81" />
        <polygon className="fig__wheel" points="52,92 57,97 52,102 47,97" />
      </>
    );
  if (kind === "elder")
    return (
      <>
        <polygon className="fig__a" points="27,10 37,22 27,34 17,22" />
        <polygon className="fig__b" points="24,6 31,6 27,12" />
        <polygon className="fig__a" points="18,38 35,38 52,104 8,104" />
        <polygon className="fig__b" points="35,38 52,104 33,104 26,58" />
        <polygon className="fig__rev" points="14,40 39,40 27,62" />
        <path className="fig__cane" d="M49 66 q6 -7 9 0 L58 104" />
      </>
    );
  return (
    <>
      <polygon className="fig__a" points="32,2 43,15 32,28 21,15" />
      <polygon className="fig__a" points="24,32 40,32 56,104 8,104" />
      <polygon className="fig__b" points="40,32 56,104 36,104 30,52" />
    </>
  );
}

/** on = folded up in colour; off = a dashed outline waiting to be added. */
export function PaperFigure({ kind, on, tone = 1 }: { kind: FigureKind; on: boolean; tone?: number }) {
  return (
    <svg className="fig" data-kind={kind} data-on={on} data-tone={tone} viewBox="0 0 64 110" aria-hidden>
      <g className="fig__cut" transform="translate(3,3)">
        <Body kind={kind} />
      </g>
      <g className="fig__paper">
        <Body kind={kind} />
      </g>
    </svg>
  );
}

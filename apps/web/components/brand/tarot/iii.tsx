import { forwardRef, type SVGProps } from "react";
import { iso, PAPER } from "./iso";

const p = iso(95, 148);
const S = 50; // half edge
const H = 90;

/** A closed black box, shut with a chain and padlock. */
export const BlackBox = forwardRef<SVGSVGElement, SVGProps<SVGSVGElement>>(function BlackBox(props, ref) {
  return (
    <svg ref={ref} viewBox="0 0 190 230" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      {/* lid */}
      <path d={`M${p(-S, -S, H)}L${p(S, -S, H)}L${p(S, S, H)}L${p(-S, S, H)}Z`} />
      <path d={`M${p(-S + 9, -S + 9, H)}L${p(S - 9, -S + 9, H)}L${p(S - 9, S - 9, H)}L${p(-S + 9, S - 9, H)}Z`} />
      {/* walls */}
      <path d={`M${p(-S, S, H)}L${p(-S, S, 0)}L${p(S, S, 0)}L${p(S, -S, 0)}L${p(S, -S, H)}M${p(S, S, H)}L${p(S, S, 0)}`} />
      {/* engraved shading: dense on the left wall, denser on the right */}
      {Array.from({ length: 19 }, (_, i) => -S + 5 + i * 5).map((x) => (
        <path key={x} d={`M${p(x, S, 3)}L${p(x, S, H - 3)}`} />
      ))}
      {Array.from({ length: 24 }, (_, i) => -S + 4 + i * 4).map((y) => (
        <path key={y} d={`M${p(S, y, 3)}L${p(S, y, H - 3)}`} />
      ))}
      {/* chain across both walls */}
      {Array.from({ length: 10 }, (_, i) => {
        const left = i < 5;
        const t = -S + 10 + (left ? i : i - 5) * 20;
        const [x, y] = (left ? p(t, S, 46) : p(S, -t, 46)).split(" ").map(Number);
        return (
          <ellipse key={i} cx={x} cy={y} rx={i % 2 ? 11 : 9} ry={i % 2 ? 3 : 6.5} fill={PAPER} transform={`rotate(${left ? 30 : -30} ${x} ${y})`} />
        );
      })}
      {/* padlock on the front edge */}
      <g transform={`translate(95 ${148 + S - 46})`}>
        <path d="M-11 6v-7a11 11 0 0 1 22 0v7" strokeWidth="4" />
        <rect x="-18" y="6" width="36" height="31" rx="5" fill={PAPER} />
        <circle cy="18" r="4" />
        <path d="M0 22v8" />
      </g>
    </svg>
  );
});

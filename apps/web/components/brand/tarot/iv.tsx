import { forwardRef, type SVGProps } from "react";
import { PAPER } from "./iso";

const RX = 72;
const RY = 24;

/** A cage holding a bird whose body is the Tomato mark. */
export const CagedBird = forwardRef<SVGSVGElement, SVGProps<SVGSVGElement>>(function CagedBird(props, ref) {
  const bars = [15, 45, 75, 105, 135, 165].map((deg) => Math.cos((deg * Math.PI) / 180));
  return (
    <svg ref={ref} viewBox="0 0 190 230" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      <circle cx="95" cy="14" r="8" />
      <path d="M95 22v10" />
      {/* back bars, then the dome ring */}
      {[-0.7, -0.25, 0.25, 0.7].map((k) => (
        <path key={k} d={`M95 32Q${95 + RX * k} 44 ${95 + RX * k} 92V${190 - RY * Math.sqrt(1 - k * k)}`} />
      ))}
      <path d={`M${95 - RX} 92a${RX} ${RY} 0 0 0 ${RX * 2} 0`} />
      {/* perch */}
      <path d="M26 150h138M26 154h138" />
      {/* the bird */}
      <g>
        <path d="M70 108h58l-19 34H51z" fill={PAPER} />
        <path d="M76 114h40M72 120h40M69 126h40M66 132h40" />
        <circle cx="122" cy="96" r="17" fill={PAPER} />
        <circle cx="127" cy="92" r="2.5" />
        <path d="M138 93l17 5-17 7" fill={PAPER} />
        <path d="M58 130l-30 22 35-9" fill={PAPER} />
        <path d="M82 142v8M100 142v8M77 150h10M95 150h10" />
      </g>
      {/* front bars */}
      {bars.map((k) => (
        <path key={k} d={`M95 32Q${95 + RX * k} 44 ${95 + RX * k} 92V${190 + RY * Math.sqrt(1 - k * k)}`} />
      ))}
      {/* base */}
      <path d={`M${95 - RX} 190a${RX} ${RY} 0 0 0 ${RX * 2} 0M${95 - RX} 190v14a${RX} ${RY} 0 0 0 ${RX * 2} 0v-14`} />
      <path d={`M${95 - RX} 190a${RX} ${RY} 0 0 1 12-13M${95 + RX} 190a${RX} ${RY} 0 0 0-12-13`} />
      {Array.from({ length: 17 }, (_, i) => 31 + i * 8).map((x) => {
        const y = 190 + RY * Math.sqrt(1 - ((x - 95) / RX) ** 2);
        return <path key={x} d={`M${x} ${y + 3}v8`} />;
      })}
    </svg>
  );
});

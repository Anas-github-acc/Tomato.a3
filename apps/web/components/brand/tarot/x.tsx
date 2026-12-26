import { forwardRef, useId, type SVGProps } from "react";
import { PAPER } from "./iso";

const BODY = "M95 52C58 34 18 56 18 100c0 46 34 70 66 64 6 4 16 4 22 0 34 6 66-20 66-64 0-44-40-66-77-48z";

/** A tomato taking a call. */
export const TomatoCall = forwardRef<SVGSVGElement, SVGProps<SVGSVGElement>>(function TomatoCall(props, ref) {
  const clip = useId();
  return (
    <svg ref={ref} viewBox="0 0 190 180" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      <path d={BODY} />
      <clipPath id={clip}>
        <path d={BODY} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${166 - i * 9} ${70 + i * 3}Q${178 - i * 11} ${152 - i * 8} ${96 - i * 6} ${164 - i * 7}`} strokeDasharray={`${70 - i * 6} 7 16 7`} />
        ))}
      </g>
      <path d="M95 54l-30-8 22-6-10-20 18 14 6-24 4 24 20-14-10 21 24 4-30 9z" fill={PAPER} />
      {/* handset */}
      <path
        d="M36 94c-6-10 2-24 15-22l12 6c5 4 4 10 0 14l-5 6c10 18 24 28 44 30l5-7c3-5 9-7 14-4l12 8c9 8 2 24-10 24-42 2-78-22-87-55z"
        fill={PAPER}
      />
      <path d="M43 93c10 28 34 47 68 50M50 77l-7 12M127 131l-4 13" />
      {/* coiled cord */}
      <path d="M135 136c14-2 8 14 18 12s-2-14 8-12 4 18 14 14-4-16 6-20" />
      <path d="M22 52l-12-8M16 68H4M36 38l-6-13" />
    </svg>
  );
});

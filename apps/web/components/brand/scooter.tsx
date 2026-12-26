import { forwardRef, type SVGProps } from "react";

/** Delivery scooter and rider, side view, facing right. */
export const Scooter = forwardRef<SVGSVGElement, SVGProps<SVGSVGElement>>(
  function Scooter(props, ref) {
    return (
      <svg
        ref={ref}
        viewBox="0 0 120 80"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        {/* wheels */}
        <circle cx="26" cy="63" r="11" />
        <circle cx="96" cy="63" r="11" />
        <circle cx="26" cy="63" r="3" />
        <circle cx="96" cy="63" r="3" />
        {/* delivery box and rack */}
        <rect x="6" y="13" width="30" height="28" rx="4" />
        <g strokeOpacity={0.45}>
          <path d="M6 20H36" />
        </g>
        <circle cx="21" cy="30.5" r="6.5" />
        <path d="M18 28.5h6M21 28.5v5.5" />
        <path d="M10 44.5h26M16 44.5l2 3M31 41v3.5" />
        {/* body, floorboard, front shield */}
        <path d="M40 63A14 14 0 0 0 12.3 60C12.5 51 19 46.5 29 46H52" />
        <path d="M40 63h23" />
        <path d="M57 46.5C60 50 61.5 57 62.5 61Q63.5 66 70 66h10c4 0 5-4 6-8l5-20-4-2-5 21q-1 5-4 5h-8" />
        <g strokeOpacity={0.45}>
          <path d="M17 54q5-4 13-4h20" />
        </g>
        {/* fender, fork, handlebar, headlight */}
        <path d="M85.5 53.2A14 14 0 0 1 109.6 59.4" />
        <path d="M89.6 43.5l2.8 6M93.8 54.5 96 63" />
        <path d="M89 36.5 86.5 29.5M82 29.5h9" />
        <path d="M90.5 33c4.500 0 5.500 6 .2 7" />
        {/* rider */}
        <path d="M43 45C41 36 45 25 53 21c6-3 11 1 10 6l-6 13" />
        <path d="M58 28l10 8 16-6" />
        <path d="M43 45q1 1.500 4 1.500h19L70 62h11q1-4-3-4h-2L74.500 45q-.500-4-5-4H57" />
        <path d="M55 15C55 8 59 4 64.500 4S73 8.500 72.500 14H66q-2 0-2 2v4h-5q-4 0-4-5Z" />
        <g strokeOpacity={0.45}>
          <path d="M65.500 8.500q4.500.5 6.700 4" />
        </g>
      </svg>
    );
  },
);

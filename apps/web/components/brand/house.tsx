import { forwardRef, type SVGProps } from "react";

/** Delivery destination: a house under a map pin. */
export const House = forwardRef<SVGSVGElement, SVGProps<SVGSVGElement>>(
  function House(props, ref) {
    return (
      <svg
        ref={ref}
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        {/* destination pin */}
        <path d="M50 3c-6 0-10 4.500-10 10 0 7 10 14 10 14s10-7 10-14c0-5.500-4-10-10-10Z" />
        <circle cx="50" cy="13" r="3.5" />
        {/* roof and chimney */}
        <path d="M10 60 50 32l40 28" />
        <path d="M67 43.900V36h9v14.200" />
        <g strokeOpacity={0.45}>
          <path d="M20 60 50 39l30 21" />
        </g>
        {/* walls, door, windows, ground */}
        <path d="M20 53v37M80 53v37" />
        <path d="M41 90V70q0-3 3-3h12q3 0 3 3v20" />
        <path d="M8 90h84" />
        <circle cx="55" cy="79" r="1" />
        <rect x="26" y="66" width="10" height="11" rx="2" />
        <rect x="64" y="66" width="10" height="11" rx="2" />
        <g strokeOpacity={0.45}>
          <path d="M31 66v11M69 66v11" />
        </g>
      </svg>
    );
  },
);

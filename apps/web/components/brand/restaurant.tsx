import { forwardRef, type SVGProps } from "react";

/** Restaurant storefront: OPEN sign, awning, door, window. */
export const Restaurant = forwardRef<SVGSVGElement, SVGProps<SVGSVGElement>>(
  function Restaurant(props, ref) {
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
        {/* sign board reading OPEN */}
        <rect x="18" y="8" width="64" height="18" rx="3" />
        <rect x="30" y="13" width="7" height="8" rx="3" />
        <path d="M41 21v-8h4a2.500 2.500 0 0 1 0 5h-4" />
        <path d="M58 13h-6v8h6M52 17h5" />
        <path d="M63 21v-8l7 8v-8" />
        <path d="M26 26v4M74 26v4" />
        {/* awning */}
        <path d="M14 30h72l6 12q-7 8-14 0-7 8-14 0-7 8-14 0-7 8-14 0-7 8-14 0-7 8-14 0Z" />
        <g strokeOpacity={0.45}>
          <path d="M28 30l-6 12M42 30l-6 12M50 30v12M58 30l6 12M72 30l6 12" />
        </g>
        {/* walls, door, window, pavement */}
        <path d="M14 46v42M86 46v42" />
        <path d="M22 88V60q0-3 3-3h14q3 0 3 3v28" />
        <path d="M6 88h88" />
        <circle cx="37" cy="73" r="1" />
        <rect x="50" y="57" width="28" height="19" rx="3" />
        <g strokeOpacity={0.45}>
          <path d="M64 57v19M50 66.500h28" />
        </g>
        <path d="M48 80h32" />
      </svg>
    );
  },
);

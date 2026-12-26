import { forwardRef, useId, type SVGProps } from "react";

const PAPER = "#fffef8";
const BODY =
  "M250 190C170 140 40 190 34 320c-6 130 90 200 178 188 24 14 56 14 80 0 92 14 186-58 180-188-6-132-134-180-222-130z";
const STEM = "M262 198c-6-40-2-74 22-104l18 10c-18 26-22 54-16 92z";
const LEAF = "M270 192C232 150 176 140 112 164c36 8 44 22 62 36 30 20 68 16 96-8z";
const LEAF_TWO = "M274 190c36-48 96-58 160-30-38 4-48 22-68 36-30 20-68 18-92-6z";

const polar = (r: number, deg: number) =>
  `${(430 + r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(300 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;

/** Engraved tomato in front of a radiant sun. */
export const TomatoEngraving = forwardRef<SVGSVGElement, SVGProps<SVGSVGElement>>(function TomatoEngraving(props, ref) {
  const clip = useId();
  return (
    <svg ref={ref} viewBox="0 0 820 576" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      {/* sun */}
      {[196, 206, 224, 232].map((r) => (
        <circle key={r} cx="430" cy="300" r={r} />
      ))}
      {Array.from({ length: 96 }, (_, i) => (
        <path key={i} d={`M${polar(242, i * 3.75)}L${polar(i % 4 === 0 ? 366 : i % 2 === 0 ? 312 : 270, i * 3.75)}`} />
      ))}

      {/* fruit */}
      <path d={BODY} fill={PAPER} />
      <clipPath id={clip}>
        <path d={BODY} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {/* contour shading: the outline repeated up and to the left, thinning out into the light */}
        {[9, 18, 28, 39, 51, 64, 79, 96].map((d, i) => (
          <path key={d} d={BODY} transform={`translate(${-d} ${-d * 0.8})`} strokeDasharray={i < 3 ? undefined : `${34 - i * 3} ${3 + i * 2}`} />
        ))}
        {/* short strokes across the darkest edge */}
        {Array.from({ length: 24 }, (_, i) => {
          const a = ((-5 + i * 5) * Math.PI) / 180;
          const x = 250 + Math.cos(a) * 218;
          const y = 336 + Math.sin(a) * 180;
          return <path key={i} d={`M${x.toFixed(1)} ${y.toFixed(1)}l-30 -16`} />;
        })}
        {/* lobes */}
        <path d="M250 196C190 230 158 300 164 380M262 196C320 222 356 280 362 340" />
        <path d="M236 204C180 240 140 300 138 350M278 204C330 232 374 290 384 330" strokeDasharray="30 9 12 9" />
        {/* highlight */}
        <path d="M92 286c6-40 34-66 74-72-30 18-48 44-52 78-4 8-20 6-22-6z" fill={PAPER} />
        <path d="M84 326q-2 16 2 28" />
      </g>
      <path d={BODY} />

      {/* stem and leaves with veins */}
      <path d={LEAF} fill={PAPER} />
      <path d="M268 190C226 172 178 164 130 166M232 178l-22-20M232 178l-30 6M194 169l-18-16M194 169l-24 12M162 166l-18-8" />
      <path d={LEAF_TWO} fill={PAPER} />
      <path d="M276 190c46-24 96-34 142-30M314 176l16-24M314 176l30 8M354 166l18-18M354 166l26 10M390 161l16-12" />
      <path d={STEM} fill={PAPER} />
      <path d="M272 190c-4-32 2-62 22-90M280 188c-4-28 0-52 14-74" />
      <ellipse cx="293" cy="99" rx="11" ry="6" transform="rotate(28 293 99)" fill={PAPER} />

      {/* ground */}
      <path d="M24 524h470v60H24z" fill={PAPER} stroke="none" />
      {Array.from({ length: 5 }, (_, i) => (
        <path key={i} d={`M${40 + i * 34} ${528 + i * 10}h${440 - i * 62}`} strokeDasharray="120 10 40 8 16 8" />
      ))}
    </svg>
  );
});

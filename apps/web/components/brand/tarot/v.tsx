import { forwardRef, type SVGProps } from "react";
import { Scooter } from "@/components/brand/scooter";

const SUN = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);

/** A lone rider at the top of a steep hill. */
export const LoneRider = forwardRef<SVGSVGElement, SVGProps<SVGSVGElement>>(function LoneRider(props, ref) {
  return (
    <svg ref={ref} viewBox="0 0 190 230" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      <circle cx="44" cy="44" r="17" />
      {SUN.map((a) => (
        <path key={a} d={`M${(44 + Math.cos(a) * 23).toFixed(1)} ${(44 + Math.sin(a) * 23).toFixed(1)}L${(44 + Math.cos(a) * 31).toFixed(1)} ${(44 + Math.sin(a) * 31).toFixed(1)}`} />
      ))}
      {/* hill */}
      <path d="M6 218C58 212 84 176 104 126c6-14 12-20 24-20h22c14 4 20 30 26 56 4 20 8 42 10 56z" />
      {/* contour engraving */}
      <path d="M22 218C66 206 92 172 110 130M40 218C76 202 100 170 117 136M60 218c28-18 47-46 63-78M82 218c20-16 36-38 48-62M106 218c14-14 26-30 35-48M132 218c8-9 16-20 22-32M156 218l12-18" />
      <path d="M150 112c10 16 14 40 18 62M142 122c8 16 12 34 14 52M133 130c5 10 8 22 9 34" strokeDasharray="14 5" />
      <path d="M4 218h182M14 224h60M112 224h62" />
      <Scooter x="80" y="47" width="90" height="60" />
      <path d="M58 72h18M50 84h28M64 96h16" />
    </svg>
  );
});

import { Cell, Grid } from "@/components/layout/grid";

const STACK = [
  { name: "Go", url: "https://img.icons8.com/?id=44442&format=png&size=96" },
  { name: "PostgreSQL", url: "https://img.icons8.com/?id=38561&format=png&size=96" },
  { name: "Redis", url: "https://img.icons8.com/?id=pHS3eRpynIRQ&format=png&size=96" },
  { name: "Next.js", url: "https://img.icons8.com/?id=yUdJlcKanVbh&format=png&size=96" },
  { name: "Terraform", url: "https://img.icons8.com/?id=kEkT1u7zTDk5&format=png&size=96" },
  { name: "H3", url: "https://img.icons8.com/?id=123906&format=png&size=96&color=111111" },
  { name: "AWS", url: "https://img.icons8.com/?id=33039&format=png&size=96" },
];

// One loop half must be wider than the 1320px frame, so it holds the stack twice.
const HALF = [...STACK, ...STACK];

const FADE = "linear-gradient(to right, transparent 0%, black 25%, black 75%, transparent 100%)";

export function LogoStrip() {
  return (
    <Grid cols={1}>
      <Cell className="px-0 py-14">
        <h3 className="text-mono-eyebrow mb-8 text-center text-gray-700">Built on</h3>
        <div
          className="relative w-full overflow-hidden"
          style={{ maskImage: FADE, WebkitMaskImage: FADE }}
        >
          {/* Spacing is per-item padding, not gap, so -50% lands exactly on the second copy. */}
          <ul className="flex w-max animate-marquee items-center hover:[animation-play-state:paused]">
            {[...HALF, ...HALF].map(({ name, url }, i) => (
              <li
                key={`${name}-${i}`}
                aria-hidden={i >= STACK.length || undefined}
                className="shrink-0 px-8 py-1 md:px-12 lg:px-14"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={name}
                  title={name}
                  width={44}
                  height={44}
                  className="h-11 w-11 shrink-0 object-contain opacity-70 grayscale transition duration-200 ease-out hover:scale-110 hover:opacity-100 hover:grayscale-0"
                  loading="lazy"
                  decoding="async"
                />
              </li>
            ))}
          </ul>
        </div>
      </Cell>
    </Grid>
  );
}

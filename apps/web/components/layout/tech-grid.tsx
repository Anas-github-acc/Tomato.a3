const STACK = ["TS", "Go", "PG", "Redis", "H3", "SSE", "Next", "React", "AWS", "SQL"];

/** Grayscale 5x2 stack marks. */
export function TechGrid() {
  return (
    <ul className="grid w-fit grid-cols-5 gap-x-6 gap-y-6">
      {STACK.map((name, i) => (
        <li
          key={name}
          className={`flex h-8 w-[52px] items-center justify-center font-bold tracking-tight ${
            i % 3 === 0 ? "rounded-[4px] bg-dark-grey text-[13px] text-cream" : i % 3 === 1 ? "text-[19px] italic text-dark-grey" : "rounded-full border-2 border-dark-grey text-[11px] text-dark-grey"
          }`}
        >
          {name}
        </li>
      ))}
    </ul>
  );
}

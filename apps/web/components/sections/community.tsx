import { Cell, Grid } from "@/components/layout/grid";
import { Discord } from "@/components/brand/social";

export function Community() {
  return (
    <Grid id="community">
      <Cell col={2} className="flex flex-col items-center gap-8 px-8 py-32 text-center">
        <h2 className="text-h2">
          Join our
          <br />
          open source
          <br />
          community
        </h2>
        <p className="text-lead !text-ink">
          With over <b>2.3k stars on GitHub</b>, Tomato is a growing open source dispatch platform.
        </p>
        <a href="#community" className="btn btn-primary">
          <Discord className="size-4" />
          Join Discord
        </a>
      </Cell>
    </Grid>
  );
}

import { Cell, Grid } from "@/components/layout/grid";
import { GitHub } from "@/components/brand/social";
import { getRepoStats, REPO_URL } from "@/lib/github";

export async function Community() {
  const repo = await getRepoStats();

  return (
    <Grid id="community">
      <Cell col={2} className="flex flex-col items-center gap-8 px-8 py-32 text-center">
        <h2 className="text-h2">
          See the code,
          <br />
          run it yourself.
        </h2>
        <p className="text-lead !text-ink">
          The engine, the web app and the infrastructure are all in one public repo.
          {repo && (
            <>
              {" "}
              <b>{repo.stars} {repo.stars === 1 ? "star" : "stars"}</b> on GitHub{repo.stars === 0 ? " so far. Be the first." : "."}
            </>
          )}
        </p>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className="btn btn-primary">
          <GitHub className="size-4" />
          Star on GitHub
        </a>
      </Cell>
    </Grid>
  );
}

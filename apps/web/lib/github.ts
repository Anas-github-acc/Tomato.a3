import { cacheLife } from "next/cache";

export const REPO_URL = "https://github.com/Anas-github-acc/Tomato.a3";
export const fileUrl = (path: string) => `${REPO_URL}/blob/main/${path}`;
export const REPORT_URL = fileUrl("docs/TEST_REPORT.md");

export async function getRepoStats() {
  "use cache";
  cacheLife({ revalidate: 300 });
  try {
    const res = await fetch("https://api.github.com/repos/Anas-github-acc/Tomato.a3", {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) return null;
    const repo = (await res.json()) as { stargazers_count: number; open_issues_count: number; pushed_at: string; html_url: string };
    return { stars: repo.stargazers_count, issues: repo.open_issues_count, pushedAt: repo.pushed_at, url: repo.html_url };
  } catch {
    return null;
  }
}

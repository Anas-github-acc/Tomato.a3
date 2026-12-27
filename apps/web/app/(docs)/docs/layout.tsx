import { BookOpen, Terminal } from "lucide-react";
import { DocsLayout } from "fumadocs-ui/layouts/spacious";
import { baseOptions } from "@/lib/layout.shared";
import { source } from "@/lib/source";

export default function Layout({ children }: LayoutProps<"/docs">) {
  return (
    <DocsLayout
      tree={source.getPageTree()}
      {...baseOptions()}
      sidebar={{
        defaultOpenLevel: 1,
      }}
      tabs={[
        {
          title: "Documentation",
          description: "Overview & system architecture",
          url: "/docs",
          icon: <BookOpen className="size-4" />,
          urls: new Set(["/docs", "/docs/architecture"]),
        },
        {
          title: "API Reference",
          description: "REST endpoints & SSE streams",
          url: "/docs/api/overview",
          icon: <Terminal className="size-4" />,
          urls: new Set([
            "/docs/api/overview",
            "/docs/api/orders",
            "/docs/api/riders",
            "/docs/api/assistant",
          ]),
        },
      ]}
    >
      {children}
    </DocsLayout>
  );
}

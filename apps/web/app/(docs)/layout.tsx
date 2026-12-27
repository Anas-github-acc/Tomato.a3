import { RootProvider } from "fumadocs-ui/provider/next";
import { DocsThemeGuard } from "@/components/docs/docs-theme-guard";

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <RootProvider theme={{ enabled: false }}>
      <DocsThemeGuard />
      <div className="dark flex min-h-screen flex-col bg-background text-foreground">
        {children}
      </div>
    </RootProvider>
  );
}

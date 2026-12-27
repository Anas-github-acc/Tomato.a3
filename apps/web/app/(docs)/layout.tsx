import { RootProvider } from "fumadocs-ui/provider/next";
import { DocsThemeProvider } from "@/components/docs/docs-theme-guard";

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <RootProvider theme={{ enabled: false }}>
      <DocsThemeProvider>{children}</DocsThemeProvider>
    </RootProvider>
  );
}

import Image from "next/image";
import { ArrowUpRight, Home } from "lucide-react";
import type { DocsLayoutProps } from "fumadocs-ui/layouts/spacious";
import { DocsThemeToggle, DocsTopRightControls } from "@/components/docs/docs-theme-guard";
import tomatoIcon from "@/public/Tomato_icon_red.png";

export function baseOptions(): Omit<DocsLayoutProps, "tree"> {
  return {
    nav: {
      title: (
        <span className="inline-flex items-center gap-2 font-semibold tracking-tight text-foreground">
          <Image src={tomatoIcon} alt="" width={20} height={20} className="size-5 rounded-xs" />
          <span>Tomato Docs</span>
        </span>
      ),
      url: "/docs",
    },
    links: [
      {
        text: "Home",
        url: "/",
        icon: <Home className="size-4" />,
      },
      {
        text: "Live Demo",
        url: "/order/demo",
        icon: <ArrowUpRight className="size-4" />,
      },
    ],
    githubUrl: "https://github.com/Anas-github-acc/Tomato.a3",
    themeSwitch: { enabled: true },
    slots: {
      themeSwitch: DocsThemeToggle,
      actions: DocsTopRightControls,
    },
  };
}

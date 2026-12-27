import Image from "next/image";
import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import tomatoIcon from "@/public/Tomato_icon_red.png";

export function baseOptions(): BaseLayoutProps {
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
      { text: "Home", url: "/" },
      { text: "Architecture", url: "/docs/architecture" },
      { text: "API Reference", url: "/docs/api/overview" },
      { text: "Live Demo", url: "/order/demo" },
    ],
    githubUrl: "https://github.com/Anas-github-acc/Tomato.a3",
    themeSwitch: { enabled: false },
  };
}

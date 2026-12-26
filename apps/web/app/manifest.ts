import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Fast & Reliable Delivery Service`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#fffef8",
    theme_color: "#fffef8",
    icons: [
      {
        src: "/Tomato_icon_red.png?v=3",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  };
}

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const SITE_NAME = "Tomato";

export const SITE_TITLE =
  "Tomato (fast and reliable delivery service) - Real-time dispatch & live tracking";

export const SITE_DESCRIPTION =
  "Tomato is a fast and reliable delivery service powered by real-time H3 rider dispatch, Redis Streams order queues, live map tracking, and AI support.";

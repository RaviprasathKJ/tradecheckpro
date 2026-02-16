import type { Config } from "tailwindcss";
import webConfig from "./apps/web/tailwind.config";

const config: Config = {
  ...webConfig,
  content: [
    "./apps/web/index.html",
    "./apps/web/src/**/*.{ts,tsx}",
  ],
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Dark theme colors matching spec
        background: "rgb(0, 0, 0)",
        foreground: "rgb(255, 255, 255)",
        // Fixation line color (red per spec)
        fixation: "rgb(255, 0, 0)",
        // Subtle grid/overlay colors
        overlay: "rgba(255, 255, 255, 0.1)",
        "overlay-text": "rgba(255, 255, 255, 0.9)",
      },
      spacing: {
        // Thumb zone default 35% of viewport height
        "thumb-zone": "35vh",
      },
      fontSize: {
        // Large word display for RSVP
        "rsvp-word": ["4rem", { lineHeight: "1.2" }],
        "rsvp-word-mobile": ["3rem", { lineHeight: "1.2" }],
      },
    },
  },
  plugins: [],
};
export default config;

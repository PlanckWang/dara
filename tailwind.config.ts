import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2F00FF",
          light: "#2F00FF1A",
          hover: "#2400CC",
        },
        background: "#FFFFFF",
        "chat-bg": "#F5F5F7",
        text: {
          DEFAULT: "#1A1A1A",
          secondary: "#6B7280",
        },
        border: "#E5E7EB",
        "ai-bubble": "#F9FAFB",
        "user-bubble": "#2F00FF",
      },
      fontFamily: {
        mono: ["Reddit Mono", "monospace"],
        display: ["Bitcount Prop Double", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;

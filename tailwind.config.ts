import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f2f8f9",
          100: "#deedee",
          200: "#bedcdf",
          300: "#8ec0c4",
          400: "#5ba0a8",
          500: "#438790",
          600: "#3b6f79",
          700: "#355b64",
          800: "#324d55",
          900: "#2d4249",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;

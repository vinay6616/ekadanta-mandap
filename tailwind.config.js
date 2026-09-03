/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        maroon: {
          50: "#fdf2f2",
          100: "#fbe4e4",
          200: "#f5c2c2",
          300: "#e88f8f",
          400: "#d85a5a",
          500: "#c23636",
          600: "#a52626",
          700: "#7f1d1d",
          800: "#5c1414",
          900: "#3d0d0d",
        },
        saffron: {
          400: "#ffb74d",
          500: "#ff9800",
          600: "#f57c00",
        },
      },
      fontFamily: {
        display: ["'Poppins'", "sans-serif"],
        body: ["'Inter'", "sans-serif"],
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-500px 0" },
          "100%": { backgroundPosition: "500px 0" },
        },
        floaty: {
          "0%,100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      animation: {
        shimmer: "shimmer 2.5s infinite linear",
        floaty: "floaty 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

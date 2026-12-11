/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))", input: "hsl(var(--input))", ring: "hsl(var(--ring))",
        background: "hsl(var(--background))", foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        popover: { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        bg: "var(--bg)", panel: "var(--panel)", sunk: "var(--sunk)", line: "var(--line)", line2: "var(--line2)",
        ink: "var(--ink)", ink2: "var(--ink2)", ink3: "var(--ink3)",
        brand: "var(--brand)", "brand-ink": "var(--brand-ink)", "brand-soft": "var(--brand-soft)",
        hot: "var(--hot)", "hot-fill": "var(--hot-fill)", "hot-soft": "var(--hot-soft)",
        warn: "var(--warn)", "warn-fill": "var(--warn-fill)", "warn-soft": "var(--warn-soft)",
        ok: "var(--ok)", "ok-fill": "var(--ok-fill)", "ok-soft": "var(--ok-soft)", info: "var(--info)", "info-fill": "var(--info-fill)", "info-soft": "var(--info-soft)", s1: "var(--s1)", s2: "var(--s2)", s3: "var(--s3)", s4: "var(--s4)", s5: "var(--s5)", s6: "var(--s6)", s7: "var(--s7)", s8: "var(--s8)", "s1-soft": "var(--s1-soft)", "s2-soft": "var(--s2-soft)", "s3-soft": "var(--s3-soft)", "s7-soft": "var(--s7-soft)",
      },
      fontFamily: {
        display: ['"Schibsted Grotesk"', '"Geist"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Geist"', "ui-sans-serif", "system-ui", "-apple-system", '"Segoe UI"', "Roboto", "sans-serif"],
        mono: ['"Geist Mono"', "ui-monospace", "Menlo", "monospace"],
      },
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 4px)", sm: "calc(var(--radius) - 6px)" },
      boxShadow: { pop: "var(--shadow)" },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
        rise: { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
        travel: { "0%": { offsetDistance: "0%" }, "100%": { offsetDistance: "100%" } },
      },
      animation: { "accordion-down": "accordion-down 0.2s ease-out", "accordion-up": "accordion-up 0.2s ease-out", rise: "rise .25s cubic-bezier(.2,.8,.2,1) both" },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

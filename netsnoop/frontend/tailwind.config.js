/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        // NetSnoop Refined Palette: Blackish-Olive base + Lite Olive accents + Cream
        obsidian: {
          deep: '#0a0d07',      // Deepest black with subtle olive undertone
          DEFAULT: '#10150d',   // Blackish-olive mix for main backgrounds
          surface: '#151c11',   // Surface layer cards & containers
          border: 'rgba(254, 250, 224, 0.1)',
        },
        olive: {
          dark: '#13190e',      // Blackish olive mix base layer
          DEFAULT: '#82954b',   // Lite olive green for accents
          lite: '#8da057',      // Fresh lite olive for highlights and active items
          muted: '#71833e',     // Secondary olive
        },
        cream: {
          DEFAULT: '#fefae0',   // Soft Cream (Card surfaces, bright contrast, text)
          soft: '#fefae0',
          muted: '#e9e5cb',
          dim: '#d4cfb4',
        },
        terracotta: {
          DEFAULT: '#bc6c25',   // Warm Terracotta (Alerts, at-risk badges, warnings)
          accent: '#dda15e',    // Warm Sand / Bronze (Highlight accents)
        }
      },
      fontFamily: {
        sans: ['Outfit', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

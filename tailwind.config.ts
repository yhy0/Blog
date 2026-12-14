import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#07090b',
          900: '#0d1115',
          800: '#151c22',
          700: '#222d36'
        },
        xuan: {
          50: '#f5efe4',
          100: '#eae0ce',
          200: '#d8cab0',
          300: '#b8a88d'
        },
        cinnabar: {
          500: '#c83e2b',
          600: '#a72f1f'
        },
        mineral: {
          jade: '#2d6a62',
          azurite: '#1d4659',
          gold: '#d4a656',
          amber: '#e69b42'
        }
      },
      fontFamily: {
        serif: ['"Songti SC"', '"STSong"', '"Noto Serif SC"', '"Source Han Serif SC"', 'SimSun', 'serif'],
        calligraphy: ['"Xingkai SC"', '"STXingkai"', '"Kaiti SC"', '"STKaiti"', '"KaiTi"', 'serif'],
        mono: ['"SF Mono"', '"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      }
    }
  },
  plugins: []
}

export default config

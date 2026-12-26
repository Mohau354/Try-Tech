/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./app.js", "./data/**/*.js"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '"Source Sans 3"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'system-ui', 'sans-serif'],
      },
      colors: {
        coursera: {
          blue: '#0056D2',
          blueDark: '#00419E',
          navy: '#00255D',
          slateBg: '#F1F4F8',
          iceBg: '#F5F7FA',
          iceSelected: '#EBF2FC',
          border: '#E5E7EB',
          borderStrong: '#D1D5DB',
          ink: '#111827',
          inkSecondary: '#374151',
          muted: '#5A626A',
          amber: '#F5A623',
          cream: '#FEF3E2',
          purple: '#7E22CE'
        }
      }
    }
  },
  plugins: []
};

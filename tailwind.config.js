/** @type {import('tailwindcss').Config} */
/* 色と書体は src/index.css の CSS 変数（--bg, --fg, --accent, --jp, --wide, --mono）で持つ。
   白黒の切り替えを1か所で行うため、ここでは配置の指定だけを使う。 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
}

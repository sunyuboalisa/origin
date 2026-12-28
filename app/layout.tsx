import 'katex/dist/katex.min.css'
import 'highlight.js/styles/github.css'
import './style.css'
export const metadata = { title: '原点 · 个人工作台' }
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}

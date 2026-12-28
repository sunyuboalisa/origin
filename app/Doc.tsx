import type { Components, Options } from 'react-markdown'
import Markdown from 'react-markdown'
import gfm from 'remark-gfm'
import math from 'remark-math'
import katex from 'rehype-katex'
import highlight from 'rehype-highlight'
import raw from 'rehype-raw'
import sanitize, { defaultSchema } from 'rehype-sanitize'
import { useEffect, useState } from 'react'
import { listFiles } from './storage'
const schema: typeof defaultSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [['className', /^language-./, 'math-inline', 'math-display']],
  },
}
const plugins: Options['rehypePlugins'] = [raw, [sanitize, schema], katex, highlight]
function Picture({ src: source, alt }: React.ComponentProps<'img'>) {
  const src = typeof source === 'string' ? source : undefined
  const [local, show] = useState('')
  const remote = /^https?:\/\//i.test(src || '')
  useEffect(() => {
    if (!src || remote) return
    let live = true,
      url: string | undefined
    const id = location.hash.slice(9)
    let path: string
    try {
      path = decodeURIComponent(src).replace(/^\.?\//, '')
    } catch {
      return
    }
    listFiles(id)
      .then((files) => {
        const file = files.find((x) => x.path === path)
        if (live && file?.blob) {
          url = URL.createObjectURL(file.blob)
          show(url)
        }
      })
      .catch(() => {})
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [src, remote])
  return remote || local ? (
    <img referrerPolicy="no-referrer" loading="lazy" src={remote ? src : local} alt={alt || ''} />
  ) : (
    <span>{alt || '未找到图片'}</span>
  )
}
const components: Components = {
  img: Picture,
  a: ({ href, children }) => (
    <a
      href={href}
      target={href?.startsWith('#') ? undefined : '_blank'}
      rel="noopener noreferrer"
      onClick={(e) => {
        if (href?.startsWith('#')) {
          e.preventDefault()
          const root = e.currentTarget.closest('.md')
          if (!root) return
          Array.from(root.querySelectorAll('[id]'))
            .find((el) => el.id === href.slice(1) || el.id === 'user-content-' + href.slice(1))
            ?.scrollIntoView({ block: 'nearest' })
        }
      }}
    >
      {children}
    </a>
  ),
}
export default function Doc({ text }: { text: string }) {
  return (
    <div className="md">
      <Markdown
        remarkPlugins={[[gfm, { footnoteLabel: '脚注' }], math]}
        rehypePlugins={plugins}
        components={components}
      >
        {text}
      </Markdown>
    </div>
  )
}

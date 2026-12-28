import type { ReactCodeMirrorRef } from '@uiw/react-codemirror'
import type { DocView } from './types'
type Mark = [string, typeof Bold, string, string | null, string, boolean?]
import { useEffect, useRef, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown } from '@codemirror/lang-markdown'
import { EditorView } from '@codemirror/view'
import { undo, redo } from '@codemirror/commands'
import {
  Bold,
  Italic,
  Strikethrough,
  Quote,
  List,
  ListOrdered,
  ListChecks,
  Code,
  SquareCode,
  Link2,
  Image,
  Table2,
  Minus,
  Sigma,
  Undo2,
  Redo2,
  Maximize2,
  Minimize2,
  Download,
} from 'lucide-react'

const extensions = [
  markdown(),
  EditorView.lineWrapping,
  EditorView.contentAttributes.of({ 'aria-label': '编辑 README', spellcheck: 'false' }),
]
const marks: Mark[] = [
  ['加粗 Ctrl+B', Bold, '**', '**', '粗体'],
  ['斜体 Ctrl+I', Italic, '*', '*', '斜体'],
  ['删除线', Strikethrough, '~~', '~~', '删除线'],
  ['引用', Quote, '> ', null, '引用内容'],
  ['无序列表', List, '- ', null, '列表项'],
  ['有序列表', ListOrdered, '1. ', null, '列表项'],
  ['任务清单', ListChecks, '- [ ] ', null, '待办事项'],
  ['行内代码', Code, '`', '`', 'code'],
  ['代码块', SquareCode, '```js\n', '\n```', 'console.log("Hello")', true],
  ['链接 Ctrl+K', Link2, '[', '](https://example.com)', '链接文字'],
  ['图片', Image, '![', '](https://example.com/image.png)', '图片说明'],
  ['表格', Table2, '| 名称 | 说明 |\n| --- | --- |\n| ', ' | 内容 |', '项目', true],
  ['公式', Sigma, '$', '$', 'E=mc^2'],
  ['分隔线', Minus, '---', '', '', true],
]
function apply(
  view: EditorView | undefined,
  [, , left, right, placeholder, block]: Mark | [null, null, string, null, string, boolean?],
) {
  if (!view) return
  const { doc, selection } = view.state
  let { from, to } = selection.main
  let body = doc.sliceString(from, to) || placeholder
  if (right === null) {
    from = doc.lineAt(from).from
    to = doc.lineAt(Math.max(from, to - 1)).to
    const lines = (doc.sliceString(from, to) || placeholder).split('\n')
    const clean = lines.every((line) => line.startsWith(left))
    body = lines
      .map((line, i) =>
        clean ? line.slice(left.length) : (left === '1. ' ? String(i + 1) + '. ' : left) + line,
      )
      .join('\n')
    left = ''
    right = ''
  } else if (
    left === right &&
    left &&
    from >= left.length &&
    doc.sliceString(from - left.length, from) === left &&
    doc.sliceString(to, to + right.length) === right
  ) {
    from -= left.length
    to += right.length
    left = ''
    right = ''
  }
  if (block) {
    if (from > 0) left = '\n\n' + left
    right += '\n\n'
  }
  const anchor = from + left.length
  view.dispatch({
    changes: { from, to, insert: left + body + right },
    selection: { anchor, head: anchor + body.length },
    scrollIntoView: true,
    userEvent: 'input',
  })
  view.focus()
}
export default function Writer({
  text,
  change,
  Doc,
  template,
  done,
}: {
  text: string
  change: (text: string) => void
  Doc: DocView
  template: string
  done: () => void
}) {
  const ref = useRef<ReactCodeMirrorRef>(null)
  const [mode, setMode] = useState('编辑')
  const [full, expand] = useState(false)
  useEffect(() => {
    if (!full) return
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('keydown', exit)
    return () => {
      document.body.style.overflow = old
      window.removeEventListener('keydown', exit)
    }
  }, [full])
  function hot(e: React.KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.nativeEvent.isComposing) return
    const key = e.key.toLowerCase()
    const mark = marks.find((m) => m[0].endsWith('Ctrl+' + key.toUpperCase()))
    if (key === 's' || mark) {
      e.preventDefault()
      e.stopPropagation()
      if (mark && mode !== '预览') apply(ref.current?.view, mark)
    }
  }
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
    a.download = 'README.md'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const Zoom = full ? Minimize2 : Maximize2
  return (
    <div className={'writer' + (full ? ' expanded' : '')} onKeyDownCapture={hot}>
      <div className="modes">
        {['编辑', '分屏', '预览'].map((m) => (
          <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
            {m}
          </button>
        ))}
        <button title="导出 Markdown" aria-label="导出 Markdown" onClick={download}>
          <Download size={16} />
        </button>
        <button
          title={full ? '退出全屏' : '全屏'}
          aria-label={full ? '退出全屏' : '全屏'}
          onClick={() => expand(!full)}
        >
          <Zoom size={16} />
        </button>
        {full && <button onClick={done}>完成</button>}
      </div>
      {mode !== '预览' && (
        <div className="formats" role="toolbar" aria-label="Markdown 格式">
          <select
            aria-label="标题级别"
            value=""
            onChange={(e) => apply(ref.current?.view, [null, null, e.target.value + ' ', null, '标题'])}
          >
            <option value="" disabled>
              标题
            </option>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={'#'.repeat(n)}>
                H{n}
              </option>
            ))}
          </select>
          {marks.map(([label, Icon], i) => (
            <button
              key={label}
              title={label}
              aria-label={label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => apply(ref.current?.view, marks[i])}
            >
              <Icon size={16} />
            </button>
          ))}
          <button title="撤销" aria-label="撤销" onClick={() => ref.current?.view && undo(ref.current.view)}>
            <Undo2 size={16} />
          </button>
          <button title="重做" aria-label="重做" onClick={() => ref.current?.view && redo(ref.current.view)}>
            <Redo2 size={16} />
          </button>
        </div>
      )}
      <div className={'panes' + (mode === '分屏' ? ' split' : '')}>
        <div className="source" hidden={mode === '预览'}>
          <CodeMirror
            ref={ref}
            value={text}
            extensions={extensions}
            height="100%"
            autoFocus
            onChange={change}
            placeholder="用 Markdown 写下目标、计划和验收标准…"
          />
        </div>
        {mode !== '编辑' && <Doc text={text} />}
      </div>
      <div className="writerStatus">
        {!text && (
          <button
            onClick={() => {
              change(template)
              setMode('编辑')
            }}
          >
            插入模板
          </button>
        )}
        <span>{text.length} 字符</span>
        <span>本地自动保存</span>
      </div>
    </div>
  )
}

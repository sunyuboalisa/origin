import type { Item, Create, DocView, Entry, UploadEntry } from './types'
import { useEffect, useRef, useState } from 'react'
import {
  Folder,
  FolderPlus,
  Upload,
  FileText,
  Download,
  Trash2,
  ChevronRight,
  ArrowLeft,
  Plus,
  X,
  FileImage,
  File,
  FileCode,
} from 'lucide-react'
import { addFiles, listFiles, removeFile } from './storage'

function size(n: number) {
  if (n < 1024) return n + ' B'
  return n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB'
}
function kind(name: string) {
  if (/\.(png|jpe?g|webp|gif|avif|bmp|svg|ico)$/i.test(name)) return 'image'
  if (/\.pdf$/i.test(name)) return 'pdf'
  if (/\.(mp4|webm|mov|m4v)$/i.test(name)) return 'video'
  if (/\.(mp3|wav|m4a|ogg|flac)$/i.test(name)) return 'audio'
  if (/\.(md|markdown)$/i.test(name)) return 'markdown'
  if (
    /\.(txt|log|csv|tsv|json|jsonl|js|mjs|ts|tsx|jsx|css|html?|xml|toml|ya?ml|ini|py|rb|rs|java|go|c|cpp|h|cs|sql|sh|vue|php|kt|swift|dart|scss|env|bat|ps1|gitignore)$|^(dockerfile|makefile|readme|license)$/i.test(
      name,
    )
  )
    return 'text'
  return 'other'
}
function Preview({ item, Doc, close }: { item: Entry & { blob: Blob }; Doc: DocView; close: () => void }) {
  const { name, blob } = item
  const type = kind(name)
  const [url, setUrl] = useState('')
  const [text, setText] = useState<string | null>(null)
  const [failed, fail] = useState(false)
  useEffect(() => {
    let live = true
    const src = URL.createObjectURL(type === 'pdf' ? blob.slice(0, blob.size, 'application/pdf') : blob)
    setUrl(src)
    if (['markdown', 'text'].includes(type) && blob.size <= 2097152) {
      blob
        .text()
        .then((v) => {
          if (live) setText(v)
        })
        .catch(() => {
          if (live) fail(true)
        })
    }
    return () => {
      live = false
      URL.revokeObjectURL(src)
    }
  }, [blob, type])
  const fallback = <p>当前格式或大小不支持在线预览，请下载后查看。</p>
  return (
    <section className="viewer">
      <div className="bar">
        <button onClick={close}>
          <ArrowLeft size={16} />
          返回
        </button>
        <b>{name}</b>
        <time>{size(blob.size)}</time>
        {url && (
          <a href={url} download={name}>
            <Download size={15} />
            下载
          </a>
        )}
      </div>
      {url &&
        (failed ? (
          fallback
        ) : type === 'image' ? (
          <img src={url} alt={name} onError={() => fail(true)} />
        ) : type === 'pdf' ? (
          <object type="application/pdf" data={url} aria-label={name}>
            {fallback}
          </object>
        ) : type === 'audio' ? (
          <audio controls src={url} onError={() => fail(true)} />
        ) : type === 'video' ? (
          <video controls src={url} onError={() => fail(true)} />
        ) : type === 'other' || blob.size > 2097152 ? (
          fallback
        ) : text === null ? (
          <p>读取中…</p>
        ) : type === 'markdown' ? (
          <Doc text={text} />
        ) : (
          <pre>{text}</pre>
        ))}
    </section>
  )
}
export default function Library({
  id,
  notes,
  create,
  edit,
  Doc,
  onCount,
}: {
  id: string
  notes: Item[]
  create: Create
  edit: (item: Item) => void
  Doc: DocView
  onCount: (n: number) => void
}) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [path, go] = useState('')
  const [opened, open] = useState<(Entry & { blob: Blob }) | null>(null)
  const [folder, nameFolder] = useState<string | null>(null)
  const [busy, working] = useState(true)
  const [message, notify] = useState('')
  const [drag, hover] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const parts = path.split('/').filter(Boolean)
  const rows = entries
    .filter((x) => x.parent === path)
    .sort((a, b) => Number(!!a.blob) - Number(!!b.blob) || a.name.localeCompare(b.name, 'zh-CN'))
  async function refresh() {
    const list = await listFiles(id)
    setEntries(list)
    onCount(list.filter((x) => x.blob).length)
  }
  async function run(action: () => unknown) {
    working(true)
    notify('')
    try {
      await action()
      await refresh()
      nameFolder(null)
    } catch (error) {
      const e = error instanceof Error ? error : new Error()
      notify(
        e.name === 'ConstraintError'
          ? '存在同名条目，本次未保存。'
          : e.name === 'QuotaExceededError'
            ? '浏览器存储空间不足。'
            : '操作失败，请检查浏览器存储权限或刷新重试。',
      )
    } finally {
      working(false)
    }
  }
  useEffect(() => {
    run(() => {})
  }, [id])
  function enter(next: string) {
    go(next)
    nameFolder(null)
    notify('')
    open(null)
  }
  function add(files: UploadEntry[]) {
    if (!files.length || busy) return
    const names = new Set(rows.map((x) => x.name))
    for (const f of files) {
      if (names.has(f.name)) {
        notify('「' + f.name + '」已存在或重复，请改名后再试。本次未上传。')
        return
      }
      names.add(f.name)
    }
    run(() => addFiles(id, path, files))
  }
  function upload(files: FileList | null) {
    if (!files) return
    add(Array.from(files, (blob) => ({ name: blob.name, blob })))
  }
  function remove(item: Entry) {
    if (!item.blob && entries.some((x) => x.parent === item.path)) {
      notify('只能删除空文件夹。')
      return
    }
    if (confirm('从本地永久移除「' + item.name + '」？')) run(() => removeFile(item))
  }
  return (
    <div className="library">
      <div className="crumbs">
        <button onClick={() => enter('')}>项目资料</button>
        {parts.map((part, i) => (
          <span key={i}>
            <ChevronRight size={14} />
            <button onClick={() => enter(parts.slice(0, i + 1).join('/') + '/')}>{part}</button>
          </span>
        ))}
      </div>
      {opened ? (
        <Preview item={opened} Doc={Doc} close={() => open(null)} />
      ) : (
        <>
          <div className="tools">
            <input
              hidden
              multiple
              type="file"
              ref={picker}
              onChange={(e) => {
                upload(e.target.files)
                e.target.value = ''
              }}
            />
            <button disabled={busy} onClick={() => nameFolder('')}>
              <FolderPlus size={16} />
              新建文件夹
            </button>
            <button className="primary" disabled={busy} onClick={() => picker.current?.click()}>
              <Upload size={16} />
              上传文件
            </button>
          </div>
          {folder !== null && (
            <form
              className="folderForm"
              onSubmit={(e) => {
                e.preventDefault()
                const name = folder.trim()
                if (!name || name === '.' || name === '..' || /[\\/]/.test(name)) {
                  notify('请输入有效的文件夹名称，不能包含斜杠。')
                  return
                }
                add([{ name }])
              }}
            >
              <input
                autoFocus
                required
                aria-label="文件夹名称"
                placeholder="文件夹名称"
                value={folder}
                onChange={(e) => nameFolder(e.target.value)}
              />
              <button disabled={busy} className="primary">
                创建
              </button>
              <button
                type="button"
                aria-label="取消"
                onClick={() => {
                  nameFolder(null)
                  notify('')
                }}
              >
                <X size={17} />
              </button>
            </form>
          )}
          {message && (
            <p role="alert" className="danger">
              {message}
            </p>
          )}
          <section
            className={drag ? 'tree dragging' : 'tree'}
            onDragOver={(e) => {
              e.preventDefault()
              hover(true)
            }}
            onDragLeave={(e) => {
              if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)))
                hover(false)
            }}
            onDrop={(e) => {
              e.preventDefault()
              hover(false)
              upload(e.dataTransfer.files)
            }}
          >
            <div className="bar">
              名称 <time>{busy ? '处理中…' : rows.length + ' 项'}</time>
            </div>
            {path && (
              <button
                className="up"
                onClick={() =>
                  enter(
                    parts
                      .slice(0, -1)
                      .map((x) => x + '/')
                      .join(''),
                  )
                }
              >
                <ArrowLeft size={15} />
                上一级
              </button>
            )}
            {rows.map((item) => {
              const Icon = !item.blob
                ? Folder
                : (
                    { image: FileImage, markdown: FileText, text: FileCode } as Partial<
                      Record<string, typeof File>
                    >
                  )[kind(item.name)] || File
              return (
                <div key={item.path} className="fileRow">
                  <button onClick={() => (item.blob ? open({ ...item, blob: item.blob }) : enter(item.path))}>
                    <Icon size={18} color={item.blob ? 'var(--muted)' : 'var(--accent)'} />
                    <span>{item.name}</span>
                  </button>
                  <time>{item.blob ? size(item.blob.size) : '文件夹'}</time>
                  <time>{new Date(item.created).toLocaleDateString('zh-CN')}</time>
                  <button disabled={busy} aria-label={'删除 ' + item.name} onClick={() => remove(item)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              )
            })}
            {!rows.length && !busy && (
              <div className="drop">
                <Upload size={25} />
                拖放文件到这里，或点击上方上传
              </div>
            )}
          </section>
          <p className="hint">文件仅保存在当前浏览器，清除网站数据会移除文件。请保留原件。</p>
          {!path && (
            <section>
              <div className="bar">
                笔记与链接
                <button onClick={() => create(5, id)}>
                  <Plus size={15} />
                  添加笔记
                </button>
              </div>
              {notes.map((f) => (
                <div key={f.id} className="file">
                  <button onClick={() => edit(f)}>
                    <FileText size={16} />
                    {f.title}
                  </button>
                  <Doc text={f.note} />
                </div>
              ))}
              {!notes.length && <p>记录参考链接和会议纪要。</p>}
            </section>
          )}
        </>
      )}
    </div>
  )
}

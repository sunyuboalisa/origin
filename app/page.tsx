'use client'
import type { Item } from './types'
import DavSync from './DavSync'
import { useState, useEffect } from 'react'
import {
  House,
  Inbox,
  SquareCheckBig,
  FolderKanban,
  Shapes,
  BookOpen,
  Archive,
  Plus,
  Search,
  ChevronRight,
  Palette,
  CodeXml,
  Mountain,
  ArrowRight,
  CalendarDays,
  X,
  Menu,
  Settings2,
  Trash2,
  Undo2,
  FileText,
  ChevronDown,
} from 'lucide-react'
import { canRemoveProjects } from './storage'
import Project from './Project'
import Hills from './Hills'
const names = ['工作台', '收件箱', '任务', '项目', '领域', '资源', '归档'],
  icons = [House, Inbox, SquareCheckBig, FolderKanban, Shapes, BookOpen, Archive]
const colors = ['var(--accent)', '#218470', '#8059bc', '#3376a8']
const themes = [
  ['blue', '雾蓝', '#485cc6'],
  ['green', '松绿', '#167765'],
  ['purple', '紫藤', '#8054b8'],
]
const key = 'para-work-v1'
function date(offset = 0) {
  let d = new Date()
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
function short(d: string) {
  return d ? Number(d.slice(5, 7)) + '月' + Number(d.slice(8)) + '日' : '未设置日期'
}
function parseTags(value: string) {
  return [
    ...new Set(
      value
        .split(/[,，、\n]+/)
        .map((t) => t.trim().replace(/^#+/, '').trim())
        .filter(Boolean),
    ),
  ]
}
export default function Home() {
  const [tag, setTag] = useState(''),
    [area, setArea] = useState(''),
    [status, setStatus] = useState('')
  const [theme, setTheme] = useState('blue')
  useEffect(() => {
    try {
      const value = localStorage.getItem('para-theme')
      if (value && themes.some(([id]) => id === value)) setTheme(value)
    } catch {}
  }, [])
  useEffect(() => {
    document.body.dataset.theme = theme
  }, [theme])
  function chooseTheme(value: string) {
    setTheme(value)
    try {
      localStorage.setItem('para-theme', value)
    } catch {
      err('主题仅在本次访问生效')
    }
  }
  const [id, open] = useState('')
  useEffect(() => {
    function sync() {
      open(location.hash.startsWith('#project/') ? location.hash.slice(9) : '')
      E(null)
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  function visit(x: Item) {
    if (x.type !== 3 || x.archived) {
      E(x)
      return
    }
    E(null)
    location.hash = 'project/' + x.id
    open(x.id)
    window.scrollTo(0, 0)
  }
  function leave() {
    if (id) {
      history.replaceState(null, '', location.pathname + location.search)
      open('')
      window.scrollTo(0, 0)
    }
  }
  function reset() {
    setTag('')
    setArea('')
    setStatus('')
  }
  const [data, set] = useState<Item[]>([]),
    [page, go] = useState(0),
    [edit, E] = useState<Item | 'search' | 'settings' | null>(null),
    [query, Q] = useState(''),
    [menu, M] = useState(false),
    [filter, F] = useState('全部'),
    [today, T] = useState(''),
    [error, err] = useState('')
  useEffect(() => {
    try {
      const rows: Item[] = JSON.parse(localStorage.getItem(key) ?? '[]') || []
      set(rows)
      try {
        const samples = rows.filter((x) => x.sample)
        if (samples.length) {
          const backup = JSON.stringify(rows)
          const name = key + ':before-cleanup:' + Date.now()
          localStorage.setItem(name, backup)
          if (localStorage.getItem(name) !== backup) throw Error()
          const ids = new Set(samples.map((x) => x.id))
          const clean = rows
            .filter((x) => !x.sample)
            .map((x) => (ids.has(x.parent) ? { ...x, parent: '' } : x))
          localStorage.setItem(key, JSON.stringify(clean))
          set(clean)
        }
      } catch {
        err('示例清理未完成，请检查本地存储空间')
      }
    } catch {
      err('无法读取本地数据，请检查浏览器设置')
    }
    T(date())
    function hot(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        E(null)
        M(false)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        Q('')
        E('search')
      }
    }
    window.addEventListener('keydown', hot)
    let timer = setInterval(() => T(date()), 30000)
    return () => {
      window.removeEventListener('keydown', hot)
      clearInterval(timer)
    }
  }, [])
  function save(next: Item[]) {
    set(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      err('')
    } catch {
      err('保存失败，本次修改仅在当前页面有效')
    }
  }
  function put(item: Item) {
    if (item.type === 3) {
      const { tagText, ...rest } = item
      item = { ...rest, tags: tagText === undefined ? item.tags || [] : parseTags(tagText) }
      if ((tag && !item.tags?.includes(tag)) || (area && area !== item.parent) || status) reset()
    }
    save(
      data.some((x) => x.id === item.id) ? data.map((x) => (x.id === item.id ? item : x)) : [item, ...data],
    )
  }
  function nav(i: number) {
    leave()
    reset()
    go(i)
    M(false)
    F('全部')
    E(null)
  }
  function create(type = page || 2, parent = '') {
    if (type === 6) type = 1
    E({
      id: String(Date.now()),
      type,
      parent: parent || (type === 3 ? area : ''),
      tags: type === 3 && tag ? [tag] : [],
      title: '',
      note: '',
      tone: 0,
      date: type === 2 ? today : '',
    })
  }
  function change(attrs: Partial<Item>) {
    if (edit && typeof edit === 'object') E({ ...edit, ...attrs })
  }
  const active = data.filter((x) => !x.archived),
    group = (i: number) => (i === 6 ? data.filter((x) => x.archived) : active.filter((x) => x.type === i))
  const due = group(2)
    .filter((x) => x.date === today || (!x.done && x.date && x.date < today))
    .sort((a, b) => Number(a.done) - Number(b.done))
  const lookup = (id: string) => data.find((x) => x.id === id)
  const children = (id: string) => active.filter((x) => x.parent === id)
  function row(x: Item) {
    const p = lookup(x.parent),
      Icon = icons[x.type]
    return (
      <div key={x.id} className="row">
        {x.type === 2 && !x.archived ? (
          <input
            aria-label={'完成' + x.title}
            type="checkbox"
            checked={!!x.done}
            onChange={() => put({ ...x, done: !x.done })}
          />
        ) : (
          <Icon size={18} />
        )}
        <button className="line" onClick={() => visit(x)}>
          <span className={x.type === 2 && x.done ? 'done' : ''}>{x.title}</span>
          {p && <small style={{ '--tone': colors[p.tone] }}>{p.title}</small>}
          {(page !== 0 || x.date < today || edit === 'search') && x.date && (
            <time className={!x.done && x.date < today ? 'late' : ''}>
              {x.date === today ? '今天' : short(x.date)}
            </time>
          )}
          <ChevronRight size={15} />
        </button>
      </div>
    )
  }
  function progress(x: Item) {
    const tasks = children(x.id).filter((t) => t.type === 2),
      n = tasks.filter((t) => t.done).length
    return {
      tasks,
      n,
      percent: Math.round((n * 100) / (tasks.length || 1)),
      state: !n ? '未开始' : n === tasks.length ? '已完成' : '进行中',
    }
  }
  const projects = group(3)
  const tags = [...new Set(projects.flatMap((x) => x.tags || []))]
  const visible = projects.filter(
    (x) =>
      (!tag || x.tags?.includes(tag)) &&
      (!area || x.parent === area) &&
      (!status || progress(x).state === status),
  )
  function board() {
    return (
      <>
        <div className="board">
          <h2>
            我的项目 <em>{visible.length}</em>
          </h2>
          <div className="filters">
            <select aria-label="按标签筛选" value={tag} onChange={(e) => setTag(e.target.value)}>
              <option value="">全部标签</option>
              {tags.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select aria-label="按领域筛选" value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="">全部领域</option>
              {data
                .filter((x) => x.type === 4)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title}
                  </option>
                ))}
            </select>
            <select aria-label="按进度筛选" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">全部进度</option>
              {['未开始', '进行中', '已完成'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {(tag || area || status) && <button onClick={reset}>重置</button>}
          </div>
        </div>
        {visible.length ? (
          <div className="grid">{visible.map(card)}</div>
        ) : (
          <section className="empty">
            {projects.length ? (
              <button onClick={reset}>暂无匹配项目，清除筛选</button>
            ) : (
              <button onClick={() => create(3)}>＋ 新建项目</button>
            )}
          </section>
        )}
      </>
    )
  }
  function card(x: Item) {
    const { tasks, n, percent } = progress(x),
      Icon = [Palette, CodeXml, Mountain, FolderKanban][x.tone]
    return (
      <button className="card" key={x.id} onClick={() => visit(x)} style={{ '--tone': colors[x.tone] }}>
        <div className="flex">
          <b>
            <Icon size={21} />
          </b>
          {lookup(x.parent)?.title}
          <ChevronRight size={17} />
        </div>
        <h3>{x.title}</h3>
        <div className="tags">
          {x.tags?.map((t) => (
            <small key={t}>#{t}</small>
          ))}
        </div>
        <div className="flex">
          {n} / {tasks.length} 个任务<strong>{percent}%</strong>
        </div>
        <div className="track">
          <div style={{ width: percent + '%' }} />
        </div>
      </button>
    )
  }
  function panel(items: Item[]) {
    return <section>{items.length ? items.map(row) : <p>暂无内容</p>}</section>
  }
  function heading(title: string, i: number) {
    return (
      <h2>
        {title}
        <button onClick={() => nav(i)}>
          查看全部 <ArrowRight size={15} />
        </button>
      </h2>
    )
  }
  if (!today) return null
  const project = projects.find((x) => x.id === id)
  const now = new Date(),
    hour = now.getHours(),
    existing = edit && typeof edit === 'object' ? lookup(edit.id) : undefined
  return (
    <>
      {menu && <div className="shade" onClick={() => M(false)} />}
      <aside className={menu ? 'show' : ''}>
        <div className="brand">
          <svg
            width="32"
            height="32"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 32 32"
            fill="none"
          >
            <path
              d="M28 13a12.37 12.37 0 1 1-9-9"
              stroke="currentColor"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <circle cx="16" cy="16" r="5" fill="currentColor" />
            <circle cx="25" cy="7" r="2.4" fill="currentColor" />
          </svg>
          原点
        </div>
        {names.map((name, i) => {
          const Icon = icons[i]
          return (
            <div key={i}>
              {i === 3 && <label>PARA 空间</label>}
              <button className={page === i ? 'selected' : ''} onClick={() => nav(i)}>
                <Icon size={18} />
                {name}
                <em>{i === 2 ? group(i).filter((x) => !x.done).length : i ? group(i).length : ''}</em>
              </button>
            </div>
          )
        })}
        <button className="settings" onClick={() => E('settings')}>
          <Settings2 size={18} />
          工作台设置
        </button>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => M(true)}>
            <Menu />
          </button>
          <span>个人空间</span>
          <ChevronRight size={15} />
          {project ? '项目' : names[page]}
          <button
            className="search"
            onClick={() => {
              Q('')
              E('search')
            }}
          >
            <Search size={16} />
            搜索<kbd>Ctrl K</kbd>
          </button>
          <button className="primary" onClick={() => create(project ? 3 : page || 3)}>
            <Plus size={17} />
            {project || !page || page === 3 ? '新建项目' : '新建'}
          </button>
        </header>
        <article>
          {error && <p>{error}</p>}
          {project ? (
            <Project
              key={id}
              project={project}
              area={lookup(project.parent)}
              items={children(id)}
              stats={progress(project)}
              tone={colors[project.tone]}
              back={leave}
              edit={E}
              create={create}
              put={put}
              row={row}
            />
          ) : !page ? (
            <>
              <div className="hero">
                <Hills />
                <div className="intro">
                  <div className="flex">
                    <CalendarDays size={15} />
                    {short(today)} · 星期{'日一二三四五六'[now.getDay()]}
                  </div>
                  <h1>
                    {hour < 6
                      ? '夜深了'
                      : hour < 12
                        ? '早上好'
                        : hour < 14
                          ? '中午好'
                          : hour < 18
                            ? '下午好'
                            : '晚上好'}
                    ，今天也要加油！
                  </h1>
                  今日还有 <strong>{due.filter((x) => !x.done).length}</strong> 项任务待完成
                </div>
              </div>
              <h2 className="todayTitle">
                今日任务{' '}
                <em>
                  {due.filter((x) => x.done).length} / {due.length}
                </em>
                <button onClick={() => create(2)}>
                  <Plus size={16} />
                  添加任务
                </button>
                <button onClick={() => nav(2)}>
                  查看全部 <ArrowRight size={15} />
                </button>
              </h2>
              <section className="todayList" aria-label="今日任务列表">
                {due.length ? due.map(row) : <div className="row">今天暂无任务</div>}
              </section>
              {board()}
            </>
          ) : (
            <>
              <h1>{names[page]}</h1>
              <p>
                {
                  [
                    '',
                    '快速记录想法，打开条目即可更改分类。',
                    '安排下一步行动，今天和逾期的待办会出现在工作台。',
                    '有明确目标和期限的计划。打开项目即可添加任务。',
                    '需要长期维护的责任和生活方向。',
                    '保存笔记、链接和参考资料。',
                    '打开条目可恢复或永久删除。',
                  ][page]
                }
              </p>
              {page === 2 && (
                <div className="tabs">
                  {['全部', '待完成', '已完成'].map((v) => (
                    <button key={v} className={v === filter ? 'selected' : ''} onClick={() => F(v)}>
                      {v}
                    </button>
                  ))}
                </div>
              )}
              {page === 3
                ? board()
                : panel(
                    group(page).filter(
                      (x) => page !== 2 || filter === '全部' || !!x.done === (filter === '已完成'),
                    ),
                  )}
            </>
          )}
        </article>
      </main>
      {edit && (
        <div
          className="shade modal"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) E(null)
          }}
        >
          <dialog open aria-label="工作台操作">
            <button className="close" aria-label="关闭弹窗" onClick={() => E(null)}>
              <X size={20} />
            </button>
            {edit === 'search' ? (
              <>
                <h2>全局搜索</h2>
                <input
                  autoFocus
                  placeholder="搜索标题或笔记…"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
                {panel(
                  data.filter((x) =>
                    (
                      x.title +
                      x.note +
                      (x.readme || '') +
                      (x.logs || []).map((l) => l.text).join(' ') +
                      (x.tags || []).join(' ')
                    )
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                  ),
                )}
              </>
            ) : edit === 'settings' ? (
              <>
                <h2>工作台设置</h2>
                <h3>外观主题</h3>
                <div className="palettes">
                  {themes.map(([value, label, color]) => (
                    <button key={value} aria-pressed={theme === value} onClick={() => chooseTheme(value)}>
                      <i style={{ background: color }} />
                      {label}
                    </button>
                  ))}
                </div>
                <DavSync rows={data} storageKey={key} apply={set} />
                <h3>本地数据</h3>
                <p>清空示例会移除示例条目及对它们的修改，保留你新建的内容。</p>
                <button
                  className="danger"
                  onClick={async () => {
                    if (
                      confirm('确认移除所有示例内容？') &&
                      (await canRemoveProjects(data.filter((x) => x.sample)))
                    ) {
                      save(
                        data
                          .filter((x) => !x.sample)
                          .map((x) => (lookup(x.parent)?.sample ? { ...x, parent: '' } : x)),
                      )
                      nav(0)
                    }
                  }}
                >
                  清空示例内容
                </button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (edit.title.trim()) {
                    put({ ...edit, title: edit.title.trim() })
                    E(null)
                    if (!existing && edit.type === 3) visit(edit)
                  }
                }}
              >
                <h2>
                  {existing ? '编辑' : '新建'}
                  {names[edit.type]}
                </h2>
                <label>
                  标题
                  <input
                    autoFocus
                    required
                    pattern=".*\S.*"
                    placeholder="输入标题"
                    value={edit.title}
                    onChange={(e) => change({ title: e.target.value })}
                  />
                </label>
                <div className="dialogFields">
                  <label>
                    分类
                    <select
                      value={edit.type}
                      disabled={existing && (existing.type === 3 || data.some((x) => x.parent === edit.id))}
                      onChange={(e) =>
                        change({
                          type: +e.target.value,
                          parent: '',
                          done: false,
                          date: +e.target.value === 2 ? today : '',
                        })
                      }
                    >
                      {names.slice(1, 6).map((v, i) => (
                        <option value={i + 1} key={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  {[2, 3, 5].includes(edit.type) && (
                    <label>
                      归属
                      <select value={edit.parent} onChange={(e) => change({ parent: e.target.value })}>
                        <option value="">无</option>
                        {data
                          .filter(
                            (x) =>
                              (x.type === 4 || (x.type === 3 && edit.type !== 3)) &&
                              (!x.archived || edit.parent === x.id),
                          )
                          .map((x) => (
                            <option key={x.id} value={x.id}>
                              {names[x.type]} · {x.title}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  {[2, 3].includes(edit.type) && (
                    <label>
                      截止日期
                      <input
                        type="date"
                        value={edit.date}
                        onChange={(e) => change({ date: e.target.value })}
                      />
                    </label>
                  )}
                </div>
                {edit.type === 3 && (
                  <div className="tagField">
                    <label>
                      项目标签（用逗号分隔）
                      <input
                        placeholder="例如：设计，开发"
                        value={edit.tagText ?? edit.tags?.join('，') ?? ''}
                        onChange={(e) => change({ tagText: e.target.value })}
                      />
                    </label>
                    <div className="tags choices">
                      {[...new Set([...parseTags(edit.tagText ?? edit.tags?.join(',') ?? ''), ...tags])].map(
                        (t) => {
                          const values = parseTags(edit.tagText ?? edit.tags?.join(',') ?? '')
                          const on = values.includes(t)
                          return (
                            <button
                              type="button"
                              key={t}
                              aria-pressed={on}
                              onClick={() =>
                                change({
                                  tagText: (on ? values.filter((v) => v !== t) : [...values, t]).join('，'),
                                })
                              }
                            >
                              #{t}
                              {on ? ' ×' : ' +'}
                            </button>
                          )
                        },
                      )}
                    </div>
                  </div>
                )}
                {edit.type === 3 && (
                  <div className="flex tonePicker" role="group" aria-label="项目颜色">
                    <span>项目颜色</span>
                    {colors.map((color, i) => (
                      <button
                        aria-pressed={edit.tone === i}
                        aria-label={'项目样式' + (i + 1)}
                        type="button"
                        key={i}
                        onClick={() => change({ tone: i })}
                        style={{
                          background: color,
                          borderRadius: 20,
                          width: 24,
                          height: 24,
                          color: 'white',
                          justifyContent: 'center',
                        }}
                      >
                        {edit.tone === i ? '✓' : ''}
                      </button>
                    ))}
                  </div>
                )}
                <label>
                  {edit.type === 3 ? '项目简介' : '笔记或链接'}
                  <textarea
                    placeholder={edit.type === 3 ? '项目简介或重要链接…' : '补充笔记或链接…'}
                    value={edit.note}
                    onChange={(e) => change({ note: e.target.value })}
                  />
                </label>
                <footer>
                  {existing && (
                    <button
                      type="button"
                      onClick={() => {
                        put({ ...existing, archived: !existing.archived })
                        if (existing.id === id) leave()
                        E(null)
                      }}
                    >
                      {edit.archived ? (
                        <>
                          <Undo2 size={16} />
                          恢复
                        </>
                      ) : (
                        <>
                          <Archive size={16} />
                          归档
                        </>
                      )}
                    </button>
                  )}
                  {edit.archived && (
                    <button
                      type="button"
                      className="danger"
                      onClick={async () => {
                        if (
                          confirm('永久删除此条目？关联内容将解除归属。') &&
                          (await canRemoveProjects([edit]))
                        ) {
                          save(
                            data
                              .filter((x) => x.id !== edit.id)
                              .map((x) => (x.parent === edit.id ? { ...x, parent: '' } : x)),
                          )
                          E(null)
                        }
                      }}
                    >
                      <Trash2 size={16} />
                      删除
                    </button>
                  )}
                  <button className="primary">保存</button>
                </footer>
              </form>
            )}
            {existing && typeof edit === 'object' && !edit.archived && existing.type === 4 && (
              <>
                <h2>关联内容</h2>
                {children(edit.id).map(row)}
                <button
                  className="add"
                  onClick={() => {
                    if (edit.title.trim()) {
                      put(edit)
                      create(3, edit.id)
                    }
                  }}
                >
                  ＋ 保存并添加项目
                </button>
              </>
            )}
          </dialog>
        </div>
      )}
    </>
  )
}

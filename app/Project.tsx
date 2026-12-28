import type { Item, Create } from './types'
import Library from './Library'
import { listFiles } from './storage'
import { useState, useEffect } from 'react'
import Doc from './Doc'
import dynamic from 'next/dynamic'
const Writer = dynamic(() => import('./Writer'), { ssr: false, loading: () => <p>正在加载编辑器…</p> })
import {
  ArrowLeft,
  BookOpen,
  CircleDot,
  Files,
  History,
  Pencil,
  Plus,
  CalendarDays,
  FolderKanban,
} from 'lucide-react'

const template =
  '## 项目目标\n\n希望解决什么问题？\n\n## 范围与交付物\n\n- [ ] 第一项交付物\n- [ ] 第二项交付物\n\n## 验收标准\n\n如何判断项目已完成？\n\n## 重要链接\n\n[链接名称](https://example.com)'
const examples: Record<string, string> = {
  4: '## 项目目标\n\n让访客在一分钟内看懂我的工作方向，并找到有代表性的作品。\n\n## 首版范围\n\n| 页面 | 主要内容 |\n| --- | --- |\n| 首页 | 个人介绍、精选作品和联系方式 |\n| 作品详情 | 项目背景、设计过程和最终效果 |\n\n## 上线检查\n\n- [x] 确定配色和页面结构\n- [ ] 检查移动端布局\n- [ ] 验证所有作品链接',
  5: '## 学习目标\n\n用 App Router 独立完成一个小型应用。\n\n## 学习路径\n\n1. 路由与布局\n2. 服务端组件和客户端组件\n3. 数据获取与缓存\n\n[阅读 Next.js 文档](https://nextjs.org/docs)',
  6: '## 行程目标\n\n安排一次周末徒步，提前确认路线和往返交通。\n\n## 出发前确认\n\n- [ ] 确认集合地点和时间\n- [ ] 下载离线地图\n- [ ] 复核天气和装备',
}
export default function Project({
  project: p,
  area,
  items,
  stats,
  tone,
  back,
  edit,
  create,
  put,
  row,
}: {
  project: Item
  area?: Item
  items: Item[]
  stats: { tasks: Item[]; n: number; percent: number; state: string }
  tone: string
  back: () => void
  edit: (item: Item) => void
  create: Create
  put: (item: Item) => void
  row: (item: Item) => React.ReactNode
}) {
  const [tab, select] = useState(0)
  const [writing, write] = useState(false)

  const [filter, filterBy] = useState('全部')
  const [journal, log] = useState('')
  const [entry, choose] = useState<string | null>(null)
  const text = p.readme ?? (p.sample ? examples[p.id] : '') ?? ''
  const logs = p.logs || []
  const [count, setCount] = useState(0)
  useEffect(() => {
    listFiles(p.id)
      .then((list) => setCount(list.filter((x) => x.blob).length))
      .catch(() => {})
  }, [p.id])
  const files = items.filter((x) => x.type === 5)
  const tasks = stats.tasks.filter((x) => filter === '全部' || !!x.done === (filter === '已完成'))
  const tabs: [string, typeof BookOpen, number?][] = [
    ['概览', BookOpen],
    ['任务', CircleDot, stats.tasks.length],
    ['资料', Files, files.length + count],
    ['进展日志', History, logs.length],
  ]
  function saveLog() {
    if (!journal.trim()) return
    const record = { id: entry || String(Date.now()), text: journal.trim(), time: new Date().toISOString() }
    put({
      ...p,
      logs: entry ? logs.map((l) => (l.id === entry ? { ...l, text: record.text } : l)) : [record, ...logs],
    })
    log('')
    choose(null)
  }
  return (
    <div className="repo" style={{ '--tone': tone }}>
      <button onClick={back}>
        <ArrowLeft size={16} />
        返回列表
      </button>
      <div className="repoTitle">
        <FolderKanban size={25} color={tone} />
        <h1>{p.title}</h1>
        <button onClick={() => edit(p)}>
          <Pencil size={15} />
          编辑项目
        </button>
      </div>
      <nav>
        {tabs.map(([name, Icon, count], i) => (
          <button key={name} aria-current={tab === i ? 'page' : undefined} onClick={() => select(i)}>
            <Icon size={16} />
            {name}
            {count != null && <em>{count}</em>}
          </button>
        ))}
      </nav>
      <div className={writing && tab === 0 ? 'columns composing' : 'columns'}>
        <div className="content">
          {tab === 0 && (
            <section>
              <div className="bar">
                <BookOpen size={17} />
                README.md
                <button
                  onClick={() => {
                    write(!writing)
                  }}
                >
                  {writing ? (
                    '完成'
                  ) : (
                    <>
                      <Pencil size={15} />
                      编辑
                    </>
                  )}
                </button>
              </div>
              {writing && (
                <Writer
                  text={text}
                  Doc={Doc}
                  template={template}
                  change={(value) => put({ ...p, readme: value })}
                  done={() => write(false)}
                />
              )}
              {!writing &&
                (text ? (
                  <Doc text={text} />
                ) : (
                  <div className="blank">
                    <BookOpen size={30} />
                    <h3>写一份项目说明</h3>
                    <p>整理目标、交付物和验收标准，支持 Markdown 表格与清单。</p>
                    <button
                      className="primary"
                      onClick={() => {
                        write(true)
                      }}
                    >
                      开始编写
                    </button>
                  </div>
                ))}
            </section>
          )}
          {tab === 1 && (
            <section>
              <div className="bar">
                {['全部', '待完成', '已完成'].map((v) => (
                  <button className={filter === v ? 'active' : ''} key={v} onClick={() => filterBy(v)}>
                    {v}
                  </button>
                ))}
                <button onClick={() => create(2, p.id)}>
                  <Plus size={15} />
                  添加任务
                </button>
              </div>
              {tasks.length ? tasks.map(row) : <p>暂无符合条件的任务</p>}
            </section>
          )}
          {tab === 2 && (
            <Library id={p.id} notes={files} edit={edit} create={create} Doc={Doc} onCount={setCount} />
          )}
          {tab === 3 && (
            <>
              <section className="compose">
                <textarea
                  aria-label="进展记录"
                  value={journal}
                  onChange={(e) => log(e.target.value)}
                  placeholder="记录进展、遇到的问题、关键决策或下一步…"
                />
                <div className="flex">
                  {entry && (
                    <button
                      onClick={() => {
                        log('')
                        choose(null)
                      }}
                    >
                      取消
                    </button>
                  )}
                  <button disabled={!journal.trim()} className="primary" onClick={saveLog}>
                    {entry ? '保存修改' : '记录进展'}
                  </button>
                </div>
              </section>
              {logs.map((l) => (
                <section key={l.id} className="file">
                  <div className="bar">
                    {new Date(l.time).toLocaleString('zh-CN')}
                    <button
                      disabled={!!journal}
                      onClick={() => {
                        log(l.text)
                        choose(l.id)
                      }}
                    >
                      编辑
                    </button>
                  </div>
                  <Doc text={l.text} />
                </section>
              ))}
            </>
          )}
        </div>
        <div className="about">
          <h3>关于项目</h3>
          {p.note ? <Doc text={p.note} /> : <button onClick={() => edit(p)}>＋ 添加项目简介</button>}
          <div className="tags">
            {p.tags?.map((v) => (
              <small key={v}>#{v}</small>
            ))}
          </div>
          <div className="flex">
            <FolderKanban size={16} />
            {area?.title || '未关联领域'}
          </div>
          <div className="flex">
            <CalendarDays size={16} />
            {p.date ? p.date + ' 截止' : '未设置截止日期'}
          </div>
          <hr />
          <h3>任务进度</h3>
          <div className="flex">
            {stats.state} · {stats.n} / {stats.tasks.length}
            <strong>{stats.percent}%</strong>
          </div>
          <div className="track">
            <div style={{ width: stats.percent + '%' }} />
          </div>
          <button className="add" onClick={() => create(2, p.id)}>
            <Plus size={16} />
            添加任务
          </button>
        </div>
      </div>
    </div>
  )
}

import type { Item } from './types'

export function indexRows(rows: Item[]) {
  const map = new Map<string, Item>()
  if (!Array.isArray(rows)) throw Error('同步文件格式错误')
  for (const x of rows) {
    if (!x || !x.id || map.has(x.id) || x.sample ||
        ![x.id,x.parent,x.title,x.date,x.note,x.readme ?? ''].every(v => typeof v === 'string') ||
        ![1,2,3,4,5].includes(x.type) || !Number.isInteger(x.tone) ||
        (x.tags != null && !(Array.isArray(x.tags) && x.tags.every(t => typeof t === 'string'))) ||
        (x.logs != null && !(Array.isArray(x.logs) && x.logs.every(l => l &&
          [l.id,l.text,l.time].every(v => typeof v === 'string')))))
      throw Error('条目格式异常或编号重复，已停止同步')
    map.set(x.id,x)
  }
  return map
}

export function merge(base: Item[], local: Item[], remote: Item[],
  resolve: (a?: Item,b?: Item) => Item | undefined) {
  const before = indexRows(base), left = indexRows(local), right = indexRows(remote)
  const result: Item[] = []
  for (const id of new Set([...right.keys(), ...left.keys()])) {
    const a = left.get(id), b = right.get(id)
    const old = JSON.stringify(before.get(id)), l = JSON.stringify(a), r = JSON.stringify(b)
    const row = l === r || r === old ? a : l === old ? b : resolve(a,b)
    if (row) result.push(row)
  }
  return result
}

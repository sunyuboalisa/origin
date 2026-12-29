import { useEffect, useState, useRef } from 'react'
import type { Item } from './types'
import { merge } from './dav'
import { canRemoveProjects } from './storage'

type Reply = {status:number, tag:string|null, text:string}
declare global {
  interface Window {
    originDav?: (url:string,auth:string,body?:string,tag?:string)=>Promise<Reply>
  }
}

async function request(url:string, auth:string, body?:string, tag?:string):Promise<Reply> {
  try {
    if (window.originDav) return await window.originDav(url,auth,body,tag)
    if (location.hostname === '127.0.0.1' && location.protocol === 'http:') {
      const reply = await fetch('/api/dav', {
        method:'POST', headers:{Authorization:auth,'Content-Type':'application/json'},
        body:JSON.stringify({url,body,tag}), redirect:'error', signal:AbortSignal.timeout(30000)
      })
      if (reply.ok) return await reply.json()
      if (reply.status === 502) return {status:502,tag:null,text:''}
    }
    const headers = new Headers({Authorization:auth})
    if (body !== undefined) {
      headers.set('Content-Type','application/json')
      headers.set(tag ? 'If-Match' : 'If-None-Match',tag || '*')
    }
    const res = await fetch(url,{headers,body,method:body === undefined ? 'GET':'PUT',
      cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)})
    return {status:res.status,tag:res.headers.get('etag'),text:await res.text()}
  } catch {
    throw Error('连接失败，请检查目录地址和网络。网页版还需服务器允许跨域访问。')
  }
}

export default function DavSync({rows,storageKey,apply}:{
  rows:Item[], storageKey:string, apply:(items:Item[])=>void
}) {
  const [folder,setFolder] = useState('')
  const [user,setUser] = useState('')
  const [password,setPassword] = useState('')
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const mounted = useRef(false)
  useEffect(()=>{
    mounted.current = true
    setFolder(localStorage.getItem('dav-folder') || '')
    setUser(localStorage.getItem('dav-user') || '')
    return ()=>{mounted.current=false}
  },[])

  async function sync(){
    setBusy(true)
    setMessage('正在同步…')
    try {
      const url = URL.canParse(folder.trim()) ? new URL(folder.trim()) : null
      if (!url || url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
        throw Error('请填写 HTTPS 目录地址，不含账号、密码或查询参数')
      url.pathname = url.pathname.replace(/\/*$/, '/') + 'origin-v1.json'
      const auth = 'Basic '+btoa(Array.from(new TextEncoder().encode(user+':'+password),v=>String.fromCharCode(v)).join(''))
      const key = 'dav-base:'+JSON.stringify([url.href,user])
      const original = JSON.stringify(rows)
      function check(){
        if (!mounted.current || (localStorage.getItem(storageKey) ?? '[]') !== original)
          throw Error('本地内容有变化，请刷新后重新同步')
      }
      check()
      const saved = localStorage.getItem(key)
      const res = await request(url.href,auth)
      check()
      const create = res.status === 404
      if (create && saved) throw Error('远端文件已丢失，请先检查目录或恢复文件')
      if (!create && res.status !== 200) throw Error('读取失败，HTTP '+res.status)
      const file = create ? {version:1,items:[]} : JSON.parse(res.text)
      if (file?.version !== 1) throw Error('无法识别同步文件版本')
      const next = merge(JSON.parse(saved || '[]'),rows,file.items,(a,b)=>{
        const label = '双方都改动了「'+(a || b)?.title+'」。'
        if (confirm(label+'确定保留本机版本'+(a?'':'（已删除）')+'？取消后可选远端。')) return a
        if (confirm('保留远端版本'+(b?'':'（已删除）')+'？取消将停止同步。')) return b
        throw Error('已取消同步')
      })
      const removed = rows.filter(x=>!next.some(y=>y.id===x.id && y.type===x.type))
      if (removed.length && !(await canRemoveProjects(removed))) throw Error('请先处理本地项目文件')
      const deleted = file.items.filter((x:Item)=>!next.some(y=>y.id===x.id)).length
      if ((!saved || deleted || removed.length) && !confirm(
        '同步到 '+url.href+'\n远端文件为明文，请先确认已禁止匿名读写。\n合并后共 '+next.length+' 条，本机移除 '+removed.length+' 条，远端移除 '+deleted+' 条。继续？'))
        throw Error('已取消同步')
      check()
      const value = JSON.stringify(next)
      localStorage.setItem('dav-folder',folder)
      localStorage.setItem('dav-user',user)
      if (create || value !== JSON.stringify(file.items)) {
        if (!create && !/^"[^"]*"$/.test(res.tag || '')) throw Error('缺少强 ETag，无法安全写入。网页版需允许读取 ETag。')
        const put = await request(url.href,auth,JSON.stringify({version:1,items:next}),res.tag || undefined)
        if (put.status===412) throw Error('其他设备刚更新了数据，请重新同步')
        if (![200,201,204].includes(put.status)) throw Error('写入失败，HTTP '+put.status)
      }
      check()
      localStorage.setItem(storageKey,value)
      apply(next)
      localStorage.setItem(key,value)
      setMessage('同步完成，共 '+next.length+' 条 · '+new Date().toLocaleTimeString())
    } catch(e) {
      setMessage(e instanceof SyntaxError ? '同步文件不是有效 JSON' :
        e instanceof DOMException ? '本地存储失败，请检查空间后重试' : (e as Error).message)
    } finally {setBusy(false)}
  }
  return <>
    <h3>WebDAV 同步</h3>
    <p>同步工作台条目、项目说明和日志。附件与主题留在本机。请使用私有目录，远端 JSON 未加密。关闭设置后忘记密码。</p>
    <fieldset disabled={busy} style={{display:'grid',gap:10,border:0,padding:0,margin:0,minWidth:0}}>
      <label>已有目录<input value={folder} placeholder="https://example.com/dav/" onChange={e=>setFolder(e.target.value)}/></label>
      <label>账号<input value={user} onChange={e=>setUser(e.target.value)}/></label>
      <label>密码或应用密码<input type="password" autoComplete="off" value={password} onChange={e=>setPassword(e.target.value)}/></label>
      <button className="primary" style={{justifySelf:'start'}} disabled={!folder || !user || !password} onClick={sync}>立即同步</button>
    </fieldset>
    <p role="status">{message}</p>
  </>
}

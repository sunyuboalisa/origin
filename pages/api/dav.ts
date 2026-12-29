import type { NextApiRequest, NextApiResponse } from 'next'

export const config = { api: { bodyParser: { sizeLimit: '10mb' } } }

export default async function dav(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store')
  const { host, origin, authorization } = req.headers
  if (req.method !== 'POST' || !/^127\.0\.0\.1:\d+$/.test(host || '') ||
      origin !== 'http://' + host || req.socket.remoteAddress !== '127.0.0.1' ||
      !authorization?.startsWith('Basic ')) return res.status(403).end()
  const target = process.env.ORIGIN_DAV_FILE
  if (!target?.startsWith('https://') || target !== req.body?.url) return res.status(404).end()
  const { body, tag } = req.body
  const headers = new Headers({ Authorization: authorization })
  if (body !== undefined) {
    if (typeof body !== 'string' || (tag !== undefined && !/^"[^"]*"$/.test(tag)))
      return res.status(400).end()
    headers.set('Content-Type', 'application/json')
    headers.set(tag ? 'If-Match' : 'If-None-Match', tag || '*')
  }
  try {
    const reply = await fetch(target, { method: body === undefined ? 'GET' : 'PUT',
      headers, body, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(25000) })
    res.json({ status: reply.status, tag: reply.headers.get('etag'),
      text: body === undefined && reply.status === 200 ? await reply.text() : '' })
  } catch {
    res.status(502).end()
  }
}

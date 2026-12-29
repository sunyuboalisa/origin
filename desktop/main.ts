import { app, BrowserWindow, dialog, Menu, net, protocol, session, shell } from 'electron'
import { autoUpdater } from 'electron-updater'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ipcMain } from 'electron'

const home = 'origin-app://local/'
ipcMain.handle('origin-dav', async (event, url: string, auth: string, body?: string, tag?: string) => {
  if (!event.senderFrame?.url.startsWith(home) || new URL(url).protocol !== 'https:' ||
      !url.endsWith('/origin-v1.json')) throw Error('Invalid WebDAV request')
  const headers = new Headers({ Authorization: auth })
  if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
    headers.set(tag ? 'If-Match' : 'If-None-Match', tag || '*')
  }
  const response = await fetch(url, { method: body === undefined ? 'GET' : 'PUT',
    headers, body, redirect: 'error', signal: AbortSignal.timeout(30000) })
  return { status: response.status, tag: response.headers.get('etag'), text: await response.text() }
})
const releases = 'https://github.com/sunyuboalisa/origin/releases/latest'
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'origin-app',
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
])

let busy = false
let downloaded = false
async function checkUpdates(manual: boolean) {
  if (busy || !app.isPackaged) return
  busy = true
  try {
    const automatic = process.platform === 'win32' || (process.platform === 'linux' && !!process.env.APPIMAGE)
    let version: string | undefined
    if (automatic) {
      const result = await autoUpdater.checkForUpdates()
      if (result?.isUpdateAvailable) version = result.updateInfo.version
    } else {
      const response = await net.fetch('https://api.github.com/repos/sunyuboalisa/origin/releases/latest')
      if (!response.ok) throw new Error('Release unavailable')
      const tag = ((await response.json()) as { tag_name: string }).tag_name
      if (
        /^v\d+\.\d+\.\d+$/.test(tag) &&
        tag.slice(1).localeCompare(app.getVersion(), 'en', { numeric: true }) > 0
      )
        version = tag.slice(1)
    }
    if (!version) {
      if (manual) await dialog.showMessageBox({ message: '当前已是最新版本 v' + app.getVersion() })
      return
    }
    const answer = await dialog.showMessageBox({
      message: '发现原点新版本 v' + version,
      buttons: [automatic ? (downloaded ? '重启安装' : '下载更新') : '查看下载页', '稍后'],
      cancelId: 1,
    })
    if (answer.response !== 0) return
    if (!automatic) return await shell.openExternal(releases)
    if (!downloaded) {
      await autoUpdater.downloadUpdate()
      downloaded = true
      const install = await dialog.showMessageBox({
        message: '更新已下载，请先保存工作。',
        buttons: ['重启安装', '稍后'],
        cancelId: 1,
      })
      if (install.response !== 0) return
    }
    autoUpdater.quitAndInstall()
  } catch {
    if (manual) await dialog.showMessageBox({ message: '更新失败，请检查网络或稍后重试。' })
  } finally {
    busy = false
  }
}

function openWindow() {
  const win = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 640,
    minHeight: 480,
    title: '原点',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(home)) event.preventDefault()
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  void win.loadURL(home)
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0]
    win?.restore()
    win?.focus()
  })
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
  app.whenReady().then(() => {
    const root = path.join(app.getAppPath(), 'web')
    protocol.handle('origin-app', (request) => {
      const url = new URL(request.url)
      if (url.host !== 'local') return new Response(null, { status: 403 })
      const file = path.resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
      if (!file.startsWith(root + path.sep)) return new Response(null, { status: 403 })
      return net.fetch(pathToFileURL(file).href)
    })
    session.defaultSession.setPermissionRequestHandler((_web, _permission, done) => done(false))
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        {
          label: '原点',
          submenu: [
            { label: '原点 v' + app.getVersion(), enabled: false },
            { label: '检查更新…', click: () => void checkUpdates(true) },
            { label: '下载与发行说明', click: () => void shell.openExternal(releases) },
            { role: 'quit' },
          ],
        },
        { role: 'editMenu' },
        { role: 'viewMenu' },
        { role: 'windowMenu' },
      ]),
    )
    openWindow()
    app.on('activate', () => {
      if (!BrowserWindow.getAllWindows().length) openWindow()
    })
    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = false
    autoUpdater.on('error', () => console.warn('更新服务不可用'))
    setTimeout(() => void checkUpdates(false), 10000)
  })
}

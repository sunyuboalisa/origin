import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('originDav', (...args: unknown[]) =>
  ipcRenderer.invoke('origin-dav', ...args))

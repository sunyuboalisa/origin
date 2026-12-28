export interface Item {
  id: string
  type: number
  title: string
  parent: string
  date: string
  tone: number
  note: string
  done?: boolean
  archived?: boolean
  sample?: boolean
  tags?: string[]
  tagText?: string
  readme?: string
  logs?: { id: string; text: string; time: string }[]
}
export type Create = (type?: number, parent?: string) => void
export type DocView = React.ComponentType<{ text: string }>
export interface UploadEntry {
  name: string
  blob?: Blob
}
export interface Entry extends UploadEntry {
  project: string
  parent: string
  path: string
  created: number
}
declare module 'react' {
  interface CSSProperties {
    '--tone'?: string
  }
}

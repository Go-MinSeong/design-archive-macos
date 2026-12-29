export interface Entry {
  path: string
  source: 'design' | 'installed' | 'icon' | 'skill'
  relative: string
  app?: string
  modified: number
  bytes: number
  width?: number
  height?: number
  body?: string
  problem?: string
}

export interface Catalog {
  root?: string
  sample: boolean
  links: string[]
  entries: Entry[]
  warnings: string[]
}

export type Section = 'system' | 'theme' | 'code' | 'icon' | 'art' | 'motion' | 'skill' | 'reference'
export type Page = 'home' | 'all' | Section
export const locale = typeof window === 'undefined' ? 'en' : (window.archiveLocale ?? 'en')
export const t = (ko: string, en: string) => (locale === 'ko' ? ko : en)
export const titles = {
  home: t('둘러보기', 'Overview'),
  all: t('전체 자료', 'All files'),
  system: t('디자인 시스템', 'Design system'),
  code: t('디자인 코드', 'Components'),
  theme: t('테마', 'Themes'),
  icon: t('앱 아이콘', 'App icons'),
  art: t('일러스트', 'Artwork'),
  motion: t('모션', 'Motion'),
  skill: t('디자인 스킬', 'Skills'),
  reference: t('사용 범위', 'Usage notes'),
}
export const sources = {
  design: t('디자인 폴더', 'Library folder'),
  installed: t('설치된 앱', 'Linked app'),
  icon: t('연결한 아이콘', 'Linked icon'),
  skill: t('스킬 원문', 'Linked skill'),
}

export interface Item extends Entry {
  title: string
  section: Section
  ext: string
  type: 'image' | 'movie' | 'document' | 'code' | 'package' | 'other'
  group: string
  note: string
  search: string
  usage: string
  poster?: Entry
  scene?: { width: number; height: number; fps: number; duration: number }
}
export interface Palette {
  name: string
  tokens: Record<string, string>
  file: Item
}

declare global {
  interface Window {
    archiveLocale?: string
    webkit: {
      messageHandlers: {
        archive: { postMessage: (message: { action: string; value: string }) => Promise<string> }
      }
    }
  }
}

export function native(action: string, value = '') {
  return window.webkit.messageHandlers.archive.postMessage({ action, value })
}

export function displaySize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return Math.ceil(bytes / 1024) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

export function resolution(item: Item) {
  const { width, height } = item.scene ?? item
  return width && height ? width + ' × ' + height : ''
}

export function filename(item: Entry) {
  return item.relative.split('/').at(-1)!
}
export function folder(item: Entry) {
  return item.relative.split('/').slice(0, -1).join('/')
}
export function modifiedDate(item: Item) {
  return new Date(item.modified * 1000).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function typeOf(ext: string): Item['type'] {
  if (/^(png|jpe?g|heic|ico|icns|svg|webp|tiff?|gif|bmp|avif)$/i.test(ext)) return 'image'
  if (/^(mp4|mov|m4v|webm)$/i.test(ext)) return 'movie'
  if (/^(md|txt|json|css)$/i.test(ext)) return 'document'
  if (ext === 'ZIP') return 'package'
  return 'other'
}

function category(entry: Entry, type: Item['type']): Section {
  const path = entry.relative
  if (entry.source === 'skill' || filename(entry).toLowerCase() === 'skill.md') return 'skill'
  if (entry.app) return 'icon'
  if (path.startsWith('design-code/')) return 'code'
  if (path.startsWith('skills/') || path.startsWith('skill-packages/')) return 'skill'
  if (type === 'image' && (/^icons?\//i.test(path) || /\.icns$/i.test(path))) return 'icon'
  if (path.startsWith('themes/')) return 'theme'
  if (path.startsWith('motion/') || type === 'movie') return 'motion'
  if (['asset-rights-register.md', 'USAGE.md', 'usage.json'].includes(path)) return 'reference'
  if (type === 'image' || /^(art|illustrations|일러스트)\//i.test(path)) return 'art'
  return 'system'
}

// Only exact paths in the connected folder inherit the author's notes.
function usageNotes(entries: Entry[]) {
  const json = entries.find((e) => e.source === 'design' && e.relative === 'usage.json')?.body
  const notes = new Map<string, string>()
  if (json) {
    try {
      const data = JSON.parse(json)
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        for (const [path, text] of Object.entries(data)) {
          if (typeof text === 'string' && text.trim()) notes.set(path.normalize(), text.trim())
        }
      }
    } catch {
      // Show the raw file under Usage notes and keep every asset unclassified.
    }
  }
  return notes
}

function sceneInfo(config?: Entry): Item['scene'] {
  if (!config?.body) return
  try {
    const data = JSON.parse(config.body)
    if ([data.width, data.height, data.duration, data.fps].every((n) => Number.isFinite(n) && n > 0))
      return data
  } catch {
    return
  }
}

export function buildItems(entries: Entry[]): Item[] {
  const byPath = new Map(entries.filter((e) => e.source === 'design').map((e) => [e.relative, e]))
  const notes = usageNotes(entries)
  const items = entries.map((entry): Item => {
    const { relative, source } = entry
    const name = filename(entry)
    const ext = name.includes('.') ? name.split('.').at(-1)!.toUpperCase() : t('파일', 'File')
    let type = typeOf(ext)
    const section = category(entry, type)
    const stem = name.replace(/\.[^.]+$/, '')
    const dir = folder(entry)
    const heading = entry.body?.match(/^#\s+(.+)$/m)?.[1].trim()
    let title = ext === 'MD' && heading ? heading : stem
    let note = ''
    let group = dir
    let poster: Entry | undefined
    let scene: Item['scene']
    if (section === 'code') {
      const readme = byPath.get(dir + '/README.md')
      if (/^(TSX?|JSX?|CSS|HTML)$/.test(ext)) type = 'code'
      note = name === 'README.md' ? t('사용법과 출처', 'Guide') : name
      title = readme?.body?.match(/^#\s+(.+)$/m)?.[1].trim() || dir.split('/').at(-1)!
      if (type === 'movie') poster = byPath.get(dir + '/preview.png')
    } else if (section === 'skill' && name.toLowerCase() === 'skill.md') {
      title =
        entry.body?.match(/^name:\s*(.+)$/m)?.[1].trim() || heading || entry.path.split('/').at(-2) || stem
      note = name
    } else if (section === 'icon') {
      const subfolder = dir.split('/').length > 1 && /^icons?\//i.test(dir)
      title = entry.app || (subfolder ? dir.split('/').at(-1)! : stem)
      group = entry.app ? entry.path : subfolder ? dir : [dir, stem].join('/')
      note = name
    } else if (section === 'motion') {
      const prefix = dir ? dir + '/' : ''
      group = dir || t('모션', 'Motion')
      if (type === 'movie') {
        scene = sceneInfo(byPath.get(prefix + 'scene_config.json'))
        poster = byPath.get(prefix + stem + '-poster.png') ?? byPath.get(prefix + 'poster.png')
        note = scene ? scene.duration + 's · ' + scene.fps + ' fps' : ext
      }
    }
    const usage = (source === 'design' && notes.get(relative)) || t('사용 범위 미기록', 'No usage note')
    const search = [
      title,
      group,
      note,
      relative,
      entry.app,
      titles[section],
      sources[source],
      entry.body,
      usage,
    ]
      .join(' ')
      .normalize()
      .toLowerCase()
    return { ...entry, section, title, type, ext, note, group, search, usage, poster, scene }
  })
  return items.sort((a, b) => a.relative.localeCompare(b.relative, locale, { numeric: true }))
}

// Bundle by folder, even if two collections have the same display title.
export function codeSets(items: Item[]) {
  const groups = new Map<string, Item[]>()
  for (const item of items) {
    if (item.section !== 'code') continue
    if (!groups.has(item.group)) groups.set(item.group, [])
    groups.get(item.group)!.push(item)
  }
  function rank(item: Item) {
    if (item.type === 'movie') return 0
    if (item.type === 'image') return filename(item) === 'preview.png' ? 1 : 2
    if (filename(item) === 'README.md') return 3
    if (/^example\./i.test(filename(item))) return 6
    if (item.ext === 'CSS') return 5
    return 4
  }
  return Array.from(groups.values(), (files) => files.sort((a, b) => rank(a) - rank(b)))
}

export function palettes(items: Item[]) {
  const result: Palette[] = []
  for (const file of items.filter((i) => i.section === 'theme' && i.body)) {
    let current: Palette = { file, name: file.title, tokens: {} }
    for (const line of file.body!.split('\n')) {
      const heading = /^##\s+(.+?)(?:\s+[—-]\s+.*)?$/.exec(line)
      if (heading) current = { file, name: heading[1].trim(), tokens: {} }
      const token = /^\|\s*([\w-]+)\s*\|\s*(#[\da-f]{6})\s*\|/i.exec(line)
      if (!token) continue
      if (!Object.keys(current.tokens).length) result.push(current)
      current.tokens[token[1]] = token[2].toUpperCase()
    }
  }
  return result
}

export function sortIcons(group: Item[]) {
  return group.sort((a, b) => a.relative.localeCompare(b.relative, locale, { numeric: true }))
}

export function iconSets(items: Item[]) {
  const sets = new Map<string, Item[]>()
  for (const item of items.filter((i) => i.section === 'icon')) {
    if (!sets.has(item.group)) sets.set(item.group, [])
    sets.get(item.group)!.push(item)
  }
  return Array.from(sets.values()).map(sortIcons)
}

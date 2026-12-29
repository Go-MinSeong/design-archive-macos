import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Archive,
  BookOpen,
  Boxes,
  ChevronDown,
  CircleAlert,
  Clapperboard,
  CodeXml,
  FolderOpen,
  GalleryHorizontalEnd,
  Grid2X2,
  Image,
  LayoutGrid,
  List,
  LockKeyhole,
  Palette,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  buildItems,
  locale,
  t,
  codeSets,
  displaySize,
  filename,
  iconSets,
  native,
  palettes,
  resolution,
  sources,
  titles,
  type Catalog,
  type Item,
  type Page,
} from './library'
import { Contents, Label, Picture, Rows, type Open } from './views'
import { Detail, useModal, type Selection } from './detail'
import './style.css'
import './detail.css'

document.documentElement.lang = locale

const navigation = [
  [
    ['home', LayoutGrid],
    ['all', Archive],
  ],
  [
    ['system', BookOpen],
    ['code', CodeXml],
    ['theme', Palette],
    ['icon', Grid2X2],
    ['art', Image],
    ['motion', Clapperboard],
    ['skill', Boxes],
  ],
  [['reference', ShieldCheck]],
] as const
const formats = {
  all: t('모든 형식', 'All formats'),
  image: t('이미지', 'Images'),
  movie: t('영상', 'Videos'),
  document: t('문서', 'Documents'),
  code: t('코드', 'Code'),
  package: t('패키지', 'Archives'),
  other: t('기타', 'Other'),
}
const groups = { all: t('모든 위치', 'All sources'), ...sources }
const sorts = { name: t('이름순', 'Name'), date: t('최근 수정순', 'Modified'), size: t('크기순', 'Size') }
const initialFilter = { type: 'all', source: 'all', sort: 'name' }

function Settings({
  catalog,
  close,
  refresh,
}: {
  catalog?: Catalog
  close: () => void
  refresh: () => Promise<void>
}) {
  const modal = useModal(close)
  const [appearance, setAppearance] = useState('system')
  const [path, setPath] = useState(catalog?.root ?? '')
  const [version, setVersion] = useState('')
  const [warning, setWarning] = useState('')
  const [busy, setBusy] = useState(false)
  const error = (e: unknown) => setWarning(String(e))
  useEffect(() => setPath(catalog?.root ?? ''), [catalog?.root])
  useEffect(() => {
    native('appearance').then(setAppearance).catch(error)
    native('version').then(setVersion).catch(error)
  }, [])
  async function change(action: string, value = '') {
    setBusy(true)
    setWarning('')
    try {
      if (await native(action, value)) await refresh()
    } catch (err) {
      error(err)
    } finally {
      setBusy(false)
    }
  }
  return (
    <dialog {...modal} className="settings" aria-labelledby="settings-title">
      <div>
        <header className="modal-head">
          <h2 id="settings-title">{t('설정', 'Settings')}</h2>
          <button className="bare" aria-label={t('닫기', 'Close')} onClick={close}>
            <X />
          </button>
        </header>
        <div className="settings-body">
          <div className="setting">
            <strong>{t('화면 모드', 'Appearance')}</strong>
            <div className="segmented">
              {Object.entries({
                system: t('시스템', 'System'),
                light: t('라이트', 'Light'),
                dark: t('다크', 'Dark'),
              }).map(([key, label]) => (
                <button
                  key={key}
                  aria-pressed={key === appearance}
                  onClick={() => native('appearance', key).then(setAppearance).catch(error)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void change('folder', path)
            }}
          >
            <div className="setting">
              <label htmlFor="path">{t('디자인 폴더', 'Library folder')}</label>
              {catalog?.root && (
                <button type="button" className="link" disabled={busy} onClick={() => change('unlinkFolder')}>
                  {t('연결 해제', 'Disconnect')}
                </button>
              )}
            </div>
            <div>
              <input
                id="path"
                placeholder={t('폴더 경로', 'Folder path')}
                value={path}
                onChange={(e) => setPath(e.target.value)}
              />
              <button className="secondary" disabled={busy}>
                <FolderOpen size={16} />
                {t('폴더 선택', 'Choose folder')}
              </button>
            </div>
            <p>
              {t(
                '선택한 폴더와 하위 폴더를 읽습니다. 파일은 원래 위치에 남습니다.',
                'Files are read in place, including those in subfolders.',
              )}
            </p>
          </form>
          <div className="setting">
            <strong>{t('앱과 파일', 'Apps and files')}</strong>
            <button className="secondary" disabled={busy} onClick={() => change('link')}>
              {t('파일 연결', 'Link files')}
            </button>
          </div>
          <p>
            {t(
              '앱의 ICNS 아이콘, 개별 아이콘 이미지, SKILL.md를 연결할 수 있습니다.',
              'Link apps with ICNS icons, individual icon images or SKILL.md files.',
            )}
          </p>
          {catalog?.links.map((link, i) => (
            <div key={link} className="setting linked-file">
              <span>{link}</span>
              <button className="link" disabled={busy} onClick={() => change('unlink', String(i))}>
                {t('연결 해제', 'Disconnect')}
              </button>
            </div>
          ))}
          <p>
            {catalog?.sample
              ? t(
                  '지금은 예제를 보고 있습니다. 폴더나 파일을 연결하면 내 자료로 전환됩니다.',
                  'You are viewing examples. Connect a folder or file to switch to your library.',
                )
              : t(
                  '모든 연결을 해제하면 예제가 다시 표시됩니다.',
                  'Disconnect all sources to return to the examples.',
                )}
          </p>
          {warning && <p role="alert">{warning}</p>}
          <div className="version">Design Archive Viewer {version}</div>
        </div>
      </div>
    </dialog>
  )
}

function Gallery({ items, open }: { items: Item[]; open: Open }) {
  return (
    <div className="art-grid results">
      {items.map((item) => {
        const image = item.type === 'image' ? item : item.poster
        return (
          <button
            className={'art-tile ' + item.section}
            key={item.path}
            title={item.path}
            onClick={() => open(item, items)}
          >
            <span className="art-image">
              {image ? <Picture entry={image} /> : <Label item={item} detail />}
            </span>
            <span className="caption">
              <strong>{item.title}</strong>
              <small>{item.ext}</small>
            </span>
            <small>
              {item.section === 'icon' || item.section === 'code' || item.source === 'skill'
                ? item.note
                : resolution(item) || filename(item)}{' '}
              · {displaySize(item.bytes)}
            </small>
          </button>
        )
      })}
    </div>
  )
}

function Filters({ values, set }: { values: typeof initialFilter; set: (f: typeof initialFilter) => void }) {
  function option(key: keyof typeof initialFilter, options: Record<string, string>, label: string) {
    return (
      <label className="filter">
        {options[values[key]]}
        <ChevronDown size={14} />
        <select
          aria-label={label}
          value={values[key]}
          onChange={(e) => set({ ...values, [key]: e.target.value })}
        >
          {Object.entries(options).map(([id, name]) => (
            <option value={id} key={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <div className="filters">
      {option('type', formats, t('파일 형식', 'Format'))}
      {option('source', groups, t('자료 위치', 'Source'))}
      {option('sort', sorts, t('정렬', 'Sort'))}
    </div>
  )
}

function App() {
  const [catalog, setCatalog] = useState<Catalog>()
  const [page, setPage] = useState<Page>('home')
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(initialFilter)
  const [grid, setGrid] = useState(false)
  const [settings, setSettings] = useState(false)
  const [history, setHistory] = useState<Selection[]>([])
  const [loading, setLoading] = useState(true)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const request = useRef(0)
  const timer = useRef<number>(undefined)
  const search = useRef<HTMLInputElement>(null)
  const main = useRef<HTMLElement>(null)
  const items = useMemo(() => buildItems(catalog?.entries ?? []), [catalog])
  const themes = useMemo(() => palettes(items), [items])
  const text = query.trim().normalize().toLowerCase()
  const library = page === 'all' || !!text
  const selection = history.at(-1)
  const notice = (value: string) => {
    setToast(value)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 2400)
  }

  async function load(manual = false) {
    const id = ++request.current
    try {
      if (manual) setLoading(true)
      const next = JSON.parse(await native('scan')) as Catalog
      if (id !== request.current) return
      setCatalog(next)
      setHistory((prev) => {
        if (!prev.length) return prev
        const updated = new Map(next.entries.map((e) => [e.path, e]))
        if (
          prev.some(({ sequence }) =>
            sequence.some((item) => updated.get(item.path)?.modified !== item.modified),
          )
        )
          return []
        return prev
      })
      setError('')
      if (manual)
        notice(
          t(
            '자료 ' + next.entries.length + '개를 확인했습니다.',
            'Refreshed ' + next.entries.length + ' files',
          ),
        )
    } catch (e) {
      if (id === request.current) {
        setHistory([])
        setCatalog(undefined)
        setError(String(e))
      }
    } finally {
      if (id === request.current) setLoading(false)
    }
  }

  function go(next: Page) {
    setQuery('')
    setFilters(initialFilter)
    setPage(next)
    setHistory([])
    main.current?.scrollTo(0, 0)
  }

  const open: Open = (item, sequence, theme) => {
    setHistory((prev) => {
      const entry = { item, sequence: sequence ?? [item], theme }
      return sequence ? [...prev.slice(0, -1), entry] : [...prev, entry]
    })
  }

  useEffect(() => {
    void load()
    const waitHint = window.setTimeout(() => setWaiting(true), 2500)
    function showSettings() {
      setHistory([])
      setSettings(true)
    }
    function focusSearch() {
      setHistory([])
      setSettings(false)
      requestAnimationFrame(() => {
        search.current?.focus()
        search.current?.select()
      })
    }
    function key(e: KeyboardEvent) {
      if (e.metaKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        focusSearch()
      }
    }
    const refresh = () => void load()
    window.addEventListener('search', focusSearch)
    window.addEventListener('settings', showSettings)
    window.addEventListener('refresh', refresh)
    window.addEventListener('keydown', key)
    return () => {
      window.clearTimeout(waitHint)
      window.removeEventListener('search', focusSearch)
      window.removeEventListener('settings', showSettings)
      window.removeEventListener('refresh', refresh)
      window.removeEventListener('keydown', key)
    }
  }, [])
  useEffect(() => {
    main.current?.scrollTo(0, 0)
  }, [filters, query])

  const matches = useMemo(() => {
    const result = items.filter(
      (i) =>
        (filters.type === 'all' || i.type === filters.type) &&
        (filters.source === 'all' || i.source === filters.source) &&
        text.split(/\s+/).every((word) => i.search.includes(word)),
    )
    const rank = (i: Item) =>
      i.title.toLowerCase().includes(text) ? 0 : i.relative.toLowerCase().includes(text) ? 1 : 2
    return result.sort((a, b) => {
      if (filters.sort === 'date') return b.modified - a.modified
      if (filters.sort === 'size') return b.bytes - a.bytes
      return rank(a) - rank(b) || a.title.localeCompare(b.title, locale, { numeric: true })
    })
  }, [items, filters, text])
  const counts = useMemo(
    () => ({
      all: items.length,
      system: items.filter((i) => i.section === 'system').length,
      code: codeSets(items).length,
      theme: themes.length || items.filter((i) => i.section === 'theme').length,
      icon: iconSets(items).length,
      art: items.filter((i) => i.section === 'art' && i.type === 'image').length,
      motion: items.filter((i) => i.section === 'motion' && i.type === 'movie').length,
      skill: items.filter((i) => i.section === 'skill').length,
    }),
    [items, themes],
  )
  const issues = [error, ...(catalog?.warnings ?? [])].filter(Boolean)
  const hasData = library
    ? matches.length > 0
    : page === 'home'
      ? !!items.length
      : items.some((i) => i.section === page)
  const copy = async (value: string, label: string) => {
    try {
      await native('copy', value)
      notice(t(label + ' 복사됨', 'Copied · ' + label))
    } catch (e) {
      notice(String(e))
      throw e
    }
  }
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="traffic" />
        <div className="brand">
          <span>
            <GalleryHorizontalEnd strokeWidth={2.1} />
          </span>
          Design Archive
        </div>
        <nav>
          {navigation.map((links, idx) => (
            <div className="nav-group" key={idx}>
              {links.map(([key, Icon]) => (
                <button
                  key={key}
                  aria-current={(text ? 'all' : page) === key ? 'page' : undefined}
                  onClick={() => go(key)}
                >
                  <Icon />
                  <span>{titles[key]}</span>
                  {key !== 'home' && key !== 'reference' && <small>{counts[key]}</small>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button onClick={() => setSettings(true)}>
            <Settings2 />
            {t('설정', 'Settings')}
          </button>
          <button
            className="local"
            title={catalog?.root}
            onClick={() =>
              catalog?.root ? native('showRoot').catch((e) => notice(String(e))) : setSettings(true)
            }
          >
            <LockKeyhole />
            {catalog?.sample
              ? t('예제 라이브러리', 'Example library')
              : catalog?.root
                ? t('Finder에서 보기', 'Show in Finder')
                : t('연결된 파일', 'Linked files')}
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header className="top">
          <h1>{text ? t('검색 결과', 'Search') : titles[page]}</h1>
          {library && <span className="total">{matches.length}</span>}
          {catalog?.sample && page === 'home' && !text && (
            <button className="connect-button" onClick={() => setSettings(true)}>
              <FolderOpen size={15} />
              {t('내 폴더 연결', 'Connect folder')}
            </button>
          )}
          <div className="search">
            <Search size={16} />
            <input
              ref={search}
              type="text"
              aria-label={t('전체 자료 검색', 'Search all files')}
              placeholder={t('이름, 내용, 색상 검색', 'Names, text, colors')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return
                if (e.key === 'Escape') {
                  setQuery('')
                  search.current?.blur()
                }
                if (e.key === 'Enter' && text && matches[0]) {
                  e.preventDefault()
                  open(matches[0], matches)
                }
              }}
            />
            {query ? (
              <button
                aria-label={t('검색어 지우기', 'Clear search')}
                onClick={() => {
                  setQuery('')
                  search.current?.focus()
                }}
              >
                <X size={15} />
              </button>
            ) : (
              <kbd>⌘K</kbd>
            )}
          </div>
          <button
            className="bare refresh"
            disabled={loading}
            onClick={() => load(true)}
            title={t('새로고침 (⌘R)', 'Refresh (⌘R)')}
            aria-label={t('새로고침', 'Refresh')}
          >
            <RefreshCw />
          </button>
        </header>
        <main ref={main}>
          {issues.length > 0 && (
            <div className="notice" role="alert">
              <CircleAlert size={18} />
              <div>
                {issues.map((message, i) => (
                  <p key={i}>{message}</p>
                ))}
                <button onClick={() => setSettings(true)}>{t('폴더 설정', 'Library settings')}</button>
                <button onClick={() => load(true)}>{t('다시 시도', 'Try again')}</button>
              </div>
            </div>
          )}
          {library && (
            <div className="controls">
              <Filters values={filters} set={setFilters} />
              <div className="segmented">
                <button
                  title={t('목록', 'List')}
                  aria-label={t('목록', 'List')}
                  aria-pressed={!grid}
                  onClick={() => setGrid(false)}
                >
                  <List />
                </button>
                <button
                  title={t('격자', 'Grid')}
                  aria-label={t('격자', 'Grid')}
                  aria-pressed={grid}
                  onClick={() => setGrid(true)}
                >
                  <LayoutGrid />
                </button>
              </div>
            </div>
          )}
          {loading && !catalog ? (
            <p className="loading" role="status">
              {waiting
                ? t(
                    '디자인 폴더를 읽고 있습니다. macOS 접근 요청이 표시되면 허용해 주세요.',
                    'Reading your folder. Check for a macOS access request.',
                  )
                : t('디자인 자료를 불러오는 중…', 'Loading library…')}
            </p>
          ) : !hasData ? (
            <div className="empty">
              <Search />
              <h2>
                {library
                  ? t('일치하는 자료가 없습니다', 'No matches')
                  : t('표시할 자료가 없습니다', 'No files to show')}
              </h2>
              {library ? (
                <button className="secondary" onClick={() => go('all')}>
                  {t('검색과 필터 지우기', 'Clear search and filters')}
                </button>
              ) : (
                <button className="secondary" onClick={() => setSettings(true)}>
                  {t('폴더 설정', 'Library settings')}
                </button>
              )}
            </div>
          ) : library ? (
            grid ? (
              <Gallery items={matches} open={open} />
            ) : (
              <Rows items={matches} open={open} />
            )
          ) : (
            <Contents {...{ page, items, themes, go, open }} />
          )}
        </main>
      </div>
      {settings && (
        <Settings
          catalog={catalog}
          close={() => setSettings(false)}
          refresh={async () => {
            go('home')
            await load(true)
          }}
        />
      )}
      {selection && (
        <Detail
          {...{ selection, all: items, open, copy, alert: notice, close: () => setHistory([]) }}
          back={history.length > 1 ? () => setHistory((prev) => prev.slice(0, -1)) : undefined}
        />
      )}
      {toast && (
        <div
          className="toast"
          role="status"
          ref={(node) => {
            if (node && !node.matches(':popover-open')) node.showPopover()
          }}
          popover="manual"
        >
          {toast}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileArchive,
  FolderOpen,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { codeSets, filename, native, sources, sortIcons, t, type Item, type Palette } from './library'
import { FileInfo, Picture, skillDescription, type Open } from './views'

export interface Selection {
  item: Item
  sequence: Item[]
  theme?: Palette
}
export type CopyValue = (value: string, label: string) => Promise<void>

export function useModal(close: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return {
    ref,
    onCancel: close,
    onClick: (event: React.MouseEvent<HTMLDialogElement>) => {
      if (event.target === event.currentTarget) close()
    },
  }
}

function DocumentView({ item, all, open }: { item: Item; all: Item[]; open: Open }) {
  const [raw, setRaw] = useState(item.ext !== 'MD')
  const content = item.body || ''
  const { html, links } = useMemo(() => {
    if (item.ext !== 'MD' || raw) return { html: '', links: [] }
    const body = content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
    const fragment = DOMPurify.sanitize(marked.parse(body, { async: false }), {
      ALLOWED_TAGS: [
        'p',
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'em',
        'strong',
        'del',
        'ul',
        'ol',
        'li',
        'table',
        'thead',
        'tbody',
        'tr',
        'th',
        'td',
        'blockquote',
        'pre',
        'code',
        'br',
        'hr',
        'a',
      ],
      ALLOWED_ATTR: ['href'],
      RETURN_DOM_FRAGMENT: true,
    })
    const links: Item[] = []
    fragment.querySelectorAll('a').forEach((a) => {
      const href = a.getAttribute('href') ?? ''
      const target = new URL('file:///')
      target.pathname = item.path.startsWith('/') ? item.path : '/' + item.path
      let linked: Item | undefined
      try {
        const destination = new URL(href, target)
        if (href && destination.protocol === 'file:') {
          const path = decodeURIComponent(destination.pathname)
            .replace(/^\/(~|Examples)\//, '$1/')
            .normalize()
          linked = all.find((i) => i.path === path)
        }
      } catch {
        /* Keep malformed and external links as text only. */
      }
      if (!linked) {
        a.replaceWith(
          document.createTextNode(a.textContent + (href && href !== a.textContent ? ' (' + href + ')' : '')),
        )
        return
      }
      const button = document.createElement('button')
      button.textContent = a.textContent
      button.dataset.index = String(links.push(linked) - 1)
      a.replaceWith(button)
    })
    const wrap = document.createElement('div')
    wrap.append(fragment)
    return { html: wrap.innerHTML, links }
  }, [content, item.path, item.ext, all, raw])
  const description = item.section === 'skill' ? skillDescription(item) : undefined
  if (item.problem)
    return (
      <p className="notice" role="alert">
        {item.problem}
      </p>
    )
  return (
    <div className="reader">
      {item.ext === 'MD' && (
        <div className="reader-mode">
          <div className="segmented">
            <button aria-pressed={!raw} onClick={() => setRaw(false)}>
              {t('읽기', 'Preview')}
            </button>
            <button aria-pressed={raw} onClick={() => setRaw(true)}>
              {t('원문', 'Source')}
            </button>
          </div>
        </div>
      )}
      {raw ? (
        <pre className="source">{content}</pre>
      ) : (
        <>
          {description && <p className="lead">{description}</p>}
          <article
            onClick={(e) => {
              const button = (e.target as HTMLElement).closest('button')
              if (button) open(links[Number(button.dataset.index)])
            }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </>
      )}
    </div>
  )
}

function CodeView({ item, copy }: { item: Item; copy: CopyValue }) {
  if (item.problem || item.body === undefined)
    return (
      <p role="alert" className="notice">
        {item.problem || t('코드를 읽을 수 없습니다.', 'Unable to read this file.')}
      </p>
    )
  const code = item.body
  return (
    <div className="reader code-reader">
      <div className="reader-mode">
        <strong>{filename(item)}</strong>
        <button
          className="secondary"
          onClick={() => copy(code, t('코드', 'Code')).catch(() => {})}
          disabled={!code}
        >
          <Copy size={14} /> {t('코드 복사', 'Copy code')}
        </button>
      </div>
      <pre className="source">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function ThemeView({ palette, copy }: { palette: Palette; copy: CopyValue }) {
  const [copied, setCopied] = useState('')
  const colors = palette.tokens
  const labels: Record<string, string> = {
    'bg-canvas': t('창 배경', 'Canvas'),
    'bg-surface': t('기본 면', 'Surface'),
    'bg-elevated': t('떠 있는 면', 'Elevated'),
    'bg-hover': t('호버', 'Hover'),
    'text-primary': t('본문', 'Primary text'),
    'text-secondary': t('보조 글자', 'Secondary text'),
    'text-muted': t('약한 글자', 'Muted text'),
    'border-default': t('경계', 'Border'),
    'border-subtle': t('옅은 경계', 'Subtle border'),
    accent: t('강조', 'Accent'),
    'accent-hover': t('강조 호버', 'Accent on hover'),
    'accent-ink': t('강조 위 글자', 'On accent'),
  }
  return (
    <div className="reader theme-detail">
      <div className="theme-demo" style={{ background: colors['bg-canvas'], color: colors['text-primary'] }}>
        <h2>{palette.name}</h2>
        <div style={{ background: colors['bg-surface'], borderColor: colors['border-default'] }}>
          <strong>{t('디자인 라이브러리', 'Design library')}</strong>
          <span style={{ color: colors['text-secondary'] }}>{t('테마 미리보기', 'Theme preview')}</span>
          <span className="accent" style={{ background: colors.accent }} />
        </div>
      </div>
      <h2>{t('색상 토큰', 'Color tokens')}</h2>
      <div className="tokens">
        {Object.entries(colors).map(([key, value]) => (
          <button
            key={key}
            title={t(value + ' 복사', 'Copy ' + value)}
            onClick={async () => {
              try {
                await copy(value, value)
              } catch {
                return
              }
              setCopied(key)
              setTimeout(() => setCopied((k) => (k === key ? '' : k)), 1500)
            }}
          >
            <span className="swatch" style={{ background: value }} />
            <span className="two-lines">
              <strong>{labels[key] ?? key}</strong>
              <small>{key}</small>
            </span>
            <code>{value}</code>
            {copied === key ? <Check size={15} /> : <Copy size={15} />}
          </button>
        ))}
      </div>
    </div>
  )
}

function Video({ item }: { item: Item }) {
  const [url, setURL] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let stopped = false
    let source = ''
    native('full', item.path)
      .then((data) => {
        if (stopped) return
        const type = item.ext === 'MOV' ? 'video/quicktime' : item.ext === 'WEBM' ? 'video/webm' : 'video/mp4'
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
        source = URL.createObjectURL(new Blob([bytes], { type }))
        setURL(source)
      })
      .catch((e) => setError(String(e)))
    return () => {
      stopped = true
      if (source) URL.revokeObjectURL(source)
    }
  }, [item.path])
  if (error) return <p role="alert">{error}</p>
  if (!url) return <p>{t('영상 준비 중…', 'Preparing video…')}</p>
  return (
    <video
      controls
      muted
      playsInline
      loop
      src={url}
      preload="auto"
      autoPlay={!matchMedia('(prefers-reduced-motion: reduce)').matches}
      onError={() =>
        setError(
          t(
            '이 영상을 재생할 수 없습니다. Finder에서 원본을 확인해 주세요.',
            'Cannot play this video. Check the file in Finder.',
          ),
        )
      }
    />
  )
}

function PackageView({ item }: { item: Item }) {
  const [content, setContent] = useState(t('압축 목록 확인 중…', 'Reading archive…'))
  useEffect(() => {
    native('full', item.path)
      .then(setContent)
      .catch((e) => setContent(String(e)))
  }, [item.path])
  return (
    <div className="reader package">
      <FileArchive size={38} />
      <h2>{filename(item)}</h2>
      <pre className="source">{content}</pre>
    </div>
  )
}

function Media({ item }: { item: Item }) {
  const [zoom, setZoom] = useState(false)
  const pane = useRef<HTMLDivElement>(null)
  if (item.type === 'movie')
    return (
      <div className="stage">
        <Video item={item} />
      </div>
    )
  const icon = item.section === 'icon'
  return (
    <div className="image-pane">
      <div className="toolbar">
        <button
          className="secondary"
          onClick={() => {
            setZoom(!zoom)
            if (!zoom)
              requestAnimationFrame(() => {
                const view = pane.current!
                view.scrollTop = (view.scrollHeight - view.clientHeight) / 2
                view.scrollLeft = (view.scrollWidth - view.clientWidth) / 2
              })
          }}
        >
          {zoom ? <ZoomOut size={15} /> : <ZoomIn size={15} />}
          {zoom ? t('화면에 맞추기', 'Fit to window') : t('원본 크기', 'Actual size')}
        </button>
      </div>
      <div ref={pane} className={'stage ' + (zoom ? 'zoomed ' : '') + (icon ? 'icon-stage' : '')}>
        <Picture entry={item} full />
      </div>
      {icon && !zoom && (
        <div className="small-icons">
          {['bright', 'dim'].map((tone) => (
            <div key={tone} className={tone}>
              {[32, 64].map((size) => (
                <div key={size}>
                  <span style={{ width: size, height: size }}>
                    <Picture entry={item} />
                  </span>
                  {size} px
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function Detail({
  selection,
  all,
  open,
  close,
  copy,
  alert,
  back,
}: {
  selection: Selection
  all: Item[]
  open: Open
  close: () => void
  copy: CopyValue
  alert: (message: string) => void
  back?: () => void
}) {
  const modal = useModal(close)
  const { item, sequence, theme } = selection
  const index = sequence.findIndex((i) => i.path === item.path)
  const variants =
    item.section === 'icon' && item.group
      ? sortIcons(all.filter((i) => i.group === item.group && i.section === 'icon'))
      : []
  const group =
    item.section === 'code'
      ? (codeSets(all).find((set) => set[0].group === item.group) ?? [])
      : item.section === 'motion'
        ? all.filter((i) => i.section === 'motion' && i.group === item.group)
        : variants
  const related =
    item.section === 'art'
      ? all.filter((i) => i.type === 'document' && i.group === item.group && i.path !== item.path)
      : []
  const show = (i: number) => {
    if (sequence[i]) open(sequence[i], sequence)
  }

  return (
    <dialog
      {...modal}
      className="detail-modal"
      aria-labelledby="detail-title"
      onKeyDown={(e) => {
        if (e.target instanceof HTMLVideoElement || e.altKey || e.metaKey || e.shiftKey) return
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          show(index - 1)
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          show(index + 1)
        }
      }}
    >
      <div className="modal-content">
        <header className="modal-head">
          {back && (
            <button className="bare" onClick={back} title={t('이전 화면', 'Back')}>
              <ChevronLeft />
            </button>
          )}
          <h2 id="detail-title">{theme?.name ?? item.title}</h2>
          {sequence.length > 1 && (
            <div className="stepper">
              <button
                className="bare"
                aria-label={t('이전 자료', 'Previous file')}
                disabled={!index}
                onClick={() => show(index - 1)}
              >
                <ChevronLeft />
              </button>
              <span>
                {index + 1} / {sequence.length}
              </span>
              <button
                className="bare"
                aria-label={t('다음 자료', 'Next file')}
                disabled={index === sequence.length - 1}
                onClick={() => show(index + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
          <button
            className="bare"
            aria-label={t('닫기', 'Close')}
            title={t('닫기 (Esc)', 'Close (Esc)')}
            onClick={close}
          >
            <X />
          </button>
        </header>
        <div className="split" key={item.path + item.modified + (theme?.name ?? '')}>
          {theme ? (
            <ThemeView palette={theme} copy={copy} />
          ) : item.type === 'code' ? (
            <CodeView item={item} copy={copy} />
          ) : item.type === 'document' ? (
            <DocumentView {...{ item, all, open }} />
          ) : item.type === 'image' || item.type === 'movie' ? (
            <Media item={item} />
          ) : item.type === 'package' ? (
            <PackageView item={item} />
          ) : (
            <p className="notice">
              {t('이 형식은 Finder에서 확인할 수 있습니다.', 'View this file in Finder.')}
            </p>
          )}
          <aside className="info">
            <h3>{filename(item)}</h3>
            <FileInfo item={item} />
            <div className="permissions">
              <ShieldCheck size={16} />
              {item.usage}
            </div>
            <div className="file-location">
              <strong>{sources[item.source]}</strong>
              <span>{item.path}</span>
            </div>
            <div className="file-actions">
              <button
                className="secondary"
                onClick={() => native('reveal', item.path).catch((e) => alert(String(e)))}
              >
                <FolderOpen size={15} />
                {t('Finder에서 보기', 'Show in Finder')}
              </button>
              <button
                className="secondary"
                title={t('전체 경로 복사', 'Copy full path')}
                aria-label={t('전체 경로 복사', 'Copy full path')}
                onClick={() =>
                  native('path', item.path)
                    .then((path) => copy(path, t('경로', 'Path')))
                    .catch((e) => alert(String(e)))
                }
              >
                <Copy size={15} />
              </button>
            </div>
            {theme && (
              <button className="link" onClick={() => open(item)}>
                {t('테마 원문 보기', 'Open theme file')} <ChevronRight size={15} />
              </button>
            )}
            {group.length > 1 && (
              <div className="linked">
                <h3>
                  {variants.length ? t('버전과 형식', 'Variants') : t('같은 작업의 파일', 'Related files')}
                </h3>
                {group.map((i) => (
                  <button
                    key={i.path}
                    onClick={() => open(i, group)}
                    aria-current={item.path === i.path}
                    title={i.path}
                  >
                    {i.type === 'image' && (
                      <span className="mini">
                        <Picture entry={i} />
                      </span>
                    )}
                    <span>
                      {i.section === 'icon' || i.section === 'code' ? i.note || filename(i) : i.title}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {!!related.length && (
              <div className="linked">
                <h3>{t('관련 문서', 'Related documents')}</h3>
                {related.map((i) => (
                  <button key={i.path} onClick={() => open(i)}>
                    {i.title}
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </dialog>
  )
}

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowRight,
  BookOpen,
  Box,
  Boxes,
  ChevronRight,
  CodeXml,
  Columns3,
  FileArchive,
  FileCode,
  FileText,
  Frame,
  ImageOff,
  Layers,
  Monitor,
  Paintbrush,
  Play,
  ShieldCheck,
  Type,
  ZoomIn,
} from 'lucide-react'
import {
  codeSets,
  displaySize,
  filename,
  iconSets,
  modifiedDate,
  native,
  resolution,
  titles,
  t,
  type Entry,
  type Item,
  type Page,
  type Palette,
} from './library'

export type Open = (item: Item, sequence?: Item[], theme?: Palette) => void
type Navigate = (page: Page) => void

// Defer decoding large originals until a preview actually becomes visible.
export function Picture({ entry, full = false }: { entry: Entry; full?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [image, setImage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    setImage('')
    setError('')
    const load = async () => {
      try {
        const data = await native(full ? 'full' : 'thumb', entry.path)
        const mime = data.startsWith('/9j')
          ? 'jpeg'
          : data.startsWith('R0lG')
            ? 'gif'
            : data.startsWith('UklG')
              ? 'webp'
              : 'png'
        if (active) setImage('data:image/' + mime + ';base64,' + data)
      } catch (err) {
        if (active) setError(String(err))
      }
    }
    if (full) {
      void load()
      return () => {
        active = false
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect()
          void load()
        }
      },
      { rootMargin: '160px' },
    )
    observer.observe(ref.current!)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [entry.path, entry.modified, entry.bytes, full])
  return (
    <span ref={ref} className="picture">
      {error ? (
        <span role="alert" className="image-error" title={error}>
          <ImageOff />
          {full && error}
        </span>
      ) : (
        image && (
          <img
            src={image}
            onError={() => setError(t('이미지를 표시하지 못했습니다.', 'Unable to display this image.'))}
            alt={filename(entry)}
            draggable={false}
          />
        )
      )}
    </span>
  )
}

export function TokenSample({ palette, compact = false }: { palette: Palette; compact?: boolean }) {
  const colors = palette.tokens
  return (
    <div
      className={'sample' + (compact ? ' compact' : '')}
      style={{ background: colors['bg-canvas'], color: colors['text-primary'] }}
    >
      <div className="sample-head">
        <span>{palette.name}</span>
        <span className="sample-dot" style={{ background: colors.accent }} />
      </div>
      <div
        className="sample-bar"
        style={{ background: colors['bg-surface'], borderColor: colors['border-default'] }}
      >
        <span style={{ background: colors.accent }} />
        <span style={{ background: colors['text-secondary'] }} />
        <span style={{ background: colors['text-muted'] }} />
      </div>
      <div className="chips">
        {['text-primary', 'text-secondary', 'text-muted', 'accent', 'accent-hover', 'bg-hover'].map((key) => (
          <span key={key} style={{ background: colors[key] }} />
        ))}
      </div>
    </div>
  )
}

export function Label({ item, detail = false }: { item: Item; detail?: boolean }) {
  const Symbol =
    item.type === 'package'
      ? FileArchive
      : item.section === 'reference'
        ? ShieldCheck
        : item.section === 'skill'
          ? Boxes
          : item.ext === 'JSON' || item.type === 'code'
            ? FileCode
            : item.section === 'theme'
              ? Paintbrush
              : item.relative === 'design-system.md'
                ? Layers
                : FileText
  return (
    <span className={'file-label ' + item.section + (detail ? ' detail' : '')}>
      <Symbol size={detail ? 35 : 19} />
    </span>
  )
}

function Heading({ title, go, target }: { title: string; go?: Navigate; target?: Page }) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {go && target && (
        <button
          className="link"
          onClick={() => go(target)}
          aria-label={t(title + ' 전체 보기', 'See all ' + title)}
        >
          {t('전체 보기', 'See all')} <ChevronRight size={15} />
        </button>
      )}
    </div>
  )
}

export function Row({ item, open, group }: { item: Item; open: Open; group: Item[] }) {
  const media = item.type === 'image' ? item : item.poster
  const desc =
    item.section === 'skill' || item.section === 'icon' || item.section === 'code'
      ? item.note || filename(item)
      : item.group && item.section === 'motion'
        ? item.group + ' · ' + filename(item)
        : filename(item)
  return (
    <button className="file-row" onClick={() => open(item, group)} title={item.path}>
      <span className={'row-icon ' + item.section}>
        {media ? <Picture entry={media} /> : <Label item={item} />}
      </span>
      <span className="two-lines">
        <strong>{item.title}</strong>
        <small>{desc}</small>
      </span>
      <span className="file-class">{titles[item.section]}</span>
      <span className="file-meta">{item.ext}</span>
      <span className="file-size">{displaySize(item.bytes)}</span>
      <span className="file-date">{modifiedDate(item)}</span>
      <ChevronRight size={15} />
    </button>
  )
}

export function Rows({ items, open }: { items: Item[]; open: Open }) {
  return (
    <div className="rows">
      {items.map((item) => (
        <Row key={item.path} item={item} open={open} group={items} />
      ))}
    </div>
  )
}

function ArtTile({ item, open, group }: { item: Item; open: Open; group: Item[] }) {
  const isMovie = item.type === 'movie'
  const caption = isMovie ? item.note : item.section === 'motion' ? item.group : item.ext
  return (
    <button className={'art-tile ' + item.section} onClick={() => open(item, group)} title={item.path}>
      <span className="art-image">
        {item.poster || !isMovie ? <Picture entry={item.poster ?? item} /> : <Frame />}
        {isMovie && (
          <span className="play">
            <Play size={17} fill="currentColor" />
          </span>
        )}
        {!isMovie && (
          <span className="zoom">
            <ZoomIn size={17} />
          </span>
        )}
      </span>
      <span className="caption">
        <strong>{item.section === 'icon' ? item.note : item.title}</strong>
        <small>{caption}</small>
      </span>
    </button>
  )
}

function ArtGrid({ items, open, extra = '' }: { items: Item[]; open: Open; extra?: string }) {
  return (
    <div className={'art-grid ' + extra}>
      {items.map((item) => (
        <ArtTile key={item.path} item={item} open={open} group={items} />
      ))}
    </div>
  )
}

function Icons({ sets, open, preview = false }: { sets: Item[][]; open: Open; preview?: boolean }) {
  return (
    <div
      className={preview ? 'icon-strip' : 'icon-grid'}
      style={
        preview
          ? ({ '--icon-count': sets.length, '--strip-width': sets.length * 136 + 18 + 'px' } as CSSProperties)
          : undefined
      }
    >
      {sets.map((group) => {
        const item = group[0]
        return (
          <button key={item.path} title={item.path} onClick={() => open(item, group)} className="app-tile">
            <span className="app-image">
              <Picture entry={item} />
            </span>
            <strong>{item.title}</strong>
            {!preview && (
              <small>
                {group.length === 1 ? item.ext : t('파일 ' + group.length + '개', group.length + ' files')}
              </small>
            )}
          </button>
        )
      })}
    </div>
  )
}

function Themes({ themes, open }: { themes: Palette[]; open: Open }) {
  return (
    <div className="theme-grid">
      {themes.map((palette, i) => (
        <button key={i} onClick={() => open(palette.file, [palette.file], palette)}>
          <TokenSample palette={palette} />
          <span className="caption">
            <strong>{palette.name}</strong>
            <small>
              {t(
                '색상 ' + Object.keys(palette.tokens).length + '개',
                Object.keys(palette.tokens).length + ' colors',
              )}
            </small>
          </span>
        </button>
      ))}
    </div>
  )
}

function CodeGallery({ sets, open, compact = false }: { sets: Item[][]; open: Open; compact?: boolean }) {
  const covers = sets.map((set) => set[0])
  return (
    <div className={'art-grid ' + (compact ? 'featured' : 'code-grid')}>
      {sets.map((files, index) => {
        const cover = covers[index]
        const image = cover.type === 'image' ? cover : cover.poster
        const code = files.filter((file) => file.type === 'code')
        return (
          <div className="code-card" key={cover.group}>
            <button className="art-tile" onClick={() => open(cover, covers)} aria-label={cover.title}>
              <span className="art-image">
                {image ? <Picture entry={image} /> : <Label item={cover} detail />}
                {cover.type === 'movie' && (
                  <span className="play">
                    <Play size={17} fill="currentColor" />
                  </span>
                )}
              </span>
              <strong>{cover.title}</strong>
            </button>
            {!compact && !!code.length && (
              <button
                className="link"
                onClick={() => open(code[0], code)}
                aria-label={t(cover.title + ' 코드 보기', 'View code for ' + cover.title)}
              >
                <CodeXml size={15} /> {t('원문', 'Code')} {code.length}
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Home({ items, themes, go, open }: { items: Item[]; themes: Palette[]; go: Navigate; open: Open }) {
  const art = items.filter((i) => i.section === 'art' && i.type === 'image')
  const sets = iconSets(items)
  const movies = items
    .filter((i) => i.section === 'motion' && i.type === 'movie')
    .reverse()
    .slice(0, 2)
  const code = codeSets(items)
  const system =
    items.find((i) => i.relative === 'design-system.md') ??
    items.find((i) => i.section === 'system' && i.type === 'document')
  const artFiles = art.slice(0, 4)
  const documents = items.filter(
    (i) => ['system', 'reference', 'skill'].includes(i.section) && i.type === 'document' && i !== system,
  )
  if (
    !system &&
    !themes.length &&
    !code.length &&
    !artFiles.length &&
    !sets.length &&
    !movies.length &&
    !documents.length
  ) {
    return <Rows items={items} open={open} />
  }
  return (
    <>
      {(system || themes.length > 0) && (
        <section className="intro">
          {system && (
            <button className="system-link" onClick={() => go('system')}>
              <span className="system-design" aria-hidden="true">
                <span className="type-example">Aa</span>
                <span className="shape-example">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="color-example">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              </span>
              <span className="intro-head">
                <strong>{t('디자인 시스템', 'Design system')}</strong>
                <ArrowRight size={18} />
              </span>
              <small>{t('타이포그래피 · 간격 · 컴포넌트', 'Typography, spacing and components')}</small>
            </button>
          )}
          {themes.length > 0 && (
            <button className="theme-link" onClick={() => go('theme')}>
              <span className="palette-stack">
                {themes.slice(0, 3).map((palette, i) => (
                  <TokenSample compact palette={palette} key={i} />
                ))}
              </span>
              <span className="intro-head">
                <strong>{t('테마', 'Themes')}</strong>
                <ArrowRight size={18} />
              </span>
              <small>{themes.map((t) => t.name).join(' · ')}</small>
            </button>
          )}
        </section>
      )}
      {!!artFiles.length && (
        <section>
          <Heading title={t('일러스트', 'Artwork')} target="art" go={go} />
          <ArtGrid items={artFiles} open={open} extra="featured" />
        </section>
      )}
      {!!sets.length && (
        <section>
          <Heading title={t('앱 아이콘', 'App icons')} target="icon" go={go} />
          <Icons preview sets={sets.slice(0, 8)} open={open} />
        </section>
      )}
      {(movies.length > 0 || code.length > 0) && (
        <div className={movies.length === 1 && code.length === 1 ? 'paired' : 'collections'}>
          {!!movies.length && (
            <section>
              <Heading title={t('모션', 'Motion')} target="motion" go={go} />
              <ArtGrid items={movies} open={open} extra="movies" />
            </section>
          )}
          {!!code.length && (
            <section>
              <Heading title={t('디자인 코드', 'Components')} target="code" go={go} />
              <CodeGallery sets={code.slice(0, 4)} compact open={open} />
            </section>
          )}
        </div>
      )}
      {!!documents.length && (
        <section>
          <Heading title={t('가이드와 스킬', 'Guides and skills')} target="all" go={go} />
          <Rows items={documents} open={open} />
        </section>
      )}
    </>
  )
}

function accentInk(hex?: string) {
  if (!hex) return 'inherit'
  const [r, g, b] = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000' : '#fff'
}

function System({ items, themes, open, go }: { items: Item[]; themes: Palette[]; open: Open; go: Navigate }) {
  const guide =
    items.find((i) => i.relative === 'design-system.md') ??
    items.find((i) => i.section === 'system' && i.type === 'document')
  const rules = guide?.body?.split('\n') ?? []
  const sizes = rules
    .map((line) => line.match(/^\|\s*([^|]+)\|\s*(\d+)[–-](\d+)\s*px\s*\|/))
    .filter((m) => !!m)
  const [first, second] = themes
  return (
    <>
      <section>
        <Heading title={t('기준 문서', 'Guides')} />
        <Rows items={guide ? [guide, ...items.filter((i) => i !== guide)] : items} open={open} />
      </section>
      <section className="spec-grid">
        <div>
          <h2>
            <Type />
            {t('타이포그래피', 'Typography')}
          </h2>
          <div className="spec type-list">
            {[
              [28, t('디자인 자료', 'Design library')],
              [19, t('일러스트 모음', 'Artwork collection')],
              [14, t('디자인 가이드를 기록합니다.', 'Keep your design notes together.')],
              [12, 'PNG · 1,024 × 1,024'],
            ].map(([px, label]) => (
              <div key={px}>
                <span style={{ fontSize: px, fontWeight: Number(px) >= 18 ? 650 : 400 }}>{label}</span>
                <code>{px} px</code>
              </div>
            ))}
          </div>
          <p className="subtle">
            {t('Design Archive 적용 예시 · macOS 시스템 글꼴', 'Viewer type scale · macOS system font')}
          </p>
        </div>
        {!!sizes.length && (
          <div>
            <h2>
              <Columns3 />
              {t('간격과 모서리', 'Spacing and corners')}
            </h2>
            <div className="spec size-list">
              {sizes.map((m, i) => (
                <div key={i}>
                  <span>{m[1]}</span>
                  <span
                    className={/radius|corner|모서리/i.test(m[1]) ? 'corner' : 'ruler'}
                    style={{
                      width: Math.min(Number(m[3]) * 3, 112),
                      borderRadius: /radius|corner|모서리/i.test(m[1]) ? m[3] + 'px 0 0' : '',
                    }}
                  />
                  <code>
                    {m[2]}–{m[3]} px
                  </code>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
      {first && second && (
        <section>
          <Heading title={t('컴포넌트', 'Components')} target="theme" go={go} />
          <div className="spec-grid">
            {[first, second].map((p) => {
              const colors = p.tokens
              return (
                <div
                  key={p.file.path + p.name}
                  className="demo"
                  style={{ background: colors['bg-canvas'], color: colors['text-primary'] }}
                >
                  <span>
                    <Monitor size={16} />
                    {p.name}
                  </span>
                  <div style={{ background: colors['bg-elevated'], borderColor: colors['border-default'] }}>
                    <BookOpen color={colors.accent} />
                    <strong>{t('제품 UI', 'Interface')}</strong>
                    <button
                      style={{
                        background: colors.accent,
                        color: colors['accent-ink'] ?? accentInk(colors.accent),
                      }}
                      onClick={() => open(p.file, [p.file], p)}
                    >
                      {t('색상 보기', 'View colors')}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
      <section>
        <Heading title={t('앱 아이콘', 'App icons')} go={go} target="icon" />
        <div className="spec icon-rule">
          <Box />
          {t('32 px · 64 px에서 윤곽과 여백을 확인합니다.', 'Compare shape and padding at 32 and 64 pixels.')}
          <button className="link" onClick={() => go('icon')}>
            {t('아이콘 선택', 'Pick an icon')} <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </>
  )
}

export function Contents({
  page,
  items,
  themes,
  go,
  open,
}: {
  page: Page
  items: Item[]
  themes: Palette[]
  go: Navigate
  open: Open
}) {
  const files = items.filter((i) => i.section === page)
  const group = (title: string, children: ReactNode) => (
    <section key={title}>
      <Heading title={title} />
      {children}
    </section>
  )
  const rows = (title: string, data: Item[]) =>
    data.length > 0 && group(title, <Rows items={data} open={open} />)
  const gallery = (title: string, data: Item[], style = '') =>
    data.length > 0 && group(title, <ArtGrid items={data} open={open} extra={style} />)
  if (page === 'home') return <Home {...{ items, themes, go, open }} />
  if (page === 'code') return <CodeGallery sets={codeSets(files)} open={open} />
  if (page === 'system') return <System items={files} {...{ themes, open, go }} />
  if (page === 'icon') return <Icons open={open} sets={iconSets(files)} />
  if (page === 'theme')
    return (
      <>
        <Themes {...{ themes, open }} />
        {rows(t('테마 원문', 'Theme files'), files)}
      </>
    )
  if (page === 'motion') {
    const movies = files.filter((i) => i.type === 'movie').reverse()
    const other = files.filter((i) => i.type !== 'movie')
    return (
      <>
        {gallery(t('완성 영상', 'Videos'), movies, 'movies')}
        {Array.from(new Set(other.map((i) => i.group))).map((name) => {
          const set = other.filter((i) => i.group === name)
          return (
            <section key={name}>
              <Heading title={name + t(' · 제작 파일', ' · Assets')} />
              <ArtGrid items={set.filter((i) => i.type === 'image')} open={open} />
              <Rows items={set.filter((i) => i.type !== 'image')} open={open} />
            </section>
          )
        })}
      </>
    )
  }
  if (page === 'art')
    return (
      <>
        {gallery(
          t('일러스트', 'Artwork'),
          files.filter((i) => i.type === 'image'),
        )}
        {rows(
          t('제작 기록', 'Notes'),
          files.filter((i) => i.type !== 'image'),
        )}
      </>
    )
  if (page === 'skill')
    return (
      <>
        {rows(
          t('스킬 원문', 'Skill documents'),
          files.filter((i) => i.type === 'document'),
        )}
        {rows(
          t('관련 파일', 'Related files'),
          files.filter((i) => i.type !== 'document'),
        )}
      </>
    )
  return <Rows items={files} open={open} />
}

export function FileInfo({ item }: { item: Item }) {
  const values = [
    [t('종류', 'Format'), item.ext],
    [t('해상도', 'Dimensions'), resolution(item)],
    [t('크기', 'Size'), displaySize(item.bytes)],
    [t('수정일', 'Modified'), modifiedDate(item)],
  ]
  if (item.scene) values.push([t('재생', 'Duration'), item.scene.duration + 's · ' + item.scene.fps + ' fps'])
  return (
    <dl>
      {values
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  )
}

export function skillDescription(item: Item) {
  return item.body?.match(/^description:\s*(.+)$/m)?.[1]
}

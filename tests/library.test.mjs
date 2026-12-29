import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { buildItems, codeSets, iconSets, palettes } from '../web/library.ts'

function entry(relative, body, source = 'design') {
  return { source, relative, path: source + '/' + relative, body, modified: 0, bytes: 0 }
}

test('the example manifest lists only regular files and covers the library', () => {
  const paths = readFileSync('examples.txt', 'utf8').trim().split('\n')
  const files = readdirSync('examples', { recursive: true, withFileTypes: true })
  assert.ok(files.every((f) => f.isFile() || f.isDirectory()))
  assert.deepEqual(
    paths,
    files
      .filter((f) => f.isFile() && f.name !== '.DS_Store')
      .map((f) => [f.parentPath, f.name].join('/').slice('examples/'.length))
      .sort(),
  )
  const items = buildItems(
    paths.map((path) =>
      entry(path, /\.(md|html|json|css)$/.test(path) ? readFileSync('examples/' + path, 'utf8') : undefined),
    ),
  )
  const icons = iconSets(items)
  assert.equal(icons.length, 20)
  assert.ok(icons.every((group) => group.length === 1))
  assert.equal(items.filter((i) => i.section === 'art').length, 4)
  assert.equal(items.find((i) => i.section === 'skill').title, 'palette-review')
  const colors = palettes(items)
  assert.deepEqual(colors.map((p) => p.name), ['Lagoon', 'Dusk', 'Apricot', 'Sunset', 'Sage'])
  assert.deepEqual(
    colors.slice(3).map((p) => [Object.keys(p.tokens).length, p.tokens.accent]),
    [[10, '#FF7A59'], [10, '#2F7D4F']],
  )
  assert.deepEqual(
    items.filter((i) => i.type === 'movie').map((i) => [i.title, i.scene, i.poster?.relative]),
    [
      ['Apogee', { width: 1280, height: 800, duration: 10, fps: 24 }, 'motion/apogee/poster.png'],
      ['Phase', { width: 960, height: 540, duration: 4, fps: 60 }, 'motion/phase/poster.png'],
    ],
  )
  const [fileset] = codeSets(items)
  assert.equal(fileset[0].relative, 'design-code/steps/preview.png')
  assert.equal(fileset.filter((i) => i.type === 'code' && i.search.includes('aria-current')).length, 2)
})

test('every bundled example has a matching usage note', () => {
  const paths = readFileSync('examples.txt', 'utf8').trim().split('\n')
  const notes = JSON.parse(readFileSync('examples/usage.json', 'utf8'))
  assert.deepEqual(Object.keys(notes).sort(), paths.filter((p) => p !== 'usage.json'))
  for (const path of paths) {
    if (/^(icons\/|motion\/apogee\/|themes\/Studio\.md$)/.test(path))
      assert.equal(notes[path], 'Viewer demo · See USAGE.md', path)
  }
})

test('exact usage notes never transfer to other files or independently linked sources', () => {
  const files = [
    entry('one/a.png'),
    entry('two/a.png'),
    entry('one/a.png', undefined, 'icon'),
    entry('usage.json', '{"one/a.png":"Print only","two/a.png":false}'),
  ]
  const matches = buildItems(files).filter((i) => i.usage === 'Print only')
  assert.deepEqual(
    matches.map((i) => i.path),
    ['design/one/a.png'],
  )
  const unknown = buildItems([entry('one/a.png'), entry('usage.json', 'invalid')])
  assert.ok(unknown.every((i) => i.usage === 'No usage note'))
})

test('equal headings do not merge components from different folders', () => {
  const groups = codeSets(
    buildItems(
      ['one', 'two'].flatMap((dir) => [
        entry('design-code/' + dir + '/README.md', '# Same'),
        entry('design-code/' + dir + '/index.tsx', '<button />'),
        entry('design-code/' + dir + '/preview.png'),
      ]),
    ),
  )
  assert.equal(groups.length, 2)
  for (const group of groups) {
    assert.equal(group[0].title, 'Same')
    assert.equal(group.length, 3)
    assert.equal(new Set(group.map((i) => i.group)).size, 1)
  }
})

test('a folder groups icon variants while standalone files keep their own names', () => {
  const sets = iconSets(
    buildItems(
      ['icons/Pack/32.png', 'icons/Pack/128.png', 'icons/Tile.svg', 'photo.png'].map((p) => entry(p)),
    ),
  )
  assert.deepEqual(
    sets.map((set) => [set[0].title, set.length]),
    [
      ['Pack', 2],
      ['Tile', 1],
    ],
  )
})

test('palettes accept six-digit hex, and malformed scene data cannot replace file dimensions', () => {
  const items = buildItems([
    entry('themes/Colors.md', '## Clear Sky\n| accent | #aa00bb |\n| wrong | #ABC |'),
    entry('motion/clip.mov'),
    entry('motion/scene_config.json', '{"width":1,"height":1,"fps":0,"duration":1}'),
  ])
  const [palette] = palettes(items)
  assert.equal(palette.name, 'Clear Sky')
  assert.deepEqual(palette.tokens, { accent: '#AA00BB' })
  assert.equal(items.find((i) => i.type === 'movie').scene, undefined)
})

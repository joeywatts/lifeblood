import {plot, palette} from './plots.js'

const $ = selector => document.querySelector(selector)
const storageKey = 'blood.worlds.v1'
const views = new Map([
  ['signal', ['Noise signal', 'Seed', 'seed', 1, 999]],
  ['relief', ['Elevation', 'Layer weight', 'weight', 0, 150]],
  ['biomes', ['Biome map', 'Sea level', 'sea', 10, 80]],
  ['voxels', ['Voxel cutaway', 'Step size', 'step', 2, 15]]
])
let draft, accepted, output, parts, timer
const worker = new Worker('./worker.js', {type: 'module'})

function add(parent, tag, text, className) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (className) node.className = className
  parent.append(node)
  return node
}

function showError(message) {
  $('#error').hidden = !message
  $('#error span').textContent = message || ''
  $('#restore').hidden = !accepted
}

function status(text) {
  for (const node of document.querySelectorAll('.state')) node.textContent = text
}

// Only the fenced Blood bodies enter the compiler. Keep the rest verbatim
// so editing one cell need not print or normalize the surrounding Markdown.
function parse(markdown) {
  const tokens = []
  let fence
  for (const line of markdown.match(/[^\n]*\n|[^\n]+$/g) || []) {
    if (fence) {
      if (line.trimEnd() === '```') {
        fence.end = line
        fence = null
      } else fence.body += line
    } else if (line.startsWith('```')) {
      const match = /^```blood id=([\w-]+)\s*$/.exec(line)
      fence = {start: line, body: '', end: '', id: match?.[1]}
      tokens.push(fence)
    } else tokens.push({body: line})
  }
  return tokens
}

function update() {
  draft.markdown = parts.map(p => (p.start || '') + p.body + (p.end || '')).join('')
  $('#notice').textContent = ''
  next = null
  clearTimeout(timer)
  status('Checking…')
  timer = setTimeout(check, 170)
}

// At most one compile in flight. Suppress superseded replies, including
// replies to edits abandoned by opening a fork.
let running, next, reopening
function check() {
  const cells = parts.filter(p => p.id)
  const ids = new Set(cells.map(p => p.id))
  if (cells.some(p => !p.end) || ids.size !== cells.length ||
      [...views.keys()].some(id => !ids.has(id))) {
    if (reopening) throw new Error('Malformed checkpoint')
    reject('Close all Blood fences and use unique IDs. Keep signal, relief, biomes and voxels.')
    return
  }
  next = {source: cells.map(p => p.body).join('\n'), settings: {...draft.settings}, markdown: draft.markdown}
  run()
}

function run() {
  if (running || !next) return
  running = next
  next = null
  worker.postMessage({source: running.source, settings: running.settings})
}

function reject(message) {
  status(output ? 'Last valid' : 'Error')
  showError(message)
}

function draw() {
  if (output) for (const canvas of document.querySelectorAll('canvas[data-view]')) plot(canvas, output)
}

worker.onerror = event => {
  document.body.inert = false
  reject(event.message || 'Could not load the compiler worker.')
}
worker.onmessage = ({data: {result, error}}) => {
  const {markdown, settings} = running
  running = null
  if (markdown === draft.markdown && Object.keys(settings).every(k => settings[k] === draft.settings[k])) {
    if (error) reject(error)
    else {
      accepted = {markdown, settings}
      output = result
      draw()
      showError()
      status('Live')
    }
    if (reopening) {
      document.body.inert = false
      const saved = reopening
      reopening = null
      mount(saved)
    }
  }
  run()
}

function highlight(field, code, numbers) {
  const lines = field.value.split('\n').length
  field.parentNode.style.minHeight = Math.max(154, 57 + lines * 27) + 'px'
  numbers.textContent = Array.from({length: lines}, (_, i) => i + 1).join('\n')
  code.replaceChildren()
  for (const word of field.value.split(/(\b(?:pub|priv|fn|if|else|u64|\d+)\b|\b\w+(?=\())/)) {
    if (/^(pub|priv|fn|if|else)$/.test(word)) add(code, 'span', word, 'keyword')
    else if (word === 'u64') add(code, 'span', word, 'type')
    else if (/^\d+$/.test(word)) add(code, 'span', word, 'number')
    else if (/^\w+$/.test(word)) add(code, 'span', word, 'name')
    else code.append(word)
  }
  code.append('\n')
}

function editor(parent, part) {
  const bar = add(parent, 'div', '', 'bar editorTitle')
  add(bar, 'span', 'Blood')
  if (!views.has(part.id)) {
    const remove = add(bar, 'button', 'Remove block')
    remove.onclick = () => {
      parts.splice(parts.indexOf(part), 1)
      update()
      mount(draft)
    }
  }
  add(bar, 'span', '', 'state')
  const edit = add(parent, 'div', '', 'edit')
  const code = add(edit, 'pre')
  const numbers = add(edit, 'pre', '', 'numbers')
  for (const pre of [numbers, code]) pre.ariaHidden = 'true'
  const field = add(edit, 'textarea')
  field.ariaLabel = 'Blood source for ' + part.id
  field.spellcheck = false
  field.wrap = 'off'
  field.value = part.body.replace(/\n$/, '')
  field.oninput = () => {
    part.body = field.value + '\n'
    highlight(field, code, numbers)
    update()
  }
  field.onscroll = () => { code.scrollLeft = field.scrollLeft }
  highlight(field, code, numbers)
}

function preview(parent, id) {
  const [title, label, key, min, max] = views.get(id)
  const pane = add(parent, 'div', '', 'result')
  const bar = add(pane, 'div', title, 'bar')
  const reset = add(bar, 'button', '↺  Reset')
  const canvas = add(pane, 'canvas')
  canvas.ariaLabel = title
  canvas.dataset.view = id
  canvas.width = id === 'relief' || id === 'biomes' ? 1024 : 1056
  canvas.height = {signal: 350, voxels: 870}[id] || 1024
  if (id === 'biomes') {
    const legend = add(pane, 'div', '', 'legend')
    const names = ['Sea', 'Beach', 'Grass', 'Forest', 'Highland']
    names.forEach((name, i) => {
      add(legend, 'i').style.background = palette[i]
      legend.append(name)
    })
  }
  const row = add(pane, 'label', label)
  const slider = add(row, 'input')
  const value = add(row, 'output')
  Object.assign(slider, {type: 'range', min, max, value: draft.settings[key], ariaLabel: label})
  value.value = slider.value
  slider.oninput = () => {
    value.value = slider.value
    draft.settings[key] = Number(slider.value)
    update()
  }
  reset.title = 'Reset ' + label.toLowerCase()
  reset.onclick = () => {
    slider.value = defaults[key]
    slider.oninput()
  }
}

function insert(after) {
  let n = 1
  while (parts.some(p => p.id === 'helper' + n)) n++
  const block = '\n```blood id=helper' + n + '\npub fn half' + n + '(x: u64) -> u64 {\n    x / 2\n}\n```\n'
  parts.splice(parts.indexOf(after) + 1, 0, ...parse(block))
  update()
  mount(draft)
  const field = $('#cell-helper' + n + ' textarea')
  field.focus()
  field.select()
}

function render() {
  const main = $('main')
  for (const node of [main, $('#contents'), $('#intro')]) node.replaceChildren()
  let target = $('#intro')
  let chapter = 0
  for (const part of parts) {
    if (part.id && part.end) {
      target = main
      const cell = add(main, 'section', '', 'cell')
      cell.id = 'cell-' + part.id
      editor(add(cell, 'div'), part)
      if (views.has(part.id)) preview(cell, part.id)
      const button = add(main, 'button', '＋ Add code block', 'add')
      button.onclick = () => insert(part)
    } else if (part.start) {
      add(target, 'pre', part.start + part.body + part.end)
    } else if (part.body.startsWith('# ')) {
      add(target, 'h1', part.body.slice(2))
    } else if (part.body.startsWith('## ')) {
      target = main
      const heading = add(main, 'h2', part.body.slice(3))
      heading.id = 'chapter-' + ++chapter
      const link = add($('#contents'), 'a')
      link.href = '#' + heading.id
      add(link, 'span', String(chapter).padStart(2, '0'))
      link.append(['Signal', 'Terrain', 'Biomes', 'Voxels'][chapter - 1] || heading.textContent)
    } else if (part.body.trim()) {
      const p = add(target, 'p')
      part.body.split('`').forEach((chunk, i) => i % 2 ? add(p, 'code', chunk) : p.append(chunk))
    }
  }
  draw()
}

function mount(documentState) {
  draft = structuredClone(documentState)
  parts = parse(draft.markdown)
  clearTimeout(timer)
  render()
  status('Checking…')
  check()
}

const modal = $('dialog')
const markdown = $('dialog textarea')
$('#markdown').onclick = () => {
  markdown.value = draft.markdown
  modal.showModal()
}
$('#apply').onclick = () => {
  modal.close()
  $('#notice').textContent = ''
  mount({markdown: markdown.value, settings: draft.settings})
}
$('#cancel').onclick = () => modal.close()
$('#download').onclick = () => {
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(new Blob([markdown.value], {type: 'text/markdown'}))
  anchor.download = 'worlds.blood.md'
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000)
}
$('#restore').onclick = () => mount(accepted)

$('#save').onclick = () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify({draft, accepted}))
    $('#open').hidden = false
    $('#notice').textContent = 'Fork saved locally'
  } catch {
    showError('Local save failed. Check storage access or download the Markdown.')
  }
}
$('#open').onclick = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    for (const doc of [saved.draft, saved.accepted].filter(Boolean)) {
      if (typeof doc.markdown !== 'string') throw new Error()
      for (const [,, key, min, max] of views.values()) {
        const value = doc.settings[key]
        if (!Number.isInteger(value) || value < min || value > max) throw new Error()
      }
    }
    if (!saved.draft) throw new Error()
    reopening = saved.accepted && JSON.stringify(saved.draft) !== JSON.stringify(saved.accepted)
      ? saved.draft : null
    if (reopening) document.body.inert = true
    mount(saved.accepted || saved.draft)
    $('#notice').textContent = 'Local fork'
  } catch {
    document.body.inert = false
    showError('Could not read the local fork.')
  }
}

const defaults = {seed: 42, weight: 29, sea: 41, step: 5}
try {
  const response = await fetch('./worlds.blood.md')
  if (!response.ok) throw new Error()
  mount({markdown: await response.text(), settings: defaults})
  try { $('#open').hidden = !localStorage.getItem(storageKey) } catch {}
} catch {
  showError('Could not load worlds.blood.md.')
}

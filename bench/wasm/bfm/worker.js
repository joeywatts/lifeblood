import {compile} from './compiler.js'

// Lattice values depend only on the world coordinate, field and seed.
function point(x, z, seed) {
  let value = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 97531)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) % 101
}

function sample(program, {seed, weight, sea, step}) {
  function read(name, maximum, ...args) {
    const fn = program.exports[name]
    if (!fn) throw new Error('Missing function ' + name)
    const value = Number(fn(...args.map(BigInt)))
    if (!(value >= 0 && value <= maximum)) throw new Error(name + ' must return 0–' + maximum)
    return value
  }

  // Tabulate the guest's easing rule once per integer percentage.
  const ease = Array.from({length: 101}, (_, i) => read('ease', 100, i))
  const anchors = Array.from({length: 9}, (_, i) => point(i, 0, seed))
  const signal = new Uint16Array(801)
  for (let i = 0; i < signal.length; i++) {
    const segment = Math.min(7, Math.floor(i / 100))
    signal[i] = read('blend', 10000, anchors[segment], anchors[segment + 1], i - 100 * segment)
  }
  function mix(a, b, fraction) {
    return a + (b - a) * ease[Math.round(fraction * 100)] / 100
  }
  function noise(x, z, field) {
    const i = Math.floor(x)
    const j = Math.floor(z)
    const row = y => mix(point(i, y, field), point(i + 1, y, field), x - i)
    return Math.round(mix(row(j), row(j + 1), z - j))
  }

  const size = 64
  const heights = new Uint8Array(size * size)
  const regions = new Uint8Array(size * size)
  const columns = new Uint8Array(size * size)
  const levels = Array.from({length: 101}, (_, i) => read('blocks', 64, i, step))
  for (let i = 0; i < heights.length; i++) {
    const x = i % size / 12
    const z = Math.floor(i / size) / 12
    const base = noise(x, z, seed)
    const fine = noise(x * 4, z * 4, seed + 1)
    const rain = noise(x * 1.5, z * 1.5, seed + 2)
    const h = heights[i] = read('height', 100, base, fine, weight)
    const region = regions[i] = read('biome', 4, h, rain, sea)
    columns[i] = region === 0 ? Math.max(levels[sea], levels[h]) : levels[h]
  }
  return {anchors, signal, size, heights, regions, columns}
}

let current
self.onmessage = async ({data: {source, settings}}) => {
  try {
    if (source !== current?.source) current = {source, program: await compile(source)}
    self.postMessage({result: sample(current.program, settings)})
  } catch (error) {
    self.postMessage({error: String(error.message || error)})
  }
}

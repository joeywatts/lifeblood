import {compile} from './compiler.js'

self.onmessage = async ({data: source}) => {
  try {
    const start = performance.now()
    const program = await compile(source)
    if (!program.exports.ridge) throw new Error('Define ridge(x: u64) -> u64')
    const heights = Array.from({length: 65}, (_, x) => {
      const height = program.exports.ridge(BigInt(x))
      if (height > 100n) throw new Error('ridge(' + x + ') exceeds 100')
      return Number(height)
    })
    postMessage({heights, elapsed: performance.now() - start, ...program.metrics()})
  } catch (error) {
    postMessage({error: error.message || String(error)})
  }
}

// The module and its single resident compiler live for the worker's lifetime.
let loading
async function open() {
  const response = await fetch(new URL('./compiler.wasm', import.meta.url))
  if (!response.ok) throw new Error('Compiler download failed (' + response.status + ')')
  const bytes = await response.arrayBuffer()
  const {instance} = await WebAssembly.instantiate(bytes, {})
  const api = instance.exports
  const initial = api.memory.buffer.byteLength
  const handle = api.editor_start()
  if (!handle) throw new Error('Cannot start compiler')
  return {api, handle, initial, bytes: bytes.byteLength, capacity: 0, revision: 0}
}

function message({api, handle}) {
  const bytes = []
  for (;;) {
    const byte = api.editor_byte(handle, bytes.length)
    if (byte === 256) break
    bytes.push(byte)
  }
  return new TextDecoder().decode(new Uint8Array(bytes))
}

// Reuse a single aligned buffer. Wasm growth can invalidate JS views after any call.
function reserve(state, length) {
  if (length > state.capacity) {
    const ptr = state.api.blood_alloc(length, 8) >>> 0
    if (!ptr) throw new Error('Compiler allocation failed')
    if (state.capacity) state.api.blood_free(state.ptr, state.capacity)
    state.ptr = ptr
    state.capacity = length
  }
  return state.ptr
}

function invoke(state, revision, index, args) {
  if (state.revision !== revision) throw new Error('Superseded Blood revision')
  const {api, handle} = state
  const ptr = reserve(state, args.length * 8)
  const words = new DataView(api.memory.buffer, ptr, args.length * 8)
  args.forEach((word, i) => {
    if (typeof word !== 'bigint' || word !== BigInt.asUintN(64, word)) throw new Error('Expected u64')
    words.setBigUint64(i * 8, word, true)
  })
  if (!api.editor_call(handle, index, ptr, args.length)) throw new Error(message(state))
  return BigInt.asUintN(64, api.editor_value(handle))
}

export async function compile(source) {
  const state = await (loading ??= open())
  const {api, handle, initial, bytes} = state
  const data = new TextEncoder().encode(source)
  const ptr = reserve(state, Math.max(data.length, 8))
  new Uint8Array(api.memory.buffer, ptr, data.length).set(data)
  if (!api.editor_edit(handle, ptr, data.length)) throw new Error(message(state))
  const revision = ++state.revision
  const exports = Object.create(null)
  message(state).split('\n').forEach((name, index) => {
    exports[name] = (...args) => invoke(state, revision, index, args)
  })
  return {exports, metrics: () => ({bytes, initial, memory: api.memory.buffer.byteLength})}
}

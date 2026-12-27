# M30 · Local browser editing

[Ridgeline](../../bench/wasm/bfm/editor.html) draws 65 samples of a Blood function. Edit its expression, choose **Check & draw**, then **Save locally**. For a visible change, replace the divisor 20 with 30. Next try returning `true`. The previous ridge should remain visible alongside a diagnostic. Save again and reload to recover both the erroneous draft and that ridge. The [M21 brush](browser.md) remains a separate example of a fixed publication.

## Build and run

Use Blood 0.0.23, Clang 19 and wasm-ld 19. From the checkout root run

```sh
out=bench/wasm/out/bfm
mkdir -p "$out"
blood load --stage-only .
blood check bench/wasm/bfm
blood build bfm --cdylib --target wasm32-unknown-unknown -o "$out/compiler.wasm"
cp bench/wasm/bfm/{editor.html,editor.js,compiler.js} "$out/"
cd "$out"
```

Serve this output directory with a static HTTP server, for example on loopback at `http://127.0.0.1:8080/editor.html`. Ensure JavaScript modules have the correct MIME type. After the first drawing you can take the browser offline for edits. Reload requires access to the static assets.

## Boundaries

* The [worker](../../bench/wasm/bfm/editor.js) uses [compile](../../bench/wasm/bfm/compiler.js) for each submission. A single Wasm instance owns a [Blood editor](../../bench/wasm/bfm/editor.blood) through a thread-pinned hot box for the worker's lifetime. The bridge passes source as UTF-8, reads function names from Blood and marshals u64 arguments and results as BigInts. JavaScript draws the returned numbers.
* [M29's session](../../compiler/drive/portable.blood) parses, resolves, type checks, solves ownership, lowers, links and executes with the Blood VM. Use public top-level functions with ordinary u64 inputs and a u64 result. Call earlier definitions only. No imports, prelude libraries, provider grants, generics, attributes, contracts or declared failures. The VM has a step budget per invocation. Some well-typed code can still fail during lowering or execution.
* A failed check leaves the current functions callable. A successful check supersedes all prior function indices. If a call traps, has the wrong arity or produces a height above 100, the page retains the previous drawing and successful source. It never publishes half a profile.
* Saving overwrites one origin-local JSON record containing the draft and the last successfully drawn source. The browser can deny or clear storage. Reload checks and samples that source afresh, then tries the draft if different. Compiler caches, VM state and handles never enter the record. There are no actions to replay.
* Use trusted examples. Worker separation keeps the UI responsive, but there is no hard memory quota or compilation deadline. A native Wasm failure or resource exhaustion may require a reload.

## Chromium regression

Run this from the output directory above with Node, Playwright and Chromium installed. It takes the page offline after loading, edits the real module, checks error recovery and compares the complete SVG path across reload.

```sh
node <<'JS'
const {chromium} = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const allowed = ['/editor.html','/editor.js','/compiler.js','/compiler.wasm']
const server = require('node:http').createServer((req,res)=>{
  if (!allowed.includes(req.url)) return res.writeHead(404).end()
  const type = req.url.endsWith('js') ? 'text/javascript' :
    req.url.endsWith('wasm') ? 'application/wasm' : 'text/html'
  res.writeHead(200, {'Content-Type':type})
  fs.createReadStream('.'+req.url).pipe(res)
})
server.listen(0,'127.0.0.1',async()=>{
  try {
    const browser=await chromium.launch({executablePath:'/usr/bin/chromium',chromiumSandbox:true})
    try {
      const page=await browser.newPage()
      page.on('pageerror', error=>console.error(error))
      await page.goto('http://127.0.0.1:'+server.address().port+'/editor.html')
      const profile=()=>page.getAttribute('path','d')
      const expect=async state=>{
        await page.waitForSelector('output[data-state='+state+']')
        console.log(await page.textContent('output'),await page.textContent('#metrics'))
      }
      await expect('ok')
      const original=await profile()
      const field=page.locator('#source')
      const valid=await field.inputValue()
      const run=async (source,state)=>{
        await field.fill(source)
        await page.click('#run')
        await expect(state)
      }
      await page.context().setOffline(true)
      for (let i=21;i<=30;i++) await run(valid.replace('/ 20','/ '+i),'ok')
      const good=await profile()
      assert.notEqual(original,good)
      for (const body of ['{','1 / x','true']) {
        const draft='pub fn ridge(x: u64) -> u64 { '+body+' }'
        await run(draft,'error')
        assert.equal(await profile(),good)
      }
      const invalid=await field.inputValue()
      await page.click('#save')
      assert.equal(await page.textContent('#saved'),'Saved')
      await page.context().setOffline(false)
      await page.reload()
      await expect('error')
      assert.equal(await field.inputValue(),invalid)
      assert.equal(await profile(),good)
      await run(valid,'ok')
      assert.equal(await profile(),original)
      await page.workers()[0].evaluate(async () => {
        const {compile} = await import(new URL('./compiler.js', self.location.href))
        const check = ok => { if (!ok) throw new Error('ABI regression') }
        const rejects = async action => {
          try { await action() } catch (error) { check(!!error.message); return }
          throw new Error('Missing diagnostic')
        }
        const {exports: api} = await compile('pub fn divide(x: u64, y: u64) -> u64 { x / y }')
        await rejects(() => compile('pub fn bad() -> u64 { true }'))
        await rejects(() => api.divide(1n))
        await rejects(() => api.divide(1n, 0n))
        check(api.divide(2n ** 64n - 1n, 1n) === 2n ** 64n - 1n)
        const next = await compile('pub fn answer() -> u64 { 42 }')
        check(next.exports.answer() === 42n)
        await rejects(() => api.divide(10n, 2n))
      })
      console.log('PASS')
    } finally {await browser.close()}
  } finally {server.close()}
})
JS
```

## Measurements

Three fresh headless Chromium 156.0.8078.79 profiles on Linux x86-64, AMD EPYC 9V74, four CPU equivalents and 16 GiB shared with other builds. The release build used Blood 0.0.23 (#304e45c1), Clang and LLD 19 and [M29](in-memory.md) in the reduced M21 workspace with the editor package added. All three runs passed the regression above.

| Metric | Observation |
| --- | --- |
| Wasm response body, no compression | 13,421,586 bytes, zero imports |
| Wasm with `gzip -9nc` for size comparison | 4,645,436 bytes |
| HTML and both JavaScript modules | 7,345 bytes |
| Linear memory before session, after first profile, after ten edits | 1,376,256 → 1,441,792 → 1,507,328 bytes |
| First profile, including loopback download and instantiation | 516.2, 648.7 and 363.3 ms |
| Warm edits, ten different divisors per profile | Median 1.8 ms across 30 edits, range 1.1–11.6 ms |

Worker timing starts before calling `compile` and ends after 65 VM calls. It excludes worker startup, messaging and DOM updates. Linear memory is the size of the exported Wasm buffer, excluding compiled code, the response buffer, JavaScript and browser overhead. This short run cannot establish a long-term memory bound.

# M21 · Browser feasibility

M21 measured fixed publications. [M30](browser-editing.md) revisits the editing decision for pure numeric Blood using a resident in-memory compiler.

**Viewing — go for a fixed, trusted publication.** [Growing ink](../../bench/wasm/lifeblood/index.html) runs a small brush in the Lifeblood VM. The ordinary page loads only the brush module. A reader can add stamps, save a local fork and reopen it after reloading. The published page always starts with the original 48 stamps. The fork records a stamp count for this deterministic drawing in one origin-local storage slot. The next save replaces it. The browser may deny or clear storage.

**Local Blood editing — no-go.** Parsing and resolution work in Chromium. The [session constructor](../../compiler/drive/lifeblood/runtime.blood) still creates a temporary directory and a compiler store with filesystem, process and libc services. The in-memory forest test covers a layer below that interface. No browser implementation of these services, durable compiler session, full checking or guest replacement was demonstrated. Reconsider editing after a browser host checks a replacement, rejects an invalid edit without losing the previous result and restores the edited document across a restart.

The viewer accepts no source, image uploads or external bytecode. It does not offer general image import, a BFM editor or an untrusted execution boundary. A real publication pipeline would need to supply verified portable programs and preserve document state beyond this one example.

## Reproduce

Use Blood 0.0.23, Clang 19 and wasm-ld 19 on PATH. From the checkout root, build sequentially in a fresh store. The generated files stay under the ignored Wasm output directory.

```sh
out=bench/wasm/out/lifeblood
mkdir -p "$out"
blood load --stage-only .
blood check bench/wasm/lifeblood bench/wasm/store-probe
blood build lifeblood-probe --cdylib --target wasm32-unknown-unknown -o "$out/brush.wasm"
blood build resolver-probe --cdylib --target wasm32-unknown-unknown -o "$out/probe.wasm"
blood build store-probe --cdylib --target wasm32-unknown-unknown -o "$out/store.wasm"
cp bench/wasm/lifeblood/index.html "$out/"
cd "$out"
wc -c index.html *.wasm
for file in *.wasm; do gzip -9nc "$file" | wc -c; done
```

Serve this directory on loopback with a static HTTP server. For example, with Node installed, run the following in that directory.

```sh
node -e '
require("node:http").createServer((req, res) => {
  const path = req.url.split("?")[0]
  if (!["/", "/brush.wasm", "/probe.wasm", "/store.wasm"].includes(path)) {
    return res.writeHead(404).end()
  }
  res.setHeader("Content-Type", path === "/" ? "text/html" : "application/wasm")
  res.end(require("node:fs").readFileSync(path === "/" ? "index.html" : path.slice(1)))
}).listen(8080, "127.0.0.1")'
```

1. Open `http://127.0.0.1:8080/`. Add 12 stamps and save the fork. Reload. Expect 48 stamps. Open the local fork and expect the same 60 stamps as before. The button stops at 240.
2. Open `http://127.0.0.1:8080/?measure`. Wait for three JSON rows below the drawing. A failed assertion reports an error instead. For automation, wait for `pre[data-result]` and require `data-result="pass"`. This mode leaves the fork alone.
3. For independent samples, repeat with fresh browser profiles. Keep the server, build and input sizes fixed.

## What ran

* [Brush](../../bench/wasm/lifeblood/probe.blood) constructs a fixed three-instruction BIR function per stamp. The Blood host supplies the stamp index modulo twelve. The VM adds two with checked arithmetic. The probe prepares a new program, executes it through `live_value` and reads the numeric result. JavaScript draws the spiral and checks every timed radius.
* [Compiler](../../bench/wasm/resolver-probe/probe.blood) parses and resolves `fn main() -> u64 { 42 }` against empty names and must find one expression. An untimed malformed function must fail.
* [Store](../../bench/wasm/store-probe/probe.blood) stages a 4 KiB page with a varying first byte in `store_v2.Forest`. A fresh forest must reject a damaged copy at the same address, admit the original and return identical bytes. This exercises content addressing in memory. The browser's local fork uses a separate Web Storage API.

## Measurements

Five fresh headless Chromium 156.0.8078.79 processes on Linux x86-64, AMD EPYC 9V74, four CPU equivalents and 16 GiB shared with other builds. Blood 0.0.23 (#304e45c1), Clang and LLD 19.1.7, release defaults. The measured compiler sources were M20 (841195a4) with these probes in a reduced workspace containing std, compiler, verify, binfmt, diff, lifeblood and blood_core. All three modules had zero imports. The HTML was 4,430 bytes.

| Module | Raw bytes | gzip bytes | Linear memory bytes | Fetch ms | Instantiate ms | First call ms | Warm µs/call |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| VM brush | 1,699,436 | 555,417 | 1,114,112 | 49.0 | 43.4 | 6.3 | 32.7 |
| Parse and resolve | 2,385,180 | 813,397 | 1,179,648 | 108.1 | 13.5 | 20.9 | 48.6 |
| Store forest | 109,761 | 37,747 | 1,114,112 | 28.5 | 11.6 | 2.3 | 90.4 |

Each latency is the median of five samples. Fetch includes reading the uncompressed loopback response into an ArrayBuffer with caching disabled. Instantiate includes Wasm compilation. The first invocation can still compile code lazily. Each warm sample averages the next 1,000 calls including JS checks and any input allocation, copy and free. The VM warm means ranged from 23.1 to 47.9 µs. Its loopback fetch ranged from 38.3 to 63.9 ms. These timings exclude canvas rendering and storage. Network and mobile performance remain open.

Memory is the exported Wasm buffer capacity immediately after instantiation. It stayed unchanged through each timed loop. This excludes JavaScript, generated machine code, browser overhead and GPU memory. Neither live heap occupancy nor total process residency can be inferred from these capacities.

All five runs also reopened the 60-stamp fork after a page reload, checked pixel equality, reached the 240-stamp limit and refused an out-of-range stored count. This supports an interactive viewer for the fixed brush. The next test for viewing is to publish a real checked guest from a native session and preserve its behavior and editable state without hand-constructing BIR.

# M13 · Embedding Lifeblood in a Blood host

The [headless example](../../apps/lifeblood-host/main.blood) represents two trusted BFM documents. Each owns a session. The host explicitly submits blocks, retains the last accepted revision across failures, and writes a checkpoint at a path it controls. The second command below starts a separate process with a fresh compiler store. Neither command spawns the worker.

## Run it

Use the toolchain in [running.md](running.md). From the checkout root, run the builds sequentially.

```sh
blood load --stage-only .
blood build --dev lifeblood_host.main -o /tmp/lifeblood-host
blood build --dev blood.drive.lifeblood -o /tmp/lifeblood
blood build --dev lifeblood_check.main -o /tmp/lifeblood-check
dir=$(mktemp -d)
/tmp/lifeblood-host save "$dir/a.image"
/tmp/lifeblood-host restore "$dir/a.image"
/tmp/lifeblood run "$dir/a.image"
/tmp/lifeblood-check /tmp/lifeblood
blood test compiler/drive/lifeblood/runtime_tests.blood compiler/drive/lifeblood/image_tests.blood compiler/eval/live_resume_tests.blood compiler/eval/trace_tests.blood compiler/eval/value_gc_tests.blood
```

The host reports creation time, the first definition, a multiline replacement and the mean of 100 prepared reruns. The warm loop checks every answer and requires zero compiler checks. A's saved value stays 42 while its function and handle return 43. B's independent definition returns 49. Restore also tries a truncated checkpoint and verifies that the prepared entry still works. The CLI should print 43 from the same image.

## Host contract

Use the [host package](../../apps/lifeblood-host/package.blood) as a workspace dependency example. The compiler package declares network capability. The live guest package remains configured without host capabilities or FFI. Run only trusted local code. A session is a unit of state isolation inside one process, not a security sandbox.

```blood
let doc = blood.drive.LiveSession.create()?
defer doc.close()
let installed = doc.submit("painting/adjust", "fn adjust(x: u64) -> u64 { x + 2 }")
let answer = doc.submit("painting/preview", "adjust(40)")
let again = doc.rerun()
let image = doc.snapshot()?
```

Provide `std.os.Libc`, `std.sys.Fs` and `std.sys.Process` as shown in the example. Keep one owner per document, serialize access and defer close immediately after creation. Do not clone the owner. Close releases the resident compiler state and attempts to remove the private temporary store. Closing twice is safe. Creation and snapshot failures raise `blood.drive.LiveFault`.

| Operation | Behavior |
| --- | --- |
| `submit(id, source)` | Apply one declaration, binding or expression. A definition prepares the existing entry without executing it. An expression or value binding executes immediately. |
| `rerun()` | Execute the current prepared entry. Its ID stays attached across definition edits. |
| `snapshot()` | Return the logical image as owned UTF-8 text. The host chooses when and where to save it. |
| `restore(id, data)` | Decode, check and prepare a candidate. Publish only on success. The ID identifies the restored entry. Opening never evaluates the saved expression. |
| `close()` | Release the session. Subsequent submissions report a closed session. |

[LiveReport](../../compiler/drive/lifeblood/runtime.blood) carries the source ID, metrics and a tagged outcome. Match Defined, Exposed, Restored, Number, Flag, Code, Value or Error. Code includes source and tree text. Value contains a type spelling and a display string for structured projections. These displays are not a native object ABI. Terminal prefixes and commands belong to the [CLI](../../compiler/drive/lifeblood/cli.blood).

Errors distinguish input, checking, evaluation, traps, image decoding and closed sessions. Use the supplied ID to associate a rejection with the attempted block. When the compiler locates an error in an unchanged, unambiguous copy of that block, the optional span gives half-open UTF-8 byte offsets relative to the submitted string. Generated code, other members and some parser failures may have no span. Diagnostic messages are for display. Session IDs, block IDs, compiler caches and VM indices are outside the persisted image. The document host owns source history and the mapping of blocks to definitions.

## Source and persistence boundary

Each call accepts at most 32,768 bytes. Only a single function declaration can span lines. Submit separate blocks individually. Outer whitespace is trimmed. The live frontend still lowers macros and quotation forms. BFM should retain the original Markdown for editing. A leading colon cannot issue a terminal command through this API.

The existing version 4 encoding is unchanged for single-line definitions. A multiline function uses a single `multiline` record. Escape percent signs as `%25`, carriage returns as `%0D` and line feeds as `%0A`, then decode in reverse order. This preserves comments, string contents and literal escape-looking text. Older workers reject the new record. M8 source-based definition operations still require single-line source. The image stores supported materialized values and symbolic handles, not arbitrary heaps or execution stacks.

The host exercises the runtime boundary for [BFM](bfm.md). Markdown parsing, widgets and document layout remain [later work](roadmap.md).

## M14 · Native services

The [headless brush test](../../compiler/drive/lifeblood/runtime_tests.blood) defines a recording canvas and a preview layer in native Blood. Run it with `blood test -k 'editable brush' compiler/drive/lifeblood/runtime_tests.blood`. A pointer event at (7, 8) calls a checked guest function. In this example the four fields carry x, y, brush size and color.

```blood
fn brush(x: u64, y: u64) -> u64 needs { LiveHost } {
    LiveHost.call("canvas.draw", LiveArgs { a: x, b: y, c: 4, d: 42 })
}
```

Submit the function through `doc.submit`. The host can then wire its own layer for an event and reuse the prepared event with a different provider. The guest layer `LiveNative` forwards the call to that provider. A guest call without a layer fails checking.

```blood
provide { LiveHost.Recording(log) } {
    let stroke = doc.submit_with_host("pointer", "provide { LiveNative } { brush(7, 8) }")
}
provide { LiveHost.Preview } {
    let width = doc.rerun_with_host()
}
```

Implement `blood.drive.LiveHost.call(operation: str, args: blood.eval.LiveArgs) -> u64 fails { blood.drive.LiveFault }` in the native layer. The VM copies a 1–256 byte operation name and four unsigned 64-bit fields out of the guest heap. A successful call returns a single unsigned 64-bit value to the suspended guest. Each call runs in order, including duplicates. A provider failure stops evaluation with its message in an `Evaluation` error. Earlier external effects remain visible. Use a staging buffer in the host for all-or-nothing drawing.

Ordinary `submit`, `rerun`, macro expansion and the worker deny native calls. Restore only prepares the entry. No grant or native resource is stored in the image. The host owns provider lifetime through its `provide` scope, including cleanup after errors. Restrict each layer to approved operations and validate every payload. The entire evaluation can reach the provider, including code that calls the generated hook directly. This interface is for trusted local guests.

See [M15 persistent objects](objects.md) for the optional graph in the same checkpoint.

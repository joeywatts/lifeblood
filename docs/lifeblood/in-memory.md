# M29 · Checking and running Blood in memory

[Session](../../compiler/drive/portable.blood) owns one accepted source, an ordered list of checked functions and one [VM program](../../compiler/eval/numeric.blood). It needs no services. The host owns drafts and durable data. A new session starts empty.

```blood
let s = blood.portable.Session.new()
s.edit("pub fn twice(x: u64) -> u64 { x * 2 }")?
let .Some(index) = s.lookup("twice") else { return }
let answer = s.call(index, [21])?
assert answer == 42
```

Submit the entire document's top-level functions together, in dependency order. Public or unmarked functions can have zero or more ordinary `u64` parameters and one `u64` result. The supported examples use numeric literals, arithmetic, comparisons, conditionals, local bindings and calls to earlier functions. The resolver begins with empty names and no prelude. The session rejects nonfunctions, generics, defaults, private declarations, attributes, contracts, service requirements, failure effects, namespaces, cycles and forward calls. There is no package loader, FFI, host service or action bridge.

## What runs

1. An identical accepted source returns immediately. Otherwise the ordinary Blood parser reads the new file. Earlier functions have no way to observe later declarations, so complete functions in the byte-identical prefix retain their signatures, ownership summaries and planned units. Any changed declaration invalidates the whole suffix, even unrelated functions.
2. For each remaining declaration, Blood resolves names, checks the signature and body, seals inferred types, solves ownership through the [single-member path](../../compiler/own/sig/scc.blood) and plans a BIR unit. The linker assembles all units in declaration order for `wasm32-unknown-unknown`. Only successful linking replaces the program.
3. Look up indices again after every successful edit. Calls share lazy VM bytecode and have separate heaps and a 100,000-step budget. A runtime trap is a failed call. Publication checks the code without evaluating it, so hosts that also need a last successful rendering must keep that separately.

There is no temporary directory, command invocation, native code generation or disk query session in this path. This is a small ordered module compiler. It reparses changed files, copies retained units and relinks the module. Source length and compiler memory use are not bounded here. The VM step budget does not limit parse or compile time.

## Reproduce

```sh
blood load --stage-only .
blood test --dev compiler/drive/portable_tests.blood
blood check compiler/drive/portable.blood compiler/eval/numeric.blood compiler/own/sig/scc.blood
blood lint compiler/drive/portable.blood compiler/eval/numeric.blood compiler/own/sig/scc.blood
```

[The test](../../compiler/drive/portable_tests.blood) reads cumulative counters directly. Checks count attempted compilations, including failed attempts. Reuse counts accepted functions carried into each candidate, including rejected candidates. Calls count VM invocations after arity validation.

On Linux x86-64, AMD EPYC 9V74 with four shared CPU equivalents, Blood 0.0.23 (#304e45c1), these are per-operation counts for a two-function document. They measure reuse of real compiler work independently of timing.

| Operation | New checks | Reused functions |
| --- | ---: | ---: |
| Initial module | 2 | 0 |
| 100 calls with changing arguments | 0 | 0 |
| Identical submission | 0 | 2 |
| Replace only the caller after four rejected drafts | 1 | 1 |
| Replace the callee and retain the caller text | 2 | 0 |

The rejected drafts exercise a parse error, a wrong return type, an unknown name and an invalid argument type. Each is followed by a successful call to the previous function. Division by zero fails at runtime and the next call succeeds.

A development Wasm smoke build in a reduced workspace used a temporary export around the same session. Node instantiated it with zero imports and compiled five terrain functions together, including two calls from interpolation to easing. A separate conditional calling `double(y)` returned 60 for `x = 10, y = 30, z = 12`. Browser packaging and timing belong to M30.

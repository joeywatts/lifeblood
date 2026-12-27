# Running Lifeblood

Start with [Procedural worlds](terrain.md) for the browser or [lexical closures](lexical.md) for the native prompt. The M21 setup below covers the base native environment.

See [embedding and the two-document host](embedding.md), [first-class handles](handles.md), [effectful calls](effects.md), [runtime signatures](signatures.md), [typed lookup](references.md), [first-class definitions](definitions.md), [resumable compiler calls](resume.md), [guest reflection and headless execution](replay.md), [typed arenas](arena.md), [general templates](templates.md), [typed quotes and patterns](typed.md) and [expressions and macros](expressions.md) for the new session commands and examples.

Use a trusted Linux checkout, Blood 0.0.23 and Clang 19. From the repository root, run these commands in sequence. Two concurrent builds in one checkout can supersede one another.

```sh
blood load --stage-only .
blood build --dev blood.drive.lifeblood -o /tmp/lifeblood
blood build --dev lifeblood_check.main -o /tmp/lifeblood-check
/tmp/lifeblood-check /tmp/lifeblood
/tmp/lifeblood-check /tmp/lifeblood bench
```

Run `/tmp/lifeblood` for interactive input. It prints `ready` once and reads one command per line. EOF or `:quit` ends the session. Use `:stats` to toggle counters on subsequent replies. The VM budget is 100,000 steps per evaluation, shared across suspensions. The resumes counter counts compiler and native answers delivered to suspended calls.

## Embed the runtime

Build `blood build --dev lifeblood_host.main -o /tmp/lifeblood-host`. Follow the [embedding guide](embedding.md) to run two independent documents using one session per document. The example checkpoints document A and verifies that B remains isolated.

## Resolve a handle without a prototype

Run `/tmp/lifeblood run docs/lifeblood/handles.image` for 42. The [handle guide](handles.md) covers fallible lookup, provider substitution and saving handles across restarts.

## Invoke a function with effects

Run `/tmp/lifeblood run docs/lifeblood/effects.image` for 42. See [resolved identity and effectful calls](effects.md) for runtime selection with two providers and typed failure handling.

## Discover and compose by signature

Run `/tmp/lifeblood run docs/lifeblood/discovery.image` for 98. The [reflection guide](signatures.md) demonstrates filtering by type and effects, handling a service and detecting ambiguity.

## Look up a function at runtime

Run `/tmp/lifeblood run docs/lifeblood/lookup.image`. It selects two predicates by name, invokes them with a movie and duration, and prints 98. The [lookup guide](references.md) also covers fallible lookup and saved references.

## Edit an image from Blood

```sh
demo=$(mktemp -d)
/tmp/lifeblood run docs/lifeblood/upgrade.image "$demo/updated.image"
/tmp/lifeblood run "$demo/updated.image"
```

The first command saves the checked changes and prints 42. The second runs the new image read-only. The optional destination is replaced only on successful calculation.

## Run a saved program without a prompt

```sh
demo=$(mktemp -d)
(cd "$demo" && /tmp/lifeblood) < docs/lifeblood/replay.live
/tmp/lifeblood run "$demo/program.image"
```

The last command prints `90`. Its saved Blood function acquires the arena, inspects a record, rewrites a duration and evaluates the new quote.

## Save a value and a calculation

```sh
demo=$(mktemp -d)
cd "$demo"
/tmp/lifeblood <<'FIRST'
fn adjust(x: u64) -> u64 { x + 2 }
fn total(x: u64) -> u64 { adjust(x) * 2 }
let saved = total(19)
total(19)
fn adjust(x: u64) -> u64 { x + 3 }
:save work
FIRST

/tmp/lifeblood <<'SECOND'
:open work
:run
saved
fn adjust(x: u64) -> u64 { x + 4 }
total(19)
saved
SECOND
```

The second worker prints 44, 42, 46 and 42 among the acknowledgements. Each process initializes a fresh compiler store. Try reading the file `work` between invocations. The stored number has lost its initializer, while the calculation still names total.

## Session semantics

- Write a single `fn`, `service` or `layer` definition on one line. Replacing a function rechecks the workspace and prepares the current expression. Execution waits for an expression or `:run`. A newly defined function cannot close over a session value. Pass the value as an argument.
- Enter a Blood expression whose result type is u64. On success it becomes the current calculation. A `let name = expression` evaluates once and makes the snapshot name the current calculation. A later rebind sees the previous value on its right-hand side. The wrapper name `cell` is reserved.
- `:run` executes the prepared calculation with a fresh heap. Syntax errors, type errors and failed evaluations leave the published program and values intact. A new definition may make a valid calculation trap when explicitly run. The edit itself remains valid in that case.
- `:save PATH` atomically replaces a local image through a temporary sibling. Use a private directory. There is no encryption or guarantee against power loss. `:open PATH` replaces the whole session after parsing, checking and preparing the candidate. File paths are literal, relative to the process working directory unless absolute.
- Treat all programs and images as trusted. The numeric guest package has no FFI grants or standard library overlay. The step budget does not limit compiler time or memory. Use a separate isolation boundary for untrusted input.

## Image format

M2 writes [version 2](expressions.md). It also reads the original UTF-8 numeric image with LF endings. Its first line is `lifeblood 1 blood-u64-v1`. The numeric version covers framing, and the last field identifies the guest dialect and value representation. Next come zero or more function sources, then zero or more `val NAME DECIMAL` records and at most one `expr SOURCE`. A final `end` line includes its newline. Names must be unique within each list. Loading verifies canonical spelling and checks the sources against the installed compiler. This format has no automatic migration or integrity check.

M1 limits images to 1 MiB, 256 functions, 256 values and one calculation. Keep input lines below 8 KiB. A session carries no executable authority between processes. Live resources, arbitrary objects and native guest programs remain outside M2.

## Verify a change

```sh
blood test compiler/drive/lifeblood/image_tests.blood
/tmp/lifeblood < docs/lifeblood/session.live
/tmp/lifeblood-check /tmp/lifeblood
```

The Blood unit tests exercise the image reader and the standard simulated filesystem. The session fixture deliberately contains a type error and a division by zero. Look for one trap followed by two successful 42s. The check executable drives three workers through pipes, waits for each to exit, and uses a new working directory and compiler store for each. It checks both restart cycles and rejection of malformed or ill-typed files.

## Code map

- [Driver](../../compiler/drive/lifeblood/session.blood) handles commands, draft revisions and publication.
- [Compiler bridge](../../compiler/drive/lifeblood/compile.blood) imports a synthetic source unit into the resident query session and links checked BIR in memory.
- [VM](../../compiler/eval/live.blood) retains a prepared module, callee index and lazy bytecode. A rerun skips the compiler.
- [Images](../../compiler/drive/lifeblood/image.blood) use the standard filesystem and the same parsing and preparation paths as interactive input.
- [Integration checks](../../apps/lifeblood-check/main.blood) and [measurements](../../apps/lifeblood-check/bench.blood) run out of process.

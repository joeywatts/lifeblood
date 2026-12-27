# Lifeblood

[Try Procedural worlds](terrain.md) · [Editable Blood Flavored Markdown](../../bench/wasm/bfm/worlds.blood.md) · [M22–M31 verification plan](phase2.md)

[Roadmap](roadmap.md) · [M13 embedding guide](embedding.md) · [M13 acceptance criteria](m13.md) · [Blood Flavored Markdown](bfm.md)

[Native calls](embedding.md) · [Persistent objects](objects.md) · [Closures](closures.md) · [Lexical capture](lexical.md) · [Reactive views](views.md) · [Inspection](inspection.md) · [Fragments](fragments.md) · [Linux execution guard](guard.md) · [Browser study](browser.md)

Proposed direction for the fork · [First milestone and handoff](milestone.md) · [Build and run](running.md) · [Progress](progress.md) · [M2 expressions and macros](expressions.md) · [M3 typed quotes](typed.md) · [M4 general templates](templates.md) · [M5 typed arenas](arena.md) · [M6 guest reflection](replay.md) · [M7 resumable calls](resume.md) · [M8 live definitions](definitions.md) · [M9 typed function references](references.md) · [M10 runtime signatures](signatures.md) · [M11 resolved types and effectful calls](effects.md) · [M12 first-class effectful handles](handles.md)

## Try a brush across processes

With the [Blood toolchain](running.md) on Linux, run from the repository root. Each command starts a fresh process. Use your own trusted examples.

```sh
d=$(mktemp -d)
blood load --stage-only .
blood build --dev lifeblood_host.main -o "$d/host"
"$d/host" brush save "$d/brush.image"
"$d/host" brush resume "$d/brush.image"
"$d/host" brush inspect "$d/brush.image"
"$d/host" brush export "$d/pen.fragment"
"$d/host" brush import "$d/pen.fragment"
```

Save draws color 0 and checkpoints two tools with a shared palette. Resume draws colors 1 and 2. Inspect independently reopens the original checkpoint, prints the brush definition, sets the color to 2 and uses the marker to check the edit. Neither operation overwrites the file. Export creates a separate example with a used pen and saves just its dependencies. Import draws color 1 in a blank session using a new provider.

Lifeblood explores a live, image-based Blood environment. Keep the compiler running. Edit a definition while its callers exist. Inspect the result, recover from a bad edit, close the process and come back to the same work. Preserve Blood's checking, ownership and effect rules throughout.

## What should feel different

Imagine saving the result of a calculation and keeping the calculation itself available.

```blood
fn adjust(x: u64) -> u64 { x + 2 }
fn total(x: u64) -> u64 { adjust(x) * 2 }
let saved = total(19)
total(19)
```

Both give 42. Redefine adjust to add three. Running total again gives 44. The value saved earlier remains 42. Restart the process from a saved image and both answers should survive. This is the first release target.

## What an image means

Start with a **logical image**. Save the user's definitions, materialized values and the last runnable expression, with a format version and compatibility metadata. Rebuild executable state from checked definitions. Loading must never replay the user's command history. A compiler store can be deleted without losing the image.

Keep three lifetimes distinct.

| Lifetime | Contents |
|---|---|
| Image | Durable user state with names, source and explicit value encodings |
| Session | Resident compiler state, current checked revision and prepared executable |
| Evaluation | VM stack, heap, budget and temporary resources |

Compile a candidate revision separately. Publish its user-visible state only after it succeeds. The compiler may retain useful query work from a rejected attempt. Publication cannot undo external effects, so the first release handles only pure computations.

## Original direction

1. **Resume a calculation.** Prove live replacement, recovery and cross-process restore with small numeric programs.
2. **Resume a program as a value.** Add first-class quoted expressions, structural matching and transformations in guest Blood. Save a tree, restore it, edit it and call a redefined function through it. Give references persistent identities independent of VM ordinals.
3. **Extend the language from inside.** Test hygienic binding, typed quotation and expansion dependencies with a macro that evaluates its operand exactly once.
4. **Broaden the image.** Explore shared objects, changed schemas, effects, inspection and native code. Specify resource lifetimes and migration before promising to restore arbitrary running programs.

## What to carry forward

Earlier experiments used Blood revision `ea12b2bda66c55902e1aebd50446baa6a4fb53a5`. Their numbers are historical observations on small programs, not release targets.

- The resident experiment reused a query session and prepared VM program. Over 1,000 body edits it observed one fresh check per edit. Median edit-to-answer was 20.56 ms and prepared rerun was 35.84 µs through a pipe. Preserve the counters, tests and separation of preparation from execution.
- The expression experiment demonstrated guest enum matching, recursive rewrites and macro expansion. It rebuilt the executable for each submission and used placeholder native buffer helpers for VM-only linking. Keep the examples for later. Exclude those helpers, the ordinal decoder and the ad hoc macro reader from the initial port.
- Neither experiment restored a whole session. Each started a fresh VM heap per execution. A source transcript alone would reevaluate saved values after redefinition.

Keep changes narrow enough to compare with upstream. Use the existing Blood language, compiler and VM. Leave the regular build, CLI and file format usable independently of Lifeblood.

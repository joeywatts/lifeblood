# M6 · Programs working on programs

A Blood function can choose a quotation at runtime, inspect its checked syntax, pass a visitor to a rewrite, and evaluate the new quotation. The original stays available.

```blood
fn trim(a: Arena, n: Node) -> Edit {
    match n.kind {
        .Literal("98") => if n.ty == "u64" { .Number(90) } else { .Keep },
        _ => .Keep
    }
}

fn preview(q: Code<Movie>) -> u64 {
    let a = q.arena()
    if a.node(a.root).kind is .Record {
        let cut = q.rewrite(trim)
        cut.eval().minutes
    } else {
        q.eval().minutes
    }
}
```

The rule changes every matching literal in the record. It does not check the field name. See [the one-line input fixture](replay.live) for the declaration and the call.

```sh
./lifeblood < docs/lifeblood/replay.live
./lifeblood run program.image
```

The first command authors the image. The second opens it, checks and runs the saved calculation directly, prints the result and exits. It reads no commands and leaves the file unchanged. A missing calculation or failed evaluation is an error.

## Contract

* For an M4 `Code<T>`, `q.arena()` returns an immutable snapshot. Pass it to helpers, traverse its children and match on `NodeKind`. See [the node and edit reference](arena.md).
* `q.rewrite(visit)` takes a Blood function of type `fn(Arena, Node) -> Edit`. The visitor sees the original snapshot for every node. The compiler checks all edits together against T before the new code can run. An all-Keep pass returns the original tree with splices intact. A failed edit aborts the calculation.
* `q.eval()` returns T. Code can also be returned, passed on or bound in the image. Arena lookup functions and node numbers are temporary.

## M6 implementation history

[M7](resume.md) supersedes the replay mechanism below. The guest API and saved image format are unchanged.

The [VM bridge](../../compiler/eval/live_bridge.blood) recognizes generated demand calls only in an enabled live program. It copies the code constructor tree, result family and edit data out of the VM heap. The [session](../../compiler/drive/lifeblood/replay.blood) asks the resident compiler for a snapshot or a checked replacement. It adds the answer to a generated module and restarts the pure calculation. Requests match by structural equality, including the edit list. Selecting different values at the same call site is supported.

This trades cold latency for simple ownership. No suspended frame points into an old module. Warm reruns use the prepared module and lazy bytecode. A new calculation or a cold restore may need fresh compiler passes. Replaying effects would repeat them, so this design requires pure guest execution. The resolver caps distinct answers at 24 and checks cumulative steps between requests. The usual VM and image limits also apply.

## Composing passes

A visitor can be a function parameter. The same rule also works in a typed macro. With the film and trim definitions from the fixture, try these lines.

```blood
fn process(q: Code<Movie>, visit: fn(Arena, Node) -> Edit) -> u64 { q.rewrite(visit).eval().minutes }
process(film, trim)
macro shorten(m: Code<Movie>) -> Code<Movie> { m.rewrite(trim) }
shorten!(Movie { title: "Moon", minutes: 98 }).minutes
eval(film).minutes
```

The first two calculations give 90. Reading the original gives 98. Macro expansion uses a separate pure calculation, so it can request compiler answers too.

## Boundaries

These operations live in Lifeblood's image compiler. They apply to typed code values. Named declaration editing still uses M5 commands. Snapshot types can be missing, and rewriting materializes splices into one block with the scope limitations detailed in M5. Generated helper names beginning with lbDemand, lbLookup, lbCollect, lbMissing and LbChanges are reserved. Use trusted local images only.

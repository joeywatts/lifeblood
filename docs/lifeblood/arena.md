# M5 · Inspecting and rewriting checked expressions

Run the [worker](running.md) in a scratch directory and paste each command on one line. The [complete example](arena.live) saves an image named arena.image.

## Find and edit a literal in a closed record

```blood
struct Movie { title: str, minutes: u64 }
let film: Code<Movie> = quote { Movie { title: "Moon", minutes: 98 } }
:tree film
fn trim(a: Arena, n: Node) -> Edit { match n.kind { .Literal("98") => if n.ty == "u64" { .Number(90) } else { .Keep }, _ => .Keep } }
:rewrite shortFilm = trim(film)
eval(shortFilm).minutes
eval(film).minutes
```

The first result is 90. The original still returns 98. The record has no splice sites. The compiler found the literal while checking the whole block. This rule changes every matching literal in the target, regardless of its field name.

## Query a program from Blood

```blood
fn titleType(a: Arena) -> str { a.node(a.root).ty.clone() }
:query titleType(film)
fn count(a: Arena) -> u64 { let k = 0u64; for i in 0..a.size { if a.node(i).ty == "u64" { k += 1 } }; k }
:query count(film)
```

These return Movie and 1. The commands select a target. Ordinary Blood functions do the reading and matching. Pass the arena and nodes to other functions, inspect their fields, loop or recurse. A query does not execute the target or replace the last calculation.

## Reuse part of a tree

```blood
let price: Code<u64> = quote { 40 + 2 * 1 }
fn simplify(a: Arena, n: Node) -> Edit { match n.kind { .Binary("*") => if a.child(n, 1).text == "1" { .Use(n.first) } else { .Keep }, _ => .Keep } }
:rewrite simple = simplify(price)
inspect(simple)
eval(simple)
```

The result is 42. The multiplication is gone. Use selects the left operand without spelling it again. This rule matches the particular spelling 1. The literal payload comes from source, including any suffix or surrounding parentheses in its span.

## Rewrite an ordinary function

```blood
fn short(m: Movie) -> bool { m.minutes < 98 }
fn inclusive(a: Arena, n: Node) -> Edit { match n.kind { .Binary("<") => .Operator("<="), _ => .Keep } }
:rewrite relaxed = inclusive(short)
short(eval(film))
relaxed(eval(film))
```

The results are false and true. Use the original name as destination to replace its definition. Saving a revised function under a different name leaves its existing references, including recursive calls, as written. A successful function edit retains the active calculation. A successful Code edit selects the new tree. A failed edit publishes neither.

## Guest interface

- `Arena` exposes root and size. IDs are valid from zero through size minus one. `a.node(id)` returns a Node. `a.child(n, index)` selects a zero-based child. Out-of-range reads trap.
- `Node` carries id, kind, ty, text, binding, parent, first, next, count, lo and hi. A missing parent, first child or next sibling uses a.size. Child order follows the compiler, which can canonicalize record fields. lo and hi are half-open byte offsets in the checked declaration, including the wrapper for Code.
- `NodeKind` includes Literal, Binary, Local, Param, Let, Field and Call with string payloads. Other tags include If, Match, Block, Record, Variant, Tuple, Index, Assign, Closure and For. Less common forms share Other. See [guest declarations](../../compiler/drive/lifeblood/guest.blood).
- `binding` identifies a lexical slot within this snapshot. Two shadowed variables can have identical names and distinct bindings. An empty string means no mapped slot. Compare nonempty bindings within one snapshot only.
- `ty` is the compiler type spelling when available. Unknown is an empty string in Blood and a question mark in the tree display. Lowering can merge or omit operations. The arena uses checked temporary and local types plus return and tail information. It is a partial source view, not a type proof. Publication always requires a fresh compiler check.
- `Edit` supports Keep, Number(u64), Bool(bool), Operator(str), Use(u64) and Replace(str). Operator expects a binary operator. Use takes a direct child on supported non-binding expressions. Replace accepts one expression of trusted Blood source at the destination scope. Names in it can capture local bindings. Edits are simultaneous. Overlaps fail, so apply nested rules in separate passes.

## How it works and where it stops

The [compiler bridge](../../compiler/drive/lifeblood/compile.blood) reads the selected member and its TypedCore from the resident query session. [Arena construction](../../compiler/drive/lifeblood/arena.blood) joins the resolved expression arena, source map, lexical presentation slots and checked control-flow graph. [Visitor execution](../../compiler/drive/lifeblood/visitors.blood) emits a temporary immutable lookup function in memory. The VM calls a query once or an edit visitor per expression. The publication path reparses and checks the changed declaration before swapping the session image.

This prototype targets named live functions and M4 Code values. It inspects resolved expressions, including lowered constructs. Declaration headers, match patterns and comments are outside the expression arena. A Code probe expands stored splices into a single block. A rewritten Code value becomes a new closed template. This can lose sharing and alter scope-sensitive control flow, so avoid flattening splices containing an early return. The guest names Arena, Node, NodeKind, Edit, lbArenaProbe and lbLookup are reserved for these operations.

Only definitions, visitors and accepted results persist. Each query rebuilds its snapshot. Never persist node IDs as program identity. Limits include 512 expressions, a 1 MiB session and one million aggregate rewrite steps checked between visits. Query generation and per-node dispatch still need profiling for large bodies. Use trusted local inputs only.

# M2 · Code in a live image

A number stores the result of a calculation. An Expr stores the calculation itself. In Lifeblood you can give either one a name, pass it to a Blood function and save it in the same image.

## Try it

Build the worker and checker using [the running guide](running.md). Save and reopen the example from a fresh directory so the demo file has a private location.

```sh
root=$PWD
demo=$(mktemp -d)
(
    cd "$demo"
    /tmp/lifeblood < "$root/docs/lifeblood/quote.live"
    cat demo.image
    /tmp/lifeblood < "$root/docs/lifeblood/reopen.live"
)
```

Try these commands at the prompt. Each definition fits on one line.

```blood
let x = 20
let piece = quote { x + 1 }
let x = 100
macro twice(e) = quote { $e + $e }
let q = twice(piece)
inspect(q)
eval(q)
```

A bare number variable captures its value when the quote executes. The dollar sign inserts an existing tree. Here q contains two copies of the old 20 + 1, so eval returns 42. A computed splice such as `$(twice(piece))` works too.

## Use one function at two stages

```blood
fn trim(e: Expr) -> Expr { match e { .Mul(a, .Int(1)) => a.clone(), _ => e.clone() } }
let simple = trim(quote { $piece * 1 })
inspect(simple)
trim!((20 + 1) * 1)
```

The first call accepts an Expr and returns another Expr. The second receives the unevaluated argument during expansion. The worker runs the same function on the VM, inserts its result as source and asks Blood to check the new program. The shorthand `macro twice(e) = ...` declares an ordinary Expr-to-Expr function. The bang selects the expansion stage.

```blood
macro first(a, b) = a.clone()
:expand first!(42, 1 / 0)
first!(42, 1 / 0)
```

The transformer drops the division before it can run. Conversely, duplicating a subtree can duplicate work. Expansion runs rightmost innermost calls first, including macro calls inside arguments that an enclosing transformer might drop. Existing expanded definitions stay fixed until resubmitted. The image holds the transformer as a function, so it can also expand new calls after restart.

## Bindings and persistence

```blood
fn fee(n: u64) -> u64 { n + 2 }
expose fee
let bill = quote { fee(40) }
:save work
```

After opening work in another process, `:run` returns the call tree. Evaluate it with `eval(bill)` for 42. Redefine fee to add ten and the same tree yields 50. The live registry accepts unary u64 functions. The image stores exposed names and symbolic calls. Restoring a tree reconstructs the dispatch slot from its name. Reordering the registry can change the meaning of manually constructed raw numeric call indices. Prefer quoting named calls.

M2 writes version 2 and reads numeric version 1 images. Records start with `expose` for each registered function, then `fn` for definitions. A `val` stores a number and `code` stores a materialized quote. The current calculation uses `expr` for a numeric result and `tree` for an Expr. Loading rejects stored tree splices and new variable captures. VM heap pointers and compiler identifiers never enter the file.

## Scope

- [Guest Blood](../../compiler/drive/lifeblood/guest.blood) defines Expr, eval and at. Its vocabulary covers u64 arithmetic, a lazy ifzero test, the parameter it and registered calls. Use `at(quote { it * it }, 7)` to supply it. Open terms and invalid user-constructed slots can trap. This is a small interpreter written in Blood, with the normal compiler and VM executing its functions.
- [Dialect syntax](../../compiler/drive/lifeblood/forms.blood) uses the upstream parser to lower templates and splice sites. Some macro operands outside the vocabulary travel through opaque positional slots. This does not provide hygiene, arbitrary nested staging, source mapping or full-language reflection. Use trusted programs only.
- The worker restricts returned trees to 512 nodes and depth 48. Expansion has a 32-call budget per submission and a 32 KiB generated source limit. These are local limits, not a memory sandbox.

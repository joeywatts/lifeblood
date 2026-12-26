# M8 · First-class function definitions

A Blood program can discover, inspect and edit the functions in its own image. The [example image](upgrade.image) is plain text. It has three function declarations and a saved entry expression. Run it directly, with no prompt or command script.

```sh
/tmp/lifeblood run docs/lifeblood/upgrade.image updated.image
/tmp/lifeblood run updated.image
```

Both commands should print 42. The first writes the revised image after success. The second leaves the file untouched. An explicit output path uses atomic replacement, so choose it with care.

## Reading the example

```blood
fn price(x: u64) -> u64 { x + 1 }

fn bump(a: Arena, n: Node) -> Edit {
    match n.kind {
        .Literal("1") => .Number(2),
        _ => .Keep
    }
}

fn upgrade() -> u64 {
    let old = definition("price")
    let body = old.arena()
    if body.node(body.root).kind is .Binary("+") {
        let revised = old.rewrite(bump).install()
        let bonus = new_definition("fn bonus(x: u64) -> u64 { price(x) * 2 }").install()
        bonus.call(19)
    } else {
        0
    }
}
```

The rule changes every literal spelled 1 in the selected function. The second run finds no remaining 1. The new bonus function calls the revised price and computes (19 + 2) × 2.

The [factory example](factory.image) enumerates the catalog, selects price by name, arity and return type, and installs a modified copy without writing a declaration string.

```blood
fn factory(input: Definition, name: str) -> Definition {
    input.renamed(name).rewrite(bump)
}
```

Run `/tmp/lifeblood run docs/lifeblood/factory.image copy.image`. The program calls the installed copy with 40 and prints 42. The saved image still contains the original price. In contrast, a simple rename preserves the body exactly.

```blood
fn copyPrice(d: Definition) -> u64 {
    let copy = d.renamed("second").install()
    copy.call(40)
}
```

## Guest API

| Expression | Meaning |
|---|---|
| `definitions().count` | Number of image functions. Types and generated helpers are excluded. |
| `definitions().at(i)` | Read a definition in image order, starting at zero. |
| `definitions().contains(name)` | Test membership before a required lookup. |
| `definition(name)` | Get a snapshot or trap if missing. An out-of-range index also traps. |
| `d.name`, `d.arity`, `d.result`, `d.source` | Name, parameter count, return type spelling and stored declaration. |
| `d.arena()` | A [typed expression arena](arena.md) for the body. |
| `d.rewrite(visitor)` | Apply simultaneous edits and check the candidate in the draft. |
| `d.renamed(name)` | Check a copy under a new name. References inside the body keep their existing spelling. |
| `new_definition(source)` | Parse and check one trusted single-line function without installing it. |
| `d.install()` | Publish the candidate to the current draft and return the installed snapshot. |
| `d.call(x)` | Invoke the installed revision through a compiler-checked unary u64 call. |

Pass definitions through ordinary functions and return them, store them in local data and compare their fields. A snapshot keeps its own source. Dependencies resolve against the current draft. After adding functions, reacquire the catalog to refresh its count. An old snapshot can be inspected or reinstalled. Calling a stale revision by handle is rejected. Normal Blood calls to existing names see successful replacements immediately.

## Transaction and limits

[Guest methods](../../compiler/drive/lifeblood/definitions.blood) request compiler work through the [M7 continuation](resume.md). A candidate has to parse and type-check. The install changes the draft before resumption. Writes are ordered, invalidate earlier request answers and are never memoized across runs. Only a successful entry publishes the draft. A later trap, invalid edit or rejected relink discards it. Macro expansion cannot install definitions.

Use trusted local programs. Only plain functions with a single-line declaration are installable. Replacement requires the same header tokens, including parameter names. Active targets, targets with linked lifted callbacks and incompatible relinks can be refused. The VM still enforces frame and symbol checks. The catalog presents stored declarations, which may contain lowered names for earlier quotation features. [M10 signatures](signatures.md) expose parameters, results and effect rows. The original call method supports u64 to u64. [M9 typed binding](references.md) supports other concrete function signatures. The image persists installed declarations, not transient handles. For runtime names, prefer renamed. This live frontend does not currently resolve ordinary string interpolation in guest functions. The guest cannot select a filesystem destination. The host chooses whether to save.

The catalog and answer dispatch are generated Blood code. Rebuilding those helpers costs compiler work and counts toward the 1 MiB session limit. The 24-answer bound and shared VM budget from M7 still apply.

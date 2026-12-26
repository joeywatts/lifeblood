# M12 · First-class effectful handles

Run `/tmp/lifeblood run docs/lifeblood/handles.image` for 42. This program discovers a function by its argument, result, service and failure types, puts the handle in a Player and invokes it with a local provider.

## A contract without an implementation

```blood
handle Render(m: Movie) -> u64 needs { Bonus } fails { Missing }

struct Player { draw: Render }

fn choose(name: str) -> Resolution<Render> {
    Render.resolve(name)
}

fn play(p: Player, x: u64) -> u64 needs { Bonus } {
    try { p.draw.call(Movie { minutes: x })? }
    catch { Missing { code } => code }
}

fn demo() -> u64 {
    let .Found(h) = Render.discover() else { return 0 }
    provide { Fixed } {
        play(Player { draw: h.clone() }, 40)
    }
}
```

Render is a nominal type with a bodyless signature. It can be declared before any matching function exists. Resolving and copying a handle requires no Bonus provider. The call uses the provider in scope at invocation. Blood checks ownership, service wiring and failure propagation even when the runtime name is unknown. No function serves as the prototype.

## Try it at the prompt

Start `/tmp/lifeblood`. Enter one line at a time.

```text
:open docs/lifeblood/handles.image
let .Found(held) = Render.discover()
held.name == "duration"
provide { Fixed } { play(Player { draw: held.clone() }, 40) }
provide { Double } { play(Player { draw: held.clone() }, 40) }
watch("absent", 40)
watch("plain", 40)
watch("duration", 0)
:save /tmp/player.image
```

The name comparison returns true. Fixed produces 42 and Double produces 44. The demo maps a missing function to 1 and a signature mismatch to 2. The last call reaches the function and catches its declared Missing error with code 7. Reopen with `:open /tmp/player.image` in another process and use held again.

## Failure and edit semantics

| Operation | Outcome |
| --- | --- |
| `Render.resolve(name)` | `.Found(h)`, `.Missing` or `.Mismatch` |
| `Render.discover()` | `.Found(h)` for exactly one match, `.Missing` for none, `.Ambiguous` for more than one |
| `Render.from_definition(d)` | Validates the installed source before resolving. A prior revision yields `.Stale` |
| `h.try_call(m)?` | `Invocation<u64>` with `.Returned(value)`, `.Missing` or `.Mismatch`. A target failure still propagates through Blood |
| `h.call(m)?` | The result directly. Missing or incompatible targets trap and abort the draft |

Use `?` only for a contract declaring failures. For example, this caller handles lookup problems and domain errors independently.

```blood
fn alternate(h: Render, x: u64) -> u64 {
    provide { Double } {
        try {
            match h.try_call(Movie { minutes: x })? {
                .Returned(n) => n
                .Missing => 11
                .Mismatch => 12
            }
        } catch { Missing { code } => code }
    }
}
```

Handles follow a logical name. An equivalent replacement can change the next result even during a single calculation. An incompatible replacement removes the target from dispatch. A handle is ordinary data, so constructing one manually also goes through that checked table. It carries no service authority.

The prompt accepts `let .Found(held) = Render.resolve("duration")` or `let .Found(held) = Render.discover()`. A failed prompt binding leaves the previous value intact. Only these simple patterns have dedicated persistence support. Within guest functions, use arbitrary runtime strings and ordinary pattern matching. The image stores the handle declaration and a `held held Render duration` row. Loading reconstructs that symbolic value without running discovery or capturing a provider. A later ambiguity does not change the stored choice.

## Implementation boundaries

`handles.blood` parses the header with Blood's declaration parser and generates the nominal guest type and methods. M11's compiler-resolved witnesses compare full argument modes and types, result and declared rows. Parameter names do not participate. Only verified matches get a direct Blood call. The first preparation may have unresolved witnesses, so it emits no speculative matches. The worker verifies the keys and prepares again before execution.

This is live-image syntax. Ordinary Blood outside Lifeblood does not recognize the handle declaration. Use concrete signatures with explicit rows, no defaults and cloneable results. Generic targets and forwarded failures are excluded. Resolution and Invocation are reserved guest type names in images using handles. Dispatch cost grows with matching candidates. Missing-name checks can scan the full definition catalog. The existing source, witness and VM budgets still apply. See [effectful invocation](effects.md) for the underlying compiler checks.

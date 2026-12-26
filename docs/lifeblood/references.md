# M9 · Typed function references

Choose a function by name at runtime. State the function type at the lookup site. The result is an ordinary Blood function value, so callers can pass it to another function, store it in a record, return it or call it repeatedly.

```blood
fn select(name: str) -> fn(Movie, u64) -> bool {
    lookup<fn(Movie, u64) -> bool>(name)
}

fn screen(name: str, limit: u64) -> u64 {
    let fetch: fn() -> Movie = lookup("moon")
    let film = fetch()
    let eligible = select(name)
    if eligible(film, limit) { film.minutes } else { 0 }
}
```

[Run the complete image](lookup.image) with `/tmp/lifeblood run docs/lifeblood/lookup.image`. It runs both the short and long predicates on a 98-minute movie with a 120-minute cutoff. The sum is 98.

## Forms

| Expression | Behavior |
|---|---|
| `lookup<fn(u64, u64) -> u64>(name)` | Require the named definition and check the signature. |
| `let f: fn() -> Movie = lookup(name)` | Read the expected signature from the local annotation. Use the explicit form in other contexts. |
| `lookup<fn(u64) -> bool>(name)(x)` | Evaluate the lookup once and invoke the result. |
| `try_lookup<fn(u64) -> bool>(name)` | Return a guest `Lookup` value for matching. |
| `d.bind<fn(Movie, u64) -> bool>()` | Require that the supplied [definition snapshot](definitions.md) is still installed and check the type before binding. |

```blood
fn find(name: str) -> u64 {
    match try_lookup<fn(u64) -> u64>(name) {
        .Found(f) => f(41),
        .Missing => 1,
        .Mismatch => 2
    }
}
```

Missing means no such function is present. Mismatch covers rejected type, argument count and ownership convention checks. Other compiler errors and traps still abort the calculation. A failed required lookup leaves the previous image and calculation intact. Names select declared image functions. They cannot inject expressions into the generated code.

## Arguments and ownership

```blood
fn adjust(mut x: u64, n: u64) { x += n }
fn modify() -> u64 {
    let f = lookup<fn(mut u64, u64)>("adjust")
    let x = 41u64
    f(mut x, 1)
    x
}
```

The result is 42. A move parameter likewise requires `move` in the signature and at the call site. For instance, `fn(move Movie) -> Movie` can consume a record and return a revised record. Nested function types work too, including `fn(fn(u64) -> u64, u64) -> u64`. A generic target such as `fn id<T>(move x: T) -> T { x }` can be requested as `fn(move u64) -> u64` when Blood can infer the specialization.

## Replacement and persistence

A held reference follows compatible replacement. In the example below price initially adds 1. The same f returns 41 before installation and 42 after it, so change returns 83. The M8 restrictions on replacing active frames and lifted code still apply.

```blood
fn change() -> u64 {
    let f = lookup<fn(u64) -> u64>("price")
    let before = f(40)
    let updated = new_definition("fn price(x: u64) -> u64 { x + 2 }").install()
    before + f(40)
}
```

To store a reference independently in the image, use a literal target at the session prompt.

```text
fn price(x: u64) -> u64 { x + 1 }
let held: fn(u64) -> u64 = lookup("price")
held(41)
:save held.image
```

The saved row is `ref held fn(u64) -> u64 = price`. The image keeps the expected signature and logical name. Opening and recompiling rechecks the binding, including when the target changes. Existing images remain readable. Older workers do not recognize the new ref row. Runtime-computed names work inside programs. Saving arbitrary closures or the suspended heap remains outside the format.

## Execution model and limits

[The live driver](../../compiler/drive/lifeblood/references.blood) uses Blood's type parser and generates a resolver per concrete signature. A first lookup [suspends the VM](resume.md). It checks a generated function that returns the selected target at the expected type. A generic target gets a concrete forwarding function. The ordinary compiler checks the types and ownership conventions. The VM resumes with an answer index and constructs the function value. All calls use Blood's normal call machinery, with no argument serialization or universal value array.

Answers are scoped to one prepared calculation and keyed by lookup mode, signature and name or definition source. Installation invalidates prior answers. Generated names derive from the signature, and each target has a stable parent for its lifted wrapper. The 24-answer and 100,000-step limits still apply, with at most 128 distinct signature spellings per module. The first lookup incurs compiler cost. Reuse the returned value in loops.

The supported boundary is concrete, storable `fn` types in the pure live image. Effectful functions, open type variables at the lookup site, capturing closures and general overload resolution are outside this milestone. The legacy M8 `d.call(x)` retains its unary u64 contract. Use `d.bind` for typed invocation. The session still displays a limited set of direct results. Use a guest function to consume or project structured results.

# M10 · Runtime types and signature reflection

Run `/tmp/lifeblood run docs/lifeblood/discovery.image` from the checkout. It prints 98. The image contains a movie producer, three renderers and this calculation, shown across lines for readability.

```blood
fn demo() -> u64 {
    let ds = definitions()
    let .Found(a) = ds.select(type_of<fn() -> Movie>()) else { return 0 }
    let .Found(b) = ds.select(type_of<fn(Movie) -> Card>()) else { return 0 }
    if !a.signature.can_feed(b.signature) { return 0 }
    let make = a.bind<fn() -> Movie>()
    let draw = b.bind<fn(Movie) -> Card>()
    draw(make()).duration
}
```

The program knows the two types. It never names the implementations. Only one renderer can be called without handling a service or an error. Installing another pure renderer makes the second selection ambiguous and the example returns 0. Applications can distinguish `.Missing` and `.Ambiguous` in a match.

## Choose a policy in Blood

Start the worker and enter one line at a time.

```text
:open docs/lifeblood/discovery.image
definition("render").signature.param(0).ty.same(type_of<Movie>())
definition("risky").signature.effects.errors.contains(type_of<Missing>())
fn uses_bonus(e: Effects) -> bool { e.services.named("Bonus") }
fn discover(t: Type) -> bool { match definitions().select_where(t, uses_bonus) { .Found(d) => d.name == "remote", _ => false } }
discover(type_of<fn(Movie) -> Card>())
try_lookup<fn(Movie) -> Card>("remote") is .Mismatch
fn local(m: Movie) -> Card { provide { Fixed } { remote(m) } }
lookup<fn(Movie) -> Card>("local")(moon()).duration
demo()
```

The four boolean queries return true. The wrapper provides the service and produces 100. Now two pure renderers qualify so demo returns 0. The name comparison in discover verifies which implementation was found.

## Values and rules

- `type_of<T>()` quotes a written Blood type. A zero-length array witness makes the compiler check T in scope without constructing a T. Use concrete types legal as array elements. You can pass, store in structs, pattern match and return descriptors in guest code. Project a scalar to display a result at the prompt.
- `Type.name` is the spelling. `kind` distinguishes named types, tuples, arrays, functions and other surface forms. `same` compares token keys, ignoring layout and making an omitted outer function result explicit as unit. This is a conservative single-image spelling convention. Aliases, alternative qualifications and nested shorthand can compare differently. Generic variables describe their written names, even inside a specialization. Never use these keys as portable type identities or authority.
- `Definition.signature` contains `arity`, `params`, `result`, `shape`, `generic_count` and `effects`. The old string field `Definition.result` remains available. Use `signature.param(i)` for a zero-based index below arity. Out-of-range access traps. Each parameter has a name, ty, mode (Read, Move or Mut) and has_default. The shape includes modes and all arguments, including defaulted ones.
- `Effects.services` and `errors` preserve declaration order. Match `.More(head, tail)` and `.End`, or use `named` and `contains`. The forwarded flag distinguishes forwarded errors. Here pure means empty declared rows with no forwarding. It says nothing about termination, traps or changes to the live image.
- `matches(shape)` and `select(shape)` require a concrete monomorphic signature with empty effects. `select_where(shape, policy)` substitutes a guest effect predicate. For more general searches iterate `definitions().at(i)` and inspect the fields directly. Generic declarations are visible. Use explicit M9 lookup for a concrete specialization.
- `a.signature.can_feed(b.signature)` checks the simple pipeline case where both stages are pure and monomorphic and b takes one non-mut argument of a's result type. It is a discovery hint. Blood still checks real calls including ownership. Binding requires a known static function type and an installed source snapshot. Even a forged descriptor cannot make a mismatched function callable.
- Service and layer declarations can now live on separate lines in a version 4 image. The root cell still has no ambient services or failures. The current callable boundary rejects functions declaring rows. Write a wrapper using ordinary Blood handling. Guest layers cannot grant host access.

## Implementation and limits

The resident worker reads Blood surface declarations in `compiler/drive/lifeblood/signatures.blood` and emits ordinary guest values alongside the catalog in `definitions.blood`. The whole module must check before publication. The catalog reflects declarations, including explicit effect rows. It does not extract inferred effects or expose compiler store indices. The prelude introduces guest names including Type, Signature, Parameter, Mode, Effects and Selection. Avoid collisions in reflective images. Save source and regenerate descriptors on open. Arbitrary object graphs are still outside the saved cell format.

Selection scans the catalog, reconstructing descriptors. Large images may hit the existing source and VM budgets. A future index should use resolved type identities and invalidate on declaration changes. The VM only needs a compiler request when binding a selected function. Subsequent calls are ordinary typed Blood calls. See [M9](references.md) and [resumption](resume.md).

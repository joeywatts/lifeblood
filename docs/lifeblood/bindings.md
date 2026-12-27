# M23 · Typed closure environments

A binding supplies the first parameters of a checked Blood function from fields of persistent records. For example, a map layer can share its visibility and title with several tools. Submit this declaration in a live session.

```blood
fn label(on: bool, name: str, n: u64, fallback: str) -> str {
    if on && n > 0 { name.clone() } else { fallback.clone() }
}
```

In the embedding host, add an [owned record](objects.md), bind two fields and retain the binding from a root. The host supplies the two remaining arguments each time it calls the function.

```blood
s.objects.insert(lifeblood.Object { id: "layer", schema: "layer", fields: [
    lifeblood.Field { name: "enabled", value: .Flag(true) },
    lifeblood.Field { name: "title", value: .Text("mist") }
] })?
s.bind_function("caption", "label", [
    lifeblood.Capture { object: "layer", field: "enabled" },
    lifeblood.Capture { object: "layer", field: "title" }
])?
s.objects.bind("caption", "caption")?
let result = s.call_function("caption", [.Number(1), .Text("none")])?
assert result == .Text("mist")
```

The example leaves the layer unchanged. Pass `.Some(1)` as the final argument to `bind_function` to replace the second captured field with each successful result. The zero-based index must select a capture of the result type. Calls reread the fields so other bindings see the update. A trap or denied host request leaves the field intact. A provider remains responsible for any external effects already performed.

## Boundary

Ordinary read parameters and results support `u64`, `bool` and `str`. The guest declaration can be pure or require exactly `needs { LiveHost }`. Supply a host layer in scope for the embedding call, even for a pure guest. Only the native contract enables host requests. A saved binding carries its target name, ordered parameter kinds, result kind, service requirement, field names, graph edges and optional writeback index. The provider stays in the host.

Snapshot and restore validate rooted bindings against the current declarations and graph. The first call [prepares a checked entry](prepared.md). Each invocation passes values as VM arguments. Text, including quotes and newlines, stays data. The ordinary session entry remains available for rerun.

Use full images for these bindings. The [fragment](fragments.md) dependency collector covers the [numeric brush](closures.md) path. Whole-record VM arguments, borrowed captures, generic declarations, failure rows and reflective requests remain outside this subset. Use trusted local inputs.

## Verification

```sh
blood test pkg/lifeblood/binding_tests.blood compiler/drive/lifeblood/binding_tests.blood compiler/drive/lifeblood/argument_tests.blood
```

The graph tests cover shared identity, prefixing imported edges and invalid captures. The session tests exercise restored shared state, changed signatures, denied authority, two native suspensions and a fresh provider.

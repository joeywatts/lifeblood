# M16 · Captured environments

For later capture support see [typed bindings](bindings.md), [lexical closures](lexical.md) and [live evolution](evolution.md).

The [restart host](../../apps/lifeblood-host/closure.blood) gives a pen and a marker the same mutable palette position. Run each command from the repository root after the [initial load](embedding.md).

```sh
blood test pkg/lifeblood/closure_tests.blood compiler/drive/lifeblood/closure_tests.blood
blood build --dev lifeblood_host.main -o /tmp/lifeblood-closure
dir=$(mktemp -d)
/tmp/lifeblood-closure brush save "$dir/brush.image"
/tmp/lifeblood-closure brush resume "$dir/brush.image"
```

Save draws color 0 through the pen. Resume opens the image in a new process, expects color 1 through the marker and color 2 through the pen, and checks that the position wraps to 0. Each call binds a fresh provider that verifies the guest's draw request.

## Contract

Submit a checked guest function with two ordinary u64 parameters, a u64 result and exactly `needs { LiveHost }`. Insert an [owned object](objects.md) with a numeric field. Then bind a closure to that field and retain it from a root.

```blood
s.capture("pen", "brush", .Owned { object: "palette", field: "color" })?
s.objects.bind("pen", "pen")?
```

The graph owns the environment. Its identity survives restore even if the only paths to it come from closures. The version 1 schema `lifeblood.closure.u64` stores a symbolic target, an object reference and a field name. Read the descriptor with `s.objects.closure("pen")?`. A borrowed capture request fails before insertion. Only the host can construct these bindings. This is explicit closure conversion for one numeric state slot, with no serialization of VM frames, arbitrary lexical closures or native providers.

Under a scoped host provider, `s.invoke_closure("pen", 1)` checks the current target and runs it with the captured value and the argument. The returned number replaces the field. A compatible guest edit changes the next call. A missing or incompatible target prevents invocation and snapshot, and a bad checkpoint fails before publication. A trap or provider failure leaves the field unchanged. External effects already delivered are the provider's responsibility.

Calls reuse a [prepared entry](prepared.md), leaving the ordinary rerun entry intact. Only the updated field persists from that call. Definitions edited through the normal submission API persist in the session. Use trusted local inputs only.

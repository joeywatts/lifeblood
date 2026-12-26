# M11 · Resolved identity and effectful calls

Run `/tmp/lifeblood run docs/lifeblood/effects.image` from the checkout for 42. The image contains two movie functions with the same contract, a pure alternative and two implementations of Bonus. Open the image in the worker to try the following lines.

```text
:open docs/lifeblood/effects.image
type_of<Movie>().same(type_of<live.Movie>())
definition("render").signature.same_contract(definition("duration").signature)
definition("render").signature.effects.services.contains(service_of<Bonus>())
local("render", 40)
alternate("render", 40)
local("render", 0)
```

The three comparisons return true. The calls return 43, 45 and 9. Fixed adds two minutes and Double adds four. At zero minutes render raises Missing and the caller returns the error code.

## One static contract, many live targets

```blood
fn duration(m: Movie) -> u64 needs { Bonus } fails { Missing } {
    if m.minutes == 0 { fail Missing { code: 7 } }
    m.minutes + Bonus.add()
}

fn dispatch(name: str, m: Movie) -> u64 needs { Bonus } {
    try { invoke<duration>(name, m)? }
    catch { Missing { code } => code }
}
```

The word inside angle brackets names a **prototype**. Its declaration tells Blood how to check the arguments, result and effects. Its body only runs if selected. The first argument supplies the actual name at runtime. A caller can provide a layer around dispatch, require the service in turn, catch failures or propagate them with the ordinary language rules. Deleting the handler or omitting the service requirement from dispatch is a compile error.

Use the method form to call a discovered definition directly. Here is the core of the example, formatted across lines.

```blood
let ds = definitions()
for i in 0..ds.count {
    let d = ds.at(i)
    let s = d.signature
    if s.shape.same(type_of<fn(Movie) -> u64>()) &&
       s.effects.services.contains(service_of<Bonus>()) &&
       s.effects.errors.contains(type_of<Missing>()) {
        provide { Fixed } {
            return try { d.invoke<duration>(Movie { minutes: x })? }
                   catch { Missing { code } => code }
        }
    }
}
```

This example intentionally takes the first match. Membership alone does not rule out additional effects. To require matching shapes and ordered rows, use `s.same_contract(definition("duration").signature)`. Use `select_where` when ambiguity should be reported. The dispatcher independently checks eligibility even for a guest-created descriptor.

## Guarantees and limits

- `invoke<prototype>(name, args...)` selects by current name. `d.invoke<prototype>(args...)` requires the installed source to match the snapshot. A missing, incompatible or stale target traps, like a required M9 lookup. The trap aborts the draft. A target's declared failures travel through ordinary Blood error control flow and can be caught.
- Modes and full arity are preserved. Supply all arguments explicitly, including defaulted ones. Prototypes are concrete top-level functions with explicit rows. Generic declarations and forwarded failure rows are excluded. The trap fallback uses an empty array of the result type and requires a cloneable element. The live guest subset still limits which types can run.
- Ordinary `fn` references in M9 remain pure. M11 does not erase effects into them. A definition can travel as data and be invoked at a typed call site. No guest layer adds filesystem, network or foreign-call authority.
- Type comparison is scoped to a compiler image. Use `type_of<T>()` for concrete data and function types and `service_of<S>()` for services. The name field and `named` preserve spelling. `same` and `contains` use resolved identity. Open generic declarations retain scoped descriptive keys. Concrete literals must resolve at module scope. Keep source in the image and regenerate keys when reopening.

## How it works

The resident compiler checks empty functions with the requested types in their headers. Each witness has a canonical slot-form stem. A nominal slot alone is relative to that declaration, so identity also includes the ordered resolved lineage or pinned hash of each target. This distinguishes two structs with identical layouts and unifies qualified and unqualified references to one definition. A lineage follows edits to the same declaration. These keys make no cross-machine ABI or version promise.

The worker verifies cached answers against the checked query session on every preparation. New or changed keys trigger one more preparation. Only the verified module can execute. The limit is 512 distinct witness headers per preparation, also subject to the existing source limit. See `identity.blood` and `compile.blood` in `compiler/drive/lifeblood`.

For each requested prototype, `invocation.blood` builds a dispatcher from checked contract keys. It uses fixed parameter names, the result, parameter modes, types and rows. Every matching branch contains an ordinary direct Blood call. Only the selector is dynamic, so the normal compiler wires services, checks ownership and propagates failures. Generated helpers and witnesses stay out of the persisted image and guest catalog. Adding or editing functions rebuilds the eligible branches. Dispatch scans the matching entries linearly and can increase the reachable code size. No new VM opcode or compiler suspension is needed per call.

# From a live image to an editable terrain notebook

Start from M21, ff394b43. Keep each milestone independently testable on a cumulative branch. Use the existing Blood compiler, ownership rules and VM. Keep logical document state separate from transient compiler caches and browser authority. Record supported subsets, negative cases, commands, measurements and remaining risks in the milestone guides and [log](progress.md).

## Verification plan

| Branch | Deliverable | Evidence required |
| --- | --- | --- |
| [M22](values.md) | General persistent values | Round-trip compiler-described records, enums and collections with aliases. Recover in a fresh process and reject incompatible schemas without changing the resident image. |
| [M23](bindings.md) | Typed closure environments | Bind multiple typed captures to checked functions across different argument, result and effect contracts. Restore shared identity, reject wrong contracts and exclude provider grants. |
| [M24](lexical.md) | Automatic lexical capture | Create a closure in Blood, infer free values without a host capture list, persist and invoke after restart. Test shadowing, shared state and refusal of escaping borrows. |
| [M25](prepared.md) | Prepared calls | Repeatedly call a checked closure with changing arguments and captures without parsing or compiling per invocation. Measure cold and warm calls, check invalidation and provider rebinding. |
| [M26](evolution.md) | Live evolution | Change a running counter from +1 to +10 and get 13 after 3. Keep compatible environments, validate explicit migrations and preserve the previous working revision on incompatible edits. |
| [M27](reactive.md) | Reactive Blood | Evaluate ordinary checked Blood with tracked reads, conditional dependencies and selective caching. Invalidate on definition edits. Reject cycles and unauthorized effects without replaying actions. |
| [M28](resources.md) | Actions and resources | Separate explicit effects from refresh. Demonstrate one-shot actions, asynchronous completion, cancellation, stale-result rejection, failure recovery and provider authorization. |
| [M29](in-memory.md) | In-memory compilation | Keep a resident compiler without temporary directories or native process dependencies on the interactive path. Demonstrate checked edits, failed-edit recovery and repeated evaluation. Measure reuse. |
| [M30](browser-editing.md) | Browser editing | Inside a worker, edit, check and execute Blood locally, preserve the last valid result after an invalid edit, save and restore after reload. Measure download, memory and edit latency in Chromium. |
| [M31](terrain.md) | Blood Flavored Markdown | Open an interactive notebook, edit existing Blood, add another code block, see dependent results change, recover from errors and reopen a saved fork. Verify rendered output in a real browser. |

## The first document

Build an original illustrated field guide to procedural worlds. Start with a one-dimensional noise signal and interpolation. Combine frequencies and amplitudes into a layered height field. Use elevation and a second field such as moisture to classify beaches, forests and highlands. Explain how a voxel world can sample these fields at consistent coordinates. Use original terrain, colors and illustrations.

Each example should expose its inputs, editable source and visual result together. Let readers vary a seed, scale or layer weight and see what changes. Keep the same world while editing a rule. Let a reader add a function and use it in a downstream cell. Preserve Markdown prose, code, settings and invalid drafts separately from checked results. Refresh must never replay actions. Publish the guide as a reusable document alongside its host. Keep the older brush walkthrough as regression evidence.

The browser may start with a documented portable Blood subset. State exactly which compiler stages, types and services run there. A server round trip or a fixed precomputed drawing cannot establish local editing.

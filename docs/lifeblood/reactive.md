# M27 · Reactive Blood

A host can pull an ordinary checked Blood function by name. For example, give an object with ID `panel` two numeric fields `left` and `right` and a flag `flip`. Submit each declaration separately to the same session.

```blood
fn pull(path: str) -> u64 needs { LiveHost } {
    LiveHost.call(path, LiveArgs { a: 0, b: 0, c: 0, d: 0 })
}

fn selected() -> u64 needs { LiveHost } {
    if pull("read/panel/flip") == 0 { return pull("read/panel/left") * 2 }
    pull("read/panel/right") * 2
}

fn total() -> u64 needs { LiveHost } {
    pull("view/selected") + 1
}
```

With left set to 3 and flip off, `session.refresh("total")` returns a report with outcome `.Number(7)`. Set right to 8 with `session.edit_field("panel", "right", .Number(8))?` and refresh again. The result still costs zero VM steps. After switching flip on, the next refresh returns 17. Changes to left now cost zero steps.

## What runs

The session uses the [prepared call](prepared.md) machinery for concrete zero-argument functions returning `u64`, either pure or declaring only `needs { LiveHost }`. During refresh, a private dispatcher resumes the VM for exactly two operations, both with four zero arguments.

* `read/object/field` observes a graph field by object ID. Numbers pass through and flags become 0 or 1. The names must fit the native operation limit of 256 bytes in total and cannot contain slashes.
* `view/name` pulls another checked function. An active name reports a cycle. Ordinary Blood calls also work, with all their reads attributed to the calling view.

The host chooses when to refresh. It can publish resource values in ordinary graph fields. A refresh has read access to **all** numeric and flag fields in that graph, including unrooted objects. Use a trusted document and keep secrets and provider grants out of it. A missing field, unsupported kind, invalid signature, trap or denied request fails the refresh. No request reaches a drawing or action provider, even inside an outer grant. Refresh leaves the previous runnable expression intact.

The [M17 observation set](views.md) records the reads actually taken, including those of reused children. The session compares these values on demand, so even direct graph updates and closure writeback are visible. A successful run replaces the previous observations and value together. Failed runs discard suspended calls. A child that finished successfully can still be reused. Publishing an image drops all prepared entries and observations, including after helper edits, expression submissions and restore. Failed edits retain them. Snapshots exclude results and programs.

This implementation targets shallow dependencies and small trusted graphs. It copies transitive reads and keeps a linked program per prepared target. The tests use VM counters to distinguish reuse from recomputation. A parent using a cached child resumes once. Switching the flag resumes three times across both programs, with no new checks.

```sh
blood test --dev compiler/drive/lifeblood/reactive_tests.blood pkg/lifeblood/views_tests.blood
```

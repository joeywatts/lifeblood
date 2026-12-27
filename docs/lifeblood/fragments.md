# M19 · Portable image fragments

The [headless host](../../apps/lifeblood-host/closure.blood) draws once, then exports just the pen. The second process imports the pen into a blank session and draws the next color with a new provider. Run from the repository root after the [initial load](embedding.md).

```sh
blood test pkg/lifeblood/fragment_tests.blood compiler/drive/lifeblood/fragment_tests.blood
blood build --dev lifeblood_host.main -o /tmp/lifeblood-closure
dir=$(mktemp -d)
/tmp/lifeblood-closure brush export "$dir/pen.fragment"
/tmp/lifeblood-closure brush import "$dir/pen.fragment"
```

Expect `exported pen next=1` and `imported pen color=1 next=2`. The painting and marker remain behind. The marker shares the pen's palette in the original document, but the palette has no edge back to the marker.

## Transfer between sessions

```blood
let data = source.export_fragment("pen")?
destination.import_fragment(data, "copy/")?
```

Export takes a root **name**. Follow [object](objects.md) references in fields and collection elements, including the owned environments of [closures](closures.md). A reference back to a painting would include that painting. Text fields never create edges.

The first line is `lifeblood-fragment 1`. The second is `requires none` for data alone or `requires LiveHost` for M16 closures. The rest is a canonical checkpoint with a single root and its declarations. A temporary compiler entry references each selected closure. The exporter follows resolved member references transitively, keeps the original declaration source and checks the reduced program independently. Compiler IDs, the original entry, session locals and native providers stay in the source process.

Import recomputes the fragment in isolation to check completeness, requirements and canonical form. It then checks the combined document before replacing the graph and prepared entry together. Guest functions do not execute during import or export. A failure leaves the previous document and rerun entry usable. The resident compiler may retain work.

| Conflict | Outcome |
| --- | --- |
| Existing root or object ID | Reject. Supply a different prefix to copy again. An empty prefix preserves names. |
| Schema name with a different contract | Reject, even with a prefix. |
| Existing guest declaration | Reuse byte-identical source. Reject differing code or types and any collision with a session value. |

The prefix applies to all incoming object IDs, references and the root name. Aliases and cycles survive inside the copy. Each copy owns its mutable state. Reused definitions share later edits inside the destination session. Closure invocation still requires an explicitly scoped host provider.

Use trusted local fragments only. Both the fragment and the resulting snapshot must fit the image size limit. The portable code subset is ordinary statically referenced guest declarations. Dynamic lookup, reflective edits and generated handle dispatch are outside the contract. The service row identifies the ABI. Operation names and arguments can be computed at run time, so the destination provider must authorize each call.

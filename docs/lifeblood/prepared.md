# M25 · Prepared calls

The first invocation of a [typed binding](bindings.md), [lexical closure](lexical.md) or [numeric brush](closures.md) checks a parameterized entry and retains its linked VM program in the session. Bindings to the same target share one program after a contract check. The ordinary rerun entry stays separate.

Try this in the [prompt](running.md) with statistics enabled.

```text
let total = 1
fn adjust(n: u64) -> u64 { n }
let add = { n: u64 => total = total + adjust(n) }
:stats
add(2)
add(4)
add(total)
fn adjust(n: u64) -> u64 { n * 10 }
add(1)
```

Expect 3, 7, 14 and 24. The middle two calls report positive VM steps with zero edits, checks, query time and new bytecode words. A new branch through previously unexecuted functions may still build lazy VM bytecode. Publication of the helper edit retires the old entry.

## Lifetime and authority

Each invocation reads the current graph, checks the ordered capture and argument kinds and sends values directly to a fresh VM run. A direct prompt call takes a comma-separated list of scalar names, decimal numbers or booleans. This command needs no Blood expression parser. The embedding API accepts typed values including strings. The host still decodes the graph descriptor and validates each projection.

Only a declared native contract can request the current provider. Failed or denied calls discard outstanding requests and continuations, and leave writeback untouched. Earlier external effects remain the host's responsibility. Reflective compiler requests are outside the prepared call interface. Snapshots contain neither programs nor grants.

The session retains at most one adapter per checked target. Different targets may each retain a linked copy of common code. Publishing an image clears all adapters, including on ordinary submissions that replace the saved calculation, fragment import, successful restore and edits to transitive dependencies. Failed submissions keep the prior programs. Graph value edits and writeback alone preserve them. Closing releases the programs.

## Reproduction

```sh
blood test --dev compiler/drive/lifeblood/prepared_tests.blood
```

The timing test starts after declaring the closure and reports nanoseconds for the first prompt call and the arithmetic mean of 1,000 subsequent calls. Each warm iteration formats a changing argument, submits it, updates a shared field, validates the result and checks counters. The other cases exercise traps, helper edits, restore, failed publication and provider rebinding between two forms of the same target. See the [progress log](progress.md) for integration results.

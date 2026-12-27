# M26 · Editing a running closure

Build the [prompt and test host](running.md) in a trusted Linux checkout. Run the following from the repository root. Each pipeline starts a fresh process.

```sh
d=$(mktemp -d)
printf '%s\n' 'let n = 0' 'let tick = { => n = n + 1 }' \
  'let current = { => n }' 'tick()' 'tick()' 'tick()' \
  'let tick = { => n = n + 10 }' 'tick()' 'current()' \
  'let step = 5' 'let tick = { => n = n + step }' 'tick()' \
  'migrate tick = { => n = n + step }' ":save $d/counter" | /tmp/lifeblood
printf '%s\n' ":open $d/counter" 'tick()' 'current()' | /tmp/lifeblood
```

The first three calls return 1, 2 and 3. Repeating the closure declaration replaces its body. The next call returns 13 and the independent reader sees 13 too. The ordinary edit that adds `step` fails. The previous body still works, so the next call returns 23. The explicit migration adds the shared step. In the second process both calls return 28.

## What may change

The same submissions work through `LiveSession.submit`. Existing [lexical captures](lexical.md) keep their original cells, even if the prompt has since rebound a name. The checked declaration supplies the names of the retained captures. New free names in a `migrate` submission come from the current scalar scope. An already captured scalar reuses its cell. An ordinary scalar becomes a cell when the migration succeeds.

Migration supports appending captures. To change a value shared by existing closures, use a writer closure or the host's `edit_field`. Dropping, redirecting or retyping old captures, changing the writeback destination or changing the caller's argument, result or effect contract fails. A different callable interface needs a new binding. This form uses the same single-line syntax and scalar limits as lexical creation.

The graph validates the candidate descriptor and edges. The session validates every resident closure against the proposed functions, including bindings the host can call before rooting them. A direct incompatible function edit fails too. Publication replaces the declaration and graph together and clears [prepared calls](prepared.md). Rejected edits preserve the previous image, prepared entries and ordinary rerun calculation. A well-typed body can still trap on invocation. In that case its captured writeback is skipped and the checked body stays installed.

## Verification

```sh
blood test pkg/lifeblood/binding_tests.blood compiler/drive/lifeblood/lexical_tests.blood compiler/drive/lifeblood/binding_tests.blood
/tmp/lifeblood-check /tmp/lifeblood
```

The tests compare snapshots around rejected edits, check a warm call after rejection, and exercise a shared step after recovery. The stdin test checks the 3 to 13 transition and reopens the migration in a fresh process.

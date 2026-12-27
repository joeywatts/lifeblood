# M24 · Saving a lexical closure

Build the [prompt and test host](running.md) in a trusted Linux checkout. Run these two commands from the repository root. Each pipeline starts a new process.

```sh
d=$(mktemp -d)
printf '%s\n' 'let total = 2 * 3' \
  'let advance = { delta: u64 => total = total + delta }' \
  'let current = { => total }' 'advance(4)' ":save $d/counter" | /tmp/lifeblood
printf '%s\n' ":open $d/counter" 'current()' 'advance(2)' 'current()' \
  'let total = 100' 'current()' 'total' | /tmp/lifeblood
```

The second process reads 10, advances to 12 and reads 12 again. Rebinding `total` creates a fresh binding. The original reader still sees 12 while the new prompt value is 100.

## What gets saved

A prompt `let` can name a brace closure with ordinary typed `u64` or `bool` parameters. The result defaults to `u64`. For another result, use an explicit signature such as `let large = { (limit: u64) -> bool => total > limit }`. An assignment as the entire body requests writeback. The graph updates that one captured field after a successful return. A trap or a rejected call leaves it untouched.

The prompt parses the closure and checks a temporary function with the visible scalar bindings as candidate parameters. The compiler's resolved parameter indices identify reads, even when a local or pattern shadows a prompt name. The prompt checks the smaller declaration again with only the required captures and explicit arguments. It stores the declaration, typed binding and shared cells in the image. The first capture promotes an already evaluated scalar to an owned graph field. Other closures over the same binding reuse that field. No initializer runs on open.

Call a named closure directly at the prompt with decimal numbers, booleans or scalar names. The embedding API can also call the graph binding under that name with `LiveSession.call_function`. Direct calls leave the prior ordinary calculation available to `:run`. The probe uses the checked arena's 512-expression limit. The prompt supports single-line, pure closure declarations and direct calls only. Nested call expressions, mutable parameters, borrowed callbacks as results and access to temporary stack frames are outside this form. This is a Lifeblood submission feature. Ordinary Blood callback lifetimes are unchanged.

## Verification

```sh
blood test compiler/drive/lifeblood/lexical_tests.blood
/tmp/lifeblood-check /tmp/lifeblood
```

The embedding tests check the actual capture lists, a shadowing parameter and local, a second generation of the same name, failed writeback and a rejected escaping callback. The stdin test saves and reopens the counter in separate processes.

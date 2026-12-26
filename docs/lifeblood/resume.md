# M7 · Resumable reflection

The [Blood API from M6](replay.md) is unchanged. A first encounter with a quotation or rewrite can require compiler work. The VM pauses at that call. Once the compiler has answered, execution continues at the next instruction.

```blood
fn transform(q: Code<u64>, visit: fn(Arena, Node) -> Edit) -> u64 {
    let a = q.arena()
    let x = q.rewrite(visit)
    let b = x.arena()
    a.size + b.size + x.eval()
}
```

For `40 + 2 * 1` the simplifier removes multiplication by one. The answer is 5 + 3 + 42 = 50. The old arena remains readable after the two subsequent pauses. The stored visitor remains callable after the first pause. The [complete example](resume.live) adds a loop before calling transform.

## Reproduce the experiment

From a checkout with the worker [built](running.md) as /tmp/lifeblood, run

```sh
demo=$(mktemp -d)
(
  head -4 docs/lifeblood/resume.live
  echo :stats
  echo 'once(price, 1000)'
  echo :run
  echo :run
  echo ':save resume.image'
  echo 'once(price, 0)'
  echo :run
) | (cd "$demo" && /tmp/lifeblood)
/tmp/lifeblood run "$demo/resume.image"
```

The answers are 1050 with the loop and 50 without it. The fresh process prints 1050. The checker compares the added work of the loop with and without compiler requests and verifies recovery from a step limit after suspension.

| VM steps in the same fixture | 0 iterations | 1,000 iterations | Loop cost |
|---|---:|---:|---:|
| M6 cold | 2,621 | 94,621 | 92,000 |
| M6 warm | 898 | 23,898 | 23,000 |
| M7 cold | 916 | 23,916 | 23,000 |
| M7 warm | 916 | 23,916 | 23,000 |

Cold here means submitting an expression with no prepared answers. Warm means running the same calculation again via `:run`. The loop used to execute four times on a cold submission. M7 resumes three times and executes the loop once. Repeated requests with identical inputs use the compiled answer directly. The stats count guest instructions. Compiler work can still dominate wall time. The first rerun can lower previously executed functions in the final module's lazy bytecode cache. This fixture added 343 words on that rerun, with no compiler checks or suspensions. Subsequent reruns use zero new words.

## Execution contract

1. The [interpreter](../../compiler/eval/interp.blood) finishes the demand call's argument handling. On a miss it saves the destination register, advanced program counter, current frame, callers, frame pool and fiber state. The [live entry](../../compiler/eval/live.blood) owns these together with the heap and clock. The private heap keeps its open GC and budget scopes. Regular VM runs retain their original scope cleanup.
2. The [driver](../../compiler/drive/lifeblood/replay.blood) checks the next answer in the same image draft. Generated lbRead and lbWrite helpers carry the growing answer tables. They are called after the suspension point, keeping the suspended method's control flow stable. Each lookup function value has its own lbSnapshot helper. This keeps the lifted callback's parent and ordinal stable when the compiler adds another snapshot.
3. [Resume](../../compiler/eval/live_bridge.blood) validates the answer sequence. It aligns function slots by compiler symbol hash, including lifted symbols, so callers, function values and heap callbacks retain their targets. BIR calls and the entry use definition IDs. The VM rebuilds the callee index and bytecode cache. Frame shape, saved call sites and parameter conventions must agree. A failed check rejects the draft.
4. The VM writes the answer key to the saved register and moves the continuation into the new program. It resumes the inner interpreter loop with the existing clock. Step reporting uses deltas. The 100,000-step limit covers all segments of one entry. The 24-answer bound remains. A trap or rejected answer drops the temporary state. A successful run publishes the checked draft.

## Limits

This is synchronous, in-process suspension for compiler answers in a single pure live entry. A suspended frame cannot be serialized or resumed in another process. Saved images retain the calculation and code as before. The runtime refuses concurrent fibers, linked constant tables, missing symbols and incompatible active frames. The checks assume the same source draft with generated answers added. They do not establish compatibility between arbitrary program revisions. External effects, resource cleanup on cancellation and general hot replacement of active functions remain future work.

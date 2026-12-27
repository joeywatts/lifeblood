# Lifeblood progress

[Roadmap](roadmap.md) · [M13 embedding](embedding.md) · [BFM application](bfm.md)

## M1 starting point

Local work on lifeblood/m1. Starting commit e91bd4df. Each entry names its parent revision and the commands run from the repository root. Blood 0.0.23 (#304e45c1), Clang 19, Linux x86-64.

## Red integration test · from e91bd4df

- Ran `blood load --stage-only .` and `blood build --dev lifeblood_check.main -o /tmp/lifeblood-check`.
- Ran `/tmp/lifeblood-check "$(cat /tmp/lb-probe-path)/worker"` against the experimental overlay. Failed as intended on the first definition. The prototype automatically evaluated the previous expression and returned zero. M1 requires an acknowledgement without execution. The full old transcript also traps twice after a bad binding.
- Next implement a checked, transactional session and run the fixture through it.

## Resident session and recovery · from 4a85de08

- Built with `blood build --dev lifeblood_check.main -o /tmp/lifeblood-check` and `blood build --dev blood.drive.lifeblood -o /tmp/lifeblood`. Run serially. Concurrent builds in one checkout superseded a compiler store owner.
- Ran `/tmp/lifeblood < docs/lifeblood/session.live` and `/tmp/lifeblood-check /tmp/lifeblood`. PASS. Trap then 42 then 42. Rejected syntax, incompatible arity, unused ill-typed function and boolean return. Later valid edits succeeded.
- Next persist the logical state, test two clean restarts and inject storage failures.

## Images and restarts · from 5de035e6

- Ran `blood test compiler/drive/lifeblood/image_tests.blood`. Both tests passed, including a simulated full disk during replacement.
- Rebuilt both executables with the commands above and ran `/tmp/lifeblood-check /tmp/lifeblood`. PASS across three workers. Verified a truncated file, unknown version and type-invalid definitions leave the prior session runnable. Replayed the two-process guide and saw 44, 42, 46, 42.
- Added a benchmark mode using the standard clock service in the external checker. Next measure 1,000 edits and run the finish gates.

## Initial measurements and expanded coverage · from d4ea8c2a

- Ran `/tmp/lifeblood-check /tmp/lifeblood bench` with no other build running. All 1,000 edits passed with one check each, all 100 identical inputs had zero checks, all 1,000 warm reruns executed steps with zero new words. Median edit 26.72 ms and warm rerun 78.70 µs.
- Added edit-to-answer and cold launch/restore samples and tested u64 maximum across restarts. Built the checker in isolation with `d=$(mktemp -d); cp apps/lifeblood-check/*.blood "$d"; (cd "$d" && BLOOD_JOBS=2 blood build --dev lifeblood_check.main -o /tmp/lifeblood-check)`. Ran `/tmp/lifeblood-check /tmp/lifeblood` successfully.
- Initial whole-repository `blood check` was killed by the 16 GiB cgroup (exit 137). Next run resource-conscious verification and the expanded benchmark.

## Finish checks · from 34802db9

- Whole-workspace `blood check` and `blood lint` hit the 16 GiB cgroup limit (exit 137).
- `BASE_REF=e91bd4df tools/kaizen-check --strict` passed. Added Copy to metrics and reported startup errors. Repeated `blood-dev ci ratchet-diff --base e91bd4df --ratchet lint --scope std --scope compiler --include-advice` passed with zero findings across five files.
- Focused check and lint use BLOOD_JOBS=2 BLOOD_THREADS=2 and paths compiler/drive/lifeblood/ compiler/eval/live.blood apps/lifeblood-check/. Check /tmp/lb-targetcheck and /tmp/lb-targetlint before resuming. Rebuild after lint edits and run the expanded benchmark before release. [First run](measurements.md).

## M2 · from ed296555

M1 pushed to origin. Development continues on local lifeblood/m2. Build the checker in the isolated directory as above with output /tmp/lifeblood2-check. Running `/tmp/lifeblood2-check /tmp/lifeblood` against M1 fails at the first quotation as expected. The new tests exercise frozen captures, retained macros, loaded calls, transformations and repeated restoration across three workers. Next run against the new executable.

## Persistent guest code · from b16b4d40

- Built `blood build --db /tmp/lifeblood-m2-db --dev blood.drive.lifeblood -o /tmp/lifeblood2` using Blood 0.0.23 and Clang 19. The VM-only close and link modes admit the three native buffer helpers provided by evaluator heap semantics. No dummy std package. Ordinary native links retain the previous missing-helper checks.
- Ran `blood test --db /tmp/lifeblood-m2-db compiler/drive/lifeblood/image_tests.blood` with all five passing. Rebuilt the isolated checker and ran `/tmp/lifeblood2-check /tmp/lifeblood2`. PASS including recovery, expression transforms, macros, nested expansion, computed splices, lazy branches, captured literals, retained calls and two restarts.
- Ran [the demo](expressions.md), reopened an M1 numeric image and checked a recursive simplifier across restart. Replacing a macro changed future expansions and left an existing compiled caller unchanged. The worker retains prepared bytecode between reruns.
- Verification scope was focused. Stopped the remaining stale M1 lint job. No repository-wide M2 verification. Before release, run broader upstream checks in a larger environment and add binding-aware hygiene. Guest return decoding still depends on the private variant order of the prelude. Keep the decoder and declaration synchronized.

## M3 · from bb898ffc

Pushed M2 to origin and verified the branch tip. Created lifeblood/m3 locally. Added a second recursive guest type for predicates, typed source annotations, structural quotation patterns and lexical locals. Format 3 retains the result kind and accepts prior headers. See [scope and limitations](typed.md).

Initial worker passed the previous checker and evaluated a shadowing example to 27. Direct boolean display exposed the VM distinction between Bool and Bits. Nested expansion exposed a Let span that excludes its braces. Added fixes for both and regression cases in the integration suite.

### Verification after 3c16bc86

- The mixed-image check initially called its extractor limit, shadowed by a numeric M1 fixture with the same name. Renamed the extractor to cutoff. A value and a function can still collide in the live namespace. Improve the diagnostic in the next pass.
- Built the worker and isolated checker with Blood 0.0.23 and Clang 19 as in M2. Ran /tmp/lifeblood3-check /tmp/lifeblood3 successfully across three workers. The six image tests passed (five executed, one cached). Strict kaizen passed against bb898ffc.
- Reopened an actual M2 demo and evaluated q to 42. Reopened the M3 demo and recovered 42, false, 120 and 27. Also tested boolean calculation persistence, shadowing a quoted local, comparisons, lazy branches and a pattern transformer invoked with bang.
- Before expanding to more types, replace signature retries with a compiler query for the result type and track scope when moving open subtrees. Current guarantees cover the supported lexical forms described in typed.md. Whole-workspace checks remain outside this focused run due to the earlier memory limit.

## M4 · from f741b137

Pushed M3 to origin. Created lifeblood/m4 locally. Fixed four stale calls in query fixtures that had blocked the earlier lint ratchet. Added per-result template enums, guest transformations, data declarations, a VM display driven by BIR layouts and a format 4 image. See [the example and boundaries](templates.md).

Built the worker with Blood 0.0.23 and Clang 19 using the M2 cache and built the isolated checker from apps/lifeblood-check. Ran /tmp/lifeblood4-check /tmp/lifeblood4 successfully with mixed M1 through M4 cases across two restarts. Reopened an actual format 3 image. In a fresh process the movie example returned true, Moon and 98. A repeated record evaluation emitted zero words and did zero compiler checks. A wrong field type took zero VM steps and preserved the previous answer.

For the next iteration, expose typed child identities from the compiler so patterns can split closed syntax without a prior template. Evaluate edit latency as schemas grow. The current family scheme can invalidate previously exhaustive matches, and the session uses a trusted pure package. Whole-repository check and lint remain unverified.

Final verification ran blood test on compiler/drive/lifeblood/image_tests.blood and compiler/query/close_finish_tests.blood together. All 33 passed with zero cached. Strict kaizen against f741b137 passed. The extracted preview passed its checker. Manually reopened movie.image, rejected an out-of-range constructor and a wrong result type, recovered the last answer, changed a movie from 98 to 100 minutes, saved, and confirmed the updated duration in a new process.

## M5 · from 522a4c4c

Pushed M4 to origin and verified the tracking ref. M5 is local. The live driver now reads the resolved body, lexical slots, source map and TypedCore from the resident session. Visitors receive a snapshot-scoped Arena and use Blood match arms to inspect nodes and propose edits. See [arena semantics and limits](arena.md).

Built the worker with Blood 0.0.23 and Clang 19 using the M2 cache. Rebuilt the isolated integration checker. The focused image test run passed eight tests (seven executed, one cached). The full live checker passed through two restarts. Manually checked a tuple, generic record, loop, enum match, repeated literals, visitor trap recovery and two shadowed x bindings. The demo preserved the original movie at 98 minutes and changed a copy to 90. The revised function returned 42 and its source returned 38.

With stats enabled on the demo, inspecting calc reused the resident check with zero edits, checks and VM steps. The movie rewrite used five checks. Two warm reruns used no checks and no new bytecode. No workspace-wide lint or check verdict. Next, preserve splice scope boundaries during editing and retain per-expression checker facts before lowering to improve coverage. The current visitor compiler emits a temporary lookup function for each snapshot. Measure before replacing it.

## M6 · from 316c6fdc

Pushed M5 to origin. M6 is local on lifeblood/m6. See [guest reflection](replay.md). A Code value now supports .arena() and .rewrite(visitor) inside Blood functions and typed macros. The driver uses pure demand replay and retains checked answers for warm runs. The headless run command reads the saved calculation directly. No VM heap or answer cache is serialized. An early integration trap exposed a missing package prefix in the demand symbol lookup. The VM now recognizes the app-qualified name in enabled programs.

Built with Blood 0.0.23 and Clang 19 in dev mode. With :stats before preview(film) in replay.live the first call reported 11 checks, 656 new bytecode words and 919 steps. Two :run calls each used zero checks, zero new words and 470 steps. One wall-clock run of the saved image took 0.406 s with other tests active. These are smoke measurements. The unchanged film evaluated to 98 and the rewritten film to 90. A function receiving the visitor as an argument returned 90 too.

Next work should address splice scope for nontrivial edits, exposing named declarations as typed values, and avoiding pure replay before adding effects. Keep the compiler answer lifetime separate from the image format.

Verification passed the focused image suite (nine executed, one cached), strict kaizen against 316c6fdc and the full live integration checker through two restarts. Coverage includes dynamic selection, splices, no-op preservation, higher-order visitors, invalid edits, visitor traps, macro expansion and headless execution. Checked separately that headless execution preserved the image bytes and returned status 1 on an empty image. No workspace-wide compiler test or lint verdict.

## M7 · from 45a9755c

Pushed M6 to origin. M7 is local on lifeblood/m7. [Resumable reflection](resume.md) describes the saved interpreter state, checked relinking, limits and reproduction steps. A live compiler miss now returns a suspended computation. The driver consumes it to inject the answer into the destination register. The checked draft is published on success.

With Blood 0.0.23 and Clang 19 in dev mode, the 1,000-iteration prefix in resume.live cost 23,000 VM steps both cold and warm. M6 used 92,000 cold. The comparison subtracts the same calculation with zero iterations. Three cold requests shared a clock. A near-limit run trapped after resumption and preserved the previous answer. A nested visitor acquired a second arena and returned 5 both cold and warm.

During development a lookup retained across a rewrite read the new root on a cold run. A separate generated parent per lookup fixed the problem. The checker reads both root texts across suspensions. Re-lowering every warm function at each relink increased cold word generation from 625 to 1,371 in an intermediate build. The final implementation uses fresh lazy bytecode for the new module. Keep the same-draft restriction. Before adding external effects, specify cancellation, resource release and failures after an external operation.

Verification passed 70 tests across live resume, image, VM trace and GC suites (59 executed, 11 cached), the full integration checker through two restarts and strict kaizen against 45a9755c. The layout gate required grouping resume logic in live_bridge.blood. Rebuilt the worker with the grouped source. The example produced 1,050 with 23,916 steps, three cold resumes and zero warm resumes. No workspace-wide check, lint or ratchet verdict.

## M8 · from 992ad925

M7 is on origin. M8 is local on lifeblood/m8. [First-class definitions](definitions.md) covers catalog discovery, snapshot editing and ordered installation. M7 suspension delivers compiler answers. Installation invalidates earlier answers and the session only publishes the checked draft after the calculation succeeds. The optional second path to run saves that draft. The image format is unchanged.

Built the dev worker using Blood 0.0.23 and Clang 19. The live checker passed through two restarts. The upgrade image replaced price, installed bonus and returned 42. Reopening the output returned 42 again. A forced trap after both writes returned status 1 and left an existing destination byte-identical. The factory image scanned definitions and installed higher from a rewritten copy while leaving price unchanged. A Movie predicate changed from true to false for a 94-minute film after structurally reducing its cutoff from 98 to 90.

Next work should generalize the unary u64 dynamic call adapter, support stable definition identities beyond names and improve guest diagnostics. String interpolation in guest function source failed resolution. Use renamed and structural edits for runtime-generated names. The compiler catalog still embeds stored source and rebuilds helper functions after writes.

Final verification passed 73 focused tests (66 executed and 7 cached) across image, VM continuation, tracing and garbage collection suites, plus strict kaizen against 992ad925. No workspace-wide check, lint or ratchet verdict.

## M9 · from 518a9aea

Pushed M8 to origin. M9 is local on lifeblood/m9. [Typed function references](references.md) describes lookup, try_lookup, binding an installed definition, generic adapters and durable ref rows. Lookup resolves a runtime name against a concrete Blood function type. Calls use ordinary function values. The optional lookup distinguishes missing names from signature mismatches. A failed required bind aborts the draft. Effects and captured closures remain outside the guest boundary.

Built the dev worker using Blood 0.0.23 and Clang 19. Verified 76 tests (69 executed and seven cached) across image, continuation, trace and GC suites. The integration checker passed through two restarts and strict kaizen passed against 518a9aea. No workspace-wide check, lint or ratchet verdict. The movie example returned 98 in 216 steps on three runs. Cold execution resumed three times. Reruns had zero checks and added 64 then zero bytecode words. A saved reference followed a price edit from 42 to 50. Binding a stale definition rejected a subsequent install and preserved 50.

Next, consider exposing compiler-typed signatures in the definition catalog, improving mismatch diagnostics beyond the current compiler reason codes, and measuring the cost of cold lookup across larger images. Keep symbolic names and expected types separate from VM indices.

## M10 · from 4964c298

Pushed M9 to origin. M10 is local on lifeblood/m10. [Runtime types and signature reflection](signatures.md) covers guest descriptors, searching by shape with a Blood effect predicate, selecting a unique pure definition and composing using checked M9 bindings. The image accepts service and layer declarations and reflects declared requirements and failures. Direct binding of a function with declared effects is refused. Explicitly providing a guest layer in a wrapper worked.

On a dev build with Blood 0.0.23 and Clang 19, opening discovery.image and running three times with stats enabled gave 98 in 1,339 steps each time. The first run used two resumes and four checks. The next two used zero resumes and checks, emitting 468 then zero additional bytecode words. Manually verified generic parameter metadata, a rejected effect-changing replacement, a rejected fallible bind and ambiguity after installing another renderer at runtime.

Verification passed 78 focused image, resumption, tracing and GC tests (71 executed, seven cached), the worker integration suite through two restarts and strict kaizen against 4964c298. No workspace-wide check, lint or ratchet verdict.

Next, derive type keys from resolved declarations, index candidates for larger catalogs and explore typed references that preserve effect requirements through invocation. Current token keys are local search hints. The compiler checks binding and actual calls.

## M11 · from cea405ca

Pushed M10 to origin. M11 is local on lifeblood/m11. [Effectful calls](effects.md) covers compiler-resolved type and service identities, matching concrete signatures, name and snapshot dispatch, and the current limitations. Concrete identity combines the resident compiler's canonical witness stem with resolved slot targets. New keys require a second preparation. Repeated calls use ordinary checked Blood dispatch with the prototype's argument modes, services and failures.

Blood 0.0.23 dev build with Clang 19. The effects image returned 42 after discovery and again after restart. With stats enabled, opening in a fresh worker used 85 checks. Two runs used 197 VM steps each, zero checks, zero resumes and 542 then zero additional bytecode words. Selecting render by name returned 43 with Fixed, 45 with Double and 9 from the failure handler on zero input. Verified mutable arguments, same-evaluation installation, stale snapshot rollback, different service and error identities, missing wiring and unhandled failures.

Passed 80 focused tests (73 executed and seven cached), expanded integration with two restarts and strict kaizen against cea405ca. No workspace-wide lint or ratchet verdict.

Next, investigate a fallible resolver for unknown targets, indexing large catalogs, and effectful references independent of prototype names. Preserve the compiler's final check of every call and measure cold preparation before changing the witness strategy.

## M12 · from d1cc41b2

Pushed M11 to origin. M12 is local on lifeblood/m12. [First-class effectful handles](handles.md) covers bodyless contracts, fallible name lookup and discovery, definition snapshots, required and fallible calls, provider choice at invocation and persistent symbolic bindings. The guest uses ordinary nominal structs and generated checked methods. Handles follow compatible replacements. A stale definition, an ambiguous discovery, an incompatible target and a domain failure are distinct outcomes.

Verified 82 focused tests (69 executed and 13 cached), the integration checker through two restarts and strict kaizen against d1cc41b2. No workspace-wide check, lint or ratchet verdict. Also exercised zero arguments, move and mut parameters and a structured result. On Blood 0.0.23 dev with Clang 19, opening handles.image took 90 checks. Both runs returned 42 in 78 VM steps with no checks or suspensions, emitting 130 then zero new bytecode words.

Next, measure dispatch and negative lookup as catalogs grow. Consider removing the clone requirement on results and supporting generic specializations. Keep provider authority at the call site and preserve separate handling of resolution outcomes and target failures.

## M13 · from a6f9064c

Pushed the roadmap on lifeblood/m12 to origin. On lifeblood/m13 the first direct test at f05dd7df failed because LiveSession had no create operation. Commit 806a4dd3 separated the session API, terminal adapter and image operations. Commit a16e3895 added the independent Blood host package for BFM. The [guide](embedding.md) documents ownership, block boundaries, the multiline record and exact reproduction commands.

Built the worker and host using Blood 0.0.23 (#304e45c1), Clang 19.1.7 and dev configuration with `--db /tmp/lifeblood-m2-db` on Linux x86-64. Ran the unchanged M12 integration checker against the M13 CLI through two restarts. Strict kaizen passed against a6f9064c. No workspace-wide check, lint or ratchet verdict.

The host verified A's edited result of 43, its unchanged saved 42 and B's independent 49. It attributed the bad edit to A/adjust at bytes 27..31, retained the previous definition, caught a trap and saved a handle. A second process restored the handle, rejected a truncated checkpoint and retained the prepared calculation. The CLI also read that image and returned 43. An escaped multiline function containing a comment, repeated spaces and literal percent escapes survived a byte-for-byte CLI image round trip.

Passed 85 focused tests (72 executed, 13 cached), including the two-session API, multiline persistence, cleanup, VM continuation, tracing and GC cases. Five fresh host processes produced identical images. On an AMD EPYC 9V74 with four CPU equivalents and 16 GiB, median creation took 4.22 ms, first definition 11.90 ms and multiline replacement 8.63 ms. The median of five 100-run warm means was 2.91 µs with zero compiler checks. First definition ranged from 11.53 to 130.36 ms. These are small in-process samples with a fresh compiler store per launch, not GUI latency targets.

Next is M14. Exercise a typed native provider with structured inputs, a recording implementation and denied access. Leave Markdown parsing and UI presentation to BFM.

## M14 · from 76556ab2

[Native services](embedding.md#m14--native-services) use a scoped Blood provider for each host-enabled submission or rerun. The guest sends a bounded operation name and four unsigned fields and receives a number. The headless test checks provider substitution, failure, denied calls, cleanup and restore without grants. External side effects survive later errors. A generic object ABI and untrusted execution remain outside this milestone.

On Blood 0.0.23 (#304e45c1) with Clang 19, the three existing runtime tests passed with `blood test --db /tmp/lifeblood-m2-db compiler/drive/lifeblood/runtime_tests.blood`. The new direct case runs with `blood test --dev -k 'editable brush' compiler/drive/lifeblood/runtime_tests.blood`.

The dedicated editable brush case passed (1 executed) after fixing the test to consume its linear recording mutex even on failure. The test checks provider substitution, cleanup, failure, repeated calls and default denial after restore.

## M15 · Named persistent objects

[Object contract and restart procedure](objects.md). Ran `blood test .`, `blood check .` and `blood lint .` on an isolated copy of pkg/lifeblood. Three package tests passed. A separate harness exercised the host painting round trip and public constructor from a second namespace. The full host save and restore commands exercise the same graph alongside the prepared M13 entry.

The package uses a flat object table with linear lookup and a canonical JSON record. Reference targets are dynamically typed. Unsupported migrations and dangling reachable edges fail. The next case is restoring two callable environments that share one mutable object.

Integrated M14 and M15. All 30 graph, runtime and image tests passed (29 executed and one cached). Strict Kaizen passed against M13. Separate lifeblood_host.main processes checked the painting graph and restored the handle result 43.

## M16 · Captured environments

[Contract and two-process verification](closures.md). Five isolated package tests passed with `blood test .` on a copy of pkg/lifeblood, followed by `blood check .` and `blood lint .` with zero findings. The runtime case covers edits, denied access, provider replacement, escaping borrows, shared state and rejection of a missing target on restore.

Each call prepares a temporary entry. The supported environment exposes one mutable u64 slot. Next, track dependent reads so updating a brush invalidates a preview without repeating a stroke.

The integrated compiler and package closure tests passed (3 executed). The host brush save and resume commands ran in separate processes, showing colors 0 then 1 and 2 with the next position back at 0.

## M17 · Reactive views

The [headless BFM check](views.md) changed width from 3 to 7. After three refresh passes the preview and label had each evaluated twice, the shared width twice and the independent color once. The encoded painting stayed byte-identical across refreshes. Tests also covered conditional read replacement, cycle recovery, missing and mistyped inputs, root rebinding and restored graphs.

Blood 0.0.23 (#304e45c1) ran all six tests in a fresh standalone copy of the M15 and M17 package files with `blood test .`. All passed uncached. `blood check .` passed and `blood lint .` reported zero findings. Views are host projections with on-demand validation. The next case is bounded inspection of a brush with a back edge to its painting.

With the M16 captures integrated, the standalone package passed all eight tests, check and lint.

## M18 · Object inspection

[Inspector contract and restart example](inspection.md). Seven tests passed with `blood test .` on an isolated copy of pkg/lifeblood. `blood check .` and `blood lint .` passed with zero findings. Tests cover cycle and alias classification, closure inspection after restore, dangling links, depth and slot budgets. The session test exercises failed edits, navigation after a definition change and invocation after restore.

Inspection budgets count headers and slots. An edit copies the graph and validates a checkpoint. Next, transfer one used brush into another image without bringing along unrelated roots or grants.

The integrated host passed brush save, resume and inspect in three processes. Inspection printed the current brush definition and changed palette.color to 2. The marker drew that color and advanced to 0.

## M19 · Portable image fragments

[Transfer contract and restart commands](fragments.md). Seven isolated package tests passed on Blood 0.0.23 (#304e45c1) with `blood test .` on a copy of pkg/lifeblood. `blood check .` and `blood lint .` passed with zero findings. The graph cases exercise shared captures, cycles, prefixed identities, schema conflicts and missing edges. The compiler test exercises transitive helper and type selection, provider denial, conflict rollback and independent copies.

Transfer checks a reduced program before publication. It supports static declarations and the M16 service contract. A dynamic lookup can depend on arbitrary session content and remains outside the portable subset. The next boundary is enforcing host authorization and resource limits for unfamiliar files.

Integrated M16–M19 verification passed all 15 focused tests, including the compiler inspection and fragment cases. All 12 package tests also ran separately with check and lint clean. Five fresh host processes verified save, resume, inspection, export and import. The imported pen drew color 1 and advanced to 2.

## M20 · Restricted image host

The [guard and verification commands](guard.md) cover static viewing, one authorized image, signal cancellation and revocation, resource limits, and cleanup. Run it on Linux with a trusted worker built from this revision. The CLI honors an absolute TMPDIR so an interrupted worker's store stays inside the host's disposable directory.

On Linux x86-64 with Blood 0.0.23, an isolated copy of apps/lifeblood-guard passed four tests with `blood test --dev .`, `blood check .` and `blood lint .`. The tests exercise terminal escaping, import overflow, the worker command and limits, and cancellation, revocation and timeout with a live child. A dev build against the earlier M13 worker returned 42 from handles.image in 454, 310 and 314 ms wall time. It rejected a truncated image and an ambient clock request. SIGINT and SIGTERM each reaped a running worker with zero result bytes. M13 ignored TMPDIR, so its two interrupted stores needed manual cleanup.

The runtime test covers denied ambient services and withdrawal of an explicit provider across rerun and restore. The remaining security question is independent OS confinement if the trusted compiler or VM fails. Keep unfamiliar documents in static mode pending that evidence.

The integrated Linux worker passed the CLI checker through recovery and two restarts. The guard returned 42 for handles.image, displayed input statically, and rejected missing host authority, ambient Clock, truncation and an import one byte over 1 MiB. For two live invocations, /proc reported 8 CPU seconds, 1 GiB address space and 32 MiB per file as both hard and soft limits. SIGINT and SIGTERM each reaped the worker, returned no output and removed its private directory. The worker shares the host OS account. See the [isolation limits](guard.md) before deployment.

The combined focused suite passed 107 tests (97 executed, 10 cached) on the development build. This covers the guard, persistent objects, closures, views, inspection, fragments, native calls, image recovery, VM suspension, tracing and GC. Run from the loaded repository.

```sh
blood test --dev compiler/drive/lifeblood/*_tests.blood pkg/lifeblood/*_tests.blood apps/lifeblood-guard/main_tests.blood compiler/eval/live_resume_tests.blood compiler/eval/trace_tests.blood compiler/eval/value_gc_tests.blood
```

## M21 · Browser feasibility

Built three release Wasm modules from the integrated compiler and package sources in a reduced workspace. [Browser study and reproduction](browser.md). All five fresh Chromium processes verified execution, invalid source rejection, damaged store page rejection, pixel equality on reopening a saved fork, the stamp limit and invalid saved data. The medians of 1,000-call warm means were 32.7 µs for the VM brush, 48.6 µs for parsing and resolution, and 90.4 µs for the forest. The VM module was 1,699,436 bytes uncompressed.

Go for fixed trusted publications. Defer local Blood editing until a browser session can persist compiler state and check edits. The browser example stores a deterministic stamp count. The native host demonstrates actual saved closures and code transfer. All roadmap milestones through M21 now have scoped prototype evidence. Strict Kaizen passed against M13. No full workspace ratchet was run.

## M22

[Persistent values](values.md) use compiler-derived JSON and structural schema codecs registered by the host. Sixteen isolated package tests, eleven integrated runtime and typed-value tests and strict Kaizen passed. The two-process coastal example restored height 71 and both references observed the same cursor update. Unknown codecs and incompatible checkpoints leave the old entry usable.

## M23

[Typed bindings](bindings.md) project multiple scalar fields from owned objects into actual checked VM parameters. The CLI reporting ABI rejected strings. Linking a library entry and checking the supplied parameter layouts fixed that failure. Seven focused tests passed, including typed text, incompatible contracts, host resumption, restore and denial. Eighteen package tests passed in isolation. This does not yet pass whole arbitrary guest records across the VM boundary.

## M24

[Lexical closures](lexical.md) infer captures at the prompt. The cumulative native build restored a shared counter at 10 in a second process. Advancing by 2 gave 12 through both closures. Rebinding total to 100 left the old reader at 12. The M24–M28 runtime checks here use the integrated M28 build.

## M25

[Prepared calls](prepared.md) reused the adapter for changing arguments and live fields. Two runs of 1,000 calls averaged 8.727 and 13.720 µs per warm call with zero compiler checks. Cold calls took 8.957 and 10.751 ms. Tests cover invalidation and provider rebinding.

## M26

[Evolution](evolution.md) kept the counter at 3 through a +1 to +10 edit. The next call produced 13. Rejecting an incompatible revision left the working body callable at 23. Migrating to a step of 5 and restoring produced 28.

## M27

[Reactive functions](reactive.md) tracked conditional field and nested view reads, invalidated on helper edits and used zero VM steps on a cache hit. Cycle recovery and drawing denial passed.

## M28

[Resources](resources.md) tested explicit action delivery, authorization, retry and late replies after cancellation. The host drives completion and must stop any underlying external work. The combined native suite passed 70/70 with `blood test --dev --show-output compiler/drive/lifeblood/*_tests.blood pkg/lifeblood/*_tests.blood compiler/eval/live_resume_tests.blood`.

## M29

[Portable session](in-memory.md) reuses the checked prefix and rebuilds the suffix for ordered pure u64 functions. The native portable regression passed again after integrating the earlier runtime changes in the reduced workspace. No file or process service is required on the edit path.

## M30

[Browser editing](browser-editing.md) passed three fresh Chromium runs before integration, with a median of 1.8 ms for a warm edit and 65 calls. Reran the worker regression with the integrated 13,421,691-byte release Wasm build, including offline editing, failed edits and reopening.

## M31

[Procedural worlds](terrain.md) passed the four-plot walkthrough in Chromium 156.0.8078.79 using the integrated release compiler. One loopback run under concurrent build load reached Live in 1,506 ms and refreshed in 360 ms including the 170 ms debounce. Editing ease changed all four canvases. Adding dry and calling it from biome changed only biomes and the cutaway. Reopening a saved invalid draft restored the last accepted pixels. Prose edits, inert blood-run fences and recovery after division by zero passed. The browser supports trusted numeric documents with JavaScript sampling and rendering. The native closure and resource APIs remain separate.

Integration checks passed for the native CLI session, recovery and two restarts, the portable test, browser editor and notebook. Strict Kaizen passed against ff394b43. Native M24–M28 runtime tests ran together, with separate restart walkthroughs for M24 and M26. Both lexical tests also passed on the M24 branch before the prepared call path replaced its original call parser. The compiler and package trees in the reduced browser build matched the integrated tree. Full workspace lint and the workspace ratchet remain unverified.

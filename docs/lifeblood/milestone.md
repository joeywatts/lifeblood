# M1 · Resume a live calculation

Proposed acceptance contract. The fork starts at `f69f57afe13fd710f78842f9c62c890c1d4cbb0f` on dev. Read [direction](README.md), [repository rules](../../AGENTS.md) and [compiler workflow](../compiler-workflow.md). This plan is self-contained even if the earlier prototypes are unavailable.

## Run the development loop

> Implement M1 on a local feature branch. Start by turning session.live into a failing Blood integration test. Take the checkpoints below in order. After each, run the relevant tests and record the revision, exact commands, outcomes and next failing case in a short progress log. Resume from the first unmet check. Keep going through a clean restart and the measurement run. Do not weaken the checks to get a pass. If blocked, isolate a minimal reproduction, record it and continue independent work. Keep publication and upstream changes for separate review. Stop at M1 and report evidence, outstanding failures and the location of the runnable demo.

### 1. Resident session

- [ ] Build a separate Lifeblood executable from the checkout. Provide a plain stdin mode with one reply per command. Support one-line pure functions, named u64 snapshots, expressions and `:run`. Use standard Blood parsing, diagnostics, checking and VM execution. Restrict session commands to the driver. No external compiler process per edit.
- [ ] Use the [resident session](../../compiler/drive/session/resident.blood) and [query cache](../../compiler/query/cache/resident.blood) as starting points. Follow [source import](../../compiler/drive/qv2/import.blood) through [ingest](../../compiler/query/ingest.blood) to a checked workspace and [in-memory BIR link](../../compiler/link/link.blood). Keep VM preparation and rerun inside [eval](../../compiler/eval/interp.blood). Exercise with a fresh heap each run.

### 2. Commit only successful edits

- [ ] Drive [session.live](session.live) through one worker. The first two evaluations and rerun yield 42. Replacing adjust refreshes total, so rerun yields 44. Reject the boolean replacement and rerun to get 44. Reading saved yields 42. The division traps once. Both the next rerun and reading saved must yield 42.
- [ ] A definition edit checks the affected workspace and refreshes the prepared expression without implicitly running it. Reject incompatible signatures and invalid syntax without losing definitions, values or the last good program. Test a subsequent successful edit after each failure.
- [ ] Explicitly test that a failed evaluation cannot replace the prepared executable. The historical worker assigned the executable before VM completion. A second trap on rerun reproduces the bug.

### 3. Save and restore

- [ ] Add `:save PATH` and `:open PATH` for trusted local files. Encode a version, compatibility information, named function sources, u64 values and last expression source. Bound sizes, reject malformed data, and save via a same-directory temporary file and atomic replacement.
- [ ] Append `total(19)` and save after the fixture. Exit. Start another process in a fresh directory with an empty compiler store and only the image as session input. Open it. Assert `:run` gives 44 and `saved` gives 42. Redefine adjust to add four. Assert `total(19)` gives 46 and `saved` still gives 42. Repeat the save and restart.
- [ ] Opening a truncated file, unknown version or ill-typed definition must leave the current session runnable. Simulate a write failure before replacement and prove the previous file still opens. Rebuild and validate before swapping state. Never persist native addresses, compiler IDs, cached bytecode or live resources.

### 4. Evidence and stopping point

- [ ] Measure 1,000 edits replacing adjust's constant with k from 1 through 1,000. Assert total(19) equals twice (19 + k). Check reuse with an unrelated function and identical submissions. Require zero new checks on identical input and zero new bytecode words on warm reruns. Verify positive VM execution steps to rule out returning a cached answer.
- [ ] Report compiler version, machine, startup, save/open, edit and rerun median/p95, fresh check counts and RSS over time. Explain departures from the earlier one-check result. Avoid machine-specific timing thresholds.
- [ ] Run the repository finish gates against the starting commit. Deliver a build command, automated Blood tests, a two-process demo and measurements. No networking, native guest tier, general heap snapshots, macros or application integrations in M1.

## Starting evidence

A separate worktree at the fork revision above built the three unmodified resident prototype files with Blood 0.0.23 (#304e45c1) and Clang 19 in development mode. Running the fixture reproduced the correct 42 → 44 transition, type-error recovery and frozen value. The first warm rerun executed 14 VM steps with zero new words. The last three replies were trap, trap, 42. M1 requires trap, 42, 42. These observations apply to the experimental overlay. The stock checkout has no Lifeblood command yet.

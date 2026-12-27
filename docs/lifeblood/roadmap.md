# Lifeblood roadmap after M12

**Proposed direction.** [M13 embedding](embedding.md) is the current baseline. M14–M21 are proposed milestones with observable completion criteria. [Blood Flavored Markdown (BFM)](bfm.md) is the first proposed application and a test of whether the runtime is useful outside the REPL.

The demonstration we want is a paint tutorial that contains its own working paint application. Draw a stroke, edit the brush implementation, keep drawing, close the process and reopen the document. The next stroke must use the edited brush and continue its state. Existing strokes must remain unchanged. A later milestone lets a reader copy that particular brush into another document.

## What we have

The [worker and embeddable runtime](running.md) use Blood's resident compiler and VM. Both can quote and transform code, inspect and install definitions, and [resolve effectful handles](handles.md). The logical image saves declarations, selected materialized values, symbolic bindings and a runnable expression. Try [handles.image](handles.image) or read the [verification log](progress.md).

The current session owns a compiler store. Each evaluation has its own VM lifetime. Saving a handle records its contract and selected name. It does not preserve a general heap, a captured environment or a running event loop. [Compiler request suspension](resume.md) works within a session. Restoring arbitrary suspended computations remains a separate research problem.

## Sequence and evidence

Keep Lifeblood usable by any Blood host. BFM owns Markdown, document layout, editing, drawing and user consent. The runtime owns checking, evaluation, image identity and persistence. Keep the application in a separate project and exercise the runtime here with small Blood hosts.

| Milestone | Lifeblood completion test | BFM demonstration |
| --- | --- | --- |
| [M13 · Embedding](m13.md) | Two independent sessions in one process evaluate, edit, recover and restore through a typed API. The CLI uses the same implementation. | Headless host runs trusted blocks with IDs and diagnostics. Rendering beside source remains BFM work. |
| M14 · Native services | A checked guest callback calls a native Blood provider with structured arguments. Test two providers, failure propagation, denied access and resource cleanup. | A pointer event calls an editable brush against a host canvas. A recording provider verifies the draw commands headlessly. |
| M15 · Persistent objects | Save mutable records and collections reachable from named roots. Restore shared references and supported cycles in a fresh process. Reject incompatible schemas without losing the previous image. | Restore a painting, palette and shared brush settings without replaying strokes. |
| M16 · Captured environments | Save a typed closure and its owned captures. Two closures sharing a counter still share it after restore. Reject escaping borrows and rebind external services at use. | Resume a brush partway through its color sequence. |
| [M17 · Reactive views](views.md) | Track reads, invalidate dependent results only, detect cycles and prevent refresh from repeating actions. | Editing brush size updates the preview and label without drawing on the painting. |
| [M18 · Object inspection](inspection.md) | Enumerate fields, references, captures and behavior with cycle detection and bounded traversal. Validate edits before publication. | Inspect the active brush, change its state and navigate to its definition. |
| [M19 · Portable image fragments](fragments.md) | Export a root with reachable data, code, types and service requirements. Import into a second image with explicit conflict handling and independent state. | Copy a used brush into a blank document without copying the painting or its permissions. |
| M20 · Untrusted execution | Enforce host authorization, revocation, isolation, cancellation and CPU, memory and import limits. Test hostile inputs and denied services. | View unfamiliar documents statically and opt into restricted execution. |
| [M21 · Browser feasibility](browser.md) | Measure compiler, VM and store portability, load size, memory and latency on an actual browser. Record a go/no-go decision for local editing and viewing separately. | Open a published example, interact and save a fork where supported. |

The first native paint demo can use named handles and explicit redraw at M15. M16–M18 complete the proposed local authoring experience. Start authorization checks with the first host service. Keep execution limited to trusted local inputs until M20 has evidence for a stronger claim. Browser delivery, collaboration and AI assistance are outside the initial release.

## Work that cuts across milestones

- **Performance.** Record cold preparation, warm invocation, edit latency, allocations and resident memory. Measure hits and misses as catalogs grow. M12 dispatch scans candidates and negative lookups can build the catalog. Compare against [existing measurements](measurements.md) before indexing or promoting hot code to native execution.
- **Types and ownership.** Investigate moving results without cloning and binding concrete generic specializations. Preserve parameter conventions, effect rows and the compiler's final call check. Track destruction, cancellation and host resource lifetimes.
- **Identity and migration.** Separate persistent identities from VM indices, compiler-local type keys and display names. Version schemas and codecs. Test renamed definitions, upgrades, unavailable providers and failed migration against saved fixtures.
- **Editing and recovery.** Preserve invalid source separately from the last checked revision. Improve source mapping through generated helpers. Bound retained history and measure reclamation after repeated edits and deleted roots.
- **Regression evidence.** Keep the worker and headless examples running. Add a focused test and a restart case for each new durable feature. Record commands, measurements, limitations and the next failing case in the [progress log](progress.md).

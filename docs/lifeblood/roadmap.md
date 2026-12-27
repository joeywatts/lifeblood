# Lifeblood roadmap after M12

See [M22–M31](phase2.md) for the next milestones and the editable noise and terrain notebook.
**Milestone evidence.** Follow the links below for the scope and verification of each prototype. [Blood Flavored Markdown](bfm.md) remains a proposed application. The native examples exercise its runtime requirements headlessly.

The demonstration we want is a paint tutorial that contains its own working paint application. Draw a stroke, edit the brush implementation, keep drawing, close the process and reopen the document. The next stroke must use the edited brush and continue its state. Existing strokes must remain unchanged. A later milestone lets a reader copy that particular brush into another document.

## What we have

The [worker and embeddable runtime](running.md) use Blood's resident compiler and VM. Both can quote and transform code, inspect and install definitions, and [resolve effectful handles](handles.md). The logical image saves declarations, selected materialized values, symbolic bindings and a runnable expression. Try [handles.image](handles.image) or read the [verification log](progress.md).

A session owns the compiler store. Each evaluation has a fresh VM lifetime. Named object graphs and explicit closures preserve selected state between evaluations. A saved brush retains its palette position and resolves its target by name. It requires a fresh provider on invocation. [Compiler request suspension](resume.md) stays within a session. Arbitrary VM stacks, heaps and running event loops remain outside the checkpoint.

## Sequence and evidence

Keep Lifeblood usable by any Blood host. BFM owns Markdown, document layout, editing, drawing and user consent. The runtime owns checking, evaluation, image identity and persistence. Keep the application in a separate project and exercise the runtime here with small Blood hosts.

| Milestone | Lifeblood completion test | BFM demonstration |
| --- | --- | --- |
| [M13 · Embedding](m13.md) | Two independent sessions in one process evaluate, edit, recover and restore through a typed API. The CLI uses the same implementation. | Headless host runs trusted blocks with IDs and diagnostics. Rendering beside source remains BFM work. |
| [M14 · Native services](embedding.md) | A checked guest callback calls a native Blood provider with structured arguments. Test two providers, failure propagation, denied access and resource cleanup. | A pointer event calls an editable brush against a host canvas. A recording provider verifies the draw commands headlessly. |
| [M15 · Persistent objects](objects.md) | Save mutable records and collections reachable from named roots. Restore shared references and supported cycles in a fresh process. Reject incompatible schemas without losing the previous image. | Restore a painting, palette and shared brush settings without replaying strokes. |
| [M16 · Captured environments](closures.md) | Save a typed closure and its owned captures. Two closures sharing a counter still share it after restore. Reject escaping borrows and rebind external services at use. | Resume a brush partway through its color sequence. |
| [M17 · Reactive views](views.md) | Track reads, invalidate dependent results only, detect cycles and prevent refresh from repeating actions. | Editing brush size updates the preview and label without drawing on the painting. |
| [M18 · Object inspection](inspection.md) | Enumerate fields, references, captures and behavior with cycle detection and bounded traversal. Validate edits before publication. | Inspect the active brush, change its state and navigate to its definition. |
| [M19 · Portable image fragments](fragments.md) | Export a root with reachable data, code, types and service requirements. Import into a second image with explicit conflict handling and independent state. | Copy a used brush into a blank document without copying the painting or its permissions. |
| [M20 · Untrusted execution](guard.md) | Enforce host authorization, revocation, isolation, cancellation and CPU, memory and import limits. Test hostile inputs and denied services. | View unfamiliar documents statically and opt into restricted execution. |
| [M21 · Browser feasibility](browser.md) | Measure compiler, VM and store portability, load size, memory and latency on an actual browser. Record a go/no-go decision for local editing and viewing separately. | Open a published example, interact and save a fork where supported. |

Use the trusted host for local authoring. The [Linux guard](guard.md) supports one restricted evaluation in a separate process. It relies on the compiler and VM for capability enforcement. The [browser study](browser.md) supports a fixed interactive publication. Full browser editing, collaboration and AI assistance remain open.

## Work that cuts across milestones

- **Performance.** Record cold preparation, warm invocation, edit latency, allocations and resident memory. Measure hits and misses as catalogs grow. M12 dispatch scans candidates and negative lookups can build the catalog. Compare against [existing measurements](measurements.md) before indexing or promoting hot code to native execution.
- **Types and ownership.** Investigate moving results without cloning and binding concrete generic specializations. Preserve parameter conventions, effect rows and the compiler's final call check. Track destruction, cancellation and host resource lifetimes.
- **Identity and migration.** Separate persistent identities from VM indices, compiler-local type keys and display names. Version schemas and codecs. Test renamed definitions, upgrades, unavailable providers and failed migration against saved fixtures.
- **Editing and recovery.** Preserve invalid source separately from the last checked revision. Improve source mapping through generated helpers. Bound retained history and measure reclamation after repeated edits and deleted roots.
- **Regression evidence.** Keep the worker and headless examples running. Add a focused test and a restart case for each new durable feature. Record commands, measurements, limitations and the next failing case in the [progress log](progress.md).

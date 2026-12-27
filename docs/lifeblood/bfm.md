# Blood Flavored Markdown

The [Procedural worlds notebook](terrain.md) implements editable BFM in a browser with a local compiler worker and a JavaScript renderer. The native editor below is a separate design proposal.

**Application proposal.** BFM is a native Markdown editor and viewer written in Blood. Each live document has its own Lifeblood image. The first release targets trusted local documents. The syntax and APIs below are design sketches. The [native host](embedding.md) runs trusted Blood submissions and records drawing calls. The [brush example](closures.md) persists a shared color position. The document syntax and widgets below remain future work.

## Earlier paint sketch

The [first document](phase2.md) now explores noise, terrain and biomes. This paint sketch remains a reference for event handling.

Open `painting.blood.md` in a split source editor and rendered preview. The reader draws a line, changes the brush function in the tutorial and draws another. The first line stays exactly as drawn. Close the application, start a fresh process and continue with the modified brush. A brush that cycles colors must resume with the next color.

````markdown
# Painting with Blood

Drag on the canvas. Try changing the circle into a square.

```blood-init id=materials
let painting = Bitmap.new(800, 500)
let size = State.new(8)
```

```blood id=brush
fn brush(p: Point) needs { Drawing } {
    Drawing.circle(p, size.get(), Black)
}
```

Brush size is {{ size.get() }}.

```blood-ui id=studio
Column {
    Slider(size, 1..100)
    Canvas { bitmap: painting, on_drag: brush }
}
```

```blood-run id=clear
painting.clear()
```
````

The host supplies Drawing for this canvas during a drag. Editing brush updates the callback for future events. Rendering the page, scrolling, saving or reopening must never trigger clear. Test the same brush with a recording provider before wiring a window.

## Document semantics

| Form | Proposed evaluation rule |
| --- | --- |
| Ordinary Markdown | Render without execution. Preserve prose, comments, formatting and unknown fences during edits. |
| `blood-init` | On explicit initialization, create named roots once and record completion with the state. On later edits offer retain, migrate or reset. Never reset on refresh. |
| `blood` | Apply a checked definition edit or explicitly evaluate an expression. Keep the previous working revision and show diagnostics alongside invalid drafts. |
| `blood-ui` | Construct a view from existing state. Register callbacks once per mounted view and release them on replacement. |
| `{{ expression }}` | Display a read-only result. Refresh on explicit request first, then on dependency changes at M17. |
| `blood-run` | Execute an action only on deliberate activation. Report errors and distinguish already-issued external effects from reversible image changes. |

Use stable document and block IDs to associate source, diagnostics, initialization records and state. Moving a block retains its identity. Duplicating it allocates a new ID. Detect collisions before applying changes. Deleting an initializer must not silently discard a reachable object. Require explicit cleanup or migration.

## Saving, sharing and opening

- **Authoring.** Keep readable `painting.blood.md` next to `painting.image`. Associate the image with a source revision and the last accepted block revisions. Retain invalid drafts. Publish a coherent checkpoint and recover the previous one after an interrupted save.
- **Restore.** Rebuild checked definitions and restore supported materialized roots. Never reconstruct user edits by replaying events. If the source and image diverge, show the difference and let the author reconcile them. If the image is missing, offer explicit initialization. Do not silently claim to have restored prior state.
- **Export.** Propose a single `painting.bmd` bundle containing `document.md`, `image.bin`, a versioned manifest, assets and a static preview. Record required services, dependencies and compatibility information. Exclude compiler caches, native pointers, credentials and permission grants.
- **Import.** Validate versions, resource limits and references before publishing a draft. Open an unfamiliar document as static content. Keep external resources disabled by default. The receiving host chooses providers and grants. A declared effect grants no authority.

A local bundle round trip can precede public sharing. Importing code from strangers requires the isolation work in [M20](roadmap.md). Copying a brush between documents additionally requires M19 to preserve captures and extract dependencies without bringing along the original canvas.

## Release checks

1. **Painting.** Edit a brush while drawing. Verify existing pixels survive a failed edit, save and restart. Resume the correct color sequence. Confirm that clearing runs only on request.
2. **Orbits.** Pause a simulation, edit gravity and resume from the saved positions and velocities. Reopening must not advance time or recreate the initial planets.
3. **Reflection.** Inspect a live function from the document, apply a checked replacement and display the change. A rejected replacement leaves the previous implementation callable.

Start with [M13 embedding](m13.md) and a single trusted block. Add source highlighting, inline results, buttons, sliders, text inputs, canvas and an inspector as the [runtime milestones](roadmap.md) land. Keep Markdown syntax, widgets and file packaging out of the compiler. Defer browser editing, collaboration and AI generation until the local experience is demonstrated.

# M18 · Inspecting a brush

Run the [closure host](closures.md) in two processes after the [initial load](embedding.md).

```sh
blood test pkg/lifeblood/inspection_tests.blood compiler/drive/lifeblood/closure_tests.blood
blood build --dev lifeblood_host.main -o /tmp/lifeblood-closure
dir=$(mktemp -d)
/tmp/lifeblood-closure brush save "$dir/brush.image"
/tmp/lifeblood-closure brush inspect "$dir/brush.image"
```

The [inspect command](../../apps/lifeblood-host/closure.blood) opens the pen root, prints the current guest definition of `brush`, changes the captured color from 1 to 2 and verifies the next stroke through the marker uses 2 and wraps to 0. The command leaves the file alone.

## Reading

Resolve a root with `s.objects.root("pen")`. Pass its object ID to `s.objects.inspect(id, 256, 16)?`. The result owns a depth-first list of nodes, each with its ID, schema, version, collection kind, optional capture descriptor and ordered slots. Fields precede collection items. Each slot has a field name or zero-based item index and the original typed value.

For a reference, the value gives the target ID and the link explains how the inspector handled it.

| Link | Meaning |
| --- | --- |
| Expanded | First visit to the target |
| Cycle | Target on the active path |
| Shared | Target already fully visited |
| Limited | New target beyond the budget or depth |

The defaults allow 256 headers and slots combined and 16 edges from the start. A depth of zero still shows the first node and its slots. A zero budget returns no nodes. Check `truncated` before assuming the list is complete. To explore further, start another inspection at a reference ID. A missing start or encountered dangling edge fails. The walk is iterative. These limits bound the number of entries. Individual strings, linear ID and capture field lookups, and edit validation can still be expensive. Use trusted local images.

For a node with a capture, call `s.behavior(node.id)?`. This resolves the target against the current checked image, checks its calling convention and returns the declaration source and current capture. A missing or incompatible definition fails. No guest code runs and no provider is required.

## Editing

Use `s.edit_field(brush.capture.object, brush.capture.field, .Number(2))?` with the result of `behavior`. The session stages a graph copy and validates field kind, reference targets, captured environments, guest contracts and checkpoint size before publication. The edited subgraph is checked even for an unrooted object, but only rooted data goes into the snapshot. Failed edits leave resident state unchanged. Refresh the inspection after a change. Save explicitly with `snapshot` to retain the edit across restart.

This command edits one existing field per operation. Collection slots are read-only in the inspector. Low-level graph operations remain available for assembling incomplete graphs. They do not check guest definitions.

# M15 · Named persistent objects

Use the [embedding guide](embedding.md) to build the headless host. Run each command in a separate process.

```sh
blood test pkg/lifeblood/graph_tests.blood compiler/drive/lifeblood/runtime_tests.blood compiler/drive/lifeblood/image_tests.blood
dir=$(mktemp -d)
/tmp/lifeblood-host save "$dir/a.image"
/tmp/lifeblood-host restore "$dir/a.image"
/tmp/lifeblood run "$dir/a.image"
```

The [painting example](../../apps/lifeblood-host/painting.blood) stores one sample, a palette with one color and a brush shared by the canvas and palette. The brush points back to the canvas. Only the painting is a root. The restore process verifies the sample, palette and back edge, changes the width through the palette and sees 7 through the canvas. It never calls the painting initializer. The worker still evaluates the saved handle to 43.

## Host contract

Depend on the capability-free [lifeblood package](../../pkg/lifeblood/graph.blood) alongside the compiler. Use `session.objects` or create a standalone `lifeblood.Graph.new()`. Supply nonempty stable string IDs and schema names. References carry object IDs. Rebinding a root changes which object is saved without renaming the object. Reads and lookups return owned copies. Use `set` for an existing field and `push` for a homogeneous collection. Both validate before mutating. Fields may be numbers (u64), flags, text or references. References can target any schema.

Insert may refer to objects created later, including itself. Snapshot iteratively follows each root, field and collection edge, rejects missing targets and writes each reachable object once. Unreachable objects remain allocated until graph replacement or session close. Iteration follows insertion order, with linear ID lookup. This is intended for small trusted documents. No guest VM heap, borrowed value, file descriptor or provider is stored.

A nonempty root set adds one `objects` line immediately after the v4 header. It contains canonical compact JSON with `schema_version` 1. The whole checkpoint still fits within 1 MiB. Restore validates the codec version, graph and code before replacing either. For every schema or ID shared with a resident object, the schema name, application version, ordered field names and kinds, and collection element kind must match. A fresh session accepts self-consistent new application schemas. To enforce a known shape on first open, insert a representative object before restoring. There is no automatic migration. Snapshot and restore are explicit host operations. Use atomic replacement to publish a successful snapshot on disk.

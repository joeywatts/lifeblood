# M22 · Persistent Blood values

The [restart host](../../apps/lifeblood-values/main.blood) saves a coastal section with a vector of enum samples and two markers sharing one cursor. Only the section is rooted. The second process registers the two local types, opens the graph, reads the land elevation and moves the cursor through the first marker. The second marker must now point to the ocean.

Run from a checkout with its own `std` after the [initial load](embedding.md). The bundled 0.0.23 sysroot lacks `std.JsonSchema`.

```sh
blood test pkg/lifeblood compiler/drive/lifeblood/values_tests.blood
blood build --dev lifeblood_values.main -o /tmp/lifeblood-values
dir=$(mktemp -d)
/tmp/lifeblood-values save "$dir/coast"
/tmp/lifeblood-values restore "$dir/coast"
wc -c "$dir/coast"
```

In an isolated workspace containing this checkout's `std`, `pkg/lifeblood` and the host, Blood 0.0.23 (304e45c1, Linux x86-64) wrote 1,136 bytes. The new process printed `restored height=71 shared cursor=1->0`. Renaming the saved Land variant made restore exit 1. The package suite passed all 16 tests, including rejection of a replacement with a different registered type at the same ID, changed variants in an empty collection's schema, a forged payload, and a dangling update.

## Using the graph

Derive `std.Json` and `std.JsonSchema` on ordinary host records and enums. Pass the value to `g.insert_value("section", section)?` and bind a root as for [ordinary objects](objects.md). On a fresh graph, call `g.register_value<Section>()` for each top-level value type before `g.restore(data)?`. With a live session, register types on `s.objects` before checkpoint restore or fragment import. Insertion registers the codec automatically. Registrations belong to the process. Only the schema, logical values and references travel with the graph.

A read such as `g.value<Section>("section")?` returns an owned copy. Replace the value at the same ID with `g.set_value("section", updated)?`. Use `lifeblood.Link { id: "cursor" }` at any nesting depth for identity. Its target can be any object, and the requested type is checked on read. Forward edges and cycles work through the ordinary graph traversal. The codec extracts links into the ordered reference collection and writes empty placeholders in the payload. Fragment prefixes therefore change references while preserving ordinary strings. Reserve the JSON key `$lifeblood` even in maps, and the object schema prefix `lifeblood.value/`.

## Boundary

The compiler derives the complete structural JSON contract, including unused enum cases and collection element schemas. Restore requires an exact emitted schema match, validates payloads with locally compiled decoders, checks canonical re-encoding and resolves all reachable references before publication. A changed description can invalidate the schema. Distinct Blood types with identical JSON schemas share a contract. Prefer lossless derived codecs over custom encoders, avoid ambiguous nullable representations and nonfinite floats, and use links for recursion. Tested shapes include signed and unsigned integers, records, payload enums, vectors and string-keyed maps.

This is for small trusted documents. Schemas repeat per object and nested JSON traversal allocates copies. Live checkpoints still have the 1 MiB limit. There is no guest heap dump, automatic migration or restoration of provider grants.

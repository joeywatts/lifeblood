# M28 · Actions and asynchronous resources

A brush click starts a drawing operation. A view can report how many pixels
were drawn, even if the canvas replies on a later event loop turn.

1. Bind a [typed function](bindings.md) with captured settings, a final
   `event: u64` argument, a `u64` acknowledgement and `needs { LiveHost }`.
   Omit synchronous writeback. Pass the event number through to the provider.
2. For each explicit user action, supply a strictly increasing positive
   number across this session and call `start_resource(event, binding, dest)`
   under an operation-specific provider. The destination is a numeric graph
   field identified by a capture. The checked function runs once for the
   accepted event. Duplicate delivery and out-of-order events fail before
   invocation. The provider can enqueue work and return immediately.
3. On a later turn call `complete_resource(event, .Ok(pixels))` or
   `complete_resource(event, .Err(message))` in the originating session.
   A successful reply updates the destination. A view that reads
   `read/canvas/pixels` checks it on the next refresh. Failure preserves the
   previous value. Inspect `resource_state(event)` for the latest event per
   destination. Retry explicitly with a new number, including after denial.
4. Call `cancel_resource(event)` to discard a pending reply. Cancellation
   is logical. The host owns transport abort and cleanup. A newer accepted
   event for the same destination supersedes the older one. Other fields
   may finish independently. Changed captured values or a changed destination
   at completion also discard the reply, using the same value comparisons as
   reactive views. Edits that change a value and then restore it compare equal.

Image publication (including restore) clears pending work and status but
keeps the event high-water mark. Root the destination to persist the last
successful value. No grants, receipts or pending work enter the snapshot.
A fresh session needs fresh provider wiring and its own reply routing.
Use the session APIs for image replacement.

This trusted host protocol provides at-most-once dispatch within one session.
It cannot roll back external effects or deduplicate a remote operation after
a crash. The callback can make multiple host calls. Providers must check the
requested operations and arguments. The test uses a recording canvas and
delivers replies manually, without network I/O or a background scheduler.

## Verification

```sh
blood test pkg/lifeblood/resources_tests.blood
blood test compiler/drive/lifeblood/resources_tests.blood
```

The package tests interleave two destinations, supersede and cancel requests,
reject stale and duplicate replies, and recover from an offline error. The
session test expects exactly three recorded draw calls for events 1, 2 and 4.
Event 3 is denied. The cached refresh takes zero VM steps before completion
and after reuse. Restore discards an outstanding request.

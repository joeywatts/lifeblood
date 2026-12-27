# M17 · Reactive views

For checked Blood views and separate effectful actions see [reactive functions](reactive.md) and [resources](resources.md).

Run `blood test pkg/lifeblood/views_tests.blood` for the [headless BFM example](../../pkg/lifeblood/views_tests.blood). It records one stroke at width 3 and changes the brush to width 7. Repeated refreshes return `circle(7)` and `Brush size is 7.` while the painting retains a single stroke at width 3. The preview is a textual drawing description. A BFM renderer would display it in a separate widget.

## Mount and refresh

Create a fresh mount for each document layout. Given the [M15 painting](objects.md), these definitions follow the canvas reference to the shared brush.

```blood
let views = lifeblood.Views.new()
views.insert("canvas", .Root("painting"))?
views.insert("brush", .Field("canvas", "brush"))?
views.insert("width", .Field("brush", "width"))?
views.insert("preview", .Format("width", "circle(", ")"))?
views.insert("label", .Format("width", "Brush size is ", "."))?
let label = views.refresh(session.objects, "label")?
```

Pull the visible results after an edit or restore. The host schedules refresh. Each request compares the previous root bindings, field values and collection lengths it actually used against the supplied graph. A match skips evaluation, including when a write assigned the same value. A changed read causes reevaluation on demand. Parents inherit their children's observations even on reuse. A conditional tracks the flag and only its selected branch. Changing branches replaces the old observations. The evaluation count reports successful computations per name.

The [view API](../../pkg/lifeblood/views.blood) borrows the graph immutably. Its closed operations cannot schedule actions, invoke guest code or access a drawing service. Issue a stroke or clear only from an explicit event handler. A cycle among active view names reports the repeated name. Missing inputs and wrong kinds also fail. The failing view retains its previous observations and checks them again on the next request. Valid dependencies may have refreshed independently.

Definitions are immutable within a mount. Rebuild the mount on layout edits or restart. No view results or actions enter a checkpoint. This implementation targets small trusted layouts with shallow dependencies. It uses linear lookup, copies transitive observations and traverses dependencies recursively. Reading a collection length currently copies the object. [M27](reactive.md) extends tracked reads to checked Blood functions. Arbitrary inline expressions and Markdown integration remain future work.

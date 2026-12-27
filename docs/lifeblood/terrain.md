# M31 · Procedural worlds

Build and serve the [browser compiler](browser-editing.md) on loopback. Serve the
[notebook files](../../bench/wasm/bfm/) beside its `compiler.js` and generated
Wasm assets, and open `index.html`. The host needs a static HTTP origin with
JavaScript module support. There is no compile endpoint.

The publication is [worlds.blood.md](../../bench/wasm/bfm/worlds.blood.md).
Use **Markdown** to edit the whole document or download the source. To reuse
a downloaded document, paste it in that editor and choose **Apply Markdown**.
Work with trusted documents only.

## Walkthrough and checks

1. Wait for **Live** and disconnect the network. In the first cell replace
   `t * t * (300 - 2 * t) / 10000` with `t`. The arches straighten and the
   three downstream plots change. Set Seed to 117 and keep it there.
2. After the elevation plot use **Add code block**. Replace the selected
   body and declaration with `pub fn dry(r: u64) -> u64 { r / 3 }`. In the
   next cell change `rain > 48` to `dry(rain) > 48`. Forests disappear on
   the map and the cutaway. The signal and elevation stay fixed.
3. Change the title using **Markdown**. Append a fenced `blood-run` block
   containing invalid text. It should appear literally without affecting
   evaluation. Change the body of `dry` to `oops(r)`. Expect a diagnostic
   and the last good plots. Click **Save fork**.
4. Reconnect and reload. The published world starts at seed 42. **Open fork**
   should recover the title, inert fence, seed 117, added function, invalid
   draft and previous plots. **Restore last valid** returns to `r / 3`.
   Try `r / 0` and then `r`. The first must fail and the second restore forests.

## Boundaries

The host recognizes top-level headings, second-level headings, lines of
prose, inline backticks and unindented triple-backtick fences. Only
`blood id=NAME` fences with distinct ASCII word or hyphen IDs run. Other
fences and HTML display as text. Keep the four view IDs and entry points
from the example. Additional cells can define helpers before their callers.
This is a terrain-specific viewer for a Markdown subset. The native
[brush proposal](bfm.md) and [earlier browser regression](browser.md) remain
separate.

The module worker sends ordered public functions to the portable Blood
session for parsing, name resolution, type and ownership checking, linking
and VM execution. Use pure `u64` arguments and returns, integer arithmetic,
conditionals and calls to earlier definitions. No effect providers or
action fences run. The worker is for responsiveness, with no claim of
isolation against hostile compiler inputs.

JavaScript hashes lattice coordinates, samples the grid and supplies the
drawing primitives. Blood computes the interpolation weights (0–100),
one-dimensional blends in hundredths (0–10000), layered elevation (0–100),
biome index (0–4) and voxel levels (0–64). Each refresh samples 101 easing
values, 801 blends, 101 block levels and two calls per point on a 64 × 64
grid. Out-of-range results reject the whole refresh. The decorative cover
is independent of the four live diagrams.

Saving replaces one origin-local storage entry containing the draft and
last accepted Markdown and settings separately. Reopening evaluates
checked source again to regenerate the plots. No events, compiler caches,
pixels or provider grants are serialized. Storage can be denied or cleared.
The Markdown download carries source only. Edits since the last save are
discarded on reload.

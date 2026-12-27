# Procedural worlds

Build a landscape from a handful of numbers. Follow a noise signal from its first gentle slopes to a world of forests, beaches and mountains.

## A line of noise

A seed fixes nine heights. As `t` goes from 0 to 100, `blend` shifts the weight from the first height to the next. Edit the body of `ease` to return just `t`. What happens where two slopes meet?

```blood id=signal
pub fn ease(t: u64) -> u64 {
    t * t * (300 - 2 * t) / 10000
}

pub fn blend(a: u64, b: u64,
             t: u64) -> u64 {
    a * (100 - ease(t)) + b * ease(t)
}
```

## Layering the terrain

The graph reads the blend in hundredths. On a grid we use the same easing curve along each row, then between rows. This gives us a broad swell of hills. Repeat at four times the frequency to carve smaller ridges. Increase the weight of that fine layer and watch the contour lines crowd together.

```blood id=relief
pub fn height(base: u64, fine: u64,
              weight: u64) -> u64 {
    (base * 100 + fine * weight)
        / (100 + weight)
}
```

Try adding a code block above. Define a function there and call it in the next rule. For example, keep the suggested `half1` function and replace `rain > 48` with `half1(rain) > 48`.

## Where forests grow

Trace the coast where the land meets the sea. The next four units of elevation form a beach. Above it, a second noise field measures rainfall. Try lowering the rain threshold from 48 to 20. Which grasslands turn into forest, and which peaks stay bare?

```blood id=biomes
pub fn biome(h: u64, rain: u64,
             sea: u64) -> u64 {
    if h < sea { 0 }
    else if h < sea + 4 { 1 }
    else if h > 68 { 4 }
    else if rain > 48 { 3 }
    else { 2 }
}
```

## A world in blocks

Each column in this cutaway samples the same map at a world coordinate `(x, z)`. Divide its height by the step size and fill the whole blocks below that level. Larger steps flatten the ridges into terraces. Water fills low columns up to sea level.

```blood id=voxels
pub fn blocks(h: u64,
              step: u64) -> u64 {
    h / step
}
```

To grow beyond the edge, give each chunk a global origin. For a chunk 16 blocks wide, sample `chunk * 16 + local` on each axis. Neighbors then meet at consecutive coordinates, even if you visit them in a different order.

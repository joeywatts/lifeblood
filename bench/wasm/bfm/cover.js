// Draw at a low native resolution so even the smallest glint is a whole pixel.
const canvas = document.querySelector('#cover')
const pen = canvas.getContext('2d')
const {width, height} = canvas
let state = 4321
function random() {
  state = state * 16807 % 2147483647
  return state / 2147483647
}
function rect(color, x, y, w, h) {
  pen.fillStyle = color
  pen.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
function gradient(y, end, ...colors) {
  const fill = pen.createLinearGradient(0, y, 0, end)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  return fill
}
const sun = 505
const horizon = 107
rect(gradient(0, horizon, '#1b2857', '#64568d', '#d98390', '#ffa377', '#ffe19b'), 0, 0, width, horizon)
for (let i = 0; i < 150; i++) {
  const x = random() * width, y = random() * 58
  rect('#fff8db99', x, y, 1, 1)
  if (i % 17 === 0) {
    rect('#fff8db88', x - 1, y, 3, 1)
    rect('#fff8db88', x, y - 1, 1, 3)
  }
}
const glow = pen.createRadialGradient(sun, 79, 18, sun, 79, 117)
glow.addColorStop(0, '#ffb64bc0')
glow.addColorStop(1, '#f9903c00')
rect(glow, 0, 0, width, horizon)
for (let y = -23; y <= 23; y++) {
  const r = Math.round(Math.sqrt(540 - y * y))
  rect('#fff4b7', sun - r, 74 + y, r * 2, 1)
}
for (let i = 0; i < 27; i++) {
  const x = 220 + random() * 500, y = 26 + random() * 58
  for (let j = 0; j < 9; j++) {
    rect(y < 51 ? '#fba6ae38' : '#ffcd9060', x + random() * 48, y - random() * 5, random() * 40, 1 + random())
  }
}

function pine(x, y, h, ink) {
  rect(ink, x, y - h, Math.max(1, h / 42), h)
  for (let j = 1; j < h * .86; j++) {
    const span = (1 + j / 5) * (.55 + random() * .45)
    rect(ink, x - span, y - h + j, span * 2, 1 + random() * span / 3)
  }
}

// Each ridgeline interpolates hand-placed summits. Broken strata on
// sunward slopes become snow, then darken into the foothills.
function ridge(points, fill, snow, trees = 0) {
  let j = 1, drift = 0
  for (let x = 0; x < width; x++) {
    if (x > points[j][0]) j++
    const [a, b] = points[j - 1], [c, d] = points[j]
    drift = drift * .82 + random() * 3 - 1.5
    const y = Math.round(b + (d - b) * (x - a) / (c - a) + drift)
    rect(fill, x, y, 1, height - y)
    if (snow && (d - b) * (sun - x) > 0) {
      const depth = Math.min(26, 96 - y) * (.55 + .24 * Math.sin(x * .63) + random() * .4)
      rect(snow, x, y, 1, depth)
      rect(snow, x, y + depth + 2, 1, random() * 4)
    }
    if (trees && random() > .36) pine(x, y + 2, (random() + .3) * trees, fill)
  }
}
ridge([[0,74],[378,50],[420,73],[445,61],[496,90],[521,77],[542,80],[610,34],[720,69]],
  gradient(48,103,'#764c80','#ec8f88'), '#ffd49ba8')
ridge([[0,74],[312,64],[350,35],[373,57],[395,48],[463,88],[502,98],[532,92],[581,54],[591,60],[635,26],[671,53],[720,38]],
  gradient(36,110,'#343965','#b96c86'), gradient(40,93,'#ffb190','#d8849255'))
ridge([[0,52],[327,63],[400,88],[421,83],[506,104],[570,85],[596,88],[720,56]],
  gradient(56,107,'#293658','#674d78'), null, 5)
ridge([[0,59],[324,76],[388,93],[471,110],[530,119],[644,84],[720,71]], '#233052', null, 9)
rect(gradient(horizon,height,'#eb8a83','#765781','#1f3654','#142741'), 0,horizon,width,height-horizon)
for (let i = 0; i < 780; i++) {
  const y = random() * (height - horizon)
  const dx = (random() - .5) * (i < 600 ? 504 : 31 + y * 1.4)
  rect(Math.abs(dx) < 13 + y * .28 ? '#ffdb96bc' : random() > .55 ? '#ffaca353' : '#18275658',
    sun + dx - 5, horizon + y, random() * 14 + 1, 1)
}
ridge([[0,43],[310,88],[375,110],[421,119],[466,165],[548,166],[598,121],[720,85]], '#13253f', null, 18)
for (const [x,h] of [[308,85],[324,59],[359,72],[376,56],[623,37],[654,90],[682,66],[710,107]]) {
  pine(x, 135, h, '#0d192e')
}
ridge([[0,40],[310,95],[383,123],[464,164],[558,189],[615,124],[720,110]], '#0c1628', null, 10)
for (const [x,y] of [[441,39],[452,36],[459,43],[558,58]]) {
  rect('#302747', x, y, 2, 1)
  rect('#302747', x - 2, y - 1, 2, 1)
  rect('#302747', x + 2, y - 1, 2, 1)
}

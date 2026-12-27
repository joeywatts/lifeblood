export const palette = ['#39678e', '#ffcf8f', '#b4c875', '#339780', '#cebaca']

function signal(pen, {anchors, signal: line}) {
  const x = i => 56 + 118 * i
  const y = v => 290 - v * 2.55
  pen.font = '21px monospace'
  pen.fillStyle = '#9aabc3'
  pen.textAlign = 'center'
  pen.strokeStyle = '#36445a'
  pen.lineWidth = 1
  pen.beginPath()
  for (let i = 0; i <= 8; i++) {
    pen.fillText(i, x(i), 327)
    pen.moveTo(x(i), y(0))
    pen.lineTo(x(i), y(100))
    pen.moveTo(x(0), y(i * 12.5))
    pen.lineTo(x(8), y(i * 12.5))
  }
  pen.stroke()
  pen.beginPath()
  line.forEach((value, i) => pen.lineTo(x(i / 100), y(value / 100)))
  pen.strokeStyle = '#68e1ca'
  pen.lineJoin = 'round'
  pen.lineWidth = 5
  pen.stroke()
  pen.lineTo(x(8), y(0))
  pen.lineTo(x(0), y(0))
  const gradient = pen.createLinearGradient(0, y(100), 0, y(0))
  gradient.addColorStop(0, '#5bf4c882')
  gradient.addColorStop(1, '#5bf4c808')
  pen.fillStyle = gradient
  pen.fill()
  anchors.forEach((value, i) => {
    pen.beginPath()
    pen.arc(x(i), y(value), 10, 0, Math.PI * 2)
    pen.strokeStyle = '#101826'
    pen.stroke()
    pen.fillStyle = '#ffba84'
    pen.fill()
  })
}

function map(pen, {heights, regions, size}, relief) {
  const cell = pen.canvas.width / size
  const ramp = ['#29375b','#354976','#415e81','#407888','#49948a','#74ad8b','#b4c483','#eac586','#f6d99f','#fff3cd']
  for (let i = 0; i < heights.length; i++) {
    const x = (i % size) * cell, y = Math.floor(i / size) * cell
    const band = Math.min(9, Math.floor(heights[i] / 10))
    pen.fillStyle = relief ? ramp[band] : palette[regions[i]]
    pen.fillRect(x, y, cell, cell)
    const slope = heights[i] - (heights[i - size] ?? heights[i])
    pen.fillStyle = slope > 0 ? '#fffad8' : '#1a1840'
    pen.globalAlpha = Math.min(.27, Math.abs(slope) / 65)
    pen.fillRect(x, y, cell, cell)
    pen.globalAlpha = 1
    if (!relief && regions[i] === 3 && i % 5 === 0) {
      pen.fillStyle = '#1e665b'
      pen.fillRect(x + 6, y + 3, 4, 9)
      pen.fillRect(x + 3, y + 7, 10, 4)
    }
  }
}

function voxels(pen, {columns, regions, size}) {
  const peak = Math.max(...columns)
  const step = Math.min(10, 260 / (peak || 1))
  const top = (832 - size * 8 + peak * step) / 2
  function face(fill, ...vertices) {
    pen.fillStyle = fill
    pen.beginPath()
    vertices.forEach(([x,y]) => pen.lineTo(x, y))
    pen.closePath()
    pen.fill()
    pen.strokeStyle = fill
    pen.lineWidth = .85
    pen.stroke()
  }
  for (let i = 0; i < columns.length; i++) {
    const u = i % size, v = Math.floor(i / size)
    const x = 528 + (u - v) * 8, base = top + (u + v) * 4
    const y = base - columns[i] * step
    const color = palette[regions[i]]
    const left = [[x-8,y+4],[x,y+8],[x,base+31],[x-8,base+27]]
    const right = [[x+8,y+4],[x,y+8],[x,base+31],[x+8,base+27]]
    face(color, ...left)
    face('#20172e6a', ...left)
    face(color, ...right)
    face('#1a1635a0', ...right)
    face(color, [x,y],[x-8,y+4],[x,y+8],[x+8,y+4])
  }
}

export function plot(canvas, result) {
  const pen = canvas.getContext('2d')
  pen.clearRect(0, 0, canvas.width, canvas.height)
  switch (canvas.dataset.view) {
    case 'signal': signal(pen, result); break
    case 'voxels': voxels(pen, result); break
    case 'relief': case 'biomes': map(pen, result, canvas.dataset.view === 'relief')
  }
}

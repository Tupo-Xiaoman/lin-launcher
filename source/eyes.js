// Lets the eyes already painted on a skin move a little and blink. At rest the face is exactly the skin's own.
const {min, max, hypot} = Math
const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), white = c => min(...c) >= 160 && max(...c) - min(...c) < 55

/** Finds two level eyes on the 8x8 face. Returns null when there are none; such a skin simply stays still. */
export function findFace(image) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64
    const g = cv.getContext('2d', {willReadFrequently: true}); g.drawImage(image, 0, 0)
    const base = g.getImageData(8, 8, 8, 8).data, over = g.getImageData(40, 8, 8, 8).data
    const rows = [...Array(8).keys()].map(y => [...Array(8).keys()].map(x => { const i = (y * 8 + x) * 4, d = over[i + 3] > 127 ? over : base; return [d[i], d[i + 1], d[i + 2]] }))
    // One pale eye is enough when the other is clear: some skins have eyes of two colours.
    const pair = (a, b, n) => max(a, b) > n && min(a, b) > 30
    const open = r => white(r[1]) && white(r[6]) && pair(dist(r[1], r[2]), dist(r[5], r[6]), 60) && pair(dist(r[2], r[3]), dist(r[4], r[5]), 45)
    const dark = (r, skin) => lum(r[2]) < lum(skin) - 45 && lum(r[5]) < lum(skin) - 45 && dist(r[2], r[3]) > 45 && dist(r[4], r[5]) > 45
    let top = -1, end = -1
    for (let y = 6; y >= 3; y--) if (open(rows[y])) { end = top = y; while (top > 3 && open(rows[top - 1])) top--; break }
    if (end >= 0) { const skin = mix(rows[end][3], rows[end][4], .5); const near = x => dist(rows[top - 1][x], rows[top][x]) < 110; while (top > 3 && end - top < 2 && near(2) && near(5) && dark(rows[top - 1], skin) && dist(rows[top - 1][1], rows[top - 1][2]) > 45 && dist(rows[top - 1][5], rows[top - 1][6]) > 45) top-- }
    else for (let y = 3; y < 6; y++) if (dark(rows[y], rows[y + 1][3]) && white(rows[y + 1][2]) && white(rows[y + 1][5])) { top = end = y + 1; while (end < 6 && white(rows[end + 1][2]) && white(rows[end + 1][5])) end++; break }
    if (end < 0) return null
    const skin = mix(rows[end][3], rows[end][4], .5), inks = [mix(skin, [120, 70, 60], .08), mix(skin, [40, 24, 28], .72)]
    // In each eye the coloured cells of one column are the iris; the other column is what it slides over.
    const eyes = [[1, 2], [5, 6]].map(xs => {
        const cells = [], tint = c => max(...c) - min(...c) + (255 - lum(c)) * .6
        for (let y = top; y <= end; y++) if (dist(rows[y][xs[0]], rows[y][xs[1]]) > 30) cells.push({y, x: tint(rows[y][xs[0]]) > tint(rows[y][xs[1]]) ? xs[0] : xs[1]})
        const at = cells.at(-1)?.x, list = cells.filter(c => c.x === at).map(({y}) => { inks.push(rows[y][at], rows[y][at === xs[0] ? xs[1] : xs[0]]); return {y, ink: inks.length - 2} })
        return {x: xs[0], at, way: at === xs[0] ? 1 : -1, list}
    })
    if (eyes.some(e => !e.list.length)) return null
    inks.forEach((c, i) => { g.fillStyle = `rgb(${c.map(Math.round)})`; g.fillRect(i % 8, i >> 3, 1, 1) }) // a corner of the picture no part uses
    const lifted = eyes.map((e, i) => { const x = i ? 5 : 1; return [0, 1].some(k => over[(end * 8 + x + k) * 4 + 3] > 127) })
    return {canvas: cv, top, end: end + 1, eyes, lifted}
}
/** x: -1 looks to the figure's right, 1 to its left. blink: 0 open, 1 shut. */
export function faceMesh(f, {x = 0, blink = 0} = {}) {
    const out = []
    f.eyes.forEach((e, n) => {
        const z = f.lifted[n] ? 4.5 : 4
        const quad = (x0, y0, x1, y1, ink, k) => {
            if (x1 - x0 < .01 || y1 - y0 < .01) return
            const u = ink % 8 + .5, v = (ink >> 3) + .5, p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
            for (const i of [0, 1, 2, 0, 2, 3]) out.push(p[i][0] - 4, 8 - p[i][1], z + .015 + k * .012, 0, 0, 1, u, v)
        }
        const go = max(0, x * e.way) * .8 // it can only slide towards the white
        if (go > .01) for (const c of e.list) { quad(e.at, c.y, e.at + 1, c.y + 1, c.ink + 1, 0); quad(e.at + go * e.way, c.y, e.at + 1 + go * e.way, c.y + 1, c.ink, 1) }
        if (blink > .02) { const y = f.top + (f.end - f.top) * min(1, blink); quad(e.x, f.top, e.x + 2, y, 0, 2); quad(e.x, max(f.top, y - .2), e.x + 2, y, 1, 3) }
    })
    return new Float32Array(out)
}

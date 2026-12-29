// Draws a player's skin as a small big-headed figure that can hold a pose. Plain WebGL, no library.
import {S, mediaURL, emit} from './core.js'
import {findFace, faceMesh} from './eyes.js'

const images = new Map(), icons = new Map(), D = Math.PI / 180
export const skinOf = name => S.config.skins?.[name] || S.looks?.[name] || ''
export const loadSkin = file => images.get(file) || images.set(file, new Promise((ok, no) => {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = no; im.src = /^(data:|\.\/)/.test(file) ? file : mediaURL(file)
})).get(file)

const paint = (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#40dcda'); g.addColorStop(1, '#5580ec'); c.fillStyle = g; c.fillRect(0, 0, w, h) }
// Head-on portrait for small sizes: every skin pixel lands on whole canvas pixels.
export function portrait(name) {
    const file = skinOf(name); if (!file) return ''
    if (!icons.has(file)) {
        icons.set(file, '')
        loadSkin(file).then(im => {
            const n = 96, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = n
            paint(c, n, n); c.imageSmoothingEnabled = false
            c.shadowColor = 'rgb(10 30 80 / .35)'; c.shadowBlur = 7; c.shadowOffsetY = 2
            c.drawImage(im, 8, 8, 8, 8, 16, 18, 64, 64); c.drawImage(im, 40, 8, 8, 8, 12, 14, 72, 72)
            icons.set(file, cv.toDataURL()); emit('state')
        }).catch(() => {})
    }
    return icons.get(file)
}

// ---- Matrices, column-major
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o }
const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])
const size = (s, y = s, z = s) => new Float32Array([s, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1])
const turn = ([x = 0, y = 0, z = 0] = []) => {
    const [a, b, c] = [x, y, z].map(v => v * D), X = [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1], Y = [Math.cos(b), 0, -Math.sin(b), 0, 0, 1, 0, 0, Math.sin(b), 0, Math.cos(b), 0, 0, 0, 0, 1], Z = [Math.cos(c), Math.sin(c), 0, 0, -Math.sin(c), Math.cos(c), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
    return mul(mul(Z, Y), X)
}
const all = (...m) => m.reduce(mul)

// Angles in degrees. Right is the figure's own right hand. Limbs: [x, y, z] at the shoulder or hip, then the same at the elbow or knee.
export const poses = {
    cute: {big: 2.9, turn: [5, -20, 0], drop: 9, mid: 18, head: [4, 10, 11], armR: [[-48, 0, 14], [-36, 0, 34]], armL: [[-48, 0, -14], [-36, 0, -34]], legR: [[-76, 0, -26], [0, 0, 0]], legL: [[-76, 0, 26], [0, 0, 0]]},
    wave: {turn: [6, -20, 0], head: [-3, 6, 9], armR: [[-14, 0, -20], [-26, 0, 0]], armL: [[0, 0, 96], [0, 0, 52]], legR: [[2, 0, -3], [0, 0, 0]], legL: [[-16, 0, 7], [34, 0, 0]], mid: 23},
    jump: {turn: [2, 16, 4], lift: 4, head: [-5, -6, -5], armR: [[0, 0, -92], [0, 0, -50]], armL: [[0, 0, 92], [0, 0, 50]], legR: [[-34, 0, -8], [66, 0, 0]], legL: [[14, 0, 10], [48, 0, 0]], mid: 28},
    sit: {turn: [9, 38, 0], drop: 9, head: [-3, -16, -7], armR: [[26, 0, -16], [-8, 0, 0]], armL: [[26, 0, 16], [-8, 0, 0]], legR: [[-84, 0, -9], [12, 0, 0]], legL: [[-84, 0, 9], [26, 0, 0]], mid: 16},
    proud: {turn: [5, 22, 0], head: [-6, -10, -4], armR: [[8, 0, -52], [0, 0, 92]], armL: [[8, 0, 52], [0, 0, -92]], legR: [[0, 0, -9], [0, 0, 0]], legL: [[0, 0, 9], [0, 0, 0]]},
    run: {turn: [6, 44, -4], lift: 1, head: [-2, -24, 0], armR: [[-50, 0, -14], [-50, 0, 0]], armL: [[52, 0, 8], [-70, 0, 0]], legR: [[46, 0, 0], [58, 0, 0]], legL: [[-58, 0, 0], [46, 0, 0]]}
}
const HEAD = 2.55, rest = [[0, 0, 0], [0, 0, 0]]
const mixN = (a, b, t) => (a || 0) + ((b || 0) - (a || 0)) * t, mix3 = (a = [0, 0, 0], b = [0, 0, 0], t) => [0, 1, 2].map(i => mixN(a[i], b[i], t))
export const blend = (a, b, t) => ({big: mixN(a.big || HEAD, b.big || HEAD, t), turn: mix3(a.turn, b.turn, t), head: mix3(a.head, b.head, t), mid: mixN(a.mid ?? 23, b.mid ?? 23, t), lift: mixN(a.lift, b.lift, t), drop: mixN(a.drop, b.drop, t), ...Object.fromEntries(['armR', 'armL', 'legR', 'legL'].map(k => [k, [0, 1].map(i => mix3((a[k] || rest)[i], (b[k] || rest)[i], t))]))})

// A box as two triangles per face. u, v is the top-left of its skin region; y0..y1 picks rows so limbs can bend.
// A side with nothing painted on it is left out, so its neighbours' colours cannot leak in at the edges.
function box(out, [x, y, z], [w, h, d], [u, v], fat, rows = [0, h], H = h, ink = null) {
    const [r0, r1] = rows, X0 = x - w / 2 - fat, X1 = x + w / 2 + fat, Z0 = z - d / 2 - fat, Z1 = z + d / 2 + fat
    const Y1 = y + h / 2 - r0 + (r0 === 0 ? fat : 0), Y0 = y + h / 2 - r1 + (r1 === H ? -fat : 0), t = v + d
    const face = (n, p, [a, b, c, e]) => { if (ink && !ink(a, b, c, e)) return; const e1 = .02, uv = [[a + e1, b + e1], [c - e1, b + e1], [c - e1, e - e1], [a + e1, e - e1]]; for (const i of [0, 1, 2, 0, 2, 3]) out.push(...p[i], ...n, ...uv[i]) }
    face([0, 0, 1], [[X0, Y1, Z1], [X1, Y1, Z1], [X1, Y0, Z1], [X0, Y0, Z1]], [u + d, t + r0, u + d + w, t + r1])
    face([0, 0, -1], [[X1, Y1, Z0], [X0, Y1, Z0], [X0, Y0, Z0], [X1, Y0, Z0]], [u + 2 * d + w, t + r0, u + 2 * d + 2 * w, t + r1])
    face([-1, 0, 0], [[X0, Y1, Z0], [X0, Y1, Z1], [X0, Y0, Z1], [X0, Y0, Z0]], [u, t + r0, u + d, t + r1])
    face([1, 0, 0], [[X1, Y1, Z1], [X1, Y1, Z0], [X1, Y0, Z0], [X1, Y0, Z1]], [u + d + w, t + r0, u + 2 * d + w, t + r1])
    const cap = r0 === 0 ? [u + d, v, u + d + w, v + d] : [u + d, t + r0, u + d + w, t + r0 + 1], sole = r1 === H ? [u + d + w, v, u + d + 2 * w, v + d] : [u + d, t + r1 - 1, u + d + w, t + r1]
    face([0, 1, 0], [[X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]], cap)
    face([0, -1, 0], [[X0, Y0, Z1], [X1, Y0, Z1], [X1, Y0, Z0], [X0, Y0, Z0]], sole)
}

export class Figure {
    constructor(canvas, image, lively = true, keep = true) {
        this.lively = lively; this.cv = canvas; this.pose = poses.wave
        const g = this.g = canvas.getContext('webgl', {alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: keep})
        const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o }, p = this.p = g.createProgram()
        g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec3 a,n;attribute vec2 t;uniform mat4 m,v;varying vec2 u;varying vec3 k;void main(){u=t/64.;k=mat3(m[0].xyz,m[1].xyz,m[2].xyz)*n;gl_Position=v*m*vec4(a,1.);}'))
        // Bright and nearly flat, like the pixels themselves, with just enough shade to read the shape.
        g.attachShader(p, sh(g.FRAGMENT_SHADER, 'precision mediump float;varying vec2 u;varying vec3 k;uniform sampler2D s;void main(){vec4 c=texture2D(s,u);if(c.a<.5)discard;vec3 n=normalize(k);float l=.70+.30*max(dot(n,normalize(vec3(-.42,.30,1.))),0.)+.12*max(n.y,0.)-.12*max(-n.y,0.);gl_FragColor=vec4(min(c.rgb*l*1.04,1.),1.);}'))
        g.linkProgram(p); g.useProgram(p)
        g.enable(g.DEPTH_TEST); this.m = g.getUniformLocation(p, 'm'); this.v = g.getUniformLocation(p, 'v')
        this.load(image)
    }
    // Another skin on the same canvas: new boxes, because arms differ in width, and a new texture.
    load(image) {
        const g = this.g, p = this.p
        if (this.buffer) g.deleteBuffer(this.buffer); if (this.skin) g.deleteTexture(this.skin)
        const slim = this.slim = image.height === 64 && Figure.clear(image, 54, 22), old = image.height !== 64, w = slim ? 3 : 4
        const flat = document.createElement('canvas'); flat.width = flat.height = 64; const c2 = flat.getContext('2d', {willReadFrequently: true}); c2.drawImage(image, 0, 0)
        const px = c2.getImageData(0, 0, 64, 64).data, ink = (a, b, c, e) => { for (let y = b; y < e; y++) for (let x = a; x < c; x++) if (px[(y * 64 + x) * 4 + 3] > 127) return true; return false }
        this.parts = {}; const buf = []
        const part = (name, fn) => { const from = buf.length / 8; fn(); this.parts[name] = [from, buf.length / 8 - from] }
        part('head', () => { box(buf, [0, 4, 0], [8, 8, 8], [0, 0], 0); box(buf, [0, 4, 0], [8, 8, 8], [32, 0], .5, undefined, undefined, ink) })
        part('body', () => { box(buf, [0, 18, 0], [8, 12, 4], [16, 16], 0); if (!old) box(buf, [0, 18, 0], [8, 12, 4], [16, 32], .26, undefined, undefined, ink) })
        for (const [name, W, uv, over] of [['armR', w, [40, 16], [40, 32]], ['armL', w, old ? [40, 16] : [32, 48], [48, 48]], ['legR', 4, [0, 16], [0, 32]], ['legL', 4, old ? [0, 16] : [16, 48], [0, 48]]])
            for (const [half, rows, y] of [['0', [0, 6], -6], ['1', [6, 12], 0], ['j', [5, 7], 0]]) part(name + half, () => { const k = half === 'j' ? -.02 : 0; box(buf, [0, y, 0], [W, 12, 4], uv, k, rows); if (!old && half !== 'j') box(buf, [0, y, 0], [W, 12, 4], over, .26, rows, 12, ink) })
        g.bindBuffer(g.ARRAY_BUFFER, this.buffer = g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(buf), g.STATIC_DRAW)
        // Old 64x32 skins are padded to a square so one set of coordinates fits both.
        const face = this.face = this.lively === false ? null : findFace(image), sq = face?.canvas || document.createElement('canvas')
        if (!face) { sq.width = sq.height = 64; sq.getContext('2d').drawImage(image, 0, 0) }
        g.bindTexture(g.TEXTURE_2D, this.skin = g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, sq)
        for (const [k, v] of [[g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v)
    }
    use(buffer) {
        const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, buffer); this.spots ||= ['a', 'n', 't'].map(n => g.getAttribLocation(this.p, n))
        ;[[3, 0], [3, 12], [2, 24]].forEach(([c, o], i) => { g.enableVertexAttribArray(this.spots[i]); g.vertexAttribPointer(this.spots[i], c, g.FLOAT, false, 32, o) })
    }
    static clear(image, x, y) { const c = document.createElement('canvas'); c.width = c.height = 1; const k = c.getContext('2d'); k.drawImage(image, -x, -y); return k.getImageData(0, 0, 1, 1).data[3] === 0 }
    draw(pose = this.pose) {
        this.pose = pose
        const g = this.g, {width: W, height: H} = this.cv, k = this.zoom || 1 / 28.5, far = 150, asp = W / H
        g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
        // Long-lens perspective centred on the figure's middle.
        const f = k * far, view = mul(new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, -1.6, -1, 0, 0, -160, 0]), move(0, -(pose.mid ?? 23), -far))
        g.uniformMatrix4fv(this.v, false, view)
        // short: a shorter body and legs under the big head, as toy figures have. 1 leaves the skin's own length.
        const c = this.short || 1, base = all(move(0, 12 * c + (pose.lift || 0) - (pose.drop || 0) * c, 0), turn([this.pitch || 0, this.yaw || 0, 0]), turn(pose.turn), move(0, -12, 0)), put = (name, m) => { const [a, n] = this.parts[name]; g.uniformMatrix4fv(this.m, false, m); g.drawArrays(g.TRIANGLES, a, n) }
        this.use(this.buffer); put('body', all(base, move(0, 12, 0), size(1, c, 1), move(0, -12, 0)))
        const h = pose.head || [0, 0, 0], look = this.look || [0, 0]
        const head = all(base, move(0, 12 + 12 * c - .4, 0), turn([h[0] + look[0], h[1] + look[1], h[2]]), size(pose.big || HEAD)); put('head', head)
        const w = this.slim ? 5.5 : 6
        for (const [n, x, y] of [['armR', -w, 22], ['armL', w, 22], ['legR', -2, 12], ['legL', 2, 12]]) {
            const [a, b] = pose[n] || rest, arm = n[0] === 'a', len = size(1, c, 1), hip = all(base, move(x, arm ? 12 + (y - 12) * c : y, 0), turn(a), move(0, arm ? 2 * c : 0, 0)), knee = all(hip, move(0, -6 * c, 0))
            put(n + '0', all(hip, len)); put(n + 'j', all(knee, turn(b.map(v => v / 2)), len)); put(n + '1', all(knee, turn(b), len))
        }
        const mesh = this.face && faceMesh(this.face, this.gaze)
        if (mesh?.length) {
            this.use(this.live ||= g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, mesh, g.DYNAMIC_DRAW)
            g.uniformMatrix4fv(this.m, false, head); g.drawArrays(g.TRIANGLES, 0, mesh.length / 8)
        }
    }
}

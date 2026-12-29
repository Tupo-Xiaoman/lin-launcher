// A living figure: breathes, blinks, looks at the pointer, turns when dragged and performs when clicked.
import {Figure, loadSkin, blend} from './skin.js'
import {still} from './ui.js'

const {sin, cos, abs, max, min, PI, random, exp, hypot} = Math
// Every act is a pose for each moment, made for a big head: raised arms go out to the side, not through it.
// Angles as in skin.js; 'for' is its length in seconds, without it the act goes on.
export const acts = {
    idle: {pose: t => ({head: [sin(t * 1.1) * 1.2, sin(t * .45) * 3, sin(t * .7) * 1.5], armR: [[sin(t * 1.3) * 3, 0, -10 - sin(t * 1.3) * 2], [-8, 0, 0]], armL: [[-sin(t * 1.3) * 3, 0, 10 + sin(t * 1.3) * 2], [-8, 0, 0]], legR: [[0, 0, -2], [0, 0, 0]], legL: [[0, 0, 2], [0, 0, 0]]})},
    walk: {name: '走路', pose: t => { const s = sin(t * 5.6), c = cos(t * 5.6); return {lift: abs(c) * .7, turn: [2, s * 4, c * 1.5], head: [0, -s * 3, -c * 3], armR: [[s * 36, 0, -9], [-12, 0, 0]], armL: [[-s * 36, 0, 9], [-12, 0, 0]], legR: [[-s * 36, 0, 0], [max(0, c) * 38, 0, 0]], legL: [[s * 36, 0, 0], [max(0, -c) * 38, 0, 0]]} }},
    run: {name: '奔跑', pose: t => { const s = sin(t * 10), c = cos(t * 10); return {lift: abs(c) * 2, turn: [12, s * 6, 0], head: [-9, -s * 4, c * 2], armR: [[s * 54, 0, -12], [-44, 0, 0]], armL: [[-s * 54, 0, 12], [-44, 0, 0]], legR: [[-s * 56 - 6, 0, 0], [max(6, c * 82), 0, 0]], legL: [[s * 56 - 6, 0, 0], [max(6, -c * 82), 0, 0]]} }},
    wave: {name: '挥手', for: 2.6, pose: t => ({turn: [0, 4, sin(t * 4) * 2], head: [-2, 0, 8 + sin(t * 4) * 3], armR: [[0, 0, -12], [-10, 0, 0]], armL: [[0, 0, 88], [0, 0, 34 + sin(t * 11) * 26]], legL: [[-6, 0, 5], [10, 0, 0]]})},
    cheer: {name: '欢呼', for: 2.4, pose: t => { const j = abs(sin(t * 5.2)); return {lift: j * 4.5, head: [-6, 0, sin(t * 5.2) * 5], armR: [[0, 0, -78 - j * 18], [0, 0, -42]], armL: [[0, 0, 78 + j * 18], [0, 0, 42]], legR: [[-(1 - j) * 24, 0, -4], [(1 - j) * 46, 0, 0]], legL: [[-(1 - j) * 24, 0, 4], [(1 - j) * 46, 0, 0]]} }},
    spin: {name: '转圈', for: 1.5, pose: t => { const k = min(1, t / 1.2), e = k * k * (3 - 2 * k), j = sin(k * PI); return {lift: j * 5, turn: [0, 360 * e, 0], head: [-3, 0, 0], armR: [[0, 0, -26 - j * 58], [0, 0, 0]], armL: [[0, 0, 26 + j * 58], [0, 0, 0]], legR: [[-j * 22, 0, 0], [j * 60, 0, 0]], legL: [[j * 10, 0, 0], [j * 30, 0, 0]]} }},
    mine: {name: '挖矿', pose: t => { const k = (t * 2.6) % 1, a = k < .35 ? k / .35 : 1 - (k - .35) / .65; return {turn: [2, -10 + a * 9, 0], head: [6, 6, -3 + a * 3], armR: [[-98 + a * 62, 0, -16 + a * 14], [-12, 0, 0]], armL: [[-12, 0, 10], [-18, 0, 0]], legR: [[8, 0, -3], [4, 0, 0]], legL: [[-12, 0, 3], [8, 0, 0]]} }},
    dance: {name: '跳舞', pose: t => { const b = t * 5.6, s = sin(b), h = sin(b / 2); return {lift: abs(s) * 1.8, turn: [0, h * 24, s * 5], head: [abs(s) * 5, -h * 12, -s * 10], armR: [[-14, 0, -46 - s * 34], [-16, 0, -40]], armL: [[-14, 0, 46 - s * 34], [-16, 0, 40]], legR: [[-max(0, s) * 34, 0, -6], [max(0, s) * 52, 0, 0]], legL: [[-max(0, -s) * 34, 0, 6], [max(0, -s) * 52, 0, 0]]} }},
    sit: {name: '坐下', pose: t => ({drop: 9, turn: [2, 0, 0], head: [0, sin(t * .7) * 6, sin(t * .9) * 4], armR: [[20, 0, -20], [-6, 0, 0]], armL: [[20, 0, 20], [-6, 0, 0]], legR: [[-86, 0, -10], [26 + sin(t * 3) * 22, 0, 0]], legL: [[-86, 0, 10], [26 - sin(t * 3) * 22, 0, 0]]})},
    fly: {name: '飞行', pose: t => ({lift: 2 + sin(t * 2) * 1.5, turn: [38, 0, sin(t * 1.6) * 9], head: [-30, 0, 0], armR: [[0, 0, -92 + sin(t * 1.6) * 8], [0, 0, -4]], armL: [[0, 0, 92 + sin(t * 1.6) * 8], [0, 0, 4]], legR: [[10 + sin(t * 4) * 9, 0, -3], [8, 0, 0]], legL: [[10 - sin(t * 4) * 9, 0, 3], [12, 0, 0]]})}
}
const live = new Set()
let frame = 0, seen = performance.now()
// One clock for all figures. It stands still while Lin is hidden or another window has the focus.
// Sixty steps a second while something happens, thirty while they only breathe, whatever the screen could do.
function run(now) {
    let busy = false
    for (const a of live) if (a.cv.isConnected) busy = a.tick(now) || busy
    frame = awake() ? setTimeout(() => { frame = requestAnimationFrame(run) }, busy ? 11 : 27) : 0
}
const awake = () => !document.hidden && document.hasFocus() && !still() && [...live].some(a => a.cv.isConnected)
export const wake = () => { if (!frame && awake()) frame = requestAnimationFrame(run) }
addEventListener('focus', wake); document.addEventListener('visibilitychange', wake)
addEventListener('pointermove', e => { const now = performance.now(); seen = now; for (const a of live) if (a.cv.isConnected) a.watch(e.clientX, e.clientY) }, {passive: true})

export class Actor {
    /** big: head size, zoom: smaller shows more, yaw: resting direction, base: a fixed pose instead of breathing. */
    constructor({big = 2, short = .72, zoom = 1 / 23, yaw = -26, mid = 16.5, base = null, drag = true, onclick} = {}) {
        const cv = this.cv = document.createElement('canvas'); cv.className = 'actor'
        Object.assign(this, {big, short, zoom, home: yaw, mid, base, yaw, pitch: 5, speed: 0, act: 'idle', from: 0, look: [0, 0], aim: [0, 0], was: [0, 0], last: 0, held: false, touched: 0, gaze: {x: 0, blink: 0}, blinkAt: 0, glance: 0, glanceAt: 0})
        cv.addEventListener('pointerdown', e => { if (e.button) return; cv.setPointerCapture(e.pointerId); this.held = {x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false}; this.speed = 0; wake() })
        cv.addEventListener('pointermove', e => {
            const h = this.held; if (!h) return
            if (!h.moved && hypot(e.clientX - h.sx, e.clientY - h.sy) < 5) return
            h.moved = true; if (!drag) return
            const dx = e.clientX - h.x; this.yaw += dx * .55; this.speed = dx * .55;
            this.pitch = max(-18, min(28, this.pitch + (e.clientY - h.y) * .22)); h.x = e.clientX; h.y = e.clientY; this.touched = performance.now(); if (still()) this.paint()
        })
        const up = e => { const h = this.held; this.held = false; if (h && !h.moved && e.type === 'pointerup') onclick?.(this) }
        cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
        live.add(this)
    }
    /** Shows a skin: a file in the media folder, a data address or a canvas. */
    async wear(skin, lively = true) {
        const turn = this.turn = (this.turn || 0) + 1, im = typeof skin === 'string' ? await loadSkin(skin) : skin
        if (turn !== this.turn) return
        if (!this.figure) { this.figure = new Figure(this.cv, im, lively, false); Object.assign(this.figure, {zoom: this.zoom, short: this.short}) } else { this.figure.lively = lively; this.figure.load(im) }
        this.cv.classList.add('ready'); this.fit(); this.paint(); wake()
    }
    fit() {
        const w = this.cv.clientWidth, h = this.cv.clientHeight, k = min(2, max(1.5, devicePixelRatio)); if (!w) return
        if (this.cv.width !== Math.round(w * k) || this.cv.height !== Math.round(h * k)) { this.cv.width = Math.round(w * k); this.cv.height = Math.round(h * k) }
    }
    do(name) { this.act = acts[name] ? name : 'idle'; this.from = performance.now(); if (still()) this.paint(); wake() }
    watch(x, y) {
        const r = this.cv.getBoundingClientRect(), dx = (x - r.left - r.width / 2) / innerWidth, dy = (y - r.top - r.height * .34) / innerHeight
        this.aim = [max(-18, min(20, dy * 46)), max(-42, min(42, dx * 96))]
    }
    target(now) {
        const a = acts[this.act], t = (now - this.from) / 1000
        if (a.for && t > a.for) { this.act = 'idle'; this.from = now }
        const idle = this.act === 'idle', b = this.base, p = idle && b ? {...b, lift: (b.lift || 0) + sin(now / 900) * .25, head: [b.head[0], b.head[1], b.head[2] + sin(now / 1300) * 1.6]} : acts[this.act].pose((now - this.from) / 1000)
        return {turn: [0, 0, 0], head: [0, 0, 0], ...p, big: p.big || this.big, mid: p.mid ?? this.mid}
    }
    // Eyes move first, the head follows; now and then they wander or blink.
    see(now, dt, want) {
        const g = this.gaze
        if (now > this.blinkAt) { if (this.blinkAt) this.blinkFrom = now; this.blinkAt = now + 2600 + random() * 4200 }
        const b = (now - (this.blinkFrom || -1e4)) / 190; g.blink = b < 1 ? sin(b * PI) ** .6 : 0
        const quiet = now - seen > 3500
        if (quiet && now > this.glanceAt) { this.glanceAt = now + 1600 + random() * 3400; this.glance = random() < .5 ? 0 : random() * 1.6 - .8 }
        g.x += ((quiet ? this.glance : max(-1, min(1, (want[1] - this.look[1]) / 18 + want[1] / 60))) - g.x) * (1 - exp(-dt * 13))
    }
    paint(now = performance.now()) { const f = this.figure; if (!f) return; const p = this.target(now); this.pose = p; Object.assign(f, {yaw: this.yaw, pitch: this.pitch, look: [0, 0], gaze: this.gaze}); f.draw(p) }
    tick(now) {
        const f = this.figure; if (!f) return
        const busy = this.held || this.act !== 'idle' || abs(this.speed) > .1 || now - this.touched < 6000; const moving = busy || hypot(this.aim[0] - this.was[0], this.aim[1] - this.was[1]) > .5; this.was = [...this.aim]
        if (this.base && !moving && (this.skip = !this.skip)) return false
        this.fit()
        const dt = min(.08, (now - this.last) / 1000 || .016); this.last = now
        const goal = this.target(now), k = 1 - exp(-dt * 14)
        // A full turn has to end where it began, so its angle is taken as it is.
        const was = this.pose || goal, next = blend(was, goal, k); if (this.act === 'spin' || was.turn[1] > 180) next.turn = [...goal.turn]
        this.pose = next
        if (!this.held) {
            this.yaw += this.speed; this.speed *= .94
            // Left alone, it turns back to face the player.
            if (now - this.touched > 5000 && abs(this.speed) < .1) { const d = ((this.home - this.yaw) % 360 + 540) % 360 - 180; this.yaw += d * (1 - exp(-dt * 2.5)); this.pitch += (5 - this.pitch) * (1 - exp(-dt * 2.5)) }
        }
        // The head follows the pointer only as far as a neck allows, and not at all from behind.
        const body = ((this.yaw + next.turn[1]) % 360 + 540) % 360 - 180, back = max(0, 1 - max(0, abs(body) - 60) / 40), free = this.act === 'idle' ? 1 : this.act === 'walk' || this.act === 'sit' ? .6 : 0
        const full = [this.aim[0] * back, max(-55, min(55, this.aim[1] - body)) * back], want = now - seen > 3500 ? [0, max(-30, min(30, -body)) * back * free * .5] : full.map(v => v * free), kk = 1 - exp(-dt * 6)
        this.see(now, dt, full)
        this.look = [this.look[0] + (want[0] - this.look[0]) * kk, this.look[1] + (want[1] - this.look[1]) * kk]
        Object.assign(f, {yaw: this.yaw, pitch: this.pitch, look: this.look, gaze: this.gaze}); f.draw(next); return moving
    }
}
// Stands in until a real skin is known: plain clothes in the same colours as the small drawn face.
export function plainSkin({skin, hair, eye}) {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const g = c.getContext('2d'), r = (f, ...a) => { g.fillStyle = f; g.fillRect(...a) }
    r(skin, 0, 0, 32, 16); r(hair, 8, 0, 8, 8); r(hair, 0, 8, 32, 3); r(hair, 24, 8, 8, 6); r('#fff', 9, 12, 1, 1); r('#fff', 14, 12, 1, 1); r(eye, 10, 12, 1, 1); r(eye, 13, 12, 1, 1); r('rgb(0 0 0/.22)', 11, 14, 2, 1)
    r('#3e9c8f', 16, 16, 24, 16); for (const [x, y] of [[40, 16], [32, 48]]) { r(skin, x, y, 16, 16); r('#3e9c8f', x, y, 16, 8) }
    for (const [x, y] of [[0, 16], [16, 48]]) { r('#3b4470', x, y, 16, 16); r('#50545c', x, y + 13, 16, 3) }
    return c
}

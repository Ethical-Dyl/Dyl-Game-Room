'use strict';
// Doot Games · MIT · see public/doot-LICENSE.txt.
const {dist: dist2d, headingOf, makeRng} = require('./vec');
const SUB_PER_SEG = 64;
/** Centripetal Catmull-Rom interpolation of one segment p1..p2 (p0,p3 = neighbors). */
function catmull(p0, p1, p2, p3, out, steps) {
    const alpha = 0.5;
    const tj = (ti, a, b) => {
        const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        // Guard coincident points so the parameterization never divides by zero.
        return ti + Math.max(d, 1e-4) ** alpha;
    };
    const t0 = 0;
    const t1 = tj(t0, p0, p1);
    const t2 = tj(t1, p1, p2);
    const t3 = tj(t2, p2, p3);
    for (let i = 0; i < steps; i++) {
        const t = t1 + ((t2 - t1) * i) / steps;
        const a1 = mix(p0, p1, (t1 - t) / (t1 - t0), (t - t0) / (t1 - t0));
        const a2 = mix(p1, p2, (t2 - t) / (t2 - t1), (t - t1) / (t2 - t1));
        const a3 = mix(p2, p3, (t3 - t) / (t3 - t2), (t - t2) / (t3 - t2));
        // Barry-Goldman pyramid: the B blends span TWO knot intervals. Using the wrong
        // denominators here broke C1 continuity and kinked the road at every control
        // point (the source of the wiggly/pinched track jank).
        const b1 = mix(a1, a2, (t2 - t) / (t2 - t0), (t - t0) / (t2 - t0));
        const b2 = mix(a2, a3, (t3 - t) / (t3 - t1), (t - t1) / (t3 - t1));
        out.push(mix(b1, b2, (t2 - t) / (t2 - t1), (t - t1) / (t2 - t1)));
    }
}
const mix = (a, b, wa, wb) => ({
    x: a.x * wa + b.x * wb,
    y: a.y * wa + b.y * wb,
    z: a.z * wa + b.z * wb,
});
/** Build a dense, evenly-subdivided polyline around the closed control loop. */
function densePolyline(control) {
    const pts = control.map(([x, y, z]) => ({ x, y, z }));
    const m = pts.length;
    const dense = [];
    for (let i = 0; i < m; i++) {
        catmull(pts[(i - 1 + m) % m], pts[i], pts[(i + 1) % m], pts[(i + 2) % m], dense, SUB_PER_SEG);
    }
    return dense;
}
/** Resample a closed dense polyline to N points spaced evenly by arc length. */
function resampleEven(dense, n) {
    const m = dense.length;
    const seg = new Array(m);
    let total = 0;
    for (let i = 0; i < m; i++) {
        const a = dense[i];
        const b = dense[(i + 1) % m];
        const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        seg[i] = d;
        total += d;
    }
    const step = total / n;
    const out = [];
    let acc = 0;
    let i = 0;
    let want = 0;
    // Walk the dense polyline, emitting a point every `step` of accumulated length.
    for (let k = 0; k < n; k++) {
        while (acc + seg[i] < want && out.length < n) {
            acc += seg[i];
            i = (i + 1) % m;
        }
        const a = dense[i];
        const b = dense[(i + 1) % m];
        const f = seg[i] > 1e-6 ? (want - acc) / seg[i] : 0;
        out.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f });
        want += step;
    }
    return out;
}
/** Nearest baked-sample distance to an XZ point (coarse scan; used for scatter placement). */
function distToTrack(samples, x, z, stride = 6) {
    let best = Infinity;
    for (let i = 0; i < samples.length; i += stride) {
        const dx = x - samples[i].x;
        const dz = z - samples[i].z;
        const d = dx * dx + dz * dz;
        if (d < best)
            best = d;
    }
    return Math.sqrt(best);
}
function buildBarrier(samples, mode) {
    const n = samples.length;
    const barrier = new Uint8Array(n);
    if (mode === 'none')
        return barrier;
    if (mode === 'rails')
        return barrier.fill(3);
    // 'corners': wall only the four sharpest bends, on the outside of the turn.
    const bends = [];
    const look = Math.max(8, Math.round(n / 64));
    for (let i = 0; i < n; i++) {
        const a = samples[i];
        const b = samples[(i + look) % n];
        const ha = headingOf(a.dx, a.dz);
        const hb = headingOf(b.dx, b.dz);
        let d = hb - ha;
        while (d > Math.PI)
            d -= Math.PI * 2;
        while (d < -Math.PI)
            d += Math.PI * 2;
        bends.push({ i, turn: Math.abs(d), side: d > 0 ? -1 : 1 });
    }
    bends.sort((p, q) => q.turn - p.turn);
    const used = [];
    const span = Math.round(n / 30);
    const sep = Math.round(n / 10);
    for (const b of bends) {
        if (used.length >= 4)
            break;
        if (used.some((u) => Math.min(Math.abs(u - b.i), n - Math.abs(u - b.i)) < sep))
            continue;
        used.push(b.i);
        for (let k = -span; k <= span; k++) {
            const ii = ((b.i + k) % n + n) % n;
            barrier[ii] |= b.side > 0 ? 1 : 2;
        }
    }
    return barrier;
}
function scatterObstacles(samples, specs, roadW, seed) {
    const rng = makeRng(`scatter:${seed}`);
    const out = [];
    for (const spec of specs) {
        let placed = 0;
        let guard = 0;
        const maxGuard = spec.count * 40;
        while (placed < spec.count && guard++ < maxGuard) {
            // Pick a band around a random sample so props hug the track, not the void.
            const si = (rng() * samples.length) | 0;
            const sm = samples[si];
            const side = rng() < 0.5 ? -1 : 1;
            const off = roadW / 2 + spec.gapMin + rng() * (spec.bandMax - spec.gapMin);
            const x = sm.x + sm.rx * side * off;
            const z = sm.z + sm.rz * side * off;
            // The collision circle scales WITH the visual (a big cactus hits big).
            const scale = spec.scaleMin + rng() * (spec.scaleMax - spec.scaleMin);
            const r = spec.collideR * scale;
            // Reject anything whose collision circle would reach the road ANYWHERE on the
            // loop (the band is measured from one segment; another street may pass close).
            if (distToTrack(samples, x, z) < roadW / 2 + r + 0.8)
                continue;
            if (out.some((o) => dist2d(o.x, o.z, x, z) < o.r + r + 1.5))
                continue;
            out.push({
                x,
                z,
                y: sm.y,
                r,
                kind: spec.kind,
                scale,
                rot: rng() * Math.PI * 2,
            });
            placed++;
        }
    }
    return out;
}
/** Bake a `TrackDef` into the runtime `BakedTrack`. Deterministic given `seed`. */
function bakeTrack(def, seed = 'pit') {
    const n = def.samples ?? 900;
    const dense = densePolyline(def.control);
    const pts = resampleEven(dense, n);
    const samples = new Array(n);
    let s = 0;
    for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        samples[i] = {
            x: a.x,
            y: a.y,
            z: a.z,
            dx,
            dz,
            // Right vector = forward rotated -90deg in XZ (matches the engine convention).
            rx: dz,
            rz: -dx,
            s,
        };
        s += dist2d(a.x, a.z, b.x, b.z);
    }
    const length = s;
    // Bounds + mean Y.
    let nx = Infinity;
    let xx = -Infinity;
    let nz = Infinity;
    let xz = -Infinity;
    let sy = 0;
    for (const p of samples) {
        if (p.x < nx)
            nx = p.x;
        if (p.x > xx)
            xx = p.x;
        if (p.z < nz)
            nz = p.z;
        if (p.z > xz)
            xz = p.z;
        sy += p.y;
    }
    const bounds = { nx, xx, nz, xz, sx: xx - nx, sz: xz - nz };
    const midY = sy / n;
    const finishIndex = 0;
    const cpCount = def.checkpoints ?? 12;
    const checkpoints = [];
    for (let c = 0; c < cpCount; c++) {
        const idx = Math.round((c / cpCount) * n) % n;
        const sm = samples[idx];
        checkpoints.push({
            index: idx,
            rx: sm.x,
            ry: sm.y,
            rz: sm.z,
            ryaw: headingOf(sm.dx, sm.dz),
        });
    }
    const barrier = buildBarrier(samples, def.barrier);
    const obstacles = def.scatter ? scatterObstacles(samples, def.scatter, def.roadW, seed) : [];
    const itemBoxes = [];
    const rows = def.itemBoxRows ?? [
        { t: 0.13, lanes: [-0.42, 0, 0.42] },
        { t: 0.37, lanes: [-0.42, 0, 0.42] },
        { t: 0.62, lanes: [-0.42, 0, 0.42] },
        { t: 0.85, lanes: [-0.42, 0, 0.42] },
    ];
    for (const row of rows) {
        const idx = Math.round(row.t * n) % n;
        const sm = samples[idx];
        for (const lane of row.lanes) {
            const off = (def.roadW / 2 - 1.6) * (lane / 0.42);
            itemBoxes.push({ x: sm.x + sm.rx * off, y: sm.y + 1.5, z: sm.z + sm.rz * off });
        }
    }
    return {
        samples,
        n,
        length,
        finishIndex,
        roadW: def.roadW,
        railOffset: 2.85,
        voidFall: def.voidFall,
        checkpoints,
        barrier,
        obstacles,
        itemBoxes,
        bounds,
        midY,
    };
}
/**
 * Nearest sample via a windowed search around a hint index (research: the kart
 * only moved a little since last frame, so search locally, not the whole loop).
 * Falls back to a coarse full scan when no good hint exists (respawn).
 */
function nearestSample(track, x, z, hint, window = 26) {
    const { samples, n } = track;
    let best = hint;
    let bd = Infinity;
    for (let o = -window; o <= window; o++) {
        const i = ((hint + o) % n + n) % n;
        const dx = x - samples[i].x;
        const dz = z - samples[i].z;
        const d = dx * dx + dz * dz;
        if (d < bd) {
            bd = d;
            best = i;
        }
    }
    return { idx: best, dist: Math.sqrt(bd) };
}
module.exports = {bakeTrack, nearestSample};

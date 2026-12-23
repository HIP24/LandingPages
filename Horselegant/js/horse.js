// One horse for everything. The app's foal, traced into outlines (horse_shape.js),
// with four jointed legs. Standing, walking, cantering, jumping, sleeping and
// being stroked are poses of this one figure. All lengths are in the pixels of
// the drawing (560 x 874); a hoof that is down stays where it is on the ground.
window.Horse = (function () {
    var W = 560, H = 874, GROUND = 836, rad = Math.PI / 180, TAU = Math.PI * 2;
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function mix(a, b, t) { return a + (b - a) * t; }
    function ss(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
    function bump(x, y, cx, cy, r) { return Math.exp(-((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (r * r)); }

    var COATS = {
        chestnut: { coat: [198, 114, 48], coatS: [152, 76, 26], mane: [110, 50, 15], maneD: [78, 32, 10] },
        bay: { coat: [146, 78, 42], coatS: [108, 52, 26], mane: [56, 40, 38], maneD: [38, 27, 27] },
        black: { coat: [76, 76, 92], coatS: [54, 54, 68], mane: [46, 46, 60], maneD: [31, 31, 42] },
        grey: { coat: [214, 216, 221], coatS: [174, 178, 189], mane: [140, 144, 155], maneD: [110, 114, 126] },
        palomino: { coat: [234, 181, 100], coatS: [203, 144, 70], mane: [250, 233, 198], maneD: [228, 203, 156] }
    };
    var FIXED = { ink: [38, 12, 4], ear: [160, 65, 50], blaze: [254, 242, 225], blazeS: [222, 198, 168], muz: [241, 172, 146], hoof: [115, 82, 46], hoofS: [80, 51, 25], lip: [104, 46, 26] };

    // ------------------------------------------------------------- the outlines
    // How strongly each part holds a spot of the drawing, 0 to 1.
    function weigh(x, y) {
        return {
            head: ss(560, 425, y) * (y > 425 ? ss(120, 215, x) : 1),
            depth: 0.42 + bump(x, y, 460, 395, 105) * 0.9 - ss(200, 60, y) * 0.75,
            jaw: bump(x, y, 440, 448, 46), chest: bump(x, y, 300, 590, 170),
            earL: ss(192, 120, y) * ss(228, 244, x) * ss(334, 318, x), earR: ss(150, 85, y) * ss(436, 462, x),
            mane: ss(262, 205, x) * ss(210, 420, y) * ss(520, 480, y), long: (1 - ss(140, 310, x)) * ss(400, 480, y)
        };
    }
    function tailWeigh(x, y) { return { tail: ss(178, 108, x), tip: ss(560, 700, y) }; }
    function unpack(list, weights) {
        return list.map(function (p) {
            var pts = [], x = 0, y = 0;
            for (var i = 0; i < p.length; i += 2) { x += p[i] / 10; y += p[i + 1] / 10; pts.push({ x: x, y: y, w: weights(x, y) }); }
            return pts;
        });
    }
    var S = window.HorseShape, TRUNK = S.trunk.map(function (l) { return [l[0], unpack(l[1], weigh)]; }), TAIL = S.tail.map(function (l) { return [l[0], unpack(l[1], tailWeigh)]; });
    function shape(flat, ox, oy, k) { var o = []; for (var i = 0; i < flat.length; i += 2) o.push([flat[i] * (k || 1) + (ox || 0), flat[i + 1] * (k || 1) + (oy || 0)]); return o; }
    function oval(cx, cy, rx, ry) { var o = []; for (var i = 0; i < 28; i++) o.push([cx + Math.cos(i / 28 * TAU) * rx, cy + Math.sin(i / 28 * TAU) * ry]); return o; }
    function curve(a, b, c) { var o = []; for (var i = 0; i <= 14; i++) { var t = i / 14, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); } return o; }
    var FACE = {
        near: unpack(S.eye, function () { return null; })[0].map(function (p) { return [p.x, p.y]; }), nearGlint: oval(342.7, 279.5, 6.6, 8.4),
        far: oval(494, 277.5, 15, 31.5), farLash: shape([503, 249, 510, 255, 520.5, 251.5, 519, 256.5, 511, 261.5, 504, 260]), farGlint: oval(496.5, 267.5, 4.9, 7.6),
        nearShut: curve([304, 283], [336, 318], [367, 284]), farShut: curve([481, 283], [488, 301], [503, 294]), lashes: [[[303, 290], [295, 294.5]], [[315, 298.5], [307, 306]]],
        nearBrow: shape([325, 811, 336, 789, 370, 758, 420, 747, 470, 755, 498, 783, 497, 797, 482, 801, 455, 788, 420, 783, 380, 792, 346, 808, 331, 817], 230, 30, 0.25),
        // from the logo: the line over the nose, and the fold under the far eye
        lip: [[402, 389], [403, 378], [408, 366], [416, 357], [428, 350], [443, 345.5], [461, 343.5], [482, 344.5], [499, 349]], fold: [[485.5, 309], [488, 320], [493, 332], [500.5, 343]],
        farBrow: shape([990, 768, 1005, 745, 1030, 733, 1062, 732, 1085, 742, 1085, 762, 1060, 759, 1035, 758, 1010, 765, 998, 775], 230, 30, 0.25)
    };

    // ------------------------------------------------------------- the legs
    // Order everywhere: near hind, far hind, near fore, far fore.
    var ROOT = [[167, 574], [246, 584], [304, 586], [422, 572]], HOME = [160, 246, 311, 424], SOLE = [815, 806, 836, 811];
    var BONE = [[98, 86], [86, 78], [102, 88], [92, 86]], LONG = [40, 40, 0, 0]; // LONG: how far the hind legs move back when he stretches into a canter
    var HOOF = [[-27, 11], [26, 8], [36, 53], [-29, 54]], RIM = 7.5;
    function lowest(a) { var c = Math.cos(a * rad), s = Math.sin(a * rad); return RIM + Math.max.apply(0, HOOF.map(function (p) { return p[0] * s + p[1] * c; })); }
    // Rolling over the toe: how far the fetlock moves on while the toe stays on its spot.
    function roll(a) { return HOOF[2][0] - (HOOF[2][0] * Math.cos(a * rad) - HOOF[2][1] * Math.sin(a * rad)); }

    // A smooth curve through moments [t, ...values]; v0 is the speed at both ends.
    function along(keys, t, col, v0) {
        var i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
        function slope(n) { return n === 0 || n === keys.length - 1 ? v0 : (keys[n + 1][col] - keys[n - 1][col]) / (keys[n + 1][0] - keys[n - 1][0]); }
        var a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * a[col] + (u3 - 2 * u2 + u) * h * slope(i) + (3 * u2 - 2 * u3) * b[col] + (u3 - u2) * h * slope(i + 1);
    }

    // The canter. Three beats: far hind, then near hind with far fore, then the near fore leads, then all four are in the air.
    var DOWN = 0.3, HALF = 74, STRIDE = HALF * 2 / DOWN / H, LAND = [0.2, 0, 0.42, 0.22], OFF = 24;
    var SWING = [ // moment, x from the hip, height, tip of the hoof
        [[0, -HALF + roll(OFF), 0, OFF], [0.16, -96, 38, 62], [0.4, -42, 70, 58], [0.68, 54, 46, 16], [0.88, 92, 14, -8], [1, HALF, 0, 0]],
        [[0, -HALF + roll(OFF), 0, OFF], [0.17, -90, 52, 80], [0.42, -8, 94, 94], [0.68, 76, 76, 38], [0.88, 102, 24, -6], [1, HALF, 0, 0]]
    ];
    var LEAP = [ // moment, x and y from the hip, tip of the hoof
        [[0, -76, 156, 32], [0.16, -108, 128, 60], [0.42, -96, 84, 86], [0.66, -76, 80, 82], [0.86, -18, 118, 38], [1, 34, 150, 0]],
        [[0, 46, 106, 58], [0.2, 66, 58, 100], [0.5, 72, 56, 104], [0.72, 92, 106, 38], [0.88, 88, 150, 4], [1, 60, 174, 0]]
    ];
    var PIVOT = [262, 560];
    function hip(n, p) {
        var x = ROOT[n][0] - LONG[n] * (p.side || 0) - PIVOT[0], y = ROOT[n][1] - PIVOT[1], c = Math.cos((p.pitch || 0) * rad), s = Math.sin((p.pitch || 0) * rad);
        return [PIVOT[0] + x * c - y * s + (p.shift || 0), PIVOT[1] + x * s + y * c - (p.rise || 0)];
    }
    // phase: strides so far. high: how far a jump has lifted him, in heights. leap: moment of the jump, 0 to 1. air: 0 on the ground, 1 in the jump.
    function canter(phase, high, leap, air) {
        phase = phase % 1; var wave = function (at) { return Math.cos((phase - at) * TAU); }, arc = Math.cos(leap * Math.PI);
        var p = {
            side: 1, rise: (16 + 18 * wave(0.9)) * (1 - air) + high * H, pitch: mix(-5.5 * wave(0.02), -19 * arc, air), bow: mix(4 * wave(0.62), 4 * arc, air), nod: mix(-0.3 * wave(0.1), 0.35 - leap * 0.55, air), turn: 0.12,
            tail: mix(10 * wave(0.15) + 16, 16 * arc + 12, air), tip: mix(15 * wave(0.36) + 8, 18 * Math.cos(leap * Math.PI - 0.7) + 6, air), mane: mix(5 * wave(0.3) + 5, 8 * Math.cos(leap * Math.PI - 0.5) + 2, air), earL: -7, earR: -4
        };
        p.feet = ROOT.map(function (r, n) {
            var fore = n > 1 ? 1 : 0, q = (phase - LAND[n] + 1) % 1, x, h, a, mid = r[0] - LONG[n] + (fore ? 8 : 6), v = -2 * HALF / DOWN * (1 - DOWN);
            if (q < DOWN) { q /= DOWN; h = 0; a = OFF * ss(0.62, 1, q); x = HALF - 2 * HALF * q + roll(a); }
            else { q = (q - DOWN) / (1 - DOWN); x = along(SWING[fore], q, 1, v); h = Math.max(0, along(SWING[fore], q, 2, 0)); a = along(SWING[fore], q, 3, 0); }
            var fx = mid + x, fy = SOLE[n] - lowest(a) - h;
            if (air > 0) {
                var o = hip(n, p), m = clamp(leap - (n % 2 ? 0.05 : 0), 0, 1), lx = along(LEAP[fore], m, 1, 0), ly = along(LEAP[fore], m, 2, 0) - (n % 2 ? 8 : 0), c = Math.cos(p.pitch * rad), s = Math.sin(p.pitch * rad);
                a = mix(a, along(LEAP[fore], m, 3, 0) + p.pitch, air); fx = mix(fx, o[0] + lx * c - ly * s, air); fy = Math.min(mix(fy, o[1] + lx * s + ly * c, air), SOLE[n] - lowest(a));
            }
            return { x: fx, y: fy, a: a };
        });
        return p;
    }

    // ------------------------------------------------------------- walking
    // A slow walk with short steps: 1.85 s for a stride, near hind, near fore, far hind, far fore, as in the Horselegant videos,
    // a hind hoof 43 % of the stride in the air, a fore hoof 35 %. The legs stay under him: none reaches far behind or far ahead. Each hoof has a spot on the ground and keeps it until its turn comes; then it
    // steps to where he will need it. When he stops, the last steps bring all four back under him.
    var TURN = [0, 0.5, 0.33, 0.83], AIR = [0.43, 0.43, 0.35, 0.35], CALM = 1.85, STROLL = 70, NEAR = 9, ROOM = [8, 0, 0, -10]; // TURN: when each hoof leaves the ground, ROOM: the outer two step a little further in
    function Mover() {
        this.at = 0; this.v = 0; this.clock = 0; this.phase = 0; this.fast = 0; this.sway = 0; this.hold = false; this.leap = { high: 0, u: 0, air: 0 };
        this.hooves = HOME.map(function (x) { return { on: x, x: x, h: 0, a: 0, t: -1 }; }); // on: its spot on the ground, x: where it is under him
    }
    // step: ground covered in this frame, left: how far he still means to go, both in heights. A walk, and a canter when it gets too fast for that.
    Mover.prototype.go = function (dt, step, left) {
        var run = step / dt > (this.fast > 0 ? 0.46 : 0.6) || this.leap.high > 0; this.fast = clamp(this.fast + (run ? dt : -dt) / 0.26, 0, 1);
        if (!this.hold) this.phase += step / STRIDE;
        this.v += (clamp(step / dt, -0.2, 0.62) * H - this.v) * (1 - Math.exp(-dt * 14)); step *= H; this.at += step;
        var me = this, v = this.v, end = this.at + left * H, moving = v > 4 || left > 0, T = Math.max(0.5, CALM * Math.pow(Math.min(1, STROLL / Math.max(v, 1)), 0.85));
        var away = this.hooves.some(function (f, n) { return f.t >= 0 || Math.abs(f.on - me.at - HOME[n]) > NEAR; });
        this.sway += ((moving ? clamp(v / STROLL, 0, 1) : 0) - this.sway) * (1 - Math.exp(-dt * 3.2));
        if (moving && !this.clock) this.clock = TURN[3] - 0.001; // from a stand a foreleg goes first
        var was = this.clock, quick = moving ? mix(0.72, 1, ss(1, 1.7, was)) : 0.7; if (moving || away) this.clock += dt / (T * quick); else this.clock = 0;
        this.touch = []; // hooves that meet the grass now: 60 ms ahead, as long as the sound needs to swell
        this.hooves.forEach(function (f, n) {
            var home = me.at + HOME[n], beat = me.clock - TURN[n], due = Math.floor(beat) > Math.floor(was - TURN[n]), back = home - f.on;
            if (f.t < 0 && due && (moving || Math.abs(back) > NEAR)) { f.t = 0; f.to = home; f.tip = f.a; f.near = false; }
            if (f.t >= 0) {
                var take = AIR[n] * T * quick, u = f.t = Math.min(1, f.t + dt / take), soon = !f.near && (1 - u) * take < 0.06 && (f.near = true) && me.touch.push(n), aim = Math.min(home + ROOM[n] * me.sway + v * (1 - u) * take + v * T * (1 - AIR[n]) / 2, end + HOME[n]);
                f.to = u < 0.08 ? aim : f.to + (aim - f.to) * (1 - Math.exp(-dt * 16));
                var far = Math.abs(f.to - f.on), big = clamp(far / 215, 0.3, 1), fold = Math.max(f.tip, (n > 1 ? 42 : 24) * big), w = u * u * u * (10 - 15 * u + 6 * u * u) * 0.45 + u * u * (3 - 2 * u) * 0.55; // leaves and lands at rest
                f.a = u < 0.26 ? mix(f.tip, fold, Math.sin(u / 0.26 * Math.PI / 2)) : u < 0.88 ? mix(fold, -6 * big, ss(0.24, 0.88, u)) : mix(-6 * big, 0, ss(0.88, 1, u));
                f.h = (n > 1 ? 17 : 12) * big * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.66)), 1.15) * (1 - 0.25 * u);
                f.x = mix(f.on, f.to, w) - me.at + roll(f.a); if (u >= 1) { f.t = -1; f.on = f.to; f.h = 0; f.a = 0; f.x = f.on - me.at; }
            } else { // on the ground: flat, and at the end the heel comes up while the toe stays
                var part = ((beat % 1) + 1) % 1, late = clamp(((part - AIR[n]) / (1 - AIR[n]) - 0.8) / 0.2, 0, 1); f.a = (n > 1 ? 26 : 18) * Math.pow(late, 1.7) * clamp(back / 60, 0, 1); f.x = f.on - me.at + roll(f.a); f.h = 0;
            }
        });
    };
    // A walker (left: how far to go, v: how fast he is, in heights) speeds up, keeps his pace and slows down in time. Gives the step for this frame.
    function pace(o, dt, top, soft) {
        o.v += clamp(Math.min(top, Math.sqrt(2 * soft * o.left)) - o.v, -1.5 * dt, soft * 1.2 * dt); var step = Math.min(o.left, o.v * dt); o.left -= step;
        if (o.left < 0.0006) { o.left = 0; o.v = 0; } return step;
    }
    Mover.prototype.moving = function () { return this.sway > 0.03 || this.fast > 0; };
    Mover.prototype.pose = function () {
        // croup, withers and head go down and up twice in a stride, each at its own moment (0 = the near hind hoof lands)
        var c = this.clock - AIR[0], w = this.sway * 0.5, dip = function (at) { return Math.cos(2 * TAU * (c - at)); }, croup = 6.6 * dip(0.055), withers = 3.4 * dip(0.34), p = {
            side: 0, rise: -w * (3 + croup * 0.37 + withers * 0.63), pitch: w * (withers - croup) / 155 / rad, bow: w * (3 + 2.2 * dip(0.075)), nod: w * (0.15 + 0.62 * dip(0.1)), turn: 0, shift: -w * 5 * Math.cos(TAU * (c - 0.57)),
            tail: w * (6 * Math.sin(TAU * (c + 0.05)) + 1.6 * dip(0.2)), tip: w * (11 * Math.sin(TAU * (c - 0.1)) + 2 * dip(0.32)), mane: w * 3.4 * dip(0.22), earL: w * 2 * dip(0.12), earR: w * 1.6 * dip(0.16),
            feet: this.hooves.map(function (f, n) { return { x: f.x, y: SOLE[n] - lowest(f.a) - f.h, a: f.a, firm: f.t < 0 ? 1 : 1 - ss(0, 0.2, f.t) + ss(0.84, 1, f.t), stiff: n < 2 ? 0.72 : 0.3 }; }) // firm: carries weight, stiff: how much less a hind leg bends at the hock
        };
        var m = ss(0, 1, this.fast); if (!m) return p; var q = canter(this.phase, this.leap.high, this.leap.u, this.leap.air); if (m === 1) return q;
        for (var k in q) if (k !== 'feet') p[k] = mix(p[k], q[k], m);
        p.feet = p.feet.map(function (f, n) { var g = q.feet[n]; return { x: mix(f.x, g.x, m), y: mix(f.y, g.y, m), a: mix(f.a, g.a, m), firm: f.firm * (1 - m), stiff: f.stiff * (1 - m) }; }); return p;
    };
    // A little jump on the spot, up in pixels of the drawing.
    function hop(p, up) { p.rise += up; p.feet.forEach(function (f, n) { f.y -= up * 0.92; f.a += up * (n > 1 ? 0.3 : 0.2); }); return p; }
    // The far foreleg lifted, as in the app's picture. much: 0 to 1, dig: a scrape forward and back.
    function lift(p, much, dig) { var f = p.feet[3]; f.x = mix(f.x, HOME[3] - 8 + dig * 34, much); f.y = mix(f.y, SOLE[3] - 97 - dig * 8, much); f.a = mix(f.a, 34 - dig * 22, much); f.stiff *= 1 - much; f.firm *= 1 - much; return p; }

    // ------------------------------------------------------------- drawing
    function stamp(ctx, coatName, p, x, y, height, light) {
        var k = height / H, C = COATS[coatName] || COATS.chestnut, L = light || [1, 1, 1], paint = {};
        function col(n) { return paint[n] || (paint[n] = 'rgb(' + (C[n] || FIXED[n]).map(function (v, i) { return Math.round(Math.min(255, v * L[i])); }).join(',') + ')'); }
        var side = (p.side || 0) * LONG[0], ha = ((p.tilt || 0) + (p.bow || 0)) * rad, hs = Math.sin(ha), hc = Math.cos(ha) - 1, turn = (p.turn || 0) * 17, nod = (p.nod || 0) * 13, chew = p.chew || 0, br = p.breath || 0;
        var ps = Math.sin((p.pitch || 0) * rad), pc = Math.cos((p.pitch || 0) * rad), rise = p.rise || 0, hand = p.hand;
        function arm(deg, ax, ay) { var a = (deg || 0) * rad; return a ? [Math.sin(a), Math.cos(a) - 1, ax, ay] : null; }
        var eL = arm(p.earL, 285, 192), eR = arm(p.earR, 470, 150), mn = arm(p.mane, 225, 200), tl = arm(p.tail, 168, 470), tp = arm(p.tip, 120, 590);
        function whole(q) { var gx = q[0] - PIVOT[0], gy = q[1] - PIVOT[1]; q[0] = PIVOT[0] + gx * pc - gy * ps + (p.shift || 0); q[1] = PIVOT[1] + gx * ps + gy * pc - rise; return q; }
        // One spot of trunk or head in this pose.
        function bend(X, Y, w) {
            var dx = -side * w.long, dy = 0;
            function turnBy(t, g) { if (!t || g < 0.002) return; var rx = X - t[2], ry = Y - t[3]; dx += g * (rx * t[1] - ry * t[0]); dy += g * (ry * t[1] + rx * t[0]); }
            turnBy(eL, w.earL); turnBy(eR, w.earR); turnBy(mn, w.mane);
            dx += (X - 300) * 0.03 * w.chest * br; dy += (Y - 640) * 0.05 * w.chest * br;
            if (hand) { var near = bump(X, Y, hand[0], hand[1], 72); dx += hand[2] * near; dy += hand[3] * near; }
            var qx = X + dx, qy = Y + dy, h = w.head;
            if (h > 0.002) { qy += w.jaw * chew * 9; qx += w.jaw * chew * 2.5 + h * turn * w.depth; qy += h * (nod * w.depth - br * 2.2); var ux = qx - 310, uy = qy - 520; qx += h * (ux * hc - uy * hs); qy += h * (uy * hc + ux * hs); }
            return whole([qx, qy]);
        }
        function tailBend(X, Y, w) {
            var x1 = X, y1 = Y, rx, ry; if (tp) { rx = X - tp[2]; ry = Y - tp[3]; x1 += w.tip * (rx * tp[1] - ry * tp[0]); y1 += w.tip * (ry * tp[1] + rx * tp[0]); }
            if (tl) { rx = x1 - tl[2]; ry = y1 - tl[3]; x1 += w.tail * (rx * tl[1] - ry * tl[0]); y1 += w.tail * (ry * tl[1] + rx * tl[0]); } return whole([x1 - side, y1]);
        }
        function fill(name, paths, how) { ctx.fillStyle = col(name); ctx.beginPath(); paths.forEach(function (pts) { for (var i = 0; i < pts.length; i++) { var q = how(pts[i].x, pts[i].y, pts[i].w); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.closePath(); }); ctx.fill('evenodd'); }
        function put(name, pts) { ctx.fillStyle = col(name); line(pts); ctx.closePath(); ctx.fill(); }
        function line(pts) { ctx.beginPath(); pts.forEach(function (q, i) { q = bend(q[0], q[1], weigh(q[0], q[1])); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); }
        function pen(pts, w, name) { ctx.strokeStyle = col(name || 'ink'); ctx.lineWidth = w; line(pts); ctx.stroke(); }

        // hip, knee or hock, fetlock: two bones. The knee points forward, the hock back.
        function leg(n) {
            var f = p.feet[n], r = hip(n, p), fore = n > 1, give = clamp(f.x - r[0], -90, 90) * (1 - (p.side || 0)); r[0] += give * (n === 0 && give < 0 ? 0.08 : 0.2); r[1] += Math.abs(give) * 0.05; var dx = f.x - r[0], dy = f.y - r[1], d = Math.hypot(dx, dy), l1 = BONE[n][0], l2 = BONE[n][1], part = d / (l1 + l2), long = Math.max(1, part * 1.006); if (f.stiff && part < 1) long = part / (1 - (1 - part) * (1 - f.stiff)); if (f.firm) long = mix(long, d * (fore ? 1.004 : 1.012) / (l1 + l2), f.firm); // under weight the leg is straight
            l1 *= long; l2 *= long; d = Math.max(d, Math.abs(l1 - l2) + 1);
            var e = Math.atan2(dy, dx) + (fore ? -1 : 1) * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), jx = r[0] + Math.cos(e) * l1, jy = r[1] + Math.sin(e) * l1;
            var near = n % 2 === 0, skin = near ? 'coat' : 'coatS', wide = fore ? (near ? [36, 28, 21.5, 25] : [34, 27, 21, 24]) : (near ? [34, 26, 20, 25] : [31, 24, 19.5, 24]), N = 28, pts = [], i;
            for (i = 0; i <= N; i++) {
                var t = i / N * 2, px, py;
                if (t < 0.72) { px = mix(r[0], jx, t); py = mix(r[1], jy, t); } else if (t > 1.28) { px = mix(jx, f.x, t - 1); py = mix(jy, f.y, t - 1); }
                else { var u = (t - 0.72) / 0.56, ax = mix(r[0], jx, 0.72), ay = mix(r[1], jy, 0.72), bx = mix(jx, f.x, 0.28), by = mix(jy, f.y, 0.28); px = mix(mix(ax, jx, u), mix(jx, bx, u), u); py = mix(mix(ay, jy, u), mix(jy, by, u), u); }
                pts.push([px, py, (t < 1 ? mix(wide[0], wide[1], ss(0.1, 0.95, t)) : t < 1.5 ? mix(wide[1], wide[2], ss(1.05, 1.5, t)) : mix(wide[2], wide[3], ss(1.5, 2, t))), t]);
            }
            function discs(name, grow, front) {
                ctx.fillStyle = col(name); ctx.beginPath();
                pts.forEach(function (q, i) { var g = q[2] + grow(q[3]); if (g <= 0) return; var a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], s = front / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), cx = q[0] + (b[1] - a[1]) * s, cy = q[1] - (b[0] - a[0]) * s; ctx.moveTo(cx + g, cy); ctx.arc(cx, cy, g, 0, 7); }); ctx.fill();
            }
            discs('ink', function (t) { return near ? RIM * ss(0.1, 0.5, t) - 1.5 * (1 - ss(0, 0.1, t)) : RIM; }, 0);
            // hoof, with the small tuft behind the fetlock
            ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a * rad); ctx.lineJoin = 'round';
            ctx.fillStyle = col('ink'); ctx.beginPath(); ctx.moveTo(-26, -16); ctx.quadraticCurveTo(-31, 4, -39, 17); ctx.lineTo(-22, 14); ctx.fill(); ctx.restore();
            discs(skin, function () { return 0; }, 0);
            if (n === 0) { ctx.save(); ctx.beginPath(); pts.forEach(function (q) { if (q[3] < 0.5) return; ctx.moveTo(q[0] + q[2], q[1]); ctx.arc(q[0], q[1], q[2], 0, 7); }); ctx.clip(); ctx.beginPath(); ctx.fillStyle = col('coatS'); var A = [], B = []; pts.forEach(function (q, i) { if (q[3] < 0.5) return; var a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], s = 1 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), nx = (b[1] - a[1]) * s, ny = -(b[0] - a[0]) * s, g = q[2] * mix(1, 0.36, ss(0.5, 0.95, q[3])); A.push([q[0] + nx * g, q[1] + ny * g]); B.unshift([q[0] + nx * 60, q[1] + ny * 60]); }); A.concat(B).forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.fill(); ctx.restore(); }
            ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a * rad); ctx.lineJoin = 'round'; ctx.strokeStyle = col('ink'); ctx.lineWidth = RIM * 2;
            ctx.beginPath(); ctx.moveTo(HOOF[0][0], HOOF[0][1]); ctx.quadraticCurveTo(2, -2, HOOF[1][0], HOOF[1][1]); ctx.lineTo(HOOF[2][0] - 1, HOOF[2][1] - 7); ctx.quadraticCurveTo(HOOF[2][0], HOOF[2][1], HOOF[2][0] - 8, HOOF[2][1]); ctx.lineTo(HOOF[3][0] + 8, HOOF[3][1]); ctx.quadraticCurveTo(HOOF[3][0], HOOF[3][1], HOOF[3][0], HOOF[3][1] - 8); ctx.closePath(); ctx.stroke();
            ctx.fillStyle = col(near ? 'hoof' : 'hoofS'); ctx.fill(); if (n === 0) { ctx.clip(); ctx.fillStyle = col('hoofS'); ctx.beginPath(); ctx.moveTo(12, -8); ctx.lineTo(18, 60); ctx.lineTo(60, 60); ctx.lineTo(60, -8); ctx.fill(); } ctx.restore();
        }
        function eye(pts, glint, shut, o, base) {
            if (o > 0.16) { var sq = function (q) { return [q[0], base + (q[1] - base) * o]; }; put('ink', pts.map(sq)); if (o > 0.35) put('blaze', glint.map(sq)); } else pen(shut, 7);
        }

        ctx.save(); ctx.translate(x - W / 2 * k, y - GROUND * k); ctx.scale(k, k); ctx.lineCap = 'round';
        leg(1); leg(3); TAIL.forEach(function (l) { fill(l[0], l[1], tailBend); });
        TRUNK.forEach(function (l) { fill(l[0], l[1], bend); });
        put('blaze', oval(458, 341, 9, 5)); pen(FACE.lip, 4.2, 'lip'); pen(FACE.fold, 3.6);
        var o = 1 - clamp(p.blink || 0, 0, 1), up = (p.brow || 0) * -6; if (o > 0.16) put('ink', FACE.farLash.map(function (q) { return [q[0], 262 + (q[1] - 262) * o]; }));
        eye(FACE.near, FACE.nearGlint, FACE.nearShut, o, 300); eye(FACE.far, FACE.farGlint, FACE.farShut, o, 288); if (o <= 0.16) FACE.lashes.forEach(function (l) { pen(l, 5.5); });
        [FACE.nearBrow, FACE.farBrow].forEach(function (b) { put('ink', b.map(function (q) { return [q[0], q[1] + up]; })); });
        leg(0); leg(2); ctx.restore();
    }

    return { stamp: stamp, Mover: Mover, pace: pace, canter: canter, lift: lift, hop: hop, coats: COATS, stride: STRIDE, w: W, h: H, ground: GROUND, mouth: [470, 425] };
})();

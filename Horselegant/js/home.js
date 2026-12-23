// The page around the app. One day at the stable runs behind it, from sunrise to
// night as you scroll. The phone stays and moves through the app (js/phone.js),
// and the visitor's horse stands next to it all day and likes to be stroked.
(function () {
    'use strict';
    var root = document.documentElement, body = document.body;
    if (!window.Horse || !window.Phone) { document.querySelector('.horse-still').hidden = false; return; }
    root.classList.add('js');
    var $ = function (s, el) { return (el || document).querySelector(s); }, $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); }, lerp = function (a, b, t) { return a + (b - a) * t; };
    var ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
    var play = Sounds.play;
    function store(k, v) { try { if (v === undefined) return localStorage.getItem('horselegant-' + k); localStorage.setItem('horselegant-' + k, v); } catch (e) {} return null; }

    // ------------------------------------------------------------- the horse
    var horse = { name: store('name') || '', coat: store('coat') || 'chestnut' };
    if (!Horse.coats[horse.coat]) horse.coat = 'chestnut';
    var nameOf = function () { return horse.name || 'Biscuit'; };
    function showName() { $$('[data-name]').forEach(function (e) { e.textContent = nameOf(); }); }
    var COATS = [['chestnut', 'Chestnut', '#c6702e', '#70341a'], ['bay', 'Bay', '#8e4a26', '#2c2020'], ['black', 'Black', '#45454f', '#1e1e26'], ['grey', 'Grey', '#dfe1e5', '#8d929d'], ['palomino', 'Palomino', '#e8b260', '#fbecca']];

    // His photos in the app: one round portrait and three times of day in the meadow.
    var album = {}, SCENE = { l: ['#7cc0ef', '#e2f3fb', '#a9cf9a', '#79b548', '#5a9634', [1, 1, 1]], eve: ['#f2a35f', '#ffe2a6', '#cf9f68', '#94a042', '#6d7f30', [1, 0.93, 0.8]], night: ['#0c1534', '#33447a', '#222f5a', '#223f38', '#152a25', [0.6, 0.64, 0.84]] };
    function portrait(kind) {
        var key = kind + horse.coat; if (album[key]) return album[key];
        var c = document.createElement('canvas'), x = c.getContext('2d'), p = new Horse.Mover().pose(), k, gr, i, round = kind === 's', q = SCENE[round ? 'l' : kind];
        c.width = round ? 220 : 820; c.height = round ? 220 : 540;
        gr = x.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, q[0]); gr.addColorStop(0.75, q[1]); x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
        if (round) { k = 220 / 520; p.turn = -0.3; Horse.stamp(x, horse.coat, p, 110 - 65 * k, 110 + 561 * k, 874 * k); }
        else {
            x.fillStyle = q[2]; x.beginPath(); x.ellipse(220, 420, 420, 130, 0, 0, TAU); x.ellipse(720, 430, 340, 110, 0, 0, TAU); x.fill(); x.fillStyle = '#b98552'; x.strokeStyle = '#2a160c'; x.lineWidth = 4;
            [338, 372].forEach(function (y) { x.beginPath(); x.rect(-9, y, 840, 13); x.fill(); x.stroke(); }); for (i = 20; i < 820; i += 160) { x.beginPath(); x.rect(i, 316, 18, 100); x.fill(); x.stroke(); }
            gr = x.createLinearGradient(0, 390, 0, 540); gr.addColorStop(0, q[3]); gr.addColorStop(1, q[4]); x.fillStyle = gr; x.fillRect(0, 392, 820, 160);
            p.turn = kind === 'l' ? 0.35 : -0.4; p.blink = kind === 'night' ? 1 : 0; Horse.stamp(x, horse.coat, p, kind === 'eve' ? 300 : 470, 505, 485, q[5]);
        }
        var bin = atob(c.toDataURL('image/jpeg', 0.88).split(',')[1]), b = new Uint8Array(bin.length); for (i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
        return (album[key] = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })));
    }

    // ------------------------------------------------------------- the light
    // One column per time of day: sky top, sky bottom, far hill, near hill,
    // meadow back, meadow front, light on the horse.
    var DAY = [
        [6.5, '#f9bd86', '#fdebcf', '#d3bd86', '#a9b566', '#93b858', '#6f9a3e', '#fffaf0'],
        [7, '#a9cfe6', '#ffe7c6', '#c9c08a', '#a0b964', '#8bb955', '#6a993c', '#fffbf3'],
        [8.5, '#62b4ec', '#dbf1fb', '#a9cf9a', '#88bd5e', '#79b548', '#5a9634', '#ffffff'],
        [12, '#3a97e8', '#c4e6fb', '#9fcb92', '#7fb957', '#74b145', '#559131', '#ffffff'],
        [15.5, '#459de6', '#d6edf6', '#a5c98c', '#86b856', '#7bb046', '#5c9132', '#fffdf6'],
        [16.8, '#86b6de', '#fbe4b8', '#b4bf84', '#90ae52', '#83a946', '#628731', '#fff6e4'],
        [18, '#f2a35f', '#ffe2a6', '#cf9f68', '#9c9b4b', '#94a042', '#6d7f30', '#ffeccb'],
        [19.5, '#5d4a8c', '#d07f7c', '#7c5f86', '#5d6a52', '#58713f', '#41572e', '#e8c9c4'],
        [20.5, '#2b3670', '#8d5f8c', '#4b4a7c', '#3a4c55', '#3a5540', '#2a4030', '#b4aed4'],
        [22, '#0c1534', '#2c3c6e', '#222f5a', '#1b2a47', '#223f38', '#152a25', '#8f9ccc']
    ].map(function (r) { return r.map(function (v) { return typeof v === 'string' ? [1, 3, 5].map(function (i) { return parseInt(v.substr(i, 2), 16); }) : v; }); });
    function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
    function css(c, a) { return 'rgb(' + (c[0] | 0) + ' ' + (c[1] | 0) + ' ' + (c[2] | 0) + (a === undefined ? '' : ' / ' + a) + ')'; }
    function lightAt(t) {
        var i = 0; while (i < DAY.length - 2 && DAY[i + 1][0] < t) i++;
        var a = DAY[i], b = DAY[i + 1], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), o = [];
        for (var k = 1; k < 8; k++) o.push(mix(a[k], b[k], u)); return o;
    }

    // his photos are made in quiet moments, so no screen has to wait for them
    function ready(wait) { ['s', 'l', 'eve', 'night'].forEach(function (k, i) { setTimeout(function () { (window.requestIdleCallback || setTimeout)(function () { portrait(k); }); }, wait + i * 350); }); }

    // ------------------------------------------------------------- the stage
    var cv = $('.actors'), g = cv.getContext('2d'), stars = $('.stars'), VW, VH, SH, D, small;
    var edge = $$('.edge'), tint = $('meta[name=theme-color]');
    var sky = $('.sky'), sun = $('.sun'), moon = $('.moon'), world = $('.world'), clouds = $('.clouds'), pet = $('.pet'), bubble = $('.thought');
    var tour = $('.tour'), stage = $('.stage'), hold = $('.hold'), phone = $('.phone'), caps = $('.caps'), heroCopy = $('.hero .copy'), yard = $('.yard'), hills = $$('.hills'), footer = $('footer');
    var stops = $$('.cap-of'), dots = $$('.dots button'), marks = [], spot = 0, here = 0, at = {};
    var W = { ground: 0, run: 0, base: 0 };
    var H = { x: 0, y: 0, h: 0, turn: 0, nod: 0, blink: 0, nextBlink: 2, chew: 0, hop: 0, ears: 0, sleep: 0, bow: 0, air: 0, paw: 0, left: 0, v: 0, soft: 0, glance: 0, gone: false, enter: 0, hand: [280, 300, 0, 0] };
    var me = new Horse.Mover(), baby = { on: false, left: 0, v: 0 }, bits = [], tufts = [], pointer = null;

    function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    for (var i = 0; i < 120; i++) tufts.push({ x: rnd(i), z: Math.pow(rnd(i + 200), 0.8), k: rnd(i + 400), s: 0.7 + rnd(i + 600) * 0.6, p: rnd(i + 800) * TAU });
    tufts.sort(function (a, b) { return a.z - b.z; });

    function measure() {
        VW = root.clientWidth; VH = world.clientHeight || window.innerHeight; small = VW <= 820 && !(VW >= 600 && VH <= 500); SH = stage.clientHeight || VH;
        D = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5200000 / (VW * VH)));
        cv.width = VW * D; cv.height = VH * D; W.base = small ? VH - SH * 0.76 : VH * 0.24; W.ground = W.base; if (small) root.style.setProperty('--ground', W.base + 'px'); else root.style.removeProperty('--ground');
        stars.width = VW; stars.height = VH; var c = stars.getContext('2d');
        for (var i = 0; i < 170; i++) { c.globalAlpha = 0.35 + rnd(i + 90) * 0.65; c.fillStyle = '#fff'; c.beginPath(); c.arc(rnd(i) * VW, Math.pow(rnd(i + 50), 1.3) * VH * 0.8, 0.6 + rnd(i + 70) * 1.3, 0, TAU); c.fill(); }
        fit(); var words = document.createRange(); words.selectNodeContents($('.hero h1')); W.head = words.getBoundingClientRect().right; W.room = Math.max(96, footer.getBoundingClientRect().top - $('#get .copy').getBoundingClientRect().bottom - 14); W.yardX = yard.offsetLeft; W.yardW = yard.offsetWidth;
        var L = SH * (small ? 0.72 : 0.8), top = tour.offsetTop, lead = small ? SH * 0.68 : SH; tour.style.height = lead + L * (stops.length - 0.5) + SH + 'px';
        marks = [{ id: 'top', y: 0, t: 6.5, hold: 0 }];
        stops.forEach(function (s, i) { marks.push({ id: s.dataset.stop, y: top + lead + i * L, t: +s.dataset.time, hold: L * 0.24, step: L }); });
        $$('main > section:not(.hero)').forEach(function (s) { marks.push({ id: s.id, y: s.offsetTop + Math.min(0, (s.offsetHeight - VH) / 2), t: +s.dataset.time, hold: Math.max(0, s.offsetHeight - VH) }); });
        marks[marks.length - 1].y = Math.min(marks[marks.length - 1].y, body.scrollHeight - VH);
        marks.forEach(function (m, i) { at[m.id] = i; });
    }
    // The phone is as large as the window allows. A low window shows less of the screen instead of a tiny one.
    var grown = -1;
    function fit() {
        var tall = 0; stops.forEach(function (s) { tall = Math.max(tall, s.offsetHeight); });
        // on a small screen the words are on top, the phone stands on the right and leaves him the left side
        var wide = small ? 375 : 390, top = small ? caps.offsetTop + tall + 12 : 92, room = SH - top - (small ? 22 : 30), k = small ? clamp(Math.min(room / 760, VW * 0.67 / wide), 0.6, 1.15) : clamp(room / 844, VH <= 500 ? 0.72 : 0.8, 1), h = clamp(room / k, small ? 600 : 440, 844);
        if (small && h * k < room) top += (room - h * k) * 0.7;
        var w = wide * k, side = parseFloat(getComputedStyle(caps).left), x = small ? VW - w - (VW < 600 ? 14 : 34) : VW - side - w - (VW > 1240 ? 34 : 6);
        hold.style.cssText = 'width:' + w + 'px;height:' + h * k + 'px;left:' + x + 'px;top:' + (small ? top : top + (room - h * k) / 2) + 'px;--rad:' + 52 * k + 'px';
        phone.style.width = wide + 'px'; phone.style.height = h + 'px'; phone.style.transform = 'scale(' + k + ')'; phone.classList.toggle('low', h < 690);
        H.box = [x, w]; H.mid = small && VW >= 600; grown = -1;
        // at the start the whole phone fits under the store buttons, scrolling lets it grow
        W.shop = $('.hero .stores').getBoundingClientRect().bottom + window.scrollY; W.first = clamp((top + h * k - W.shop - 24) / (h * k), 0.4, 0.82);
    }
    // Where on the page we are: 0 at the top, 1 at the first stop, and so on. Each stop lasts a while.
    function place() {
        var y = window.scrollY, i = 0; while (i < marks.length - 1 && y >= marks[i + 1].y - (marks[i + 1].step ? marks[i + 1].hold : 0)) i++;
        var a = marks[i], b = marks[i + 1]; if (!b) return i; var from = a.y + a.hold, to = b.y - (b.step ? b.hold : 0);
        return i + ease((y - from) / Math.max(1, to - from));
    }

    // The clouds' lit side and shaded side through the day.
    var CLOUD = [[6.5, [255, 243, 224], [250, 214, 172]], [8.5, [255, 255, 255], [220, 236, 247]], [15, [255, 255, 255], [212, 231, 246]], [18, [255, 230, 196], [243, 183, 128]], [19.5, [176, 132, 172], [134, 98, 152]], [20.5, [86, 82, 140], [66, 62, 116]], [22, [42, 54, 104], [31, 41, 86]]];
    // The browser's own bars take the colour of the sky above and of the grass below. A few times a second is enough, and the page's background only at rest.
    function rim(L) {
        var up = css(L[0]); if (up === edge.now) return; edge.now = up; edge.light = L; if (edge.wait) return;
        edge.wait = setTimeout(function () {
            var l = edge.light, seen = clamp((window.innerHeight - VH + W.ground) / W.ground, 0, 1); edge.wait = 0; tint.content = edge[0].style.backgroundColor = css(l[0]); edge[1].style.backgroundColor = css(mix(l[4], l[5], seen)); edge[2].hidden = !edge[2].hidden;
            clearTimeout(edge.rest); edge.rest = setTimeout(function () { root.style.backgroundColor = edge.now; }, 400);
        }, 120);
    }
    function paintSky(L, t) {
        rim(L);
        sky.style.background = 'linear-gradient(' + css(L[0]) + ',' + css(L[1]) + ' 82%)';
        world.style.setProperty('--far', css(L[2])); world.style.setProperty('--mid', css(L[3]));
        var u = (t - 5.2) / 14.2, night = ease((t - 19) / 2.2);
        sun.style.transform = 'translate(' + (VW * lerp(0.3, 0.98, u)) + 'px,' + (VH * (0.63 - Math.sqrt(Math.sin(clamp(u, 0, 1) * Math.PI)) * 0.52)) + 'px)';
        sun.style.opacity = 1 - ease((t - 18.6) / 0.9);
        moon.style.transform = 'translate(' + (VW * lerp(0.02, small ? 0.88 : 0.09, night) + (small ? 0 : ease((t - 21.4) / 0.55) * 0.77)) + 'px,' + (VH * lerp(0.6, small ? 0.695 : 0.22, night)) + 'px)'; moon.style.opacity = night; stars.style.opacity = night;
        for (var ci = 0; ci < CLOUD.length - 2 && t > CLOUD[ci + 1][0]; ci++); var c0 = CLOUD[ci], c1 = CLOUD[ci + 1], cu = clamp((t - c0[0]) / (c1[0] - c0[0]), 0, 1);
        world.style.setProperty('--cl', css(mix(c0[1], c1[1], cu))); world.style.setProperty('--cs', css(mix(c0[2], c1[2], cu)));
        world.style.setProperty('--lum', lerp(1, 0.42, night)); world.style.setProperty('--window', t > 18.8 ? '#ffd873' : '#6d4a35'); caps.classList.toggle('light', t > 19.1);
        // the phone has the same time and the same sky
        var dark = night > 0.45; Phone.time(Math.round(t * 12) * 5, { '--w1': css(L[0]), '--w2': css(L[1]), '--wx': lerp(12, 88, dark ? 0.72 : u) + '%', '--wy': dark ? '30%' : 74 - Math.sqrt(Math.sin(clamp(u, 0, 1) * Math.PI)) * 52 + '%', '--wd': dark ? '#f3f1e2' : '#fff6d2', '--wg': dark ? '#dfe8ff40' : '#fff3c480', '--wc': lerp(0.92, 0.3, night) });
        Phone.dark(t > 19.1);
    }

    // ------------------------------------------------------------- drawing
    var INK = '#2a160c';
    function blade(x, y, s, bend, c1, c2) {
        g.lineCap = 'round';
        for (var i = -1; i <= 1; i++) { g.strokeStyle = i ? c1 : c2; g.lineWidth = s * 0.2; g.beginPath(); g.moveTo(x + i * s * 0.16, y); g.quadraticCurveTo(x + i * s * 0.3, y - s * 0.55, x + i * s * 0.55 + bend * s, y - s * (i ? 0.8 : 1.1)); g.stroke(); }
    }
    function flower(x, y, s, bend, col, stem) {
        var fx = x + bend * s, fy = y - s * 1.15; g.strokeStyle = stem; g.lineWidth = s * 0.13; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - s * 0.6, fx, fy); g.stroke();
        g.fillStyle = col; for (var i = 0; i < 5; i++) { g.beginPath(); g.arc(fx + Math.cos(i * TAU / 5) * s * 0.2, fy + Math.sin(i * TAU / 5) * s * 0.2, s * 0.17, 0, TAU); g.fill(); }
        g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(fx, fy, s * 0.14, 0, TAU); g.fill();
    }
    function meadow(L, time, back) {
        var y0 = VH - W.ground, a = L[4], b = L[5];
        var dim = (L[6][0] + L[6][1] + L[6][2]) / 765;
        if (back) {
            // the fence behind the horse, then the grass
            var fh = clamp(W.ground * 0.34, 34, 74), gap = fh * 2.4, off = -((W.run * 0.76) % gap), wood = css(mix([20, 16, 24], [206, 150, 94], dim)), fy = y0 + 10;
            g.strokeStyle = INK; g.lineWidth = 3; g.fillStyle = wood; g.globalAlpha = 1 - (W.plain || 0);
            [0.34, 0.74].forEach(function (r) { g.beginPath(); g.rect(-9, fy - fh * r - fh * 0.15, VW + 18, fh * 0.15); g.fill(); g.stroke(); });
            for (var px = off - gap; px < VW + gap; px += gap) { g.beginPath(); g.rect(px, fy - fh, fh * 0.2, fh + 6); g.fill(); g.stroke(); }
            g.globalAlpha = 1; var gr = g.createLinearGradient(0, y0, 0, VH); gr.addColorStop(0, css(a)); gr.addColorStop(1, css(b));
            g.fillStyle = gr; g.beginPath(); g.moveTo(0, VH); g.lineTo(0, y0 + 12);
            for (var x = 0; x <= VW + 40; x += 40) g.lineTo(x, y0 + 7 + Math.sin((x + W.run * 0.78) * 0.0062) * 7); g.lineTo(VW + 40, VH); g.fill();
        }
        var c1 = css(mix(b, [20, 50, 20], 0.14)), c2 = css(mix(a, [255, 255, 210], 0.14 * dim)), split = 0.52;
        tufts.forEach(function (t) {
            if ((t.z < split) !== back) return;
            var s = lerp(9, 27, t.z) * t.s * (small ? 0.8 : 1), span = VW + 120, x = ((t.x * span - W.run * lerp(0.78, 1.18, t.z)) % span + span) % span - 60, y = y0 + 20 + t.z * (W.ground - 6);
            var bend = calm ? 0 : Math.sin(time * 1.5 + t.p + x * 0.006) * 0.13;
            if (t.k > 0.86) flower(x, y, s * 0.95, bend, css(mix([30, 30, 60], [255, 255, 255], dim)), c1); else if (t.k > 0.78) flower(x, y, s * 0.85, bend, css(mix([40, 20, 60], [255, 160, 150], dim)), c1); else blade(x, y, s, bend, c1, c2);
        });
    }
    function shadow(x, y, w) { g.fillStyle = 'rgb(20 30 10 / .22)'; g.beginPath(); g.ellipse(x, y, w, w * 0.16, 0, 0, TAU); g.fill(); }

    // ------------------------------------------------------------- bits that fly
    function bit(o) { if (bits.length < 260) bits.push(o); }
    function mouth() { var r = Horse, k = H.h / r.h; return [H.x + (r.mouth[0] - r.w / 2 + H.turn * 17) * k, H.y + (r.mouth[1] - r.ground + H.bow * 3) * k]; }
    function hearts(n) { var m = mouth(); for (var i = 0; i < n; i++) bit({ t: 0, life: 1.5 + Math.random(), x: m[0] - H.h * 0.25 + (Math.random() - 0.5) * H.h * 0.4, y: m[1] - H.h * 0.3, vx: (Math.random() - 0.5) * 50, vy: -70 - Math.random() * 60, g: 0, s: 11 + Math.random() * 12, k: 'heart', c: pick(['#ff6b6b', '#ff9a9a', '#ffd15c']) }); }
    function confetti(x, y, n) { for (var i = 0; i < n; i++) bit({ t: -Math.random() * 0.25, life: 2.6, x: x, y: y, vx: (Math.random() - 0.5) * 720, vy: -260 - Math.random() * 460, g: 640, s: 6 + Math.random() * 7, k: 'paper', c: pick(['#ffd15c', '#ef6a4a', '#6fb1f0', '#7bc47f', '#fff', '#c98f57']), r: Math.random() * 6 }); }
    function drawBits(dt) {
        bits = bits.filter(function (b) {
            b.t += dt; if (b.t < 0) return true; if (b.t > b.life) return false;
            b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.k === 'paper') b.vx *= 1 - dt * 1.4;
            var u = b.t / b.life; g.save(); g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1; g.translate(b.x, b.y); g.fillStyle = b.c;
            if (b.k === 'heart') { var s = b.s * Math.min(1, b.t * 6); g.rotate(Math.sin(b.t * 4 + b.x) * 0.2); g.beginPath(); g.moveTo(0, s * 0.9); g.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.7, -s * 1.1, 0, -s * 0.35); g.bezierCurveTo(s * 0.7, -s * 1.1, s * 1.5, -s * 0.2, 0, s * 0.9); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); }
            else if (b.k === 'paper') { g.rotate(b.r + b.t * 7); g.fillRect(-b.s / 2, -b.s / 2 * Math.cos(b.t * 9), b.s, b.s * Math.cos(b.t * 9)); }
            else if (b.k === 'breath') { g.globalAlpha = (1 - u) * 0.55; g.beginPath(); g.arc(0, 0, b.s * (0.5 + u * 1.6), 0, TAU); g.fill(); }
            else if (b.k === 'z') { g.globalAlpha = Math.sin(u * Math.PI); g.font = '700 ' + b.s + 'px Outfit, sans-serif'; g.fillText('z', Math.sin(b.t * 2) * 8, 0); }
            else if (b.k === 'rain') { g.strokeStyle = b.c; g.lineWidth = 1.6; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(0, 0); g.lineTo(-3, b.s); g.stroke(); }
            else { g.beginPath(); g.arc(0, 0, b.s, 0, TAU); g.fill(); }
            g.restore(); return true;
        });
    }

    var sayTimer;
    // After the demo a small screen belongs to the words; there he keeps quiet.
    function quiet() { return small && here > stops.length && marks[here].id !== 'get'; }
    function say(text, ms) { if (quiet()) return; bubble.textContent = text; bubble.style.width = bubble.style.maxWidth = '';
        // next to the phone the bubble is as wide as his side of the meadow, and no wider than its longest line
        if (small && here <= stops.length) { bubble.style.maxWidth = Math.min(300, (here ? H.box[0] : VW - 14 - H.box[1] * W.first) - 16) + 'px'; var line = document.createRange(); line.selectNodeContents(bubble); bubble.style.width = Math.ceil(line.getBoundingClientRect().width / (bubble.getBoundingClientRect().width / bubble.offsetWidth)) + (VW < 600 ? 30 : 38) + 'px'; if (bubble.offsetHeight > 122 || bubble.scrollWidth > bubble.clientWidth) return; } // too narrow for that many words: then he keeps it to himself
        bubble.classList.add('show'); clearTimeout(sayTimer); sayTimer = setTimeout(function () { bubble.classList.remove('show'); }, ms || 2600); }

    // ------------------------------------------------------------- every frame
    var last = 0, snoreAt = 0, snores = 0, lastSpot = -1;
    function frame(ms) {
        requestAnimationFrame(frame);
        var time = ms / 1000, dt = Math.min(0.05, time - last || 0.016); last = time; if (document.hidden) return;
        spot = place(); var i = Math.floor(spot), n = marks.length - 1, t = lerp(marks[i].t, marks[Math.min(i + 1, n)].t, spot - i), near = Math.round(spot); if (near !== here) arrive(near);
        var k = 1 - Math.exp(-dt * 4), id = marks[here].id, m0 = marks[here];
        if (!here) Phone.roll(0); else if (m0.step) Phone.roll(ease((window.scrollY - m0.y - m0.step * 0.05) / (m0.step * 0.36)));
        var fade = small ? clamp(1.7 - spot * 3.4, 0, 1) : clamp(1.25 - window.scrollY / (SH * 0.42), 0, 1); heroCopy.style.opacity = fade; heroCopy.style.visibility = fade ? '' : 'hidden';
        var size = small ? lerp(W.first, 1, clamp(spot, 0, 1)) : 1; if (size !== grown) { grown = size; hold.style.transform = size < 1 ? 'scale(' + size + ')' : ''; }
        var L = lightAt(t), light = L[6].map(function (v) { return v / 255; });
        paintSky(L, t);

        // on a small screen the last page needs room under him for the links, and the browser's own bars may cover a strip below
        var bars = small && id === 'get' ? Math.max(0, VH - window.innerHeight) : 0;
        W.ground = lerp(W.ground, small && id === 'get' ? Math.max(W.base, footer.offsetHeight + VH * 0.08) + bars : W.base, k); W.plain = lerp(W.plain || 0, small && H.gone && id !== 'get' ? 1 : 0, k); yard.style.opacity = 1 - W.plain; // no barn and no fence behind words var span = VW + W.yardW + 120, yx = ((W.yardX - W.run * 0.66 + W.yardW + 60) % span + span) % span - W.yardW - 60; yard.style.transform = 'translate(' + (yx - W.yardX) + 'px,' + (W.base - W.ground) + 'px)'; // what is far away goes by more slowly
        hills.forEach(function (e, i) { var wide = VW * 1.08; e.style.transform = 'translateX(' + -((W.run * (i ? 0.26 : 0.1)) % wide + wide) % wide + 'px)'; });
        // where he stands: next to the phone, later beside the page
        var inTour = here <= stops.length, ground = VH - (small && id === 'get' ? Math.min(W.ground * 0.8, footer.offsetHeight + 4 + bars) : small ? VH - SH + Math.max(38, SH * 0.058) : W.ground * 0.4), hh, hx;
        if (small) { // his side of the meadow is what the phone leaves free
            var free = H.box[0] + H.box[1] * (1 - size) - 8; hh = inTour ? Math.min(free * 1.56, lerp(clamp(ground - W.shop - (VW < 600 ? 72 : 96), 110, SH * 0.42), SH * 0.36, clamp(spot, 0, 1))) : id === 'get' ? Math.min(VH * 0.27, W.room) : H.h; hx = inTour ? free * 0.5 - hh * 0.035 : id === 'get' ? VW * 0.5 : VW + hh;
        } else { hh = Math.min(VH * (here ? 0.5 : 0.54), VW * 0.3, (H.box[0] - 60) * 0.62); hx = inTour ? Math.min(VW * 0.475, H.box[0] - hh * 0.4 - 24) : lerp(Math.max(hh * 0.4, VW * 0.17), VW * 0.6, clamp(spot - marks.length + 2, 0, 1)); if (!inTour) hh = Math.min(VH * 0.52, VW * 0.27); if (VH < 500 && inTour) { hh = Math.min(hh, VH * (VW < 800 ? 0.38 : 0.44)); hx = H.box[0] - hh * 0.42; } }
        if (!H.h) { H.h = hh; H.x = hx; lastSpot = spot; } var wasX = H.x;
        H.h = lerp(H.h, hh, k * 1.2); H.x = lerp(H.x, hx, k * 1.2); H.y = ground;
        // after the demo he walks off to the right, and is back when somebody returns to it
        if (small && !H.gone && !inTour && H.x > VW + hh * 0.6) H.gone = true;
        if (small && H.gone) { if (inTour) { H.gone = false; H.enter = 0; H.x = -H.h * 0.5; } else if (id !== 'get') H.enter = (VW * 0.5 + H.h * 0.5) / H.h; }
        // Scrolling is a walk through the day: he takes real steps, at his own pace, and the meadow goes by under him.
        var step = 0; if (!calm) { H.left = Math.min(H.left + Math.abs(spot - lastSpot) * 0.36, Math.max(H.left, 0.22)); if (H.gone && id === 'get' && H.enter > 0) H.left = Math.max(H.left, H.enter); step = Horse.pace(H, dt, H.enter > 0.1 ? 0.3 : 0.167, 0.24); } lastSpot = spot;
        if (H.gone && id === 'get') H.enter = calm ? 0 : Math.max(0, H.enter - step); var X = H.x; if (H.gone) { H.x -= H.enter * H.h; }
        W.run += H.gone ? 0 : step * H.h - (H.x - wasX);

        g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, VW, VH);
        meadow(L, time, true);

        // looks at the pointer, or at the phone when something happens on it; without either, looks around now and then
        var asleep = id === 'get' && !me.moving(); H.sleep = lerp(H.sleep, asleep ? 1 : 0, k * 0.7); H.air += dt * (1.9 - H.sleep * 0.7); // counted up, so a slower breath never jumps
        var tx = Math.sin(time * 0.4) * 0.35 + Math.sin(time * 0.93) * 0.2, ty = Math.sin(time * 0.53) * 0.25; H.glance = Math.max(0, H.glance - dt);
        if (pointer && time - pointer[2] < 6) { var m = mouth(); tx = clamp((pointer[0] - m[0]) / (VW * 0.32), -1, 1); ty = clamp((pointer[1] - m[1]) / (VH * 0.42), -1, 1); }
        if (H.glance > 0) { tx = 0.9; ty = -0.1; }
        H.turn = lerp(H.turn, tx * (1 - H.sleep), k * 1.3); H.nod = lerp(H.nod, ty * (1 - H.sleep), k * 1.3);
        H.nextBlink -= dt; if (H.nextBlink < 0) H.nextBlink = 1.6 + Math.random() * 3.4; var bl = H.nextBlink < 0.18 ? Math.sin(H.nextBlink / 0.18 * Math.PI) : 0;
        H.happy = Math.max(0, (H.happy || 0) - dt); var bliss = Math.max(ease(H.sleep * 1.3), H.happy > 0 ? ease(H.happy * 5) : 0, ease(H.soft * 1.6)); H.blink = Math.max(bl, bliss);
        strokes(dt, k);
        var lean = H.soft * (H.hand[1] < 480 ? clamp((H.hand[0] - 340) / 190, -1, 1) : 0);
        H.chew = Math.max(0, H.chew - dt); H.hop = Math.max(0, H.hop - dt * 1.7); H.ears = Math.max(0, H.ears - dt * 1.6);
        H.bow = lerp(H.bow, H.sleep * 9, k);

        if (!calm) { me.go(dt, step, H.left); if (!me.fast) me.touch.forEach(function (n) { Sounds.step(clamp((H.x / VW) * 2 - 1, -1, 1) * 0.5); }); }
        Sounds.scene(t);
        var still = !me.moving(), scrape = !calm && !small && here === 0 && still && H.soft < 0.1 && time % 13 > 10.4, give = H.soft > 0.3 && H.hand[1] > 640 && H.sleep < 0.3 && still; H.paw = clamp(H.paw + (scrape || give ? dt / 0.34 : -dt / 0.3), 0, 1); // now and then he paws the ground, and he gives a hoof when his legs are stroked
        var hop = Math.sin(H.hop * Math.PI) * 0.1, tw = Math.max(0, Math.sin(time * 0.9 + 2) - 0.93) * 14, own = 1 - ease(me.fast), p = Horse.lift(Horse.hop(me.pose(), hop * Horse.h), ease(H.paw), scrape ? Math.sin(time * 6.5) : 0);
        p.turn += H.turn * own; p.nod += H.nod * own; p.tilt = lean * 7 + H.turn * 2 * own + Math.sin(H.ears * 9) * H.ears * 5; p.bow += H.bow; p.blink = H.blink; p.hand = H.soft > 0.01 ? H.hand : null; p.brow = H.soft;
        p.breath = calm ? 0 : Math.sin(H.air) * (1 + H.sleep * 0.8); p.chew = H.chew > 0 ? Math.sin(time * 15) * 0.9 : 0;
        p.earL += Math.sin(tw * 22) * tw * 8 + Math.sin(H.ears * 16) * H.ears * 14 - H.sleep * 9 - H.soft * 11; p.earR += Math.sin(H.ears * 16 + 1) * H.ears * 12 + H.sleep * 8 + H.soft * 10;
        if (!calm) { p.tail += (Math.sin(time * 1.3) * 5 + Math.max(0, Math.sin(time * 0.61)) * Math.sin(time * 6) * 5) * own; p.tip += (Math.sin(time * 1.3 - 0.8) * 7 + Math.max(0, Math.sin(time * 0.61)) * Math.sin(time * 6 - 1) * 8) * own; p.mane += Math.sin(time * 1.1 + 1) * 1.6; }
        shadow(H.x, H.y + 2, H.h * 0.24 * (1 - hop * 3)); Horse.stamp(g, horse.coat, p, H.x, H.y, H.h, light);
        if (baby.on) {
            // the foal canters in from the left and stops beside him; on a walk it keeps up with quicker steps
            var bh = H.h * (small && VW < 600 ? 0.45 : 0.5), by = H.y + H.h * 0.05, bx = H.x - H.h * 0.36; if (H.gone) bx = H.x + H.h * 0.36; else if (small) bx = Math.max(bx, bh * 0.36);
            if (!baby.me) { baby.me = new Horse.Mover(); if (!calm) { baby.me.fast = 1; baby.v = 1.5; baby.left = (bx + bh * 0.6) / bh; } }
            if (!calm) { var trot = Horse.pace(baby, dt, 1.5, 0.85), beside = step * H.h * 1.13 / bh; baby.me.go(dt, trot + beside, baby.left + H.left * H.h * 1.13 / bh); }
            bx -= baby.left * bh; var skip = calm || baby.me.moving() ? 0 : Math.max(0, Math.sin(time * 1.1) - 0.86) * Math.abs(Math.sin(time * 8)) * 0.7 * (1 - H.sleep), b = Horse.hop(baby.me.pose(), skip * Horse.h), idle = 1 - ease(baby.me.fast);
            b.turn += (0.7 + H.turn * 0.4) * idle; b.nod += H.nod * 0.6 * idle; b.bow += H.sleep * 9; b.blink = Math.max(ease(H.sleep * 1.3), Math.sin(time * 0.8 + 4) > 0.992 ? 1 : 0);
            if (!calm) { b.tilt = Math.sin(time * 1.7) * 3 * (1 - H.sleep) * idle; b.breath = Math.sin(time * 2.4); b.tail += Math.sin(time * 4) * 8 * (1 - H.sleep) * idle; b.tip += Math.sin(time * 4 - 1) * 9 * (1 - H.sleep) * idle; b.earL += Math.sin(time * 3) * 3; }
            shadow(bx, by + 2, bh * 0.23 * (1 - skip)); Horse.stamp(g, horse.coat === 'palomino' ? 'chestnut' : 'palomino', b, bx, by, bh, light);
        }
        meadow(L, time, false); drawBits(dt);
        if (!calm && H.sleep > 0.9 && time > snoreAt) { snoreAt = time + 1.3; if (snores++ % 2 === 0) play('breath'); bit({ t: 0, life: 2.8, x: mouth()[0] + 10, y: mouth()[1] - H.h * 0.12, vx: 20, vy: -34, g: 0, s: 18 + Math.random() * 16, k: 'z', c: '#fff' }); }
        var pw = H.h * 0.52, ph = H.h * 0.86; pet.style.cssText = 'width:' + pw + 'px;height:' + ph + 'px;transform:translate(' + (H.x - pw / 2) + 'px,' + (H.y - ph) + 'px)' + (small && H.gone && id !== 'get' ? ';display:none' : '');
        if (bubble.classList.contains('show') && (quiet() || small && here === 0 && spot > 0.12)) bubble.classList.remove('show');
        // never over the store buttons: without room for a word he says nothing
        if (small && here === 0 && bubble.classList.contains('show') && H.y - H.h * 0.985 - bubble.offsetHeight - 10 < $('.hero .stores').getBoundingClientRect().bottom) bubble.classList.remove('show');
        var bx0 = H.x + H.h * 0.03 + H.turn * 8, bw = bubble.offsetWidth / 2; if (!small && inTour) bx0 = Math.min(here === 0 ? Math.max(bx0, W.head + bw + 10) : bx0, H.box[0] - bw - 16); else bx0 = clamp(bx0, bw + 8, Math.max(bw + 8, (small && inTour ? free - 6 : VW - 10) - bw));
        bubble.style.transform = 'translate(' + bx0 + 'px,' + Math.max(136, H.y - H.h * 0.985 - Math.sin(H.hop * Math.PI) * H.h * 0.1) + 'px) translate(-50%,-100%)';
        if (H.gone) H.x = X;
    }

    // ------------------------------------------------------------- petting
    // A tap is a pat. Holding and moving strokes him: the coat follows the hand,
    // he leans into it, shuts his eyes and has an opinion about the spot.
    var pets = 0, hand = null, spots = {}, SPOTS = {
        ear: ['Behind the ear. Yes.', 'Now the other ear.'], nose: ['Careful, that\'s where the carrots go.', 'Soft, isn\'t it?'],
        mane: ['With the hair, please. Thank you.', 'My mane has never looked better.'], back: ['A bit lower. There.', 'That spot. Stay there.'], leg: ['The farrier starts like that, too.', 'Ticklish.']
    };
    function spotAt(x, y) { return y < 225 ? 'ear' : x > 380 && y > 330 && y < 490 ? 'nose' : x < 255 && y < 500 ? 'mane' : y > 640 ? 'leg' : 'back'; }
    pet.addEventListener('click', function () {
        if (pet.stroked) { pet.stroked = false; return; }
        pets++; H.happy = 1.1; H.hop = Math.max(H.hop, pets % 3 === 0 && H.sleep < 0.5 ? 1 : 0); H.ears = 1; hearts(H.sleep > 0.5 ? 2 : 5); play('heart');
        say(H.sleep > 0.5 ? 'Zzz… five more minutes.' : pets === 1 ? 'Oh, hello.' : pets === 2 ? 'A bit more to the left.' : pets === 3 ? 'There. Right there.' : pick(['Don\'t stop.', 'Did you bring carrots?', 'I could do this all day.', 'You may continue.']));
    });
    pet.addEventListener('pointerdown', function (e) { if (e.button) return; pet.stroked = false; hand = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, way: 0, heart: 170, hush: 60, said: 90 }; pet.setPointerCapture(e.pointerId); });
    pet.addEventListener('pointermove', function (e) {
        if (!hand || e.pointerId !== hand.id) return; var step = Math.hypot(e.clientX - hand.x, e.clientY - hand.y); hand.x = e.clientX; hand.y = e.clientY;
        var r = pet.getBoundingClientRect(); if (hand.x < r.left - 24 || hand.x > r.right + 24 || hand.y < r.top - 24 || hand.y > r.bottom + 24) return;
        hand.way += step; if (hand.way < 10) return; pet.stroked = true; pet.classList.add('stroking'); hand.go = (hand.go || 0) + step;
        if (hand.way > hand.hush) { hand.hush = hand.way + 75; play('brush'); }
        if (hand.way > hand.heart) { hand.heart = hand.way + (H.sleep > 0.5 ? 420 : 210); bit({ t: 0, life: 1.7, x: hand.x, y: hand.y - 14, vx: (Math.random() - 0.5) * 40, vy: -62, g: 0, s: 10 + Math.random() * 8, k: 'heart', c: pick(['#ff6b6b', '#ff9a9a', '#ffd15c']) }); }
        if (hand.way > hand.said && H.sleep < 0.5) { hand.said = hand.way + 640; var q = H.h / Horse.h, at = spotAt((hand.x - H.x) / q + 280, (hand.y - H.y) / q + 836), n = spots[at] || 0; spots[at] = n + 1; say(SPOTS[at][n % 2]); }
    });
    function letGo(e) { if (hand && e.pointerId === hand.id) { hand = null; pet.classList.remove('stroking'); } }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { pet.addEventListener(t, letGo); });
    // Every frame: how much he enjoys it, and which way the hand pulls the coat.
    function strokes(dt, k) {
        var go = hand && hand.go || 0, q = H.h / Horse.h, t = H.hand; if (hand) hand.go = 0;
        H.joy = Math.max(0, (H.joy || 0) - dt); if (go > 0) H.joy = hand ? 0.9 : 0;
        H.soft = lerp(H.soft, H.joy > 0 ? 1 : 0, k * 1.5); if (H.soft < 0.004) H.soft = 0;
        if (hand && pet.stroked) {
            var x = (hand.x - H.x) / q + 280, y = (hand.y - H.y) / q + 836, vx = clamp((hand.x - hand.px) / q, -26, 26), vy = clamp((hand.y - hand.py) / q, -26, 26); hand.px = hand.x; hand.py = hand.y;
            t[0] = lerp(t[0], x, H.soft < 0.1 ? 1 : 0.5); t[1] = lerp(t[1], y, H.soft < 0.1 ? 1 : 0.5); t[2] = lerp(t[2], vx, 0.22); t[3] = lerp(t[3], vy, 0.22);
        } else { t[2] = lerp(t[2], 0, k * 2); t[3] = lerp(t[3], 0, k * 2); }
    }
    addEventListener('pointermove', function (e) { pointer = [e.clientX, e.clientY, performance.now() / 1000]; }, { passive: true });
    addEventListener('pointerdown', function (e) { pointer = [e.clientX, e.clientY, performance.now() / 1000]; }, { passive: true });


    // ------------------------------------------------------------- arriving at a stop
    var rung = {}, met = {}, LINES = { feeding: 'Is that for me?', weather: 'It looks fine to me. It always does.', health: 'Not the dentist.', schedule: 'New shoes!', breeding: 'Is it time yet?', papers: 'That is a lot of paper for one horse.', expenses: 'Worth every cent.' }, openTimer;
    function arrive(n) {
        var was = marks[here], m = marks[n]; here = n; var s = n - 1;
        clearTimeout(sayTimer); bubble.classList.remove('show'); caps.classList.toggle('off', n === 0);
        stops.forEach(function (c, i) { c.classList.toggle('on', i === s || (n === 0 && i === 0) || (n > stops.length && i === stops.length - 1)); c.classList.toggle('gone', i < s); });
        dots.forEach(function (d, i) { if (i === s) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
        clearTimeout(openTimer); if (n > stops.length || (n < 2 && was && (was.id === 'top' || was.id === 'home'))) return;
        // whoever scrolls past in a hurry sees only the screen he stops at
        openTimer = setTimeout(function () {
            var id = m.id === 'top' ? 'home' : m.id; if (arrive.shown === id) return; arrive.shown = id; Phone.stop(id); H.glance = 1.4;
            if (id === 'feeding' && !rung.feed) { setTimeout(function () { if (marks[here].id !== id) return; rung.feed = 1; Phone.ring('feed'); H.ears = 1; H.glance = 2.4; }, 900); }
            if (id === 'schedule' && !rung.farrier) { setTimeout(function () { if (marks[here].id !== id) return; rung.farrier = 1; Phone.ring('farrier'); H.ears = 1; H.glance = 2.4; }, 1500); }
            if (LINES[id] && !met[id]) { met[id] = 1; setTimeout(function () { if (marks[here].id === id) say(LINES[id], 3000); }, id === 'feeding' ? 1500 : 700); }
        }, 110);
    }
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-jump]'); if (!b) return; e.preventDefault(); window.scrollTo({ top: marks[at[b.dataset.jump]].y, behavior: calm ? 'auto' : 'smooth' }); });
    $('.sound').addEventListener('click', function () { this.setAttribute('aria-pressed', Sounds.toggle()); });

    // ------------------------------------------------------------- the app talks back
    Phone.start(phone, {
        calm: calm, coats: COATS, portrait: portrait, sound: play, now: function () { return horse.coat; }, typed: function () { return horse.name; },
        name: function (n) { horse.name = n.slice(0, 14); store('name', horse.name); showName(); H.ears = 1; H.glance = 1; },
        coat: function (c) { horse.coat = c; store('coat', c); H.hop = 1; ready(500); say(pick(['How do I look?', 'Suits me.', 'Freshly brushed.'])); },
        on: function (what, more) {
            H.glance = 1.2;
            if (what === 'horse') { H.hop = 1; H.happy = 1.2; hearts(6); play('snort'); say(pick(['That\'s me.', 'Yes? You called?', nameOf() + '. I like it.'])); }
            if (what === 'feed') { H.chew = 1.6; play('munch'); say(more === 'treats' ? 'More of these, please.' : more === 'supplements' ? 'That is not a carrot.' : 'Good. I was getting hungry.'); }
            if (what === 'care') { H.ears = 1; say(more === 'farrier' ? 'New shoes!' : more === 'vaccine' ? 'I didn\'t feel a thing.' : 'All done?'); }
            if (what === 'plan') { play('clink'); H.ears = 1; say(more === 'farrier' ? 'New shoes!' : more === 'dental' ? 'My teeth are fine.' : 'Noted.'); }
            if (what === 'cost') { play('clink'); say('Worth every cent.'); }
            if (what === 'tick') { play('clink'); H.ears = 1; }
            if (what === 'foal' && !baby.on) { baby.on = true; $('#s-breeding p').textContent = 'The foal is here.'; H.hop = 1; H.happy = 1.5; play('cheer'); setTimeout(function () { play('foal'); }, 900); confetti(H.box[0] + H.box[1] / 2, VH * 0.45, 120); hearts(9); setTimeout(function () { say('Hello, small one.', 3600); }, 1200); }
        }
    });

    // ------------------------------------------------------------- the pictures
    $$('.shots').forEach(function (shots) {
        var grab = null;
        shots.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { grab = [e.clientX, shots.scrollLeft]; shots.classList.add('held'); shots.setPointerCapture(e.pointerId); } });
        shots.addEventListener('pointermove', function (e) { if (grab) shots.scrollLeft = grab[1] - (e.clientX - grab[0]); });
        ['pointerup', 'pointercancel'].forEach(function (n) { shots.addEventListener(n, function () { grab = null; shots.classList.remove('held'); }); });
    });

    // ------------------------------------------------------------- the store
    var ua = navigator.userAgent, apple = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (apple || /Android/i.test(ua)) $('[data-get]').href = $$('.store')[apple ? 0 : 1].href;

    // ------------------------------------------------------------- start
    $$('main > section').forEach(function (s) { if (+s.dataset.time > 19) s.classList.add('light'); });
    stops[0].classList.add('on'); measure(); caps.classList.add('off'); arrive.shown = 'home';
    var before = VW; addEventListener('resize', function () { if (root.clientWidth !== before || Math.abs(world.clientHeight - VH) > 1) { before = root.clientWidth; measure(); } }); addEventListener('load', measure); if (document.fonts) document.fonts.ready.then(measure);
    ready(1400);
    showName(); setTimeout(function () { if (here === 0) say(horse.name ? 'You\'re back!' : 'Hello. Did you bring carrots?', 3400); }, 1100);
    requestAnimationFrame(frame);
})();

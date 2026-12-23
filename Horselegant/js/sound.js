// The sound of the place: birds by day, crickets at night, his hooves in the grass, and small sounds made on
// the spot. Off until the visitor asks for it; the five small files are only loaded then.
window.Sounds = (function () {
    var ctx, out, on = false, noise, air, loops = {}, clips = {}, asked = false, hour = 6.5, foot = 0;
    function wake() {
        if (!ctx) {
            var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
            ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
            noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
            var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            air = ctx.createGain(); air.gain.value = 0; air.connect(out);
        }
        if (ctx.state === 'suspended') ctx.resume();
        return true;
    }
    function puff(at, len, freq, q, vol, type) {
        var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
        s.buffer = noise; s.loop = true; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
        s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02);
    }
    function tone(at, len, from, to, vol, type) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
        o.type = type || 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
    }
    function load(name, file, then) {
        fetch('sound/' + file + '?v=7').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); }).then(function (b) { clips[name] = b; if (then) then(b); }).catch(function () {});
    }
    // A loop: the file repeats itself exactly after so many seconds, so the jump back is never heard.
    function loop(name, long) { return function (b) { var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.4; s.loopEnd = 0.4 + long; g.gain.value = 0; s.connect(g); g.connect(air); s.start(0, 0.4 + Math.random() * long * 0.8); loops[name] = g; scene(hour); }; }
    function fetchAll() { if (asked) return; asked = true; load('meadow', 'meadow.m4a', loop('meadow', 26)); load('night', 'night.m4a', loop('night', 14)); load('steps', 'steps.wav'); load('snort', 'snort.m4a'); load('foal', 'foal.m4a'); }
    // Birds are loudest in the early morning, stop when it gets dark, and then the crickets begin.
    var BIRDS = [[6, 0.9], [8, 1], [11, 0.7], [15, 0.6], [18, 0.75], [19.4, 0.3], [20.3, 0]], CRICKETS = [[18.9, 0], [20.4, 0.9], [22, 1]];
    function level(k, t) { if (t <= k[0][0]) return k[0][1]; for (var i = 1; i < k.length; i++) if (t < k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[k.length - 1][1]; }
    function scene(t) { hour = t; if (!ctx) return; if (loops.meadow) loops.meadow.gain.setTargetAtTime(level(BIRDS, t), ctx.currentTime, 0.7); if (loops.night) loops.night.gain.setTargetAtTime(level(CRICKETS, t), ctx.currentTime, 0.7); }
    function clip(name, vol, from, long, speed, pan) {
        var b = clips[name]; if (!b) return false; var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = speed || 1; g.gain.value = vol; s.connect(g);
        if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
        s.start(0, from || 0, long || b.duration); return true;
    }
    function swell(at, len, freq, vol) { var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at; s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.45); g.gain.linearRampToValueAtTime(0, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02); }
    var turns = 0, S = {
        munch: function () { for (var i = 0; i < 4; i++) { puff(i * 0.27, 0.09, 1900 + Math.random() * 700, 1.2, 0.35); puff(i * 0.27 + 0.05, 0.12, 700, 1, 0.3); } },
        clop: function () { tone(0, 0.07, 420, 170, 0.35, 'triangle'); puff(0, 0.05, 900, 2, 0.25); },
        ding: function () { tone(0, 0.5, 1174, 1170, 0.16); tone(0.13, 0.7, 1568, 1562, 0.16); },
        clink: function () { tone(0, 0.28, 2100 + Math.random() * 500, 1900, 0.07, 'triangle'); tone(0, 0.2, 3300, 3200, 0.03); },
        pop: function () { tone(0, 0.09, 300, 720, 0.2); },
        jump: function () { tone(0, 0.26, 240, 560, 0.14, 'triangle'); },
        knock: function () { tone(0, 0.12, 230, 110, 0.4, 'square'); puff(0, 0.12, 500, 1, 0.4); tone(0.16, 0.1, 190, 100, 0.25, 'square'); },
        cheer: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(i * 0.09, 0.4, f, f, 0.13, 'triangle'); }); },
        brush: function () { swell(0, 0.3, 1500 + Math.random() * 900, 0.13); }, // a hand over his coat
        heart: function () { tone(0, 0.16, 190, 120, 0.3, 'triangle'); tone(0.2, 0.18, 165, 105, 0.24, 'triangle'); if (turns++ % 2 === 0) S.snort(); },
        snort: function () { clip('snort', 0.9, (turns % 4 < 2 ? 0 : 0.8), 0.78, 0.97 + Math.random() * 0.06); },
        foal: function () { clip('foal', 0.7); },
        breath: function () { swell(0, 1.5, 420, 0.09); }
    };
    document.addEventListener('visibilitychange', function () { if (ctx) { if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); } });
    return {
        play: function (n) { if (on && S[n] && wake()) S[n](); },
        scene: function (t) { if (Math.abs(t - hour) > 0.04) scene(t); },
        step: function (pan, vol) { if (on && ctx && clips.steps) { foot = (foot + 1 + Math.floor(Math.random() * 6)) % 8; clip('steps', 1.5 * (vol || 1), foot * 0.4, 0.39, 1, pan); } },
        toggle: function () {
            on = !on; if (on) { if (!wake()) return (on = false); S.pop(); fetchAll(); } if (!ctx) return on;
            air.gain.cancelScheduledValues(ctx.currentTime); air.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, on ? 0.6 : 0.12); return on;
        }
    };
})();

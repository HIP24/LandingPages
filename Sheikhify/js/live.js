// The live parts of the home page: the Sheikh saying his greeting, a talk,
// a chat with his own example answers, the prayer times of the visitor's
// city under a sky that follows them, and Al-Faatiha verse by verse.
// Everything runs in the browser; nothing the visitor picks is sent away.
(function () {
    var root = document.documentElement;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var WORDS = window.SheikhWords, lang = 'en', stops = [], scenes = [];
    var langs = ['en', 'ar', 'tr', 'de', 'fr', 'es', 'it'];
    (navigator.languages || [navigator.language || 'en']).some(function (l) {
        l = l.slice(0, 2).toLowerCase();
        if (langs.indexOf(l) >= 0) { lang = l; return true; }
        return false;
    });

    function $(s, el) { return (el || document).querySelector(s); }
    function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
    function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
    function look() { return root.dataset.theme === 'day' ? 'day' : 'night'; }
    function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
    // Calls back whenever [el] comes into view or leaves it.
    function watch(el, fn, margin) {
        if (!('IntersectionObserver' in window)) { fn(true); return; }
        var o = new IntersectionObserver(function (es) { fn(es[es.length - 1].isIntersecting); }, { rootMargin: margin || '0px' });
        o.observe(el); stops.push(function () { o.disconnect(); });
    }

    // ---- His scene, drawn into the page so his mouth can move ----
    var files = {};
    function file(name) {
        return files[name] || (files[name] = fetch('img/' + name + '.svg' + (window.SiteVersion || '')).then(function (r) {
            if (!r.ok) { delete files[name]; throw new Error(r.status); }
            return r.text();
        }));
    }
    var STEAM = '<g class="steam" fill="none" stroke="#C4D0E2" stroke-width="3.4" stroke-linecap="round">' +
        '<path d="M183,1086c-7,-11 7,-17 0,-30"/><path d="M191,1082c-8,-13 8,-20 0,-36"/><path d="M199,1086c-7,-11 7,-17 0,-30"/></g>';
    var SCENE = ':host{position:absolute;display:block}svg{display:block}:host>svg{width:100%;height:100%}' +
        '.steam path{opacity:0;animation:steam 4.6s ease-in-out infinite}.steam path:nth-child(2){animation-delay:-1.5s}.steam path:nth-child(3){animation-delay:-3.1s}' +
        '@keyframes steam{0%{opacity:0;transform:translateY(8px)}45%{opacity:.5}100%{opacity:0;transform:translateY(-14px)}}' +
        '#s_head,#s_eyebrows{transition:transform .5s cubic-bezier(.3,.7,.3,1);transform-box:view-box}#s_head{transform-origin:390px 520px}' +
        '.nod #s_head{transform:rotate(1.6deg)}.nod #s_eyebrows{transform:translateY(-5px)}' +
        ':host(.still) *{animation-play-state:paused!important}:host(.boxed) #moon,:host(.boxed) #sun{transform:none!important}' +
        '@media (prefers-reduced-motion:reduce){.steam path{animation:none}}';
    function Scene(holder, box, full) { this.holder = holder; this.box = box; this.full = full; this.host = null; scenes.push(this); }
    Scene.prototype.draw = function () {
        var me = this, now = look();
        this.wanted = now;
        return file('hero_' + now).then(function (text) {
            if (me.wanted !== now || !me.holder.isConnected || (me.host && me.look === now)) return;
            var host = make('div', 'alive-scene'), shadow = host.attachShadow({ mode: 'open' });
            shadow.innerHTML = '<style>' + SCENE + '</style>' + text;
            var svg = $('svg', shadow);
            svg.insertAdjacentHTML('beforeend', STEAM);
            if (me.box) {
                svg.setAttribute('viewBox', me.box);
                // More sky and floor than the wide header needs.
                var sky = $('defs ~ rect', shadow); if (sky) { sky.setAttribute('y', -400); sky.setAttribute('height', 1300); }
                var floor = $('#floor_wide rect', shadow); if (floor) floor.setAttribute('height', 1100);
            }
            me.clear(); me.host = host; me.look = now; host.classList.toggle('still', !me.seen); host.classList.toggle('boxed', !!me.box);
            me.holder.appendChild(host); me.holder.classList.add('alive');
        }).catch(function () {});
    };
    Scene.prototype.clear = function () { if (this.host) this.host.remove(); this.host = null; this.holder.classList.remove('alive'); };
    Scene.prototype.see = function (on) { this.seen = on; if (this.host) this.host.classList.toggle('still', !on); };
    Scene.prototype.mouth = function (shape) {
        if (!this.host) return;
        $$('#s_mouths > g', this.host.shadowRoot).forEach(function (g) {
            if (g.id === 's_mouth_' + shape) g.removeAttribute('display'); else g.setAttribute('display', 'none');
        });
    };
    Scene.prototype.nod = function (on) { if (this.host) $('svg', this.host.shadowRoot).classList.toggle('nod', on); };

    // The app's greeting, "Assalamu Alaikum", with the mouth shapes of its
    // sounds (from when, in milliseconds).
    var MOUTH = [[0, 'aei'], [95, 'cdnstxyz'], [175, 'aei'], [235, 'l'], [285, 'aei'], [390, 'bmp'], [460, 'u'], [535, 'aei'], [610, 'l'], [665, 'aei'], [760, 'gk'], [815, 'u'], [880, 'bmp'], [985, 'closed']];
    var voice = null, speaking = null;
    function greet(scene, done) {
        if (speaking) speaking.end();
        if (!voice) { voice = new Audio('sound/greeting.mp3'); voice.preload = 'auto'; }
        var over = false, t0 = performance.now(), last = '';
        var me = speaking = { end: function () {
            if (over) return; over = true; speaking = null; voice.pause();
            scene.mouth('closed'); scene.nod(false); if (window.Ambience) window.Ambience.hush(false);
        } };
        if (window.Ambience) window.Ambience.hush(true);
        voice.currentTime = 0; voice.volume = 1; scene.nod(true);
        var p = voice.play(); if (p && p.catch) p.catch(function () {});
        (function step() {
            if (over) return;
            // The voice leads; without sound (blocked) the clock does.
            var t = voice.currentTime > 0 ? voice.currentTime * 1000 : performance.now() - t0 - 250, shape = 'closed';
            MOUTH.forEach(function (m) { if (t >= m[0]) shape = m[1]; });
            if (shape !== last) { last = shape; scene.mouth(shape); }
            if (t > 1230 || voice.ended || performance.now() - t0 > 4000) { me.end(); if (done) done(); } else requestAnimationFrame(step);
        })();
    }

    function hero(el) {
        var scene = new Scene(el); watch(el, function (on) { scene.see(on); }); scene.draw();
    }

    // ---- Words appearing one after another ----
    function type(el, text, ms, alive, done) {
        el.setAttribute('aria-label', text);
        var words = text.split(' '), i = 0;
        if (reduce) { el.textContent = text; if (done) done(); return; }
        (function next() {
            if (!alive()) return;
            if (i >= words.length) { if (done) done(); return; }
            el.appendChild(make('span', 'w', words[i])); el.appendChild(document.createTextNode(' ')); i++;
            setTimeout(next, ms + words[i - 1].length * 7);
        })();
    }
    var onLang = [];
    function setLang(l) { lang = l; onLang.forEach(function (f) { f(); }); }
    function langRow(box) {
        langs.forEach(function (l) {
            var b = make('button', 'chip glass-control', WORDS[l].name); b.type = 'button'; b.lang = l; b.dataset.l = l;
            b.addEventListener('click', function () { setLang(l); }); box.appendChild(b);
        });
        function mark() { $$('button', box).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.l === lang); }); }
        onLang.push(mark); mark();
    }

    // ---- A talk ----
    function talk(el) {
        var phone = $('.phone', el), scene = new Scene($('.scene', phone), '64 118 640 1390');
        var state = $('.talk-state', phone), time = $('.talk-time', phone), log = $('.talk-log', phone), wave = $('.wave', phone);
        var run = 0, session = 0, on = false, muted = false, shown = true;
        for (var i = 0; i < 19; i++) { var bar = make('i'); bar.style.setProperty('--d', (-Math.random() * 1.4).toFixed(2) + 's'); bar.style.setProperty('--h', (0.35 + 0.65 * Math.sin((i + 0.5) / 19 * Math.PI)).toFixed(2)); wave.appendChild(bar); }
        langRow($('.langs', el));
        watch(phone, function (v) { scene.see(v); if (!v && on) stop(); }); watch(phone, function (v) { if (v && !scene.host) scene.draw(); }, '600px');
        function say(key) { state.textContent = WORDS[lang][key]; state.lang = lang; phone.dataset.state = key; }
        function bubble(cls, text, me, done) {
            var b = make('p', 'say ' + cls); b.lang = lang; b.dir = lang === 'ar' ? 'rtl' : 'ltr'; log.appendChild(b);
            type(b, text, cls === 'mine' ? 90 : 120, function () { return me === run; }, done);
        }
        function example(me) {
            log.textContent = ''; say('listening');
            setTimeout(function () {
                if (me !== run) return;
                bubble('mine', WORDS[lang].q, me, function () { setTimeout(function () {
                    if (me !== run) return;
                    say('speaking'); bubble('his', WORDS[lang].a, me, function () { setTimeout(function () { if (me === run) say(muted ? 'muted' : 'live'); }, 700); });
                }, 700); });
            }, 900);
        }
        function start() {
            var me = ++run, mine = ++session, from = Date.now(); on = true; muted = false;
            phone.classList.add('in-talk'); log.textContent = ''; say('speaking');
            (function tick() {
                if (mine !== session) return;
                var s = Math.floor((Date.now() - from) / 1000); time.textContent = ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2);
                setTimeout(tick, 500);
            })();
            greet(scene, function () { if (me === run) example(me); });
        }
        function stop() { run++; session++; on = false; if (speaking) speaking.end(); phone.classList.remove('in-talk', 'is-muted'); phone.dataset.state = ''; log.textContent = ''; }
        $('.talk-go', phone).addEventListener('click', start);
        $('.talk-end', phone).addEventListener('click', stop);
        $('.talk-mic', phone).addEventListener('click', function () { muted = !muted; this.setAttribute('aria-pressed', muted); phone.classList.toggle('is-muted', muted); say(muted ? 'muted' : 'live'); });
        $('.talk-text', phone).addEventListener('click', function () { shown = !shown; this.setAttribute('aria-pressed', shown); log.hidden = !shown; });
        $('.talk-globe', phone).addEventListener('click', function () { setLang(langs[(langs.indexOf(lang) + 1) % langs.length]); });
        onLang.push(function () { if (on) { if (speaking) speaking.end(); example(++run); } });
        stops.push(function () { run++; session++; on = false; });
    }

    // ---- A chat ----
    function chat(el) {
        var log = $('.chat-log', el), asks = $('.asks', el), run = 0, asked = [], begun = false;
        function list() {
            asks.textContent = ''; asks.dir = lang === 'ar' ? 'rtl' : 'ltr';
            WORDS[lang].chats.forEach(function (c, i) {
                var li = make('li'), b = make('button', 'ask glass-control', c[0]); b.type = 'button'; b.lang = lang;
                b.addEventListener('click', function () { ask(i); }); if (asked.indexOf(i) >= 0) b.classList.add('done');
                li.appendChild(b); asks.appendChild(li);
            });
            $('.chat-input span', el).textContent = WORDS[lang].ask;
        }
        function row(mine) {
            var r = make('div', 'msg ' + (mine ? 'mine' : 'his')), im = make('img'); im.src = mine ? 'img/woman.webp' : 'img/logo_nav.png'; im.alt = ''; im.width = im.height = 34;
            var p = make('p'); p.lang = lang; p.dir = lang === 'ar' ? 'rtl' : 'ltr'; r.appendChild(im); r.appendChild(p); log.appendChild(r); return p;
        }
        function down() { log.scrollTo({ top: log.scrollHeight, behavior: reduce ? 'auto' : 'smooth' }); }
        function ask(i) {
            var me = ++run, c = WORDS[lang].chats[i]; begun = true;
            $$('.dots', log).forEach(function (d) { d.closest('.msg').remove(); });
            if (asked.indexOf(i) < 0) asked.push(i);
            $$('.ask', asks).forEach(function (b, k) { b.classList.toggle('done', asked.indexOf(k) >= 0); });
            row(true).textContent = c[0]; down();
            setTimeout(function () {
                if (me !== run) return;
                var p = row(false); p.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; down();
                setTimeout(function () {
                    if (me !== run) return; p.textContent = '';
                    var keep = setInterval(down, 260);
                    type(p, c[1], 34, function () { if (me === run) return true; clearInterval(keep); return false; }, function () { clearInterval(keep); down(); });
                }, 1100);
            }, 420);
        }
        list(); onLang.push(function () { asked = []; list(); log.textContent = ''; run++; if (begun) ask(0); });
        watch(log, function (on) { if (on && !begun) ask(0); }, '0px 0px -25% 0px');
        langRow($('.langs', el)); stops.push(function () { run++; });
    }

    // ---- Prayer times under their own sky ----
    var NAMES = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'], LABEL = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
    var SHORT = { mwl: 'MWL', ummAlQura: 'Umm al-Qura', diyanet: 'Diyanet' };
    var RENAMED = { Calcutta: 'Kolkata', Katmandu: 'Kathmandu', Kiev: 'Kyiv', Rangoon: 'Yangon', Saigon: 'Ho Chi Minh City', Ho_Chi_Minh: 'Ho Chi Minh City' };
    function fold(s) { return s.toLowerCase().replace(/ı/g, 'i').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function hm(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
    function times(el) {
        var court = $('.court', el), range = $('.sun-slider', el), clock = $('.sky-clock', el), nowB = $('.to-now', el), rows = $('.tablet ol', el), foot = $('.tablet small', el), next = $('.next-prayer', el);
        var city = { name: 'Makkah', cc: 'SA', lat: 21.43, lng: 39.83, zone: 'Asia/Riyadh' }, all = null, T = null, tomorrow = null, m = 720, live = true, sweep = null, seen = false, frame = 0, telling = 0, told = '';
        if (Now.city) city = Now.city;
        var countries; try { countries = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { countries = { of: function (c) { return c; } }; }
        NAMES.forEach(function (n) { var li = make('li'); li.dataset.p = n; li.appendChild(make('span', '', LABEL[n])); li.appendChild(make('b', '', '–')); rows.appendChild(li); });

        function here() { return Date.now() + Prayer.offset(city.zone, Date.now()) * 60000; }
        function nowMinutes() { var d = new Date(here()); return d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60; }
        function work() {
            var d = new Date(here()), n = new Date(here() + 86400000);
            T = Prayer.day(city.lat, city.lng, city.zone, d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
            tomorrow = Prayer.day(city.lat, city.lng, city.zone, n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate());
            $('.city-name', el).textContent = city.name;
            if (T) NAMES.forEach(function (p) { $('[data-p=' + p + '] b', rows).textContent = hm(T[p]); });
            else $$('b', rows).forEach(function (b) { b.textContent = '–'; });
            // The slider's own colours: this city's night, dawn, day and dusk.
            if (T) range.style.setProperty('--track', 'linear-gradient(90deg,' + [['#24367a', 0], ['#24367a', T.fajr], ['#8fa4c9', (T.fajr + T.sunrise) / 2], ['#f4b490', T.sunrise], ['#8fd2ee', T.sunrise + 70], ['#a9def2', T.dhuhr], ['#b9dfe6', T.asr], ['#ffc07a', T.maghrib - 45], ['#d9764f', T.maghrib], ['#7d6a8e', (T.maghrib + Math.min(T.isha, 1440)) / 2], ['#24367a', Math.min(T.isha, 1440)], ['#24367a', 1440]].map(function (c) { return c[0] + ' ' + (c[1] / 14.4).toFixed(1) + '%'; }).join(',') + ')');
            foot.textContent = city.name + ' · ' + d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }) + (T ? ' · ' + SHORT[T.method] : '');
        }
        // The app's sky: night, first light from Fajr, day from sunrise, a
        // golden afternoon from Asr, dusk around Maghrib, night from Isha.
        function ramp(x, a, b) { return b <= a ? (x >= b ? 1 : 0) : clamp((x - a) / (b - a), 0, 1); }
        function paint() {
            if (!T) return;
            var isha = Math.min(T.isha, 1439), day = ramp(m, T.sunrise - 6, T.sunrise + 14) * (1 - ramp(m, T.maghrib - 4, T.maghrib + 12));
            var L = {
                night: 1, day: day,
                dawn: ramp(m, T.fajr - 8, T.fajr + 34) * (1 - ramp(m, T.sunrise, T.sunrise + 20)),
                dusk: ramp(m, T.maghrib - 6, T.maghrib + 8) * (1 - ramp(m, isha - 40, isha + 6)),
                rose: ramp(m, T.sunrise - 4, T.sunrise + 4) * (1 - ramp(m, T.sunrise + 14, T.sunrise + 50)),
                gold: ramp(m, T.asr - 30, T.asr + 25) * day, fire: ramp(m, T.maghrib - 45, T.maghrib - 8) * (1 - ramp(m, T.maghrib + 2, T.maghrib + 20))
            };
            Object.keys(L).forEach(function (k) { court.style.setProperty('--' + k, L[k].toFixed(3)); });
            var u = (m - T.sunrise) / (T.maghrib - T.sunrise), up = u < 0 || u > 1 ? -0.12 : Math.sin(u * Math.PI);
            court.style.setProperty('--sx', (8 + 84 * clamp(u, -0.02, 1.02)).toFixed(2)); court.style.setProperty('--sy', up.toFixed(3));
            var nightLong = 1440 - T.maghrib + T.sunrise, v = ((m - T.maghrib + 1440) % 1440) / nightLong, mu = v > 1 ? -0.2 : Math.pow(Math.sin(v * Math.PI), 0.35);
            court.style.setProperty('--mv', clamp(v, 0, 1).toFixed(3)); court.style.setProperty('--my', mu.toFixed(3));
            var now = m < T.fajr ? 'isha' : m < T.sunrise ? 'fajr' : m < T.dhuhr ? '' : m < T.asr ? 'dhuhr' : m < T.maghrib ? 'asr' : m < T.isha ? 'maghrib' : 'isha';
            $$('li', rows).forEach(function (li) { li.classList.toggle('now', li.dataset.p === now); });
            var then = NAMES.filter(function (p) { return T[p] > m; })[0], left = (then ? T[then] : (tomorrow || T).fajr + 1440) - m, h = Math.floor(left / 60), mi = Math.floor(left % 60);
            next.textContent = (then ? LABEL[then] : 'Fajr') + ' in ' + (h ? h + ' h ' : '') + mi + ' min';
            clock.textContent = hm(Math.floor(m)); range.value = Math.round(m); range.setAttribute('aria-valuetext', hm(Math.floor(m)));
            nowB.hidden = live; birds.day = day;
            clearTimeout(telling); telling = setTimeout(tell, 220);
        }
        // The app's pictures further down show the app at the hour picked here,
        // or in the city picked here; at the visitor's own hour they follow the page.
        function tell() {
            if (sweep || !T || (live && !Now.city && !all)) return;
            var at = live && city === Now.city ? null : Now.moment(T, m);
            if (at !== told) { told = at; if (at || seen) window.AppPictures.at(at); }
        }
        function go(from, to, ms) {
            cancelAnimationFrame(sweep); var t0 = performance.now();
            (function step(n) { var t = clamp((n - t0) / ms, 0, 1), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; m = (from + (to - from) * e) % 1440; paint(); if (t < 1) sweep = requestAnimationFrame(step); else sweep = null; })(t0);
        }
        function toNow(play) {
            live = true; var n = nowMinutes();
            if (!play || reduce || !T) { m = n; paint(); return; }
            var from = play === 'day' ? T.fajr - 40 : m; go(from, n < from ? n + 1440 : n, play === 'day' ? 4200 : 1100);
        }
        range.addEventListener('input', function () { cancelAnimationFrame(sweep); sweep = null; live = false; m = +range.value; paint(); });
        nowB.addEventListener('click', function () { toNow('back'); });
        var beat = setInterval(function () { if (live && !sweep && seen) { m = nowMinutes(); if (m < 1) work(); paint(); } }, 5000); stops.push(function () { clearInterval(beat); });

        // The city: guessed from the visitor's time zone, or searched.
        function load() {
            return all ? Promise.resolve(all) : fetch('data/cities.tsv').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
                var lines = t.split('\n'), zones = lines[0].split('|');
                all = lines.slice(1).map(function (l) { var c = l.split('\t'); return { name: c[0], region: c[1], cc: c[2], lat: +c[3], lng: +c[4], zone: zones[c[5]], find: ' ' + fold(c[0]) + ',' + c[6].replace(/,/g, ', ') }; });
                return all;
            });
        }
        function guess() {
            var zone = ''; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
            var n = zone.split('/').pop(); n = fold((RENAMED[n] || n).replace(/_/g, ' '));
            // Old names of a zone (Asia/Calcutta) mean the same clock.
            var same = function (c) { return c.zone === zone || (Prayer.offset(c.zone, Date.now()) === Prayer.offset(zone, Date.now()) && fold(c.name) === n); };
            return zone && (all.filter(function (c) { return fold(c.name) === n && same(c); })[0] || all.filter(function (c) { return c.zone === zone; })[0]);
        }
        var pick = $('.city-pick', el), box = $('.city-box', el), input = $('input[type=search]', box), found = $('ul', box), none = $('.none', box), at = -1;
        function open(on) { box.hidden = !on; pick.setAttribute('aria-expanded', on); if (on) { input.value = ''; search(); input.focus({ preventScroll: true }); } }
        function choose(c) { city = c; work(); open(false); pick.focus({ preventScroll: true }); toNow('back'); }
        function search() {
            found.textContent = ''; none.hidden = true; at = -1;
            load().then(function (list) {
                var q = fold(input.value.trim()), hits = [];
                if (q) { for (var i = 0; i < list.length && hits.length < 6; i++) if (list[i].find.indexOf(' ' + q) >= 0) hits.push(list[i]); }
                else hits = ['Makkah', 'Istanbul', 'London', 'Berlin', 'Jakarta'].map(function (n) { return list.filter(function (c) { return fold(c.name) === fold(n) || (n === 'Makkah' && c.name === 'Mecca'); })[0]; }).filter(Boolean);
                found.textContent = '';
                hits.forEach(function (c) { var li = make('li'), b = make('button', '', c.name); b.type = 'button'; b.appendChild(make('small', '', (c.region && c.region !== c.name ? c.region + ', ' : '') + countries.of(c.cc))); b.addEventListener('click', function () { choose(c); }); li.appendChild(b); found.appendChild(li); });
                none.hidden = !(q && !hits.length);
            }).catch(function () { none.hidden = false; });
        }
        pick.addEventListener('click', function () { open(box.hidden); }); input.addEventListener('input', search);
        box.addEventListener('keydown', function (e) {
            var bs = $$('button', found);
            if (e.key === 'Escape') { open(false); pick.focus(); }
            else if (e.key === 'Enter' && document.activeElement === input && bs[0]) { e.preventDefault(); bs[0].click(); }
            else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = clamp(at + (e.key === 'ArrowDown' ? 1 : -1), -1, bs.length - 1); (bs[at] || input).focus(); }
        });
        var away = function (e) { if (!box.hidden && !e.target.closest('.city-box, .city-pick')) open(false); };
        document.addEventListener('click', away); stops.push(function () { document.removeEventListener('click', away); });

        // The adhan of the app.
        var adhan = null, play = $('.adhan', el);
        function quiet() { if (adhan) { adhan.pause(); adhan.currentTime = 0; } play.setAttribute('aria-pressed', 'false'); $('span', play).textContent = 'Hear the adhan'; if (window.Ambience) window.Ambience.hush(false); }
        play.addEventListener('click', function () {
            if (adhan && !adhan.paused) { quiet(); return; }
            if (!adhan) { adhan = new Audio('sound/adhan.m4a'); adhan.addEventListener('ended', quiet); }
            if (window.Ambience) window.Ambience.hush(true);
            var p = adhan.play(); if (p && p.catch) p.catch(quiet); play.setAttribute('aria-pressed', 'true'); $('span', play).textContent = 'Stop the adhan';
        });
        stops.push(function () { if (adhan && !adhan.paused) quiet(); });

        // Stars by night, a flock of birds by day.
        var cv = $('canvas', court), g = cv.getContext('2d'), birds = { day: 0, flock: [] }, stars = [];
        for (var i = 0; i < 110; i++) stars.push([Math.random(), Math.pow(Math.random(), 1.5), 0.5 + Math.random() * 1.1, Math.random() * 6]);
        for (i = 0; i < 7; i++) birds.flock.push([i * 26 + Math.random() * 12, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 13 + Math.random() * 7, Math.random() * 6]);
        function sky(now) {
            frame = seen && !reduce ? requestAnimationFrame(sky) : 0;
            var w = court.clientWidth, h = court.clientHeight * 0.52, d = Math.min(window.devicePixelRatio || 1, 2), t = now / 1000;
            if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
            g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
            var lit = +(court.style.getPropertyValue('--dawn') || 0), late = +(court.style.getPropertyValue('--dusk') || 0), dark = (1 - birds.day) * (1 - lit * 0.85) * (1 - late * 0.85);
            if (dark > 0.02) stars.forEach(function (s) { g.globalAlpha = dark * (0.45 + 0.4 * Math.sin(t * 1.1 + s[3])); g.fillStyle = '#fff'; g.beginPath(); g.arc(s[0] * w, s[1] * h * 0.86, s[2], 0, 7); g.fill(); });
            if (birds.day > 0.4) {
                var trip = 34, x = ((t % trip) / trip) * (w + 460) - 230, y = h * 0.2 + Math.sin(t * 0.3) * 12; g.globalAlpha = (birds.day - 0.4) / 0.6 * 0.75; g.strokeStyle = '#2b3a55'; g.lineWidth = 1.8; g.lineCap = 'round';
                birds.flock.forEach(function (b) { var bx = x - b[0], by = y + b[1], f = Math.sin(t * 6 + b[2]) * 4.4; g.beginPath(); g.moveTo(bx - 8, by - f); g.quadraticCurveTo(bx - 3, by - 3.4, bx, by); g.quadraticCurveTo(bx + 3, by - 3.4, bx + 8, by - f); g.stroke(); });
            }
            g.globalAlpha = 1;
        }
        watch(court, function (on) { seen = on; if (on && !frame) { frame = requestAnimationFrame(sky); } });
        stops.push(function () { seen = false; clearTimeout(telling); });
        work(); m = nowMinutes(); paint();
        var played = false;
        watch(court, function (on) { if (on && !all && !Now.city) load().then(function () { var c = guess(); if (c && live) { city = c; work(); if (!sweep) { m = nowMinutes(); paint(); } } }).catch(function () {}); }, '900px');
        watch(court, function (on) { if (on && !played) { played = true; toNow('day'); } }, '0px 0px -35% 0px');
    }

    // ---- Al-Faatiha, verse by verse ----
    function quran(el) {
        var F = window.Fatiha, read = {}, n = 0, stage = $('.verse', el), bar = $('.read-bar i', el), count = $('.read-count', el), part = $('.read-part', el), dots = $('.verse-dots', el), sheet = $('.ask-sheet', el);
        $('.surah-name', el).textContent = F.name;
        F.verses.forEach(function (v, i) { var b = make('button', '', i + 1); b.type = 'button'; b.setAttribute('aria-label', 'Verse ' + (i + 1)); b.addEventListener('click', function () { show(i); }); dots.appendChild(b); });
        function progress() {
            var done = Object.keys(read).length; bar.style.transform = 'scaleX(' + done / 7 + ')'; count.textContent = 'Completed: ' + done + '/7'; part.textContent = (done === 7 ? '100' : (done / 7 * 100).toFixed(2).replace('.00', '')) + '%';
            $$('button', dots).forEach(function (b, i) { b.classList.toggle('read', !!read[i]); if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
            $('.mark', el).setAttribute('aria-pressed', !!read[n]); el.classList.toggle('all-read', done === 7);
        }
        function show(i) {
            var dir = i >= n ? 1 : -1; n = i; sheet.hidden = true; var v = F.verses[i];
            $('.verse-no', el).textContent = i + 1; $('.ar', stage).textContent = v[0]; $('.tl', stage).textContent = v[1]; $('.en', stage).textContent = v[2]; progress();
            if (!reduce && stage.animate) stage.animate([{ opacity: 0, transform: 'translateX(' + 26 * dir + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
        $('.mark', el).addEventListener('click', function () { if (read[n]) { delete read[n]; progress(); return; } read[n] = true; progress(); if (n < 6) { var k = n; setTimeout(function () { if (n === k && read[k]) show(k + 1); }, 420); } });
        $('.prev', el).addEventListener('click', function () { show((n + 6) % 7); }); $('.next', el).addEventListener('click', function () { show((n + 1) % 7); });
        $('.ask-verse', el).addEventListener('click', function () { $('.sheet-title', sheet).textContent = 'Ask Sheikh: Al-Faatiha, Verse ' + (n + 1); $('.sheet-q', sheet).textContent = 'Sheikh, can you please explain Surah Al-Faatiha ayat ' + (n + 1) + '?'; sheet.hidden = false; $('a', sheet).focus({ preventScroll: true }); });
        $('.sheet-close', el).addEventListener('click', function () { sheet.hidden = true; $('.ask-verse', el).focus(); });
        $$('[data-text]', el).forEach(function (c) { c.addEventListener('change', function () { $('.' + c.dataset.text, stage).hidden = !c.checked; }); });
        $('.text-size', el).addEventListener('input', function () { stage.style.setProperty('--size', this.value / 100); });
        show(0);
    }

    var parts = { hero: hero, talk: talk, chat: chat, times: times, quran: quran };
    window.Live = {
        start: function () {
            stops.forEach(function (f) { f(); }); stops = []; scenes = []; onLang = [];
            // One part failing leaves the others running.
            $$('[data-live]').forEach(function (el) { try { parts[el.dataset.live](el); } catch (e) { console.error(e); } });
        },
        // Day or night: the pictures under the live scenes change at once;
        // the live ones follow when the change is over.
        look: function () {
            if (speaking) speaking.end();
            scenes.forEach(function (s) { if (!s.host) return; if (s.box) { s.draw(); return; } s.clear(); setTimeout(function () { s.draw(); }, 1500); });
        }
    };
    window.Live.start();
})();

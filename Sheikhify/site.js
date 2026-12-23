// The day and night looks, background sounds, "Get the app" going to the
// visitor's store, and sections fading in as they come into view. The hero
// is the app's scene as SVG (img/hero_*.svg), animated inside itself.
(function () {
    // The version in this file's own address (site.js?v=1) goes on to the
    // scripts and scenes it loads, so new and old files never meet.
    var own = document.currentScript.src, at = own.indexOf('?');
    var version = window.SiteVersion = at < 0 ? '' : own.slice(at);
    var root = document.documentElement;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The app's pictures show the app as it looks at that time of day: now
    // where the visitor is, or where the sun is pulled to in the prayer times
    // (js/live.js). The day and night switch picks the matching one.
    var NAMES = { fajr: 'at Fajr', sunrise: 'after sunrise', dhuhr: 'at Dhuhr', asr: 'at Asr', sunset: 'before sunset', maghrib: 'at Maghrib', isha: 'at Isha' };
    var pulled = null, shown = '';
    function pictures() {
        var look = root.dataset.theme === 'day' ? 'day' : 'night', now = Now.now();
        var at = pulled || (Now.look(now) === look ? now : look === 'day' ? 'dhuhr' : 'isha');
        if (at === shown) return;
        shown = root.dataset.moment = at; // the chat to try out takes its colours from it (style.css)
        document.querySelectorAll('.app-time').forEach(function (e) { e.textContent = NAMES[at]; });
        document.querySelectorAll('img[data-app]').forEach(function (img) {
            var src = 'img/app/' + img.dataset.app + '_' + at + '.webp', box = img.getBoundingClientRect();
            if (img.getAttribute('src') === src) return;
            // In view the old one stays until the new one is there.
            if (box.bottom < 0 || box.top > innerHeight || !img.complete) { img.src = src; return; }
            var next = new Image(); next.onload = next.onerror = function () { if (shown === at) img.src = src; }; next.src = src;
        });
    }
    window.AppPictures = { at: function (moment) { pulled = moment; pictures(); } };

    function show(look) {
        root.dataset.theme = look;
        // The browser's own bars go with the sky.
        document.querySelector('meta[name=theme-color]').content = look === 'day' ? '#95d4ef' : '#12204b';
        pictures();
        if (sound.playing) sound.crossfade(look);
        if (window.Live) window.Live.look(look);
    }

    // Background sounds: the app's own day and night ambience, quiet, off
    // until the visitor turns them on.
    var sound = (function () {
        var level = 0.25;
        var tracks = { day: new Audio('sound/ambience_day.m4a'), night: new Audio('sound/ambience_night.m4a') };
        Object.keys(tracks).forEach(function (k) {
            tracks[k].loop = true;
            tracks[k].preload = 'none';
            tracks[k].volume = 0;
        });
        var fades = {};
        function fade(track, to, ms, done) {
            cancelAnimationFrame(fades[track.src]);
            var from = track.volume, start = performance.now();
            (function step(now) {
                // A frame's time can be a touch before [start]: kept in 0..1.
                var t = Math.max(0, Math.min(1, (now - start) / ms));
                track.volume = Math.max(0, Math.min(1, from + (to - from) * t));
                if (t < 1) fades[track.src] = requestAnimationFrame(step);
                else if (done) done();
            })(start);
        }
        var api = {
            playing: false,
            start: function () {
                var t = tracks[root.dataset.theme === 'day' ? 'day' : 'night'];
                var p = t.play();
                if (p && p.catch) p.catch(function () {});
                fade(t, level, 1200);
                api.playing = true;
            },
            stop: function () {
                Object.keys(tracks).forEach(function (k) {
                    var t = tracks[k];
                    fade(t, 0, 500, function () { t.pause(); });
                });
                api.playing = false;
            },
            crossfade: function (look) {
                var on = tracks[look], off = tracks[look === 'day' ? 'night' : 'day'];
                var p = on.play();
                if (p && p.catch) p.catch(function () {});
                fade(on, level, 1500);
                fade(off, 0, 1500, function () { off.pause(); });
            },
            // Quieter while the Sheikh speaks or the adhan plays.
            hush: function (on) {
                if (api.playing) fade(tracks[root.dataset.theme === 'day' ? 'day' : 'night'], on ? 0.03 : level, 500);
            },
            pauseAll: function () { Object.keys(tracks).forEach(function (k) { tracks[k].pause(); }); }
        };
        return api;
    })();

    window.Ambience = sound;

    // The home page's live parts (js/live.js), loaded only where there are any.
    function live() {
        if (!document.querySelector('[data-live]')) return;
        if (window.Live) { window.Live.start(); return; }
        ['js/words.js', 'js/live.js'].forEach(function (src) {
            var el = document.createElement('script');
            el.src = src + version;
            el.async = false;
            document.head.appendChild(el);
        });
    }

    // Off on every visit: browsers only let sound start from a tap or click,
    // so the switch never shows it on while it is silent.
    var soundButtons = document.querySelectorAll('.sound-toggle');
    soundButtons.forEach(function (button) {
        button.addEventListener('click', function (e) {
            e.stopPropagation();
            var on = !sound.playing;
            soundButtons.forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
            if (on) sound.start(); else sound.stop();
        });
    });
    // Quiet while the page is in the background.
    document.addEventListener('visibilitychange', function () {
        if (!sound.playing) return;
        if (document.hidden) sound.pauseAll();
        else sound.start();
    });

    show(root.dataset.theme === 'day' ? 'day' : 'night');
    live();

    // The switch: the new look sweeps over the old with a soft edge (see
    // style.css); without view transitions, the scene cross-fades.
    document.querySelectorAll('.theme-toggle').forEach(function (button) {
        button.addEventListener('click', function () {
            var look = root.dataset.theme === 'day' ? 'night' : 'day';
            // For this visit: the next one follows the sky again.
            try { sessionStorage.setItem('sheikhify-theme', look); } catch (e) {}
            pulled = null;
            if (!document.startViewTransition || reduce) {
                show(look);
                return;
            }
            // Day rises from below like the sun coming up; night comes down
            // from above like dusk.
            root.dataset.going = look === 'day' ? 'up' : 'down';
            var t = document.startViewTransition(function () { show(look); });
            // A transition the browser cancels (a hidden tab) still shows
            // the new look; nothing to report.
            var done = function () { delete root.dataset.going; };
            t.ready.catch(function () {});
            t.finished.then(done, done);
        });
    });

    // Left open, the page goes on with the day, unless the visitor picked a look.
    function follow() {
        if (document.hidden) return;
        var picked = null; try { picked = sessionStorage.getItem('sheikhify-theme'); } catch (e) {}
        var look = Now.look(Now.now());
        if (!picked && look !== root.dataset.theme) show(look); else pictures();
    }
    setInterval(follow, 60000);
    document.addEventListener('visibilitychange', follow);

    // "Get the app": straight to the store on iPhone, iPad, Mac and Android,
    // to the download box anywhere else.
    var ua = navigator.userAgent || '';
    var apple = /iPhone|iPad|iPod|Macintosh/.test(ua);
    var android = /Android/.test(ua);
    document.querySelectorAll('.nav-get').forEach(function (link) {
        if (android) link.href = 'https://play.google.com/store/apps/details?id=com.sheikhify.app';
        else if (apple) link.href = 'https://apps.apple.com/app/id6760123606';
    });

    // Sections fade in as they come into view.
    var seen = !reduce && 'IntersectionObserver' in window
        ? new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) {
                    e.target.classList.add('shown');
                    seen.unobserve(e.target);
                }
            });
        }, { threshold: 0.05, rootMargin: '0px 0px -5% 0px' })
        : null;
    function reveal() {
        document.querySelectorAll('.reveal:not(.shown)').forEach(function (el) {
            if (seen) seen.observe(el); else el.classList.add('shown');
        });
    }
    reveal();

    // Moving between the site's pages swaps only their content, so the
    // background sounds play on without a break (a full page load would
    // stop them, and browsers let them start again only from a tap).
    var pages = /\/(index|privacy|terms|delete-account)\.html$|\/$/;
    function inSite(url) {
        return url.origin === location.origin && pages.test(url.pathname) &&
            url.pathname.replace(/[^/]*$/, '') === location.pathname.replace(/[^/]*$/, '');
    }
    function land(url) {
        var target = url.hash && document.getElementById(url.hash.slice(1));
        // At once, as a page load would, not with the page's smooth scrolling.
        if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' });
        else window.scrollTo({ top: 0, behavior: 'instant' });
    }
    var shownPath = location.pathname;
    function go(url, push) {
        fetch(url.href).then(function (r) {
            if (!r.ok) throw new Error(r.status);
            return r.text();
        }).then(function (html) {
            var next = new DOMParser().parseFromString(html, 'text/html');
            document.title = next.title;
            ['main', 'footer'].forEach(function (tag) {
                var now = document.querySelector(tag), then = next.querySelector(tag);
                if (now && then) now.replaceWith(then);
            });
            // The bar stays (with the sound and look switches); only which
            // page it marks as open changes.
            var file = url.pathname.split('/').pop() || 'index.html';
            document.querySelectorAll('.nav-links a').forEach(function (a) {
                var href = a.getAttribute('href').split('#')[0];
                if (href === file && file !== 'index.html') a.setAttribute('aria-current', 'page');
                else a.removeAttribute('aria-current');
                // Links back to the home page from another page, and the
                // other way round.
                var hash = a.getAttribute('href').split('#')[1];
                if (hash) a.setAttribute('href', (file === 'index.html' ? '' : 'index.html') + '#' + hash);
            });
            if (push) history.pushState({}, '', url.href);
            shownPath = url.pathname;
            shown = ''; pulled = null;
            show(root.dataset.theme === 'day' ? 'day' : 'night');
            reveal();
            live();
            land(url);
        }).catch(function () { location.href = url.href; });
    }
    document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest && e.target.closest('a[href]');
        if (!a || a.target || a.hasAttribute('download')) return;
        var url = new URL(a.href, location.href);
        if (!inSite(url)) return;
        // A link to a part of the page already open just scrolls there.
        if (url.pathname === location.pathname && url.hash) return;
        e.preventDefault();
        go(url, true);
    });
    // Back and forward: another page is fetched; within the page shown, the
    // browser scrolls by itself.
    window.addEventListener('popstate', function () {
        if (location.pathname !== shownPath) go(new URL(location.href), false);
    });
})();

// Prayer times for a city and a day, worked out in the browser the way the
// app's source (AlAdhan) does it: Diyanet's rules in Turkey, Umm al-Qura's
// in Arabia, the Muslim World League's everywhere else, and the
// angle-based night in the far north. Nothing is sent anywhere.
(function (root) {
    var D = Math.PI / 180;
    function sin(x) { return Math.sin(x * D); }
    function cos(x) { return Math.cos(x * D); }
    function fix(x, n) { x -= n * Math.floor(x / n); return x < 0 ? x + n : x; }

    function sun(jd) {
        var d = jd - 2451545, g = fix(357.529 + 0.98560028 * d, 360), q = fix(280.459 + 0.98564736 * d, 360);
        var L = fix(q + 1.915 * sin(g) + 0.02 * sin(2 * g), 360), e = 23.439 - 0.00000036 * d;
        var ra = Math.atan2(cos(e) * sin(L), cos(L)) / D / 15;
        return { dec: Math.asin(sin(e) * sin(L)) / D, eqt: q / 15 - fix(ra, 24) };
    }

    // The app's method for each region (PrayerTimesService.methodFor).
    function methodFor(lat, lng) {
        if (lat >= 35.8 && lat <= 42.2 && lng >= 25.6 && lng <= 44.9) return 'diyanet';
        if (lat >= 12 && lat <= 32 && lng >= 34 && lng <= 60) return 'ummAlQura';
        return 'mwl';
    }

    // How many minutes the zone is ahead of UTC at a moment.
    function offset(zone, at) {
        var p = {};
        new Intl.DateTimeFormat('en-US', {
            timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
            hour: 'numeric', minute: 'numeric', second: 'numeric'
        }).formatToParts(at).forEach(function (x) { p[x.type] = +x.value; });
        return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(at / 1000) * 1000) / 60000);
    }

    function ramadan(at) {
        try {
            return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', timeZone: 'UTC' })
                .formatToParts(at).some(function (x) { return x.type === 'month' && x.value === '9'; });
        } catch (e) { return false; }
    }

    // Minutes after midnight, on the city's clock.
    function day(lat, lng, zone, y, m, d) {
        var noon = Date.UTC(y, m - 1, d, 12), method = methodFor(lat, lng);
        var jd = noon / 86400000 + 2440587.5 - 0.5 - lng / 360, tz = offset(zone, noon) / 60;
        function mid(t) { return fix(12 - sun(jd + t).eqt, 24); }
        function at(angle, t, before) {
            var dec = sun(jd + t).dec;
            var h = Math.acos((-sin(angle) - sin(dec) * sin(lat)) / (cos(dec) * cos(lat))) / D / 15;
            return mid(t) + (before ? -h : h);
        }
        // The sun's place for Asr is taken as AlAdhan takes it, so the page
        // and the app show the same minute.
        function asr(t) {
            var dec = sun(jd + t).dec;
            return at(-Math.atan(1 / (1 + Math.tan(Math.abs(lat - dec) * D))) / D, 0);
        }
        var A = { mwl: [18, 17], diyanet: [18, 17], ummAlQura: [18.5, 0] }[method];
        var rise = at(0.833, 6 / 24, true), set = at(0.833, 18 / 24), night = 24 - (set - rise);
        var fajr = at(A[0], 5 / 24, true), isha = A[1] ? at(A[1], 18 / 24) : set + (ramadan(noon) ? 2 : 1.5);
        // Where the sun never sinks deep enough, a share of the night.
        if (!(rise - fajr <= A[0] / 60 * night)) fajr = rise - A[0] / 60 * night;
        if (A[1] && !(isha - set <= A[1] / 60 * night)) isha = set + A[1] / 60 * night;
        var t = { fajr: fajr, sunrise: rise, dhuhr: mid(0.5), asr: asr(13 / 24), maghrib: set, isha: isha };
        var add = method === 'diyanet' ? { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 } : {};
        Object.keys(t).forEach(function (k) { t[k] = Math.round((t[k] + tz - lng / 15) * 60) + (add[k] || 0); });
        t.method = method;
        return isNaN(t.sunrise) ? null : t;
    }

    root.Prayer = { day: day, offset: offset, methodFor: methodFor };
})(typeof window === 'undefined' ? globalThis : window);

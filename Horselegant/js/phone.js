// The app on the page: the same screens, words, icons and colours as the real
// one, with a small stable in it that the visitor can use. Words come from the
// app's own translations (js/words/*.js). home.js decides which screen a scroll
// step opens; everything the visitor taps is handled here.
(function () {
    'use strict';
    var P = window.Phone = {}, W = window.HorseWords = window.HorseWords || {};
    var LANGS = [['en', 'English'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['pt', 'Português'], ['ru', 'Русский'], ['sv', 'Svenska'], ['tr', 'Türkçe'], ['ar', 'العربية']];
    var el, view, over, push, bar, hook = {}, today = new Date(); today.setHours(12, 0, 0, 0);
    var S = { lang: 'en', tab: 'home', pages: [], sheet: null, agenda: 'today', list: 'all', plan: 'calendar', breed: 'active', pick: 0, month: 0, dark: false, cur: 'EUR', temp: 'C', kilo: true, bell: true, open: false, clock: 390, used: false };
    var F = {}, uid = 100;

    // ---------------------------------------------------------------- words
    function T(k, v) {
        var s = (W[S.lang] && W[S.lang][k]) || W.en[k] || k; v = v || {};
        s = s.replace(/\{(\w+), plural,((?:\s*(?:=\d+|\w+)\{(?:[^{}]|\{[^{}]*\})*\})+)\s*\}/g, function (m, name, body) {
            var n = v[name], rule = new Intl.PluralRules(S.lang).select(n), got = {}; body.replace(/(=\d+|\w+)\{((?:[^{}]|\{[^{}]*\})*)\}/g, function (x, key, text) { got[key] = text; return x; });
            return got['=' + n] || got[rule] || got.other || '';
        });
        return s.replace(/\{(\w+)\}/g, function (m, name) { return v[name] === undefined ? m : v[name]; });
    }
    function safe(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function loc() { return S.lang === 'en' ? 'en-US' : S.lang; }
    function day(n) { var d = new Date(today); d.setDate(d.getDate() + n); return d; }
    function gap(a, b) { return Math.round((b - a) / 864e5); }
    function short(d) { return d.toLocaleDateString(loc(), { month: 'short', day: 'numeric' }); }
    function long(d) { return d.toLocaleDateString(loc(), { month: 'short', day: 'numeric', year: 'numeric' }); }
    function hour(m) { return new Date(2026, 0, 1, Math.floor(m / 60), m % 60).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' }); }
    function money(n) { return new Intl.NumberFormat(loc(), { style: 'currency', currency: S.cur, minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n); }
    function deg(c) { return Math.round(S.temp === 'C' ? c : c * 1.8 + 32) + '°'; }
    function kg(n) { return S.kilo ? n + ' kg' : Math.round(n * 2.2046) + ' lb'; }

    // ---------------------------------------------------------------- the stable
    var horses = [
        { id: 'me', name: 'Biscuit', sex: 'gelding', breed: 'Warmblood', coat: 'Chestnut', born: -1610, tall: 160, kg: [496, 503, 509, 512, 517, 520] },
        { id: 'bella', name: 'Bella', sex: 'mare', breed: 'Arabian', coat: 'Grey', born: -3420, tall: 152, kg: [438, 442, 449, 458, 469, 479] },
        { id: 'thunder', name: 'Thunder', sex: 'stallion', breed: 'Thoroughbred', coat: 'Bay', born: -4210, tall: 165, kg: [535, 540, 546, 550, 555, 558] }
    ];
    var FOOD = { hay: 'food_hay', oats: 'food_oats', alfalfa: 'food_alfalfa', grain: 'food_grain', supplements: 'food_supplements', treats: 'food_treats' };
    var CARE = { vaccine: 'vaccination', allergies: 'record_type_allergy', farrier: 'record_type_farrier', dental: 'record_type_dentist', dewormer: 'record_type_deworming', veterinarian: 'record_type_veterinary' };
    var CAT = { farrier: 'farrier', veterinarian: 'record_type_veterinary', dental: 'record_type_dentist', vaccine: 'vaccination', dewormer: 'record_type_deworming', training: 'training', food: 'feeding', transport: 'transport', tackequipment: 'tackEquipment', barnBoarding: 'barnBoarding', general: 'general' };
    var PAPER = { 'health-certificate': 'document_type_health_certificate', coggins: 'document_type_coggins', 'insurance-policy': 'document_type_insurance', registration: 'document_type_registration' };
    var RIDE = { hack: 'activity_hack', lesson: 'activity_lesson', dressage: 'activity_dressage_schooling', jumping: 'activity_jumping' };
    var EVERY = [['', 'ends_never'], ['7', 'week'], ['14', 'recurrence_2_weeks'], ['m1', 'month'], ['42', 'recurrence_6_weeks_farrier'], ['m2', 'recurrence_2_months'], ['m6', 'recurrence_6_months'], ['m12', 'year']];
    var EVERY_TEXT = { 1: 'daily', 7: 'weekly', 14: 'every_2_weeks', m1: 'monthly', 42: 'every_6_weeks', m2: 'every_2_months', m6: 'every_6_months', m12: 'yearly' };
    var feeds = [['me', 'hay', '6 kg', 450], ['me', 'oats', '2 kg', 465], ['me', 'supplements', '30 g', 470], ['me', 'treats', '1 carrot', 1050], ['bella', 'hay', '8 kg', 450], ['bella', 'alfalfa', '2 kg', 1080], ['thunder', 'hay', '7 kg', 450], ['thunder', 'grain', '2 kg', 480]].map(function (f) { return { id: uid++, horse: f[0], type: f[1], much: f[2], at: f[3] }; });
    var care = [['me', 'vaccine', 'Flu and tetanus', -41, 'Dr. Weber'], ['me', 'allergies', 'Dust', -96, 'Soak the hay'], ['me', 'farrier', 'Trim and new shoes', -33, 'All four'], ['me', 'dental', 'Yearly check', -122, 'No sharp edges'], ['me', 'dewormer', 'Spring round', -71, 'Weighed first'], ['me', 'veterinarian', 'Check-up', -160, 'Healthy'],
        ['bella', 'veterinarian', 'Pregnancy check', -20, 'All good'], ['bella', 'vaccine', 'Flu and tetanus', -60, ''], ['thunder', 'farrier', 'Trim', -18, 'Barefoot'], ['thunder', 'vaccine', 'Flu and tetanus', -44, '']].map(function (r) { return { id: uid++, horse: r[0], type: r[1], name: r[2], on: r[3], note: r[4] }; });
    var plans = [['event', 'veterinarian', 'bella', 0, 600, '', 1, 'high'], ['task', 'farrier', 'me', 0, 960, '42', 1, 'medium'], ['event', 'training', 'thunder', 0, 1020, '7', 1, 'low'], ['task', 'dewormer', 'me', 4, 540, 'm2', 1, 'medium'], ['event', 'dental', 'thunder', 9, 660, 'm12', 1, 'medium'], ['task', 'vaccine', 'bella', 15, 570, 'm6', 1, 'high'], ['event', 'transport', 'thunder', 19, 480, '', 1, 'medium'], ['task', 'tackequipment', 'me', -2, 1080, '', 0, 'low']]
        .map(function (p) { return { id: uid++, kind: p[0], cat: p[1], horse: p[2], on: p[3], at: p[4], every: p[5], bell: p[6], weight: p[7] }; });
    var bills = [['food', 'me', 120, -1], ['farrier', 'me', 95, -33], ['veterinarian', 'bella', 90, -20], ['barnBoarding', '', 380, -6], ['tackequipment', 'me', 39, -9], ['transport', 'thunder', 60, -12]].map(function (b) { return { id: uid++, cat: b[0], horse: b[1], sum: b[2], on: b[3] }; });
    var papers = [['health-certificate', 'Travel certificate', 8], ['coggins', 'Coggins, last year', -5], ['insurance-policy', 'Liability insurance', 211], ['registration', 'Horse passport', null]].map(function (p) { return { id: uid++, type: p[0], name: p[1], until: p[2] }; });
    var rides = [['me', 'hack', 30, -1], ['me', 'dressage', 60, -3], ['me', 'lesson', 45, -6], ['me', 'jumping', 45, -8], ['me', 'hack', 50, -11], ['me', 'dressage', 55, -14], ['thunder', 'jumping', 45, -2]].map(function (r) { return { id: uid++, horse: r[0], type: r[1], min: r[2], on: r[3] }; });
    var foal = { bred: -331, scans: [-316, -303, -30], born: null };
    var inbox = [], done = {};
    // The week ahead: night, day, sky. Risk by the app's own rule (lib/utils/laminitis_risk.dart).
    var week = [[8, 18, 'sun'], [9, 19, 'part'], [7, 17, 'cloud'], [3, 15, 'sun'], [4, 13, 'cloud'], [-1, 9, 'sun'], [8, 18, 'part']].map(function (d) {
        var why = []; if (d[0] <= 0) why.push('laminitis_reason_hard_freeze'); if (d[0] <= 5 && d[2] === 'sun') why.push('laminitis_reason_cold_sunny');
        var level = why.length ? 'high' : d[0] <= 5 ? 'medium' : 'low'; if (level === 'medium') why.push('laminitis_reason_cold_night'); why.push(level === 'low' ? 'laminitis_risk_low_desc' : 'laminitis_advice_' + level);
        return { lo: d[0], hi: d[1], sky: d[2], level: level, why: why };
    });

    function horseOf(id) { return horses.filter(function (h) { return h.id === id; })[0]; }
    function face(id) { return id === 'me' ? hook.portrait('s') : 'img/herd/' + id + '_s.webp'; }
    function photo(id) { return id === 'me' ? hook.portrait('l') : 'img/herd/' + id + '.webp'; }
    function occurs(p, n) {
        var k = n - p.on; if (k < 0) return false; if (!p.every) return k === 0;
        if (p.every[0] !== 'm') return k % +p.every === 0;
        var a = day(p.on), b = day(n), m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(); return a.getDate() === b.getDate() && m % +p.every.slice(1) === 0;
    }
    function dueOn(n, id) { return plans.filter(function (p) { return occurs(p, n) && (!id || p.horse === id); }).sort(function (a, b) { return a.at - b.at; }); }
    function late() { return plans.filter(function (p) { return p.kind === 'task' && p.on < 0 && !p.every && !done[p.id + ':' + p.on]; }); }

    // ---------------------------------------------------------------- parts
    var SVG = { back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', next: '<path d="M9.500 6l6 6-6 6"/>', prev: '<path d="M14.500 6l-6 6 6 6"/>', down: '<path d="M6 9.500l6 6 6-6"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', pen: '<path d="M5 19l1-4L16.500 4.500l3 3L9 18z"/>', pin: '<path d="M12 21c4.500-4.700 6.700-8 6.700-11A6.700 6.700 0 0 0 5.300 10c0 3 2.200 6.300 6.700 11z"/><circle cx="12" cy="10" r="2.300"/>', tick: '<path d="M6 12.500l4 4 8-9"/>', swap: '<path d="M8 9.500l4-4 4 4M8 14.500l4 4 4-4"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.200M12 18.800V21M3 12h2.200M18.800 12H21M5.600 5.600l1.600 1.600M16.800 16.800l1.600 1.600M5.600 18.400l1.600-1.600M16.800 7.200l1.600-1.600"/>', cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 11.500 3.300 3.300 0 0 0 7 18z"/>', part: '<circle cx="8.500" cy="8.500" r="3"/><path d="M8.500 2.500v1M2.500 8.500h1M4.300 4.300l.7.7M12.700 4.300l-.7.7"/><path d="M9.500 19h8a3.300 3.300 0 0 0 .4-6.600A5 5 0 0 0 8.500 13.600 2.800 2.800 0 0 0 9.500 19z"/>' };
    function svg(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (/back|next|prev/.test(n) ? ' class="way"' : '') + '>' + SVG[n] + '</svg>'; }
    function ic(n) { return '<img src="img/app/' + n + '.webp" alt="" draggable="false">'; }
    function chip(icon, text, cls) { return '<span class="chip ' + (cls || '') + '">' + (icon ? ic(icon) : '') + '<span>' + text + '</span></span>'; }
    function who(id, weight) { return '<span class="chip who">' + (weight ? '<i class="dot ' + weight + '"></i>' : '') + (id ? '<img src="' + face(id) + '" alt="">' : ic('general')) + '<span>' + safe(id ? horseOf(id).name : T('general')) + '</span></span>'; }
    function card(icon, title, chips, note, side, act) { var tag = act ? 'button' : 'div'; return '<' + tag + ' class="card row"' + (act ? ' type="button" data-do="' + act + '"' : '') + '><span class="tile">' + ic(icon) + '</span><span class="mid"><b>' + title + '</b><span class="chips">' + chips + '</span>' + (note ? '<small>' + safe(note) + '</small>' : '') + '</span>' + (side || '') + '</' + tag + '>'; }
    function seg(key, list) { return '<div class="seg">' + list.map(function (o) { return '<button type="button" data-do="set|' + key + '|' + o[0] + '" aria-pressed="' + (S[key] === o[0]) + '">' + (o[2] || '') + '<span>' + T(o[1]) + '</span></button>'; }).join('') + '</div>'; }
    function add(text, act, hint) { return '<button type="button" class="add' + (hint ? ' hint' : '') + '" data-do="' + act + '">' + svg('plus') + T(text) + '</button>'; }
    function fab(text, act, hint) { return '<button type="button" class="fab' + (hint ? ' hint' : '') + '" data-do="' + act + '">' + svg('plus') + T(text) + '</button>'; }
    function field(icon, label, inner) { return '<label class="field">' + ic(icon) + '<span><small>' + label + '</small>' + inner + '</span></label>'; }
    function select(name, list, now) { return '<select data-f="' + name + '">' + list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === now ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
    function pairs(o) { return Object.keys(o).map(function (k) { return [k, T(o[k])]; }); }
    function empty(k) { return '<p class="none">' + T(k) + '</p>'; }
    function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function clockIn(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
    function planCard(p, n) {
        var key = p.id + ':' + n, on = done[key], every = EVERY_TEXT[p.every];
        return '<div class="card row' + (on ? ' struck' : '') + '"><span class="tile">' + ic(p.cat) + '</span><span class="mid"><b>' + T(CAT[p.cat]) + '</b><span class="chips">' + who(p.horse, p.weight) + chip('date', n ? short(day(n)) : T('today'), n < 0 ? 'late' : '') + (every ? chip('recurring', T(every)) : '') + (p.bell ? chip('notifications', '', 'solo') : '') + '</span></span>'
            + (p.kind === 'task' ? '<button type="button" class="tick" data-do="tick|' + key + '" aria-pressed="' + !!on + '" aria-label="' + T('is_completed') + '">' + svg('tick') + '</button>' : '<span class="at">' + hour(p.at) + '</span>') + '</div>';
    }

    // ---------------------------------------------------------------- screens
    var VIEW = {
        home: function () {
            var rows = S.agenda === 'today' ? dueOn(0).map(function (p) { return [p, 0]; }) : S.agenda === 'overdue' ? late().map(function (p) { return [p, p.on]; }) : [0, 1, 2, 3, 4, 5, 6].reduce(function (a, n) { return a.concat(dueOn(n).map(function (p) { return [p, n]; })); }, []);
            var lateN = late().length, unread = inbox.filter(function (m) { return !m.read; }).length;
            return '<div class="top"><div class="brandbar">' + '<img src="img/logo_nav.webp" alt=""><b>Horselegant</b><em>' + T('free_label') + '</em></div><button type="button" class="bellbar" data-do="bell" aria-label="' + T('notifications') + '">' + ic('notifications') + (unread ? '<i>' + unread + '</i>' : '') + '</button></div>'
                + '<div class="scroll"><div class="hi" data-greet>' + hello() + '</div><div class="line"><span>' + today.toLocaleDateString(loc(), { weekday: 'long', month: 'long', day: 'numeric' }) + '</span><span>' + svg('pin') + 'Vienna</span></div>'
                + '<button type="button" class="weather hint" data-do="sheet|forecast"><i class="disc"></i><img class="c1" src="img/sky/deck_1.webp" alt=""><img class="c2" src="img/sky/fair_3.webp" alt=""><b data-clock>' + hour(S.clock) + '</b><strong>' + deg(week[0].hi) + S.temp + '</strong><span class="risk"><img src="img/app/hoof.webp" alt=""><i class="dot low"></i>' + T('laminitis_risk_low') + '</span></button>'
                + '<div class="cap">' + T('horstories_title') + '</div><div class="stories">' + horses.map(function (h) { return '<button type="button" data-do="story|' + h.id + '"><img src="' + face(h.id) + '" alt=""><span>' + safe(h.name) + '</span></button>'; }).join('') + '</div>'
                + '<div class="cap">' + T('agenda') + '</div><div class="card agenda">' + seg('agenda', [['today', 'today', ic('day')], ['week', 'this_week', ic('week')], ['overdue', 'overdue', lateN ? '<i class="num">' + lateN + '</i>' : '']])
                + (rows.length ? rows.map(function (r) { var p = r[0]; return '<div class="ag' + (done[p.id + ':' + r[1]] ? ' struck' : '') + '"><span class="tile s">' + ic(p.cat) + '</span>' + who(p.horse, p.weight) + '<b>' + T(CAT[p.cat]) + '</b><span class="at">' + (r[1] ? short(day(r[1])) : hour(p.at)) + '</span></div>'; }).join('') : empty('no_items_filter')) + '</div></div>';
        },
        horses: function () {
            return '<div class="title"><b>' + T('horses') + '</b>' + add('add_horse', 'new', true) + '</div>' + '<div class="pad">' + seg('list', [['all', 'all_horses', ic('horses')], ['tree', 'pedigree', ic('breed')]]) + '</div><div class="scroll">'
                + (S.list === 'tree' ? tree() : horses.map(function (h) { return '<button type="button" class="card horse' + (F.fresh === h.id ? ' fresh' : '') + '" data-do="horse|' + h.id + '|about"><img src="' + face(h.id) + '" alt=""><span class="mid"><b>' + safe(h.name) + '</b><small>' + h.breed + '</small><span class="chips">' + chip(h.sex, T(h.sex)) + chip('birthday', T('age_years', { n: Math.max(1, Math.floor(-h.born / 365.25)) })) + '</span></span>' + svg('next') + '</button>'; }).join('')) + '</div>';
        },
        schedule: function () {
            var body; if (S.plan === 'calendar') body = month();
            else {
                var kind = S.plan === 'tasks' ? 'task' : 'event', list = []; for (var n = -3; n < 30; n++) dueOn(n).forEach(function (p) { if (p.kind === kind) list.push(planCard(p, n)); });
                body = list.join('') || empty('no_items_filter');
            }
            return '<div class="title"><b>' + T('schedule') + '</b>' + add(S.plan === 'tasks' ? 'add_task' : S.plan === 'events' ? 'add_event' : 'add_event_task', 'plan', true) + '</div><div class="pad">' + seg('plan', [['events', 'events', ic('event')], ['tasks', 'tasks', ic('task')], ['calendar', 'calendar', ic('date')]]) + '</div><div class="scroll">' + body + '</div>';
        },
        expenses: function () { return '<div class="title"><b>' + T('expenses') + '</b>' + add('add_expense', 'cost', true) + '</div><div class="scroll">' + billsOf('') + '</div>'; },
        settings: function () {
            function r(icon, title, sub, side, act, hint) { return '<button type="button" class="set' + (hint ? ' hint' : '') + '" data-do="' + act + '">' + ic(icon) + '<span class="mid"><b>' + T(title) + '</b><small>' + sub + '</small></span>' + side + '</button>'; }
            function pick(t) { return '<em>' + t + '</em>' + svg('next'); }
            function sw(on) { return '<i class="switch' + (on ? ' on' : '') + '"></i>'; }
            var lang = LANGS.filter(function (l) { return l[0] === S.lang; })[0][1];
            return '<div class="title"><b>' + T('settings') + '</b></div><div class="scroll"><div class="cap">' + T('general') + '</div><div class="card list">'
                + r(S.dark ? 'night-mode' : 'day-mode', 'appearance', T(S.dark ? 'dark_mode' : 'light_mode'), sw(S.dark), 'dark') + r('languages', 'language', T('app_language'), pick(lang), 'sheet|lang', true) + r('currency', 'currency', T('app_currency'), pick(S.cur === 'EUR' ? '€' : S.cur === 'USD' ? '$' : '£'), 'cur')
                + r('weight', 'weight_unit', T('app_weight_unit'), pick(T(S.kilo ? 'kilograms' : 'pounds')), 'unit') + r('thermometer', 'temperature_unit', T('app_temperature_unit'), pick(T(S.temp === 'C' ? 'celsius' : 'fahrenheit')), 'temp') + r('notifications', 'notifications', T(S.bell ? 'enabled' : 'disabled'), sw(S.bell), 'bellset') + '</div></div>';
        }
    };
    function billsOf(id) {
        var list = bills.filter(function (b) { return !id || b.horse === id; }), sum = list.reduce(function (a, b) { return a + b.sum; }, 0);
        return '<div class="total"><span class="tile">' + ic('amount') + '</span><span class="mid"><b>' + T('total') + '</b><small>' + T('items_count', { count: list.length }) + '</small></span><strong data-sum="' + sum + '">' + money(sum) + '</strong></div>'
            + list.map(function (b) { return card(b.cat === 'food' ? 'food' : b.cat, T(CAT[b.cat]), who(b.horse) + chip('date', short(day(b.on))), '', '<strong class="sum">' + money(b.sum) + '</strong>'); }).join('');
    }
    function tree() {
        function p(id, tag) { return '<span class="kin"><img src="' + face(id) + '" alt=""><b>' + safe(horseOf(id).name) + '</b>' + (tag ? '<small>' + T(tag) + '</small>' : '') + '</span>'; }
        return '<div class="card kinbox"><div class="kinhead">' + ic('familytree') + '<b>' + T('family_trees') + '</b></div><div class="kins">' + p('thunder', 'sire') + p('bella', 'dam') + '</div><i class="fork"></i><div class="kins one">' + p('me') + '</div></div>';
    }
    function month() {
        var a = new Date(today.getFullYear(), today.getMonth() + S.month, 1, 12), len = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate(), pad = (a.getDay() + 6) % 7, cells = '', base = gap(today, a), list = dueOn(S.pick);
        for (var w = 0; w < 7; w++) cells += '<small>' + new Date(2024, 0, 1 + w).toLocaleDateString(loc(), { weekday: 'narrow' }) + '</small>';
        for (var i = 0; i < pad; i++) cells += '<span></span>';
        for (i = 0; i < len; i++) { var n = base + i, due = dueOn(n); cells += '<button type="button" data-do="day|' + n + '" class="' + (n === S.pick ? 'on ' : '') + (n === 0 ? 'now' : '') + '">' + (i + 1) + (due.length ? '<i class="' + (F.freshPlan && due.some(function (p) { return p.id === F.freshPlan; }) ? 'fresh' : '') + '"></i>' : '') + '</button>'; }
        return '<div class="card cal"><div class="calhead"><b>' + a.toLocaleDateString(loc(), { month: 'long', year: 'numeric' }) + '</b><button type="button" data-do="month|-1" aria-label="←">' + svg('prev') + '</button><button type="button" data-do="month|1" aria-label="→">' + svg('next') + '</button></div><div class="days">' + cells + '</div></div><div class="cap">' + (S.pick ? long(day(S.pick)) : T('today')) + '</div>' + (list.map(function (p) { return planCard(p, S.pick); }).join('') || empty('no_items_filter'));
    }

    // One horse, with the app's tabs.
    var TABS = [['about', 'about', 'horse'], ['feeding', 'feeding', 'food'], ['health', 'medical_care', 'health'], ['training', 'training', 'training'], ['breeding', 'breeding_label', 'breeding'], ['events', 'events', 'event'], ['tasks', 'tasks', 'task'], ['expenses', 'expenses', 'budget'], ['documents', 'documents_label', 'documentation'], ['gallery', 'gallery', 'image']];
    var TAB = {
        about: function (h) {
            function r(icon, k, v) { return '<div class="set flat">' + ic(icon) + '<span class="mid">' + T(k) + '</span><em>' + v + '</em></div>'; }
            var lo = Math.min.apply(0, h.kg), hi = Math.max.apply(0, h.kg), pts = h.kg.map(function (k, i) { return (10 + i * 56) + ',' + (78 - (k - lo) / (hi - lo) * 60).toFixed(1); });
            return '<div class="cap">' + T('basic_info') + '</div><div class="card list">' + r('name', 'name_label', safe(h.name)) + r('breed', 'breed_label', h.breed) + r(h.sex, 'gender_label', T(h.sex)) + r('birthday', 'date_of_birth', long(day(h.born))) + '</div><div class="cap">' + T('physical_char') + '</div><div class="card list">' + r('color', 'coat_color_label', h.coat) + r('height', 'height', h.tall + ' cm') + r('weight', 'weight', kg(h.kg[5]))
                + '<svg class="chart" viewBox="0 0 300 92" aria-hidden="true"><path d="M10 78L' + pts.join(' ') + ' 290 88H10z" class="fill"/><polyline points="' + pts.join(' ') + '"/>' + pts.map(function (p) { p = p.split(','); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4"/>'; }).join('') + '</svg></div>' + (h.id === 'me' ? '<div class="cap">' + T('pedigree') + '</div>' + tree() : '');
        },
        feeding: function (h) { return feeds.filter(function (f) { return f.horse === h.id; }).sort(function (a, b) { return a.at - b.at; }).map(function (f) { return card(f.type, T(FOOD[f.type]), chip('quantity', safe(f.much)) + chip('recurring', T('daily')) + chip('notifications', hour(f.at), 'gold'), '').replace('class="card', 'class="' + (F.freshFeed === f.id ? 'fresh ' : '') + 'card'); }).join('') + fab('add_feeding', 'sheet|feed', true); },
        health: function (h) {
            var mine = care.filter(function (r) { return r.horse === h.id; }).sort(function (a, b) { return b.on - a.on; });
            var line = '<button type="button" class="card fold hint" data-do="fold">' + ic('timeline') + '<b>' + T('health_timeline_title') + '</b><i class="num soft">' + mine.length + '</i>' + svg(S.open ? 'down' : 'next') + '</button>';
            if (S.open) line = '<div class="unfold">' + line + '<div class="timeline">' + mine.map(function (r) { return '<div><span class="tile s">' + ic(r.type) + '</span><span class="mid"><b>' + T(CARE[r.type]) + '</b><small>' + safe(r.name) + '</small></span><em>' + long(day(r.on)) + '</em></div>'; }).join('') + '</div></div>';
            return line + Object.keys(CARE).map(function (k) { var rs = mine.filter(function (r) { return r.type === k; }); return rs.length ? '<div class="cap">' + T(CARE[k]) + '</div>' + rs.map(function (r) { return card(k, safe(r.name), chip('date', short(day(r.on))), r.note).replace('class="card', 'class="' + (F.freshCare === r.id ? 'fresh ' : '') + 'card'); }).join('') : ''; }).join('') + fab('add_record', 'sheet|record');
        },
        training: function (h) { var mine = rides.filter(function (r) { return r.horse === h.id; }), min = mine.reduce(function (a, r) { return a + r.min; }, 0); return '<div class="two"><div>' + ic('training') + '<b>' + mine.length + '</b><small>' + T('sessions_label') + '</small></div><div>' + ic('time') + '<b>' + (min / 60).toFixed(1) + ' h</b><small>' + T('total_time_label') + '</small></div></div>' + mine.map(function (r) { return card(r.type, T(RIDE[r.type]), chip('date', short(day(r.on))) + chip('time', r.min + ' min')); }).join(''); },
        breeding: function (h) {
            var on = h.id === 'bella', born = foal.born !== null, total = 340, n = -foal.bred, list = '';
            if (on && (S.breed === 'all' || (S.breed === 'foaled') === born)) list = '<button type="button" class="card row' + (born ? ' fresh' : ' hint') + '" data-do="' + (born ? 'none' : 'sheet|foal') + '"><span class="tile">' + ic(born ? 'birth' : 'breeding') + '</span><span class="mid"><b>' + T(born ? 'filter_foaled' : 'breeding_label') + '</b><span class="chips">' + chip('rocket', short(day(foal.bred))) + chip(born ? 'goal' : 'due-date', short(born ? today : day(foal.bred + total))) + chip('scan', T('scan_count', { count: foal.scans.length })) + '</span><small class="' + (born ? 'good' : '') + '">' + (born ? T('gestation_complete') : T('gestation_day_progress', { day: n, total: total, percent: Math.round(n / total * 100) })) + '</small><i class="bar"><i style="width:' + (born ? 100 : n / total * 100) + '%" class="' + (born ? 'good' : '') + '"></i></i></span></button>';
            return seg('breed', [['all', 'filter_all', ic('breeding')], ['active', 'filter_active', ic('due-date')], ['foaled', 'filter_foaled', ic('goal')]]) + (list || empty('no_items_filter'));
        },
        events: function (h) { return listed(h, 'event'); }, tasks: function (h) { return listed(h, 'task'); },
        expenses: function (h) { return billsOf(h.id); },
        documents: function (h) {
            return h.id !== 'me' ? empty('no_items_filter') : papers.map(function (p) { var state = p.until === null ? '' : p.until < 0 ? 'expired' : p.until < 30 ? 'due_soon' : ''; return card(p.type, p.name, chip(p.type, T(PAPER[p.type])) + (p.until === null ? '' : chip('deadline', short(day(p.until)))) + (p.until > 0 ? chip('notifications', short(day(p.until - 7)), 'gold') : ''), '', state ? '<span class="badge ' + state + '">' + T(state === 'expired' ? 'document_expired_short' : 'due_soon') + '</span>' : ''); }).join('');
        },
        gallery: function (h) { return '<div class="photos">' + (h.id === 'me' ? ['l', 'eve', 'night'].map(function (k) { return '<img src="' + hook.portrait(k) + '" alt="">'; }).join('') : '<img src="' + photo(h.id) + '" alt=""><img src="' + face(h.id) + '" alt="">') + '</div>'; }
    };
    function listed(h, kind) { var l = []; for (var n = -3; n < 60; n++) dueOn(n, h.id).forEach(function (p) { if (p.kind === kind) l.push(planCard(p, n)); }); return l.join('') || empty('no_items_filter'); }

    function formHead(title, act, ok) { return '<div class="formhead"><button type="button" class="round" data-do="back" aria-label="' + T('cancel') + '">' + svg('back') + '</button><b>' + T(title) + '</b><button type="button" class="ok" data-do="' + act + '"' + (ok ? '' : ' disabled') + '>' + T('add') + '</button></div>'; }
    function picker(list, key) { return '<div class="picker">' + list.map(function (o) { return '<button type="button" data-do="pickf|' + key + '|' + o[0] + '" aria-pressed="' + (F[key] === o[0]) + '"><span>' + o[2] + '</span><small>' + safe(o[1]) + '</small></button>'; }).join('') + '</div>'; }
    function whoPick() { return '<div class="cap">' + T('who_is_this_for') + '</div>' + picker([['', T('general'), ic('general')]].concat(horses.map(function (h) { return [h.id, h.name, '<img class="ph" src="' + face(h.id) + '" alt="">']; })), 'horse'); }
    function catPick(keys) { return '<div class="cap">' + T('category_label') + '</div>' + picker(keys.map(function (k) { return [k, T(CAT[k]), ic(k)]; }), 'cat'); }
    var PAGE = {
        horse: function (p) {
            var h = horseOf(p.id), body = TAB[p.tab](h), cut = body.indexOf('<button type="button" class="fab'), end = cut < 0 ? '' : body.slice(cut); if (cut >= 0) body = body.slice(0, cut);
            return '<div class="cover" style="background-image:url(' + photo(p.id) + ')"><button type="button" class="round" data-do="back" aria-label="' + T('close_btn') + '">' + svg('back') + '</button><button type="button" class="name" data-do="sheet|switch">' + safe(h.name) + svg('swap') + '</button></div><div class="tabs">' + TABS.map(function (t) { return '<button type="button" data-do="tab|' + t[0] + '" aria-pressed="' + (p.tab === t[0]) + '">' + ic(t[2]) + T(t[1]) + '</button>'; }).join('') + '</div><div class="scroll under">' + body + '</div>' + end;
        },
        new: function () {
            return formHead('new_horse', 'savehorse', F.name) + '<div class="scroll"><div class="newface"><img src="' + hook.portrait('s') + '" alt=""></div><div class="cap">' + T('basic_info') + '</div>'
                + field('name', T('name_label') + ' *', '<input type="text" data-f="name" maxlength="14" autocomplete="off" spellcheck="false" enterkeyhint="done" value="' + safe(F.name || '') + '" placeholder="' + T('name_label') + '">').replace('class="field"', 'class="field hint"')
                + '<div class="cap">' + T('gender_label') + '</div><div class="sexes">' + ['stallion', 'gelding', 'mare', 'foal'].map(function (s) { return '<button type="button" data-do="pickf|sex|' + s + '" aria-pressed="' + (F.sex === s) + '">' + ic(s) + '<span>' + T(s) + '</span></button>'; }).join('') + '</div>'
                + '<div class="cap">' + T('coat_color_label') + '</div><div class="coats">' + hook.coats.map(function (c) { return '<button type="button" data-do="coat|' + c[0] + '" aria-pressed="' + (F.coat === c[0]) + '"><i style="--a:' + c[2] + ';--b:' + c[3] + '"></i><span>' + c[1] + '</span></button>'; }).join('') + '</div></div>';
        },
        plan: function () {
            return formHead('new_task', 'saveplan', true) + '<div class="scroll">' + catPick(['farrier', 'dewormer', 'vaccine', 'dental', 'veterinarian', 'training']) + '<div class="cap">' + T('when_is_it') + '</div>'
                + field('date', T('date_label'), '<input type="date" data-f="date" value="' + F.date + '">') + field('recurring', T('recurring'), select('every', EVERY.map(function (e) { return [e[0], T(e[1])]; }), F.every)).replace('class="field"', 'class="field hint"') + field('notifications', T('reminder'), select('bell', [['1h', T('reminder_1_hour_before')], ['due', T('reminder_at_due_time')], ['30', T('reminder_30_min_before')]], F.bell)) + whoPick() + '</div>';
        },
        cost: function () { return formHead('new_expense', 'savecost', +F.sum > 0) + '<div class="scroll">' + catPick(['farrier', 'food', 'veterinarian', 'tackequipment', 'barnBoarding', 'transport']) + '<div class="cap">' + T('basic_info') + '</div>' + field('amount', T('amount_label'), '<input type="number" inputmode="decimal" min="0" data-f="sum" value="' + (F.sum || '') + '" placeholder="0.00">').replace('class="field"', 'class="field hint"') + whoPick() + '</div>'; },
        bell: function () {
            inbox.forEach(function (m) { m.read = true; });
            return '<div class="formhead"><button type="button" class="round" data-do="back" aria-label="' + T('close_btn') + '">' + svg('back') + '</button><b>' + T('notifications') + '</b><span></span></div><div class="scroll">' + (inbox.length ? inbox.map(function (m) { return '<button type="button" class="card row note" data-do="goto|' + m.to.join('|') + '"><span class="tile s">' + ic(m.icon) + '</span><span class="mid"><b>' + safe(m.title) + '</b><small>' + safe(m.text) + '</small></span><em>' + hour(m.at) + '</em></button>'; }).join('') : '<div class="nothing">' + ic('notifications') + '<b>' + T('notifications_empty_title') + '</b><p>' + T('notifications_empty_subtitle') + '</p></div>') + '</div>';
        },
        story: function (p) {
            var list = dueOn(0, p.id), meals = feeds.filter(function (f) { return f.horse === p.id; });
            return '<div class="story" style="--pic:url(' + photo(p.id) + ');--at:' + '62%' + '"><i class="run"><i></i></i><div class="storyhead"><img src="' + face(p.id) + '" alt=""><b>' + safe(horseOf(p.id).name) + '</b><button type="button" data-do="back" aria-label="' + T('close_btn') + '">' + svg('close') + '</button></div><div class="storylist"><div class="cap">' + T('today') + '</div>' + (list.length ? list.map(function (q) { return '<div>' + ic(q.cat) + '<b>' + T(CAT[q.cat]) + '</b><span>' + hour(q.at) + '</span></div>'; }).join('') : '<div>' + ic('food') + '<b>' + T(FOOD[meals[0].type]) + '</b><span>' + hour(meals[0].at) + '</span></div>') + '</div></div>';
        }
    };
    var SHEET = {
        forecast: function () { return '<b class="sh">' + T('this_weeks_forecast') + '</b>' + week.map(function (d, i) { return '<button type="button" class="card fc' + (d.level === 'high' && i < 4 ? ' hint' : '') + '" data-do="sheet|risk|' + i + '"><b>' + day(i).toLocaleDateString(loc(), { weekday: 'short', month: 'short', day: 'numeric' }) + '</b>' + svg(d.sky) + '<span>↑' + deg(d.hi) + '</span><span>↓' + deg(d.lo) + '</span><i class="dot ' + d.level + '"></i>' + svg('next') + '</button>'; }).join(''); },
        risk: function (i) { var d = week[i]; return '<div class="dialog"><b>' + ic('hoof') + '<i class="dot ' + d.level + '"></i>' + T('laminitis_risk_' + d.level) + '</b><p>' + d.why.map(function (k) { return T(k); }).join(' ') + '</p><button type="button" data-do="sheet|forecast">' + T('close_btn') + '</button></div>'; },
        feed: function () { return '<b class="sh">' + T('add_feeding_record') + '</b>' + field(F.type, T('food_type'), select('type', pairs(FOOD), F.type)) + field('quantity', T('quantity'), '<input type="text" data-f="much" maxlength="16" value="' + safe(F.much) + '">') + field('time', T('scheduled_time'), '<input type="time" data-f="at" value="' + clockIn(F.at) + '">') + '<button type="button" class="save" data-do="savefeed">' + T('save') + '</button>'; },
        record: function () { return '<b class="sh">' + T('add_health_record') + '</b>' + field(F.care, T('record_type'), select('care', pairs(CARE), F.care)) + field('title', T('name_label'), '<input type="text" data-f="note" maxlength="28" value="' + safe(F.note || '') + '" placeholder="' + T(CARE[F.care]) + '">') + field('date', T('date_label'), '<input type="date" data-f="date" value="' + F.date + '">') + '<button type="button" class="save" data-do="saverecord">' + T('save') + '</button>'; },
        foal: function () {
            function r(k, v) { return '<div><span>' + T(k) + '</span><b>' + v + '</b></div>'; }
            return '<b class="sh">' + T('edit_breeding_record') + '</b><div class="calc">' + r('estimated_foaling_date', long(day(foal.bred + 340))) + r('days_remaining_label', T('days_to_foaling', { days: foal.bred + 340 })) + r('gestation_progress_label', Math.round(-foal.bred / 3.4) + '%') + '</div><div class="calc scans"><b>' + ic('scan') + T('pregnancy_scans_label') + '</b>' + foal.scans.map(function (n) { return '<div><img src="img/app/scan.webp" alt=""><span>' + long(day(n)) + '</span></div>'; }).join('') + '</div>'
                + '<button type="button" class="field hint" data-do="foaldate">' + ic('goal') + '<span><small>' + T('foaling_record') + '</small><b>' + (F.foaled ? long(today) : T('no_date_set')) + '</b></span></button><button type="button" class="save" data-do="savefoal"' + (F.foaled ? '' : ' disabled') + '>' + T('update_btn') + '</button>';
        },
        lang: function () { return '<b class="sh">' + T('language') + '</b><div class="langs">' + LANGS.map(function (l) { return '<button type="button" lang="' + l[0] + '" data-do="lang|' + l[0] + '" aria-pressed="' + (S.lang === l[0]) + '">' + l[1] + '</button>'; }).join('') + '</div>'; },
        switch: function () { return '<b class="sh">' + T('horses') + '</b>' + horses.map(function (h) { return '<button type="button" class="card fc" data-do="swap|' + h.id + '"><img class="ph" src="' + face(h.id) + '" alt=""><b>' + safe(h.name) + '</b>' + svg('next') + '</button>'; }).join(''); }
    };
    function hello() { return T(greet()) + (S.lang === 'ar' ? '، ' : ', ') + 'Nour'; }
    function greet() { var h = S.clock / 60; return h >= 22 ? 'good_night' : h >= 18 ? 'good_evening' : h >= 12 ? 'good_afternoon' : 'good_morning'; }

    // ---------------------------------------------------------------- drawing
    function top() { return S.pages[S.pages.length - 1]; }
    function draw(way) {
        var p = top(), old = view, keep = old && !way ? $('.scroll').scrollTop : 0, name = p ? p.kind : S.tab;
        view = document.createElement('div'); view.className = 'view v-' + name + (p ? ' page' : ''); view.innerHTML = p ? PAGE[p.kind](p) : VIEW[S.tab]();
        el.insertBefore(view, bar); el.classList.toggle('deep', !!p); el.classList.toggle('photo', !!p && (p.kind === 'horse' || p.kind === 'story'));
        if (old) { if (way && !hook.calm) { view.classList.add('in-' + way); old.classList.add('out-' + way); old.inert = true; setTimeout(function () { old.remove(); }, 330); } else old.remove(); }
        var sc = $('.scroll'); if (sc && keep) sc.scrollTop = keep;
        var on = $('.tabs [aria-pressed=true]'); if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.clientWidth / 2 + on.offsetWidth / 2;
        bar.innerHTML = [['home', 'barn'], ['horses', 'horse'], ['schedule', 'schedule'], ['expenses', 'budget'], ['settings', 'gear']].map(function (t) { return '<button type="button" data-do="go|' + t[0] + '" aria-pressed="' + (S.tab === t[0]) + '">' + ic(t[1]) + '<span>' + T(t[0]) + '</span></button>'; }).join('');
        el.classList.toggle('used', S.used);
    }
    function $(q) { return view ? view.querySelector(q) : null; }
    function sheet() {
        var s = S.sheet, open = over.classList.contains('open'), same = over.dataset.kind; if (!s) { over.classList.remove('open'); over.dataset.kind = ''; over.inert = true; return; }
        var box = over.lastChild, dialog = s[0] === 'risk'; over.inert = false; over.dataset.kind = s[0]; over.classList.toggle('mid', dialog); var keep = box.scrollTop; box.innerHTML = (dialog ? '' : '<i class="grab"></i><button type="button" class="shut" data-do="shut" aria-label="' + T('close_btn') + '">' + svg('close') + '</button>') + SHEET[s[0]](s[1]); box.scrollTop = same === s[0] ? keep : 0;
        if (!open) requestAnimationFrame(function () { over.classList.add('open'); });
    }
    function count(box, from, to) { var t0 = performance.now(); if (hook.calm) return; (function step(n) { var u = Math.min(1, (n - t0) / 700); u = u * u * (3 - 2 * u); box.textContent = money(Math.round(from + (to - from) * u)); if (u < 1 && box.isConnected) requestAnimationFrame(step); else box.textContent = money(to); })(t0); }

    // ---------------------------------------------------------------- taps
    function open(kind, more) { hush(); var p = more || {}; p.kind = kind; S.pages.push(p); draw('push'); }
    function offsetOf(v) { var a = String(v).split('-'); return a.length === 3 ? gap(today, new Date(+a[0], a[1] - 1, +a[2], 12)) : 0; }
    var DO = {
        none: function () {}, go: function (t) { var same = S.tab === t && !S.pages.length; S.tab = t; S.pages = []; if (!same) draw('fade'); }, back: function () { S.pages.pop(); draw('pop'); },
        set: function (k, v) { S[k] = v; draw(); }, tab: function (t) { top().tab = t; S.open = false; F = {}; draw(); $('.scroll').scrollTop = 0; }, fold: function () { S.open = !S.open; draw(); },
        horse: function (id, tab) { S.tab = 'horses'; open('horse', { id: id, tab: tab }); }, story: function (id) { open('story', { id: id }); clearTimeout(DO.timer); DO.timer = setTimeout(function () { if (top() && top().kind === 'story') DO.back(); }, 5200); },
        swap: function (id) { S.sheet = null; sheet(); top().id = id; draw(); }, bell: function () { open('bell'); },
        goto: function (kind, id, tab) { S.pages = []; if (kind === 'horse') { S.tab = 'horses'; open('horse', { id: id, tab: tab }); } else { S.tab = kind; draw('push'); } },
        new: function () { startHorse(); open('new'); }, plan: function () { F = { cat: 'farrier', date: iso(day(S.pick > 0 ? S.pick : 3)), every: '42', bell: '1h', horse: 'me' }; open('plan'); }, cost: function () { F = { cat: 'farrier', horse: 'me' }; open('cost'); },
        pickf: function (k, v) { F[k] = v; draw(); },
        coat: function (c) { F.coat = c; hook.coat(c); horseOf('me').coat = coatName(); draw(); },
        savehorse: function () { var h = horseOf('me'), n = (F.name || '').trim(); if (!n) return; h.name = n; h.sex = F.sex || 'gelding'; hook.name(n); F = { fresh: 'me' }; S.tab = 'horses'; S.list = 'all'; S.pages = []; draw('pop'); hook.on('horse'); },
        saveplan: function () { var p = { id: uid++, kind: 'task', cat: F.cat, horse: F.horse, on: offsetOf(F.date), at: 600, every: F.every, bell: 1, weight: 'medium' }; plans.push(p); F = { freshPlan: p.id }; S.tab = 'schedule'; S.plan = 'calendar'; S.pick = p.on; S.month = (day(p.on).getFullYear() - today.getFullYear()) * 12 + day(p.on).getMonth() - today.getMonth(); S.pages = []; draw('pop'); hook.on('plan', p.cat); },
        savecost: function () { var from = bills.reduce(function (a, b) { return a + b.sum; }, 0), n = +F.sum; if (!(n > 0)) return; bills.unshift({ id: uid++, cat: F.cat, horse: F.horse, sum: Math.min(n, 99999), on: 0 }); S.tab = 'expenses'; S.pages = []; draw('pop'); var b = $('[data-sum]'); count(b, from, +b.dataset.sum); hook.on('cost'); },
        savefeed: function () { var f = { id: uid++, horse: top().id, type: F.type, much: (F.much || '').trim() || '1 kg', at: F.at }; feeds.push(f); F = { freshFeed: f.id }; S.sheet = null; sheet(); draw(); var c = $('.fresh'); if (c && c.scrollIntoView) $('.scroll').scrollTo({ top: c.offsetTop - 80, behavior: 'smooth' }); hook.on('feed', f.type); },
        saverecord: function () { var r = { id: uid++, horse: top().id, type: F.care, name: (F.note || '').trim() || T(CARE[F.care]), on: Math.min(0, offsetOf(F.date)), note: '' }; care.push(r); F = { freshCare: r.id }; S.sheet = null; S.open = true; sheet(); draw(); $('.scroll').scrollTop = 0; hook.on('care', r.type); },
        foaldate: function () { F.foaled = true; sheet(); }, savefoal: function () { if (!F.foaled) return; foal.born = 0; S.breed = 'foaled'; S.sheet = null; F = {}; sheet(); draw(); hook.on('foal'); },
        sheet: function (k, a) { hush(); if (k === 'feed') F = { type: 'oats', much: '1 kg', at: 1080 }; if (k === 'record') F = { care: 'farrier', date: iso(today) }; S.sheet = [k, a]; sheet(); }, shut: function () { S.sheet = null; sheet(); },
        tick: function (key) { done[key] = !done[key]; draw(); hook.on(done[key] ? 'tick' : 'untick'); }, day: function (n) { S.pick = +n; draw(); }, month: function (n) { S.month += +n; draw(); },
        dark: function () { S.dark = !S.dark; S.byHand = true; el.classList.toggle('dark', S.dark); draw(); }, cur: function () { S.cur = { EUR: 'USD', USD: 'GBP', GBP: 'EUR' }[S.cur]; draw(); }, unit: function () { S.kilo = !S.kilo; draw(); }, temp: function () { S.temp = S.temp === 'C' ? 'F' : 'C'; draw(); }, bellset: function () { S.bell = !S.bell; draw(); },
        lang: function (l) { S.sheet = null; if (W[l]) return speak(l); var s = document.createElement('script'); s.src = 'js/words/' + l + '.js?v=6'; s.onload = function () { speak(l); }; s.onerror = function () { sheet(); }; document.head.appendChild(s); }
    };
    function speak(l) { S.lang = l; el.lang = l; el.dir = l === 'ar' ? 'rtl' : 'ltr'; sheet(); draw(); }
    function startHorse() { F = { name: hook.typed() || '', sex: horseOf('me').sex, coat: hook.now() }; }
    function tap(e) {
        var b = e.target.closest('[data-do]'); if (e.target === over.firstChild) return DO.shut(); if (!b || !el.contains(b) || b.disabled) return;
        S.used = true; el.classList.add('used'); var a = b.dataset.do.split('|'); if (a[0] !== 'none') hook.sound('pop'); DO[a[0]].apply(null, a.slice(1));
    }
    function type(e) {
        var k = e.target.dataset.f; if (!k) return; S.used = true; el.classList.add('used'); var v = e.target.value; F[k] = k === 'at' ? (v ? +v.slice(0, 2) * 60 + +v.slice(3, 5) : 480) : v;
        if (k === 'name' || k === 'sum') { var ok = $('.ok'); if (ok) ok.disabled = k === 'name' ? !v.trim() : !(+v > 0); } if (k === 'name') hook.name(v.trim()); if (k === 'type' || k === 'care') sheet();
    }

    // ---------------------------------------------------------------- for the page
    P.start = function (box, h) {
        el = box; hook = h; var n = h.typed(); if (n) horseOf('me').name = n; horseOf('me').coat = coatName();
        el.innerHTML = '<div class="status"><b data-clock></b><i class="isle"></i><span class="cell"><i></i></span></div><div class="tabbar"></div><div class="over"><i class="dim"></i><div class="sheet"></div></div><button type="button" class="push" inert></button>';
        bar = el.querySelector('.tabbar'); over = el.querySelector('.over'); over.inert = true; push = el.querySelector('.push');
        el.addEventListener('click', tap); el.addEventListener('input', type); el.addEventListener('change', type);
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset.f === 'name') { e.preventDefault(); e.target.blur(); DO.savehorse(); } if (e.key === 'Enter' && e.target.dataset.f === 'sum') { e.preventDefault(); DO.savecost(); } if (e.key === 'Escape') { if (S.sheet) DO.shut(); else if (S.pages.length) DO.back(); } });
        push.addEventListener('click', function (e) { e.stopPropagation(); var m = push.note; hush(); S.used = true; S.sheet = null; sheet(); if (m) { m.read = true; DO.goto.apply(null, m.to); } });
        draw();
    };
    function coatName() { var c = hook.now(); return hook.coats.filter(function (x) { return x[0] === c; })[0][1]; }
    P.coat = function () { horseOf('me').coat = coatName(); if (S.pages.length && top().kind === 'new') return; draw(); };
    // What each stop of the tour opens.
    var STOP = {
        home: ['home'], horse: ['horses', 'new'], feeding: ['horses', 'horse', 'me', 'feeding'], weather: ['home', null, null, null, 'forecast'], health: ['horses', 'horse', 'me', 'health'], schedule: ['schedule'],
        breeding: ['horses', 'horse', 'bella', 'breeding'], papers: ['horses', 'horse', 'me', 'documents'], expenses: ['expenses'], settings: ['settings']
    };
    P.stop = function (name) {
        var s = STOP[name], was = S.pages.length; S.tab = s[0]; S.sheet = s[4] ? [s[4]] : null; S.open = false; S.used = false; S.agenda = 'today'; S.list = 'all'; S.plan = 'calendar'; S.pick = 0; S.month = 0; S.breed = foal.born === null ? 'active' : 'foaled'; F = {};
        clearTimeout(DO.timer); hush(); if (s[1] === 'new') startHorse(); S.pages = s[1] ? [{ kind: s[1], id: s[2], tab: s[3] }] : [];
        if (el.contains(document.activeElement)) document.activeElement.blur(); draw(S.pages.length > was ? 'push' : S.pages.length < was ? 'pop' : 'fade'); if (S.sheet) { over.classList.remove('open'); setTimeout(function () { if (S.sheet) sheet(); }, hook.calm ? 0 : 420); } else sheet();
    };
    // While the visitor has not touched it, the screen moves on a little with the page.
    P.roll = function (u) { var s = $('.scroll'); if (!s || S.used || S.sheet) return; var room = s.scrollHeight - s.clientHeight; s.scrollTop = Math.min(room, 230) * u; };
    P.time = function (min, look) {
        if (min !== S.clock || !P.lit) {
            P.lit = true; S.clock = min; Array.prototype.forEach.call(el.querySelectorAll('[data-clock]'), function (c) { c.textContent = hour(min); }); var g = $('[data-greet]'); if (g) g.textContent = hello();
            Object.keys(look).forEach(function (k) { el.style.setProperty(k, look[k]); });
        }
    };
    P.dark = function (on) { if (S.byHand || S.dark === on) return; S.dark = on; el.classList.toggle('dark', on); if (!top() && S.tab === 'settings') draw(); };
    function hush() { push.classList.remove('show'); push.inert = true; }
    P.ring = function (kind) {
        if (!S.bell) return; var n = horseOf('me').name, f = feeds[0], m = kind === 'feed' ? { title: T('feeding_reminder_title', { name: n }), text: T('feeding_reminder_body', { quantity: f.much, foodType: T(FOOD[f.type]) }), icon: 'food', at: f.at, to: ['horse', 'me', 'feeding'] }
            : { title: T('task_reminder'), text: T('farrier') + ' · ' + n, icon: 'farrier', at: 900, to: ['schedule'] };
        inbox.unshift(m); push.note = m; push.innerHTML = '<img src="img/logo_nav.webp" alt=""><span><b>' + safe(m.title) + '</b><small>' + safe(m.text) + '</small></span><em>' + hour(m.at) + '</em>'; if (S.sheet || (top() && top().kind !== 'horse')) return; /* never over a form */ push.inert = false; push.classList.add('show'); hook.sound('ding'); clearTimeout(P.t); P.t = setTimeout(hush, 5200);
        if (!top() && S.tab === 'home') draw();
    };
})();

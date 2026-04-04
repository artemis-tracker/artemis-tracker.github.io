'use strict';

// ═══════════════════════════════════════════════════════════════════════
// CONSTANTS & MISSION EVENTS
// ═══════════════════════════════════════════════════════════════════════
const LAUNCH_UTC = new Date('2026-04-01T22:35:12Z');
const MISSION_DURATION_S = 9 * 86400 + 1 * 3600 + 57 * 60;

const ms = (d, h, m, s = 0) => d * 86400 + h * 3600 + m * 60 + s;

const EVENTS = [
    { id: 'launch',   name: 'Launch from LC-39B',              met: ms(0,0,0),      type: 'MILESTONE', cat: 'done' },
    { id: 'solar',    name: 'Solar array deploy',              met: ms(0,0,20),     type: 'SYSTEMS',   cat: 'done' },
    { id: 'prm',      name: 'Perigee raise maneuver',          met: ms(0,0,49,50),  type: 'BURN',      cat: 'done' },
    { id: 'arm',      name: 'Apogee raise maneuver',           met: ms(0,1,47,57),  type: 'BURN',      cat: 'done' },
    { id: 'sep',      name: 'Orion / ICPS separation',         met: ms(0,3,24,18),  type: 'SYSTEMS',   cat: 'done' },
    { id: 'uppersep', name: 'Upper stage separation burn',     met: ms(0,4,50),     type: 'BURN',      cat: 'done' },
    { id: 'disposal', name: 'ICPS disposal burn',              met: ms(0,5,0),      type: 'BURN',      cat: 'done' },
    { id: 'cubesats', name: 'CubeSat deploy sequence',         met: ms(0,5,4),      type: 'PAYLOAD',   cat: 'done' },
    { id: 'prb2',     name: 'Perigee raise burn #2',           met: ms(0,12,55),    type: 'BURN',      cat: 'done' },
    { id: 'tli_s',    name: 'TLI burn start',                  met: ms(1,1,14),     type: 'BURN',      cat: 'done' },
    { id: 'tli_e',    name: 'TLI complete (Δv=388 m/s)',       met: ms(1,1,19),     type: 'BURN',      cat: 'done' },
    { id: 'sh_in',    name: 'Earth shadow entrance',           met: ms(1,1,35),     type: 'ORBITAL',   cat: 'done' },
    { id: 'sh_out',   name: 'Earth shadow exit',               met: ms(1,2,41),     type: 'ORBITAL',   cat: 'done' },
    { id: 'tcm1',     name: 'Trajectory correction burn #1',   met: ms(2,0,8),      type: 'BURN',      cat: 'done' },
    { id: 'tcm2',     name: 'Trajectory correction burn #2',   met: ms(3,1,8),      type: 'BURN',      cat: 'up'   },
    { id: 'tcm3',     name: 'Trajectory correction burn #3',   met: ms(4,4,29),     type: 'BURN',      cat: 'up'   },
    { id: 'lsoi',     name: 'Lunar sphere of influence entry', met: ms(4,6,8),      type: 'ORBITAL',   cat: 'up'   },
    { id: 'closest',  name: 'Closest approach to Moon',        met: ms(5,0,31),     type: 'MILESTONE', cat: 'up'   },
    { id: 'maxdist',  name: 'Maximum distance from Earth',     met: ms(5,0,34),     type: 'ORBITAL',   cat: 'up'   },
    { id: 'lsoi_x',   name: 'Lunar sphere of influence exit',  met: ms(5,18,52),    type: 'ORBITAL',   cat: 'up'   },
    { id: 'rtcm1',    name: 'Return correction burn #1',       met: ms(6,1,29),     type: 'BURN',      cat: 'up'   },
    { id: 'manual',   name: 'Manual piloting demonstration',   met: ms(7,4,20),     type: 'OPS',       cat: 'up'   },
    { id: 'rtcm2',    name: 'Return correction burn #2',       met: ms(8,4,29),     type: 'BURN',      cat: 'up'   },
    { id: 'rtcm3',    name: 'Return correction burn #3',       met: ms(8,20,29),    type: 'BURN',      cat: 'up'   },
    { id: 'cmsep',    name: 'Crew/Service module separation',  met: ms(9,1,9),      type: 'SYSTEMS',   cat: 'entry'},
    { id: 'cmraise',  name: 'Crew module raise burn',          met: ms(9,1,12),     type: 'BURN',      cat: 'entry'},
    { id: 'ei',       name: 'Entry interface (122 km)',         met: ms(9,1,29),     type: 'ENTRY',     cat: 'entry'},
    { id: 'splash',   name: 'Splashdown · Pacific off Baja',   met: ms(9,1,42),     type: 'MILESTONE', cat: 'entry'},
    { id: 'pwrdn',    name: 'Orion final power down',          met: ms(9,1,57),     type: 'MILESTONE', cat: 'entry'},
];

const PHASES = [
    { s: ms(0,0,0),   e: ms(1,1,14),  name: 'Earth Orbit & TLI Prep',    desc: 'Orion in Earth parking orbit, raising apogee and preparing for trans-lunar injection.' },
    { s: ms(1,1,14),  e: ms(1,1,19),  name: 'TLI Burn',                  desc: 'Trans-Lunar Injection burn (5m 55s). Delta-v ≈ 388 m/s. Departing Earth orbit.' },
    { s: ms(1,1,19),  e: ms(4,6,8),   name: 'Trans-Lunar Coast',         desc: 'Orion coasting toward the Moon on a free-return trajectory.' },
    { s: ms(4,6,8),   e: ms(5,18,52), name: 'Lunar Sphere of Influence', desc: "Orion within the Moon's gravitational SOI. Closest approach at MET +5d 00:31." },
    { s: ms(5,18,52), e: ms(9,1,9),   name: 'Return Trans-Earth Coast',  desc: 'Free-return trajectory back to Earth. Return correction burns as required.' },
    { s: ms(9,1,9),   e: ms(9,1,57),  name: 'Earth Entry & Splashdown',  desc: 'CM/SM separation, entry interface, parachute deploy, splashdown, power down.' },
];

const LAUNCH_JD = LAUNCH_UTC.getTime() / 86400000 + 2440587.5;

function curPhase(metS) { return PHASES.find(p => metS >= p.s && metS < p.e) || PHASES[PHASES.length - 1]; }
function nextEvent(metS) { return EVENTS.find(e => e.met > metS) || null; }
function getMETsec()     { return (Date.now() - LAUNCH_UTC.getTime()) / 1000; }

// ═══════════════════════════════════════════════════════════════════════
// TIME FORMATTING
// ═══════════════════════════════════════════════════════════════════════
const z2    = n  => String(Math.floor(Math.abs(n))).padStart(2, '0');
const fMET  = s  => { s = Math.floor(Math.abs(s)); return `+${z2(s/86400|0)}:${z2((s%86400)/3600|0)}:${z2((s%3600)/60|0)}:${z2(s%60)}`; };
const fMETs = s  => { s = Math.floor(Math.abs(s)); return `+${s/86400|0}d ${z2((s%86400)/3600|0)}:${z2((s%3600)/60|0)}:${z2(s%60)}`; };
const fCD   = s  => { s = Math.floor(Math.abs(s)); return `${z2(s/86400|0)}:${z2((s%86400)/3600|0)}:${z2((s%3600)/60|0)}:${z2(s%60)}`; };
const fCDs  = s  => {
    s = Math.floor(Math.abs(s));
    if (s > 86400) return `${s/86400|0}d ${z2((s%86400)/3600|0)}h`;
    if (s > 3600)  return `${z2(s/3600|0)}:${z2((s%3600)/60|0)}:${z2(s%60)}`;
    return `${z2(s/60|0)}:${z2(s%60)}`;
};
const metToUTC = ms_ => {
    const d = new Date(LAUNCH_UTC.getTime() + ms_ * 1000);
    return `Apr ${d.getUTCDate()} ${z2(d.getUTCHours())}:${z2(d.getUTCMinutes())} UTC`;
};

// ═══════════════════════════════════════════════════════════════════════
// CLOCK & LEFT SIDEBAR
// ═══════════════════════════════════════════════════════════════════════
let lastEvBuild = -999;

function tick() {
    const now  = new Date();
    const metS = getMETsec();
    const s    = Math.floor(metS);

    document.getElementById('clock').textContent    = now.toISOString().slice(11, 19);
    document.getElementById('metMap').textContent   = fMET(metS);
    document.getElementById('metShort').textContent = `+${z2(s/3600|0)}:${z2((s%3600)/60|0)}:${z2(s%60)}`;

    const nxt = nextEvent(metS);
    if (nxt) {
        const rem = nxt.met - metS;
        document.getElementById('nextEvName').textContent = nxt.name;
        document.getElementById('nextEvCd').textContent   = fCD(rem);
        document.getElementById('nextEvMET').textContent  = fMETs(nxt.met);
        document.getElementById('nextEvUTC').textContent  = metToUTC(nxt.met);
        document.getElementById('nextEvType').textContent = nxt.type;
        const b = document.getElementById('nextEvBadge');
        b.textContent = nxt.type;
        b.className   = 'mnv-badge' + (nxt.cat === 'entry' ? ' red' : nxt.type === 'BURN' ? ' amber' : nxt.type === 'MILESTONE' ? ' green' : '');
    }

    const ph = curPhase(metS);
    document.getElementById('curPhaseName').textContent  = ph.name;
    document.getElementById('curPhaseDesc').textContent  = ph.desc;
    document.getElementById('phaseBadgeTxt').textContent = ph.name.toUpperCase();
    document.getElementById('progBar').style.width       = Math.min(100, metS / MISSION_DURATION_S * 100).toFixed(1) + '%';

    if (Math.abs(metS - lastEvBuild) >= 5) {
        lastEvBuild = metS;
        const done = EVENTS.filter(e => e.met <= metS);
        const up   = EVENTS.filter(e => e.met >  metS);
        document.getElementById('eventList').innerHTML =
            [...done.slice(-2), ...up.slice(0, 12)].map(ev => {
                const isDone = ev.met <= metS;
                const isNext = !isDone && up[0] === ev;
                const rem    = ev.met - metS;
                const dc     = isDone ? 'done' : (ev.cat === 'entry' ? 'entry' : (isNext ? 'crit' : 'up'));
                return `<div class="event-item">
                    <div class="ev-dot ${dc}"></div>
                    <div style="flex:1;min-width:0;">
                        <div style="font-size:10px;${isDone ? 'color:var(--text-dim);text-decoration:line-through;' : ''}">${ev.name}</div>
                        <div style="display:flex;gap:6px;margin-top:1px;">
                            <span class="ev-met">${fMETs(ev.met)}</span>
                            ${!isDone ? `<span class="ev-time" style="color:${isNext ? 'var(--amber)' : 'var(--text-dim)'}">T-${fCDs(rem)}</span>` : ''}
                        </div>
                    </div></div>`;
            }).join('');
    }
}
setInterval(tick, 1000); tick();

// ═══════════════════════════════════════════════════════════════════════
// HORIZONS DATA STORE & FETCH
// ═══════════════════════════════════════════════════════════════════════
let orionTrack = [];
let earthTrack = [];
let moonTrack = [];
let dataReady  = false;
let telemQuat = null;

async function fetchTelemetry() {
    try {
        const meta = await fetch(
            "https://storage.googleapis.com/storage/v1/b/p-2-cen1/o/October%2F1%2FOctober_105_1.txt"
        ).then(r => r.json());

        const data = await fetch(meta.mediaLink).then(r => r.json());

        telemQuat = {
            x: parseFloat(data.Parameter_2012.Value),
            y: parseFloat(data.Parameter_2013.Value),
            z: parseFloat(data.Parameter_2014.Value),
            w: parseFloat(data.Parameter_2015.Value)
        };
        console.log(telemQuat)

    } catch (err) {
        console.warn("Telemetry fetch failed", err);
    }
}

setInterval(fetchTelemetry, 2000);
fetchTelemetry();

function quatToEuler(q) {

    const {x,y,z,w} = q;

    const sinr = 2*(w*x + y*z);
    const cosr = 1 - 2*(x*x + y*y);
    const roll = Math.atan2(sinr, cosr);

    const sinp = 2*(w*y - z*x);
    const pitch = Math.abs(sinp) >= 1
        ? Math.sign(sinp) * Math.PI/2
        : Math.asin(sinp);

    const siny = 2*(w*z + x*y);
    const cosy = 1 - 2*(y*y + z*z);
    const yaw = Math.atan2(siny, cosy);

    return {
        roll: roll * 180/Math.PI,
        pitch: pitch * 180/Math.PI,
        heading: (yaw * 180/Math.PI + 360) % 360
    };
}

function parseCsv(result) {
    const soe = result.indexOf('$$SOE'), eoe = result.indexOf('$$EOE');
    if (soe < 0 || eoe < 0) return [];
    const rows = [];
    for (const line of result.slice(soe + 5, eoe).trim().split('\n')) {
        const t = line.trim();
        if (!t || t.startsWith('JDTDB')) continue;
        const c = t.split(',').map(s => s.trim());
        if (c.length < 10) continue;
        const jd = parseFloat(c[0]), x = parseFloat(c[2]), y = parseFloat(c[3]), z = parseFloat(c[4]);
        const vx = parseFloat(c[5]), vy = parseFloat(c[6]), vz = parseFloat(c[7]);
        const lt = parseFloat(c[8]), rg = parseFloat(c[9]), rr = parseFloat(c[10]);
        if (!isNaN(jd) && !isNaN(x)) rows.push({ jd, x, y, z, vx, vy, vz, lt, rg, rr });
    }
    console.log(rows)
    return rows;
}

function lerp(a, b, t) {
    return {
        jd: b.jd,
        x:  a.x  + (b.x  - a.x)  * t,  y:  a.y  + (b.y  - a.y)  * t,  z:  a.z  + (b.z  - a.z)  * t,
        vx: a.vx + (b.vx - a.vx) * t,  vy: a.vy + (b.vy - a.vy) * t,  vz: a.vz + (b.vz - a.vz) * t,
        lt: a.lt + (b.lt - a.lt) * t,   rg: a.rg + (b.rg - a.rg) * t,  rr: a.rr + (b.rr - a.rr) * t,
    };
}

function interp(track, utcDate) {
    if (!track.length) return null;
    const jd = utcDate.getTime() / 86400000 + 2440587.5;
    if (jd <= track[0].jd)                return { ...track[0] };
    if (jd >= track[track.length - 1].jd) return { ...track[track.length - 1] };
    let lo = 0, hi = track.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (track[m].jd <= jd) lo = m; else hi = m; }
    return lerp(track[lo], track[hi], (jd - track[lo].jd) / (track[hi].jd - track[lo].jd));
}

function orionGeo(utcDate) {
    const o = interp(orionTrack, utcDate);
    const e = interp(earthTrack, utcDate);
    if (!o) return null;
    if (e)  return { x: o.x-e.x, y: o.y-e.y, z: o.z-e.z, vx: o.vx-e.vx, vy: o.vy-e.vy, vz: o.vz-e.vz, lt: o.lt, rg: o.rg, rr: o.rr };
    return o;
}
window._orionGeo = orionGeo;

function setTB(cls, txt) {
    const el = document.getElementById('telemBadge');
    el.className   = 'telem-badge' + (cls ? ' ' + cls : '');
    el.textContent = txt;
}

async function hFetch(cmd, start, stop, step) {
    const p = new URLSearchParams({
        format: 'json', COMMAND: cmd, OBJ_DATA: 'NO', MAKE_EPHEM: 'YES',
        EPHEM_TYPE: 'VECTORS', CENTER: '500@399', REF_SYSTEM: 'ICRF', REF_PLANE: 'FRAME',
        VEC_TABLE: '3', VEC_CORR: 'NONE', OUT_UNITS: 'KM-S', CSV_FORMAT: 'YES', CAL_TYPE: 'GREGORIAN',
        START_TIME: start, STOP_TIME: stop, STEP_SIZE: step,
    });
    const r = await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + p.toString());
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    if (!d.result) throw new Error('no result');
    return parseCsv(d.result);
}

async function fetchAll() {
    setTB('loading', 'FETCHING JPL HORIZONS…');

    try {
        const [orion, earth] = await Promise.all([
            hFetch("'-1024'", "'A.D. 2026-APR-02 01:58:33 TDB'", "'A.D. 2026-APR-10 23:56:18'", "'1 m'"),
            hFetch("'399'",   "'A.D. 2026-APR-02 01:58:33 TDB'", "'A.D. 2026-APR-10 23:56:18'", "'1 m'")
        ]);

        const moon = await Promise.all([
            hFetch("'301'", "'A.D. 2026-APR-02 01:58:33 TDB'", "'A.D. 2026-APR-10 23:56:18'", "'10 m'")
        ]);

        if (!orion.length) throw new Error('no orion rows');

        orionTrack = orion;
        earthTrack = earth;
        moonTrack  = moon[0];

        dataReady = true;

        document.getElementById('ptCount').textContent    = orion.length + ' pts';
        document.getElementById('lastFetch').textContent  = new Date().toISOString().slice(11, 19) + 'Z';
        document.getElementById('sTelemStat').textContent = 'JPL HORIZONS/AROW';
        document.getElementById('sTelemStat').className   = 'dv g';

        setTB('', 'HORIZONS · ' + new Date().toISOString().slice(11, 16) + 'Z');

    } catch (err) {
        console.warn('Horizons fetch error, trying local fallback:', err);

        try {
            // 🔁 LOCAL JSON FALLBACK
            const [orionRes, earthRes, moonRes] = await Promise.all([
                fetch('orion.json'),
                fetch('earth.json'),
                fetch('moon.json')
            ]);

            if (!orionRes.ok || !earthRes.ok || !moonRes.ok) {
                throw new Error('local fetch failed');
            }

            const [orion, earth, moon] = await Promise.all([
                orionRes.json(),
                earthRes.json(),
                moonRes.json()
            ]);

            if (!orion.length) throw new Error('empty local data');

            orionTrack = orion;
            earthTrack = earth;
            moonTrack  = moon[0];

            dataReady = true;

            document.getElementById('ptCount').textContent    = orion.length + ' pts (local)';
            document.getElementById('sTelemStat').textContent = 'LOCAL DATA';
            document.getElementById('sTelemStat').className   = 'dv am';

            setTB('warn', 'LOCAL TRAJECTORY');

        } catch (localErr) {
            console.warn('Local fallback failed:', localErr);

            // 🔻 FINAL HARD FALLBACK (your existing one)
            orionTrack = [
                { jd: 2461133.5, x: -1.461472928379088e8, y: -3.135064729836619e7, z: -1.356397398988605e7, vx: -5.08, vy: 30.89, vz: 13.37, lt: 497.4, rg: 1.490e8, rr: -0.31 },
                { jd: 2461140.5, x: -1.414070227100541e8, y: -4.743861597498824e7, z: -2.057703618263876e7, vx: 10.17, vy: -24.64, vz: -10.56, lt: 502.2, rg: 1.506e8, rr: -0.35 }
            ];

            dataReady = true;

            document.getElementById('ptCount').textContent    = '2 pts (fallback)';
            document.getElementById('sTelemStat').textContent = 'STATIC FALLBACK';
            document.getElementById('sTelemStat').className   = 'dv am';

            setTB('error', 'HORIZONS + LOCAL FAILED');
        }
    }

    if (window._onDataReady) window._onDataReady();
}

// ═══════════════════════════════════════════════════════════════════════
// NAV MENU
// ═══════════════════════════════════════════════════════════════════════
function toggleNav() {
    document.getElementById('navBtn').classList.toggle('open');
    document.getElementById('navDD').classList.toggle('open');
}
function selView(el) {
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    el.classList.add('active');

    // Determine which page to go to
    let text = el.textContent.trim(); // get the item text
    let url = '';

    switch(text) {
        case 'Mission Tracker': url = 'index.html'; break;
        case 'Live Views': url = 'live-views.html'; break;
        case 'Live Mission Coverage': url = 'live-coverage.html'; break;
        case 'Pure Data (mobile)': url = 'pure-data.html'; break;
        default: url = '#'; 
    }

    // Navigate to the page
    if(url !== '#') {
        window.location.href = url;
    }
}

document.addEventListener('click', e => {
    if (!document.getElementById('navWrap').contains(e.target)) {
        document.getElementById('navBtn').classList.remove('open');
        document.getElementById('navDD').classList.remove('open');
    }
});

// ═══════════════════════════════════════════════════════════════════════
// CESIUM
// ═══════════════════════════════════════════════════════════════════════
Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIzOGVmNjUzMy1kMmRhLTRhNzctODQxYy03N2YxOGFkZGMxYjgiLCJpZCI6NDEyNzY0LCJpYXQiOjE3NzUxMTkzNzV9.buS_Aab9n-tKnafMO9WPAas0osPFCRmBdd_tjzeN3g0';
Cesium.Ellipsoid.default = Cesium.Ellipsoid.MOON;

function addSeconds(iso, seconds) {
    const d = new Date(iso);
    d.setSeconds(d.getSeconds() + seconds);
    return d.toISOString();
}

function ephemerisToCzml(ephemerisArray, startTimeISO) {
    const positions = [];
    const startJD   = ephemerisArray[0].jd;
    ephemerisArray.forEach(e => {
        const seconds = (e.jd - startJD) * 86400;
        positions.push(seconds, e.x * 1000, e.y * 1000, e.z * 1000); // km → m
    });
    //console.log(positions);
    const endISO = addSeconds(startTimeISO, positions[positions.length - 4]);
    return [
        {
            id: 'document', name: 'Orion Artemis II', version: '1.0',
            clock: { interval: `${startTimeISO}/${endISO}`, currentTime: new Date().toISOString(),
                    multiplier: 1, range: 'LOOP_STOP', step: 'SYSTEM_CLOCK_MULTIPLIER' },
        },
        {
            id: 'orion', name: 'Orion Spacecraft',
            availability: `${startTimeISO}/${endISO}`,
            position: {
                epoch: startTimeISO, cartesian: positions,
                interpolationAlgorithm: 'LINEAR', interpolationDegree: 1, referenceFrame: 'INERTIAL',
            },
            point: { pixelSize: 10, color: { rgba: [255, 165, 0, 255] } },
            path: {
                material: { polylineOutline: { color: { rgba: [255,165,0,255] }, outlineColor: { rgba: [0,0,0,255] }, outlineWidth: 1 } },
                width: 2, leadTime: 86400 * 7, trailTime: 86400 * 7, resolution: 60,
            },
        },
    ];
}

const viewer = new Cesium.Viewer('cesiumContainer', { shouldAnimate: true, timeline: false, animation: false });
viewer.scene.globe.enableLighting = true;
viewer.scene.moon.show   = true;
viewer.scene.skyBox.show = true;
viewer.scene.sun.show    = true;
viewer.scene.imageBasedLighting = new Cesium.ImageBasedLighting({
    imageBasedLightingFactor: new Cesium.Cartesian2(1.5, 1.5)
});

let orionEntity = null;
let czmlEntity = null;
async function loadOrion() {
    await fetchAll();
    //console.log(moonTrack);
    const moonCzml = ephemerisToCzml(moonTrack, '2026-04-02T01:58:33Z');
    moonCzml[1].id = "moonOrbit";
    moonCzml[1].name = "The Moon";
    moonCzml[1].path = {
        material: {
            solidColor: {
                color: { rgba: [200, 200, 255, 150] }
            }
        },
        width: 1,
        leadTime: 86400 * 7,
        trailTime: 86400 * 7
    };
    moonCzml[1].point = undefined;

    const moonDs = await Cesium.CzmlDataSource.load(moonCzml);
    viewer.dataSources.add(moonDs);

    const czml = ephemerisToCzml(orionTrack, '2026-04-02T01:58:33Z');
    const ds   = await Cesium.CzmlDataSource.load(czml);

    viewer.dataSources.add(ds);

    czmlEntity = ds.entities.getById('orion');

    czmlEntity.model = new Cesium.ModelGraphics({
        uri: './orion.glb',
        scale: 5000,
        minimumPixelSize: 64,
        maximumScale: 200000
    });

    viewer.trackedEntity = czmlEntity;

    viewer.clock.currentTime   = Cesium.JulianDate.now();
    viewer.clock.multiplier    = 1;
    viewer.clock.shouldAnimate = true;
}
loadOrion();

//navball
const NB_SIZE = 156;
const nbc = document.getElementById('navballCanvas');
const nbr = new THREE.WebGLRenderer({ canvas: nbc, antialias: true, alpha: true });
nbr.setSize(NB_SIZE, NB_SIZE);
nbr.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
const cam2  = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
cam2.position.set(0, 0, 2.6);
scene.add(new THREE.AmbientLight(0xffffff, 0.9));

function initNavball(tex) {
    const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(1, 64, 64),
        new THREE.MeshPhongMaterial({ map: tex, shininess: 55, specular: new THREE.Color(0x443366) })
    );
    scene.add(sphere);
    window._navballSphere = sphere;
    (function renderLoop() { requestAnimationFrame(renderLoop); nbr.render(scene, cam2); })();
}
new THREE.TextureLoader().load('navball.png', initNavball, undefined, () => initNavball(fallbackTex()));

// Attitude state — derived from velocity vector (prograde-pointing)
//   heading (°): azimuth in XY plane, 0–360°
//   pitch   (°): elevation above/below XY plane, −90…+90°
//   roll    (°): fixed 0° (undefined for prograde mode)
const attitude = { heading: 0, pitch: 0, roll: 0 };

function applyAttitude() {
    if (!window._navballSphere) return;
    window._navballSphere.rotation.order = 'YXZ';
    window._navballSphere.rotation.y = THREE.MathUtils.degToRad(-(attitude.heading + 90));
    window._navballSphere.rotation.x = THREE.MathUtils.degToRad(-attitude.pitch);
    window._navballSphere.rotation.z = THREE.MathUtils.degToRad(-attitude.roll);
}

// ═══════════════════════════════════════════════════════════════════════
// HEADING STRIP
// ═══════════════════════════════════════════════════════════════════════
(() => {
    const tape      = document.getElementById('hdgTape');
    const cardinals = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
    let html = '';
    // Wide tick range so the tape never runs out at any heading
    for (let deg = -360; deg <= 720; deg += 10) {
        const norm       = ((deg % 360) + 360) % 360;
        const isCardinal = norm % 90 === 0;
        html += `<div class="hdg-tick${isCardinal ? ' card' : ''}">${isCardinal ? cardinals[norm] : norm}</div>`;
    }
    tape.innerHTML = html;
})();

function updateHeading(headingDeg) {
    // Tape starts at −360°. Each tick is 22px wide.
    // Translate so the current heading tick lands at the strip centre (171/2 = 85.5px).
    const TICK_W     = 22;
    const STRIP_CX   = 171 / 2;
    const TAPE_START = -360;
    const tickPx     = ((headingDeg+5 - TAPE_START) / 10) * TICK_W;
    document.getElementById('hdgTape').style.transform = `translateX(${STRIP_CX - tickPx}px)`;
}

// ═══════════════════════════════════════════════════════════════════════
// VERTICAL TAPE GAUGES
// ═══════════════════════════════════════════════════════════════════════
// leftSide=true  → spine on LEFT  (x=0), ticks extend RIGHT → used for speed
// leftSide=false → spine on RIGHT (x=W), ticks extend LEFT  → used for altitude
// i=+5 (top) = higher value, i=−5 (bottom) = lower value.
function drawTape(id, val, spread, leftSide) {
    const NS  = 'http://www.w3.org/2000/svg';
    const svg = document.getElementById(id);
    svg.innerHTML = '';

    const W  = 80, H = 160;
    const cx  = leftSide ? 0 : W;   // spine x
    const dir = leftSide ? 1 : -1;  // tick direction: +1=right, −1=left
    const cy  = H / 2;
    const step    = spread / 10;
    const spacing = H / 10;         // px between ticks (16px)

    // Spine line
    const spine = document.createElementNS(NS, 'line');
    spine.setAttribute('x1', cx); spine.setAttribute('y1', 0);
    spine.setAttribute('x2', cx); spine.setAttribute('y2', H);
    spine.setAttribute('stroke', '#2a2a38'); spine.setAttribute('stroke-width', '2');
    svg.appendChild(spine);

    // Ticks and labels
    for (let i = -5; i <= 5; i++) {
        const y        = cy - i * spacing;   // +i = upward = higher value
        const isCentre = i === 0;
        const isMaj    = i % 5 === 0;
        const tickLen  = isCentre ? 20 : isMaj ? 14 : 8;
        const colour   = isCentre ? '#c8b8ff' : isMaj ? '#6b6b85' : '#3a3a50';
        const sw       = isCentre ? '2' : isMaj ? '1.5' : '1';

        const ln = document.createElementNS(NS, 'line');
        ln.setAttribute('x1', cx);                 ln.setAttribute('y1', y);
        ln.setAttribute('x2', cx + dir * tickLen); ln.setAttribute('y2', y);
        ln.setAttribute('stroke', colour);          ln.setAttribute('stroke-width', sw);
        svg.appendChild(ln);

        if (isCentre || isMaj) {
            const lbl = document.createElementNS(NS, 'text');
            lbl.setAttribute('x', cx + dir * (tickLen + 5));
            lbl.setAttribute('y', y);
            lbl.setAttribute('text-anchor', leftSide ? 'start' : 'end');
            lbl.setAttribute('dominant-baseline', 'middle');
            lbl.setAttribute('font-family', "'Space Mono',monospace");
            lbl.setAttribute('font-size', isCentre ? '10' : '7');
            lbl.setAttribute('fill', colour);
            lbl.textContent = Number((val + i * step).toFixed(1)).toLocaleString();
            svg.appendChild(lbl);
        }
    }

    // Centre pointer triangle (tip touches spine, base points inward)
    const tri = document.createElementNS(NS, 'polygon');
    tri.setAttribute('points', `${cx},${cy} ${cx - dir*10},${cy-5} ${cx - dir*10},${cy+5}`);
    tri.setAttribute('fill', '#c8b8ff');
    svg.appendChild(tri);
}

// ═══════════════════════════════════════════════════════════════════════
// HUD UPDATE LOOP
// ═══════════════════════════════════════════════════════════════════════
function hudLoop() {
    const geo = window._orionGeo ? window._orionGeo(new Date()) : null;

    let vx = 0, vy = 0, vz = 0;
    let px = 0, py = 0, pz = 0;
    let speed = 0, range = 0, rangeRate = 0, lightTime = 0;

    if (geo) {
        ({ x: px, y: py, z: pz, vx, vy, vz, rr: rangeRate, lt: lightTime } = geo);
        speed = Math.sqrt(vx*vx + vy*vy + vz*vz);
        range = Math.sqrt(px*px + py*py + pz*pz) - 6371;
    }

    // Tape gauges
    drawTape('svgSpd', speed, Math.max(0.5,   speed * 0.4), true);   // left tape
    drawTape('svgAlt', range, Math.max(10000, range * 0.1), false);  // right tape
    document.getElementById('hudSpd').textContent = speed.toFixed(3);
    document.getElementById('hudAlt').textContent = range > 0 ? Math.round(range).toLocaleString() : '—';

    // Right sidebar — velocity
    document.getElementById('rSpd').textContent = speed.toFixed(4) + ' km/s';
    document.getElementById('rVx').textContent  = vx.toFixed(4)    + ' km/s';
    document.getElementById('rVy').textContent  = vy.toFixed(4)    + ' km/s';
    document.getElementById('rVz').textContent  = vz.toFixed(4)    + ' km/s';

    // Right sidebar — position
    document.getElementById('rPx').textContent = Math.round(px).toLocaleString() + ' km';
    document.getElementById('rPy').textContent = Math.round(py).toLocaleString() + ' km';
    document.getElementById('rPz').textContent = Math.round(pz).toLocaleString() + ' km';

    // Right sidebar — navigation
    document.getElementById('rRange').textContent = range > 0 ? Math.round(range).toLocaleString() + ' km' : '—';
    document.getElementById('rRR').textContent    = rangeRate ? rangeRate.toFixed(4)    + ' km/s' : '—';
    document.getElementById('rLT').textContent    = lightTime ? (lightTime/2).toFixed(2) + ' s'   : '—';

    if (telemQuat) {
        const e = quatToEuler(telemQuat);

        attitude.heading = e.heading;
        attitude.pitch   = e.pitch;
        attitude.roll    = e.roll;
    
        if (czmlEntity) {
            czmlEntity.orientation = new Cesium.ConstantProperty(telemQuat);
        }
    }
    // Attitude from velocity vector (prograde-pointing)
    else if (speed > 1e-9) {
        attitude.pitch   = Math.asin(vz / speed) * 180 / Math.PI;
        attitude.heading = ((Math.atan2(vy, vx) * 180 / Math.PI) % 360 + 360) % 360;
        attitude.roll    = 0;
    }

    applyAttitude();
    updateHeading(attitude.heading);

    const rollPtr = document.getElementById('rollPtr');
    if (rollPtr) rollPtr.setAttribute('transform', `rotate(${attitude.roll},0,0)`);

    const signedDeg = v => (v >= 0 ? '+' : '') + v.toFixed(1) + '°';
    document.getElementById('attP').textContent = signedDeg(attitude.pitch);
    document.getElementById('attH').textContent = attitude.heading.toFixed(1) + '°';
    document.getElementById('attR').textContent = signedDeg(attitude.roll);

    // Right sidebar — attitude
    document.getElementById('rHdg').textContent   = attitude.heading.toFixed(1) + '°';
    document.getElementById('rPitch').textContent = signedDeg(attitude.pitch);
    document.getElementById('rRoll').textContent  = signedDeg(attitude.roll);

    requestAnimationFrame(hudLoop);
}
hudLoop();

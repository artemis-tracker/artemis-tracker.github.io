'use strict';

// ═══════════════════════════════════════════════════════════════════════
// CONSTANTS & MISSION EVENTS
// ═══════════════════════════════════════════════════════════════════════
const LAUNCH_UTC = new Date('2026-04-01T22:35:12Z');
const MISSION_DURATION_S = 9 * 86400 + 1 * 3600 + 57 * 60;

const ms = (d, h, m, s = 0) => d * 86400 + h * 3600 + m * 60 + s;

const EVENTS = [
    { id: 'launch', name: 'Launch from LC-39B', met: ms(0, 0, 0), type: 'MILESTONE', cat: 'done' },
    { id: 'solar', name: 'Solar array deploy', met: ms(0, 0, 20), type: 'SYSTEMS', cat: 'done' },
    { id: 'prm', name: 'Perigee raise maneuver', met: ms(0, 0, 49, 50), type: 'BURN', cat: 'done' },
    { id: 'arm', name: 'Apogee raise maneuver', met: ms(0, 1, 47, 57), type: 'BURN', cat: 'done' },
    { id: 'sep', name: 'Orion / ICPS separation', met: ms(0, 3, 24, 18), type: 'SYSTEMS', cat: 'done' },
    { id: 'uppersep', name: 'Upper stage separation burn', met: ms(0, 4, 50), type: 'BURN', cat: 'done' },
    { id: 'disposal', name: 'ICPS disposal burn', met: ms(0, 5, 0), type: 'BURN', cat: 'done' },
    { id: 'cubesats', name: 'CubeSat deploy sequence', met: ms(0, 5, 4), type: 'PAYLOAD', cat: 'done' },
    { id: 'prb2', name: 'Perigee raise burn #2', met: ms(0, 12, 55), type: 'BURN', cat: 'done' },
    { id: 'tli_s', name: 'TLI burn start', met: ms(1, 1, 14), type: 'BURN', cat: 'done' },
    { id: 'tli_e', name: 'TLI complete (Δv=388 m/s)', met: ms(1, 1, 19), type: 'BURN', cat: 'done' },
    { id: 'sh_in', name: 'Earth shadow entrance', met: ms(1, 1, 35), type: 'ORBITAL', cat: 'done' },
    { id: 'sh_out', name: 'Earth shadow exit', met: ms(1, 2, 41), type: 'ORBITAL', cat: 'done' },
    { id: 'tcm1', name: 'Trajectory correction burn #1', met: ms(2, 0, 8), type: 'BURN', cat: 'done' },
    { id: 'tcm2', name: 'Trajectory correction burn #2', met: ms(3, 1, 8), type: 'BURN', cat: 'up' },
    { id: 'tcm3', name: 'Trajectory correction burn #3', met: ms(4, 4, 29), type: 'BURN', cat: 'up' },
    { id: 'lsoi', name: 'Lunar sphere of influence entry', met: ms(4, 6, 8), type: 'ORBITAL', cat: 'up' },
    { id: 'closest', name: 'Closest approach to Moon', met: ms(5, 0, 31), type: 'MILESTONE', cat: 'up' },
    { id: 'maxdist', name: 'Maximum distance from Earth', met: ms(5, 0, 34), type: 'ORBITAL', cat: 'up' },
    { id: 'lsoi_x', name: 'Lunar sphere of influence exit', met: ms(5, 18, 52), type: 'ORBITAL', cat: 'up' },
    { id: 'rtcm1', name: 'Return correction burn #1', met: ms(6, 1, 29), type: 'BURN', cat: 'up' },
    { id: 'manual', name: 'Manual piloting demonstration', met: ms(7, 4, 20), type: 'OPS', cat: 'up' },
    { id: 'rtcm2', name: 'Return correction burn #2', met: ms(8, 4, 29), type: 'BURN', cat: 'up' },
    { id: 'rtcm3', name: 'Return correction burn #3', met: ms(8, 20, 29), type: 'BURN', cat: 'up' },
    { id: 'cmsep', name: 'Crew/Service module separation', met: ms(9, 1, 9), type: 'SYSTEMS', cat: 'entry' },
    { id: 'cmraise', name: 'Crew module raise burn', met: ms(9, 1, 12), type: 'BURN', cat: 'entry' },
    { id: 'ei', name: 'Entry interface (122 km)', met: ms(9, 1, 29), type: 'ENTRY', cat: 'entry' },
    { id: 'splash', name: 'Splashdown · Pacific off Baja', met: ms(9, 1, 42), type: 'MILESTONE', cat: 'entry' },
    { id: 'pwrdn', name: 'Orion final power down', met: ms(9, 1, 57), type: 'MILESTONE', cat: 'entry' },
];

const PHASES = [
    { s: ms(0, 0, 0), e: ms(1, 1, 14), name: 'Earth Orbit & TLI Prep', desc: 'Orion in Earth parking orbit, raising apogee and preparing for trans-lunar injection.' },
    { s: ms(1, 1, 14), e: ms(1, 1, 19), name: 'TLI Burn', desc: 'Trans-Lunar Injection burn (5m 55s). Delta-v ≈ 388 m/s. Departing Earth orbit.' },
    { s: ms(1, 1, 19), e: ms(4, 6, 8), name: 'Trans-Lunar Coast', desc: 'Orion coasting toward the Moon on a free-return trajectory.' },
    { s: ms(4, 6, 8), e: ms(5, 18, 52), name: 'Lunar Sphere of Influence', desc: 'Orion within the Moon\'s gravitational SOI. Closest approach at MET +5d 00:31.' },
    { s: ms(5, 18, 52), e: ms(9, 1, 9), name: 'Return Trans-Earth Coast', desc: 'Free-return trajectory back to Earth. Return correction burns as required.' },
    { s: ms(9, 1, 9), e: ms(9, 1, 57), name: 'Earth Entry & Splashdown', desc: 'CM/SM separation, entry interface, parachute deploy, splashdown, power down.' },
];

const PHASE_KEYS = ['eo', 'tli', 'tlc', 'lsoi', 'ret', 'entry'];
const PHASE_COLOURS = { eo: '#6ee7b7', tli: '#fbbf24', tlc: '#c8b8ff', lsoi: '#f59e0b', ret: '#f87171', entry: '#ff6b6b' };
const LAUNCH_JD = LAUNCH_UTC.getTime() / 86400000 + 2440587.5;

function phaseKey(jd) {
    const d = jd - LAUNCH_JD;
    if (d < ms(1, 1, 14) / 86400) return 'eo';
    if (d < ms(1, 1, 19) / 86400) return 'tli';
    if (d < ms(4, 6, 8) / 86400) return 'tlc';
    if (d < ms(5, 18, 52) / 86400) return 'lsoi';
    if (d < ms(9, 1, 9) / 86400) return 'ret';
    return 'entry';
}

function curPhase(metS) { return PHASES.find(p => metS >= p.s && metS < p.e) || PHASES[PHASES.length - 1]; }
function nextEvent(metS) { return EVENTS.find(e => e.met > metS) || null; }
function getMETsec() { return (Date.now() - LAUNCH_UTC.getTime()) / 1000; }

// ═══════════════════════════════════════════════════════════════════════
// TIME FORMATTING
// ═══════════════════════════════════════════════════════════════════════
const z2 = n => String(Math.floor(Math.abs(n))).padStart(2, '0');
const fMET = s => { s = Math.floor(Math.abs(s)); return `+${z2(s / 86400 | 0)}:${z2((s % 86400) / 3600 | 0)}:${z2((s % 3600) / 60 | 0)}:${z2(s % 60)}`; };
const fMETs = s => { s = Math.floor(Math.abs(s)); return `+${s / 86400 | 0}d ${z2((s % 86400) / 3600 | 0)}:${z2((s % 3600) / 60 | 0)}:${z2(s % 60)}`; };
const fCD = s => { s = Math.floor(Math.abs(s)); return `${z2(s / 86400 | 0)}:${z2((s % 86400) / 3600 | 0)}:${z2((s % 3600) / 60 | 0)}:${z2(s % 60)}`; };
const fCDs = s => {
    s = Math.floor(Math.abs(s));
    if (s > 86400) return `${s / 86400 | 0}d ${z2((s % 86400) / 3600 | 0)}h`;
    if (s > 3600) return `${z2(s / 3600 | 0)}:${z2((s % 3600) / 60 | 0)}:${z2(s % 60)}`;
    return `${z2(s / 60 | 0)}:${z2(s % 60)}`;
};
const metToUTC = ms_ => { const d = new Date(LAUNCH_UTC.getTime() + ms_ * 1000); return `Apr ${d.getUTCDate()} ${z2(d.getUTCHours())}:${z2(d.getUTCMinutes())} UTC`; };

// ═══════════════════════════════════════════════════════════════════════
// CLOCK & LEFT SIDEBAR
// ═══════════════════════════════════════════════════════════════════════
let lastEvBuild = -999;

function tick() {
    const now = new Date();
    document.getElementById('clock').textContent = now.toISOString().slice(11, 19);
    const metS = getMETsec();
    document.getElementById('metMap').textContent = fMET(metS);
    const s = Math.floor(metS);
    document.getElementById('metShort').textContent = `+${z2(s / 3600 | 0)}:${z2((s % 3600) / 60 | 0)}:${z2(s % 60)}`;

    const nxt = nextEvent(metS);
    if (nxt) {
        const rem = nxt.met - metS;
        document.getElementById('nextEvName').textContent = nxt.name;
        document.getElementById('nextEvCd').textContent = fCD(rem);
        document.getElementById('nextEvMET').textContent = fMETs(nxt.met);
        document.getElementById('nextEvUTC').textContent = metToUTC(nxt.met);
        document.getElementById('nextEvType').textContent = nxt.type;
        const b = document.getElementById('nextEvBadge');
        b.textContent = nxt.type;
        b.className = 'mnv-badge' + (nxt.cat === 'entry' ? ' red' : nxt.type === 'BURN' ? ' amber' : nxt.type === 'MILESTONE' ? ' green' : '');
    }

    const ph = curPhase(metS);
    document.getElementById('curPhaseName').textContent = ph.name;
    document.getElementById('curPhaseDesc').textContent = ph.desc;
    document.getElementById('phaseBadgeTxt').textContent = ph.name.toUpperCase();
    document.getElementById('progBar').style.width = Math.min(100, metS / MISSION_DURATION_S * 100).toFixed(1) + '%';
    document.getElementById('propRem').textContent = Math.max(0, 100 - metS / MISSION_DURATION_S * 45).toFixed(1) + '%';

    if (Math.abs(metS - lastEvBuild) >= 5) {
        lastEvBuild = metS;
        const done = EVENTS.filter(e => e.met <= metS), up = EVENTS.filter(e => e.met > metS);
        document.getElementById('eventList').innerHTML =
            [...done.slice(-2), ...up.slice(0, 12)].map(ev => {
                const isDone = ev.met <= metS, isNext = !isDone && up[0] === ev, rem = ev.met - metS;
                const dc = isDone ? 'done' : (ev.cat === 'entry' ? 'entry' : (isNext ? 'crit' : 'up'));
                return `<div class="event-item">
                    <div class="ev-dot ${dc}"></div>
                    <div style="flex:1;min-width:0;">
                        <div style="font-size:10px;${isDone ? 'color:var(--text-dim);text-decoration:line-through;' : ''}">${ev.name}</div>
                        <div style="display:flex;gap:6px;margin-top:1px;">
                            <span class="ev-met">${fMETs(ev.met)}</span>
                            ${!isDone ? `<span class="ev-time" style="color:${isNext ? 'var(--amber)' : 'var(--text-dim)'}">T−${fCDs(rem)}</span>` : ''}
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
let dataReady = false;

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
    //console.log(rows)
    return rows;
}

function lerp(a,b,t) {
    return {jd:b.jd,
        x:a.x+(b.x-a.x)*t,  y:a.y+(b.y-a.y)*t,  z:a.z+(b.z-a.z)*t,
        vx:a.vx+(b.vx-a.vx)*t, vy:a.vy+(b.vy-a.vy)*t, vz:a.vz+(b.vz-a.vz)*t,
        lt:a.lt+(b.lt-a.lt)*t, rg:a.rg+(b.rg-a.rg)*t, rr:a.rr+(b.rr-a.rr)*t};
}

function interp(track, utcDate) {
    if(!track.length) return null;
    const jd = utcDate.getTime()/86400000+2440587.5;
    if(jd<=track[0].jd)              return {...track[0]};
    if(jd>=track[track.length-1].jd) return {...track[track.length-1]};
    let lo=0, hi=track.length-1;
    while(hi-lo>1){ const m=(lo+hi)>>1; if(track[m].jd<=jd) lo=m; else hi=m; }
    return lerp(track[lo], track[hi], (jd-track[lo].jd)/(track[hi].jd-track[lo].jd));
}

// Get geocentric ECI state of Orion at a given JS Date
function orionGeo(utcDate) {
    const o = interp(orionTrack, utcDate);
    const e = interp(earthTrack, utcDate);
    if(!o) return null;
    if(e) return {x:o.x-e.x, y:o.y-e.y, z:o.z-e.z, vx:o.vx-e.vx, vy:o.vy-e.vy, vz:o.vz-e.vz, lt:o.lt, rg:o.rg, rr:o.rr};
    return o;
}
window._orionGeo = orionGeo;

function setTB(cls, txt) { const el = document.getElementById('telemBadge'); el.className = 'telem-badge' + (cls ? ' ' + cls : ''); el.textContent = txt; }

async function hFetch(cmd, start, stop, step) {
    const p = new URLSearchParams({
        format: 'json', COMMAND: cmd, OBJ_DATA: 'NO', MAKE_EPHEM: 'YES',
        EPHEM_TYPE: 'VECTORS', CENTER: '500@399', REF_SYSTEM: 'ICRF', REF_PLANE: 'FRAME',
        VEC_TABLE: '3', VEC_CORR: 'NONE', OUT_UNITS: 'KM-S', CSV_FORMAT: 'YES', CAL_TYPE: 'GREGORIAN',
        START_TIME: start, STOP_TIME: stop, STEP_SIZE: step
    });
    const r = await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?' + p.toString());
    if (!r.ok) throw new Error('proxy ' + r.status);
    const d = await r.json();
    if (!d.result) throw new Error('no result');
    console.log(d.result);
    return parseCsv(d.result);
}

async function fetchAll() {
    setTB('loading', 'FETCHING JPL HORIZONS…');
    try {
        const [orion, earth] = await Promise.all([
            hFetch("'-1024'", "'A.D. 2026-APR-02 01:58:33 TDB'", "'A.D. 2026-APR-10 23:56:18'", "'1 m'"),
            hFetch("'399'", "'A.D. 2026-APR-02 01:58:33 TDB'", "'A.D. 2026-APR-10 23:56:18'", "'1 m'"),
        ]);
        if (!orion.length) throw new Error('no orion rows');
        orionTrack = orion; earthTrack = earth; dataReady = true;
        document.getElementById('ptCount').textContent = orion.length + ' pts';
        document.getElementById('lastFetch').textContent = new Date().toISOString().slice(11, 19) + 'Z';
        document.getElementById('sTelemStat').textContent = 'JPL HORIZONS';
        document.getElementById('sTelemStat').className = 'dv g';
        setTB('', 'HORIZONS · ' + new Date().toISOString().slice(11, 16) + 'Z');
    } catch (err) {
        console.warn('Horizons fetch error:', err);
        orionTrack = [
            { jd: 2461133.5, x: -1.461472928379088e8, y: -3.135064729836619e7, z: -1.356397398988605e7, vx: -5.08, vy: 30.89, vz: 13.37, lt: 497.4, rg: 1.490e8, rr: -0.31 },
            { jd: 2461140.5, x: -1.414070227100541e8, y: -4.743861597498824e7, z: -2.057703618263876e7, vx: 10.17, vy: -24.64, vz: -10.56, lt: 502.2, rg: 1.506e8, rr: -0.35 },
        ];
        dataReady = true;
        document.getElementById('ptCount').textContent = '2 pts (fallback)';
        document.getElementById('sTelemStat').textContent = 'STATIC FALLBACK';
        document.getElementById('sTelemStat').className = 'dv am';
        setTB('error', 'HORIZONS UNAVAIL · STATIC');
    }
    if (window._onDataReady) window._onDataReady();
}

// ═══════════════════════════════════════════════════════════════════════
// NAV
// ═══════════════════════════════════════════════════════════════════════
function toggleNav() { document.getElementById('navBtn').classList.toggle('open'); document.getElementById('navDD').classList.toggle('open'); }
function selView(el) { document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active')); el.classList.add('active'); toggleNav(); }
document.addEventListener('click', e => { if (!document.getElementById('navWrap').contains(e.target)) { document.getElementById('navBtn').classList.remove('open'); document.getElementById('navDD').classList.remove('open'); } });

// ═══════════════════════════════════════════════════════════════════════
// CESIUM
// ═══════════════════════════════════════════════════════════════════════
Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIzOGVmNjUzMy1kMmRhLTRhNzctODQxYy03N2YxOGFkZGMxYjgiLCJpZCI6NDEyNzY0LCJpYXQiOjE3NzUxMTkzNzV9.buS_Aab9n-tKnafMO9WPAas0osPFCRmBdd_tjzeN3g0';

function ephemerisToCzml(ephemerisArray, startTimeISO) {
    console.log(ephemerisArray);
    const positions = [];
    const currentTimeISO = new Date().toISOString();
    const startJD = ephemerisArray[0].jd;

    ephemerisArray.forEach((e) => {
        // Convert JD difference → seconds
        const seconds = (e.jd - startJD) * 86400;

        positions.push(seconds, e.x * 1000, e.y * 1000, e.z * 1000); // km → meters
    });

    return [
        {
            id: "document",
            name: "Orion Artemis II",
            version: "1.0",
            clock: {
                interval: `${startTimeISO}/${addSeconds(startTimeISO, positions[positions.length - 4])}`,
                currentTime: currentTimeISO,
                multiplier: 1,
                range: "LOOP_STOP",
                step: "SYSTEM_CLOCK_MULTIPLIER",
            },
        },
        {
            id: "orion",
            name: "Orion Spacecraft",
            availability: `${startTimeISO}/${addSeconds(startTimeISO, positions[positions.length - 4])}`,
            position: {
                epoch: startTimeISO,
                cartesian: positions,
                interpolationAlgorithm: "LINEAR",
                interpolationDegree: 1,
                referenceFrame: "INERTIAL",
            },
            point: {
                pixelSize: 10,
                color: {
                    rgba: [255, 165, 0, 255],
                },
            },
            path: {
                material: {
                    polylineOutline: {
                        color: { rgba: [255, 165, 0, 255] },
                        outlineColor: { rgba: [0, 0, 0, 255] },
                        outlineWidth: 1,
                    },
                },
                width: 2,
                leadTime: 86400 * 7,
                trailTime: 86400 * 7,
                resolution: 60,
            },
        },
    ];
}

const viewer = new Cesium.Viewer("cesiumContainer", {
    shouldAnimate: true,
    timeline: true,
    animation: true,
});

// Enable lighting (Sun)
viewer.scene.globe.enableLighting = true;

// Show Moon
viewer.scene.moon.show = true;

// Better space look
viewer.scene.skyBox.show = true;
viewer.scene.sun.show = true;

async function loadOrion() {
    await fetchAll();
    const czml = ephemerisToCzml(orionTrack, "2026-04-02T01:58:33Z");
    const ds = await Cesium.CzmlDataSource.load(czml);
    viewer.dataSources.add(ds);

    const entity = ds.entities.getById("orion");
    viewer.trackedEntity = entity;

    // ⬇️ KEY PART: sync to real time
    const now = Cesium.JulianDate.now();

    viewer.clock.currentTime = now;
    viewer.clock.multiplier = 1; // real-time speed
    viewer.clock.shouldAnimate = true;
}
// call it
loadOrion();

function addSeconds(iso, seconds) {
    const d = new Date(iso);
    d.setSeconds(d.getSeconds() + seconds);
    return d.toISOString();
}



// ═══════════════════════════════════════════════════════════════════════
// THREE.JS NAVBALL
// ═══════════════════════════════════════════════════════════════════════
const nbc = document.getElementById('navballCanvas');
const nbr = new THREE.WebGLRenderer({ canvas: nbc, antialias: true, alpha: true });
nbr.setSize(104, 104); nbr.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(), cam2 = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
cam2.position.set(0, 0, 2.6);
scene.add(new THREE.AmbientLight(0x334466, 0.9));
const dl2 = new THREE.DirectionalLight(0xffffff, 1.1); dl2.position.set(5, 8, 5); scene.add(dl2);
const rl2 = new THREE.DirectionalLight(0x6655bb, 0.35); rl2.position.set(-4, -2, -3); scene.add(rl2);

function fallbackTex() {
    const S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const c = cv.getContext('2d');
    const sg = c.createLinearGradient(0, 0, 0, S / 2); sg.addColorStop(0, '#071648'); sg.addColorStop(1, '#182e80');
    c.fillStyle = sg; c.fillRect(0, 0, S, S / 2);
    const gg = c.createLinearGradient(0, S / 2, 0, S); gg.addColorStop(0, '#5c2206'); gg.addColorStop(1, '#160802');
    c.fillStyle = gg; c.fillRect(0, S / 2, S, S / 2);
    c.strokeStyle = 'rgba(200,184,255,0.95)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, S / 2); c.lineTo(S, S / 2); c.stroke();
    [[40, 160, '10'], [80, 120, '20'], [120, 80, '30'], [160, 54, '40'], [200, 36, '50']].forEach(([dy, w, l]) => {
        c.strokeStyle = 'rgba(200,184,255,0.6)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo((S - w) / 2, S / 2 - dy); c.lineTo((S + w) / 2, S / 2 - dy); c.stroke();
        c.fillStyle = 'rgba(200,184,255,0.55)'; c.font = "bold 18px monospace";
        c.textAlign = 'right'; c.fillText(l, (S - w) / 2 - 8, S / 2 - dy + 6);
        c.textAlign = 'left'; c.fillText(l, (S + w) / 2 + 8, S / 2 - dy + 6);
    });
    [['N', S / 8], ['E', 3 * S / 8], ['S', 5 * S / 8], ['W', 7 * S / 8]].forEach(([l, x]) => c.fillText(l, x, S / 2 - 20));
    return new THREE.CanvasTexture(cv);
}

function initNB(tex) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), new THREE.MeshPhongMaterial({ map: tex, shininess: 55, specular: new THREE.Color(0x443366) }));
    scene.add(sp); window._nb = sp;
    (function r() { requestAnimationFrame(r); nbr.render(scene, cam2); })();
}

new THREE.TextureLoader().load('navball.png', initNB, undefined, () => initNB(fallbackTex()));

const att = { p: 0, r: 0, y: 0 };
function applyAtt() { if (!window._nb) return; window._nb.rotation.order = 'YXZ'; window._nb.rotation.y = THREE.MathUtils.degToRad(-att.y); window._nb.rotation.x = THREE.MathUtils.degToRad(-att.p); window._nb.rotation.z = THREE.MathUtils.degToRad(-att.r); }
function updPG(az, el) { const R = 46, er = THREE.MathUtils.degToRad(Math.max(-80, Math.min(80, el))), ar = THREE.MathUtils.degToRad(az), r = R * (1 - Math.abs(er) / (Math.PI / 2)), pg = document.getElementById('pgMarker'); pg.style.left = (52 + r * Math.sin(ar)) + 'px'; pg.style.top = (52 - r * Math.sin(er) * Math.cos(ar)) + 'px'; }

(() => { const t = document.getElementById('hdgTape'), c = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }; let h = ''; for (let d = -90; d <= 450; d += 10) { const n = ((d % 360) + 360) % 360, isC = n % 90 === 0; h += `<div class="hdg-tick${isC ? ' card' : ''}">${isC ? c[n] : n}</div>`; } t.innerHTML = h; })();
function updHdg(h) { document.getElementById('hdgTape').style.transform = `translateX(${-(h / 10) * 22 + 9 * 22}px)`; }

function drawTape(id, val, spread, right) {
    const svg = document.getElementById(id), NS = 'http://www.w3.org/2000/svg'; svg.innerHTML = '';
    const cx = right ? -30 : 180, cy = 80, R = 95, ta = 52, sa = -ta / 2;
    const pt = a => ({ x: cx + R * Math.cos((a + 90) * Math.PI / 180), y: cy + R * Math.sin((a + 90) * Math.PI / 180) });
    const s0 = pt(sa), e0 = pt(ta / 2);
    const mp = (sw, sc) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${s0.x},${s0.y} A${R},${R} 0 0 1 ${e0.x},${e0.y}`); p.setAttribute('stroke', sc); p.setAttribute('stroke-width', sw); p.setAttribute('fill', 'none'); svg.appendChild(p); };
    mp(28, '#2a2a38'); mp(26, 'rgba(19,19,26,0.88)');
    const step = spread / 10;
    for (let i = -5; i <= 5; i++) {
        const a = sa + (i + 5) * (ta / 10), tp = pt(a), nx = (tp.x - cx) / R, ny = (tp.y - cy) / R, maj = i % 5 === 0 || i === 0, len = i === 0 ? 14 : maj ? 10 : 6;
        const ln = document.createElementNS(NS, 'line');
        ln.setAttribute('x1', tp.x + nx * 2); ln.setAttribute('y1', tp.y + ny * 2);
        ln.setAttribute('x2', tp.x + nx * (2 + len)); ln.setAttribute('y2', tp.y + ny * (2 + len));
        ln.setAttribute('stroke', i === 0 ? '#c8b8ff' : maj ? '#6b6b85' : '#3a3a50');
        ln.setAttribute('stroke-width', i === 0 ? '2.5' : maj ? '1.5' : '1');
        svg.appendChild(ln);
        if (maj || i === 0) {
            const lbl = document.createElementNS(NS, 'text');
            lbl.setAttribute('x', tp.x + nx * (2 + len + 9)); lbl.setAttribute('y', tp.y + ny * (2 + len + 9));
            lbl.setAttribute('text-anchor', 'middle'); lbl.setAttribute('dominant-baseline', 'middle');
            lbl.setAttribute('font-family', "'Space Mono',monospace"); lbl.setAttribute('font-size', i === 0 ? '9' : '7');
            lbl.setAttribute('fill', i === 0 ? '#c8b8ff' : maj ? '#6b6b85' : '#3a3a50');
            lbl.textContent = Number((val + i * step).toFixed(1)).toLocaleString(); svg.appendChild(lbl);
        }
    }
    const cp = pt(0), cnx = (cp.x - cx) / R, cny = (cp.y - cy) / R, tx = cp.x - cnx * 14, ty = cp.y - cny * 14;
    const tri = document.createElementNS(NS, 'polygon');
    tri.setAttribute('points', `${tx},${ty} ${cp.x - cnx * 2 - cny * 4},${cp.y - cny * 2 + cnx * 4} ${cp.x - cnx * 2 + cny * 4},${cp.y - cny * 2 - cnx * 4}`);
    tri.setAttribute('fill', '#c8b8ff'); svg.appendChild(tri);
}

// ═══════════════════════════════════════════════════════════════════════
// HUD LOOP
// ═══════════════════════════════════════════════════════════════════════
function hudLoop() {
    const g = window._orionGeo ? window._orionGeo(new Date()) : null;
    let vx = 0, vy = 0, vz = 0, spd = 0, range = 0, rr = 0, lt = 0, px = 0, py = 0, pz = 0;
    if (g) {
        px = g.x; py = g.y; pz = g.z; vx = g.vx; vy = g.vy; vz = g.vz; rr = g.rr; lt = g.lt;
        spd = Math.sqrt(vx * vx + vy * vy + vz * vz); range = Math.sqrt(px * px + py * py + pz * pz);
    }

    drawTape('svgSpd', spd, Math.max(0.5, spd * 0.4), false);
    drawTape('svgAlt', range, Math.max(10000, range * 0.1), true);
    document.getElementById('hudSpd').textContent = spd.toFixed(3);
    document.getElementById('hudAlt').textContent = range > 0 ? Math.round(range).toLocaleString() : '—';
    document.getElementById('rSpd').textContent = spd.toFixed(4) + ' km/s';
    document.getElementById('rVx').textContent = vx.toFixed(4) + ' km/s';
    document.getElementById('rVy').textContent = vy.toFixed(4) + ' km/s';
    document.getElementById('rVz').textContent = vz.toFixed(4) + ' km/s';
    document.getElementById('rPx').textContent = Math.round(px).toLocaleString() + ' km';
    document.getElementById('rPy').textContent = Math.round(py).toLocaleString() + ' km';
    document.getElementById('rPz').textContent = Math.round(pz).toLocaleString() + ' km';
    document.getElementById('rRange').textContent = range > 0 ? Math.round(range).toLocaleString() + ' km' : '—';
    document.getElementById('rRR').textContent = rr !== 0 ? rr.toFixed(4) + ' km/s' : '—';
    document.getElementById('rLT').textContent = lt > 0 ? (lt / 2).toFixed(2) + ' s' : '—';

    if (spd > 1e-9) { att.p = Math.asin(vz / spd) * 180 / Math.PI; att.y = ((Math.atan2(vy, vx) * 180 / Math.PI) % 360 + 360) % 360; att.r = 0; }
    applyAtt(); updPG(0, att.p); updHdg(att.y);
    const rp = document.getElementById('rollPtr'); if (rp) rp.setAttribute('transform', `rotate(${att.r},0,0)`);
    const fA = v => (v >= 0 ? '+' : '') + v.toFixed(1) + '°';
    document.getElementById('attP').textContent = fA(att.p); document.getElementById('attH').textContent = att.y.toFixed(1) + '°'; document.getElementById('attR').textContent = fA(att.r);
    document.getElementById('rHdg').textContent = att.y.toFixed(1) + '°'; document.getElementById('rPitch').textContent = fA(att.p); document.getElementById('rRoll').textContent = fA(att.r);
    requestAnimationFrame(hudLoop);
}
hudLoop();
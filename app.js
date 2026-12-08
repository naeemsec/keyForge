/* KeyForge - adaptive typing tutor (keybr style) */
const TARGET_WPM = 35;     // highest speed goal (levels grow slowly up to this)
/* difficulty levels: the three values below are set by the chosen level (see DIFFS) */
let PASS_ACC = 95;         // accuracy (%) needed to pass a lesson
let STARS_NEEDED = 5;      // passed lessons needed to unlock the next lesson
let UNLOCK_RUN = 3;        // passes in a row needed to unlock
let KEY_F = 1;             // share of MIN_KEYS clean hits needed on each new key
let GOAL_MULT = 1;         // speed goal multiplier
const GOOD_BACK = 2;       // passes in a row needed to go from Easy back up to Normal
const MIN_KEYS = 30;       // clean keystrokes needed on each new key of a lesson
const IDLE_MS = 3000;      // timer pauses after this much time without typing
const BREAK_MS = 20 * 60000; // suggest a break after this much typing time
const DAILY_MS = 10 * 60000; // daily practice goal
const WARM_DAYS = 3;       // away this many days -> easy warm-up lessons first

const DIFFS = {
  beginner: { name: "Beginner", acc: 85, stars: 3, run: 2, keys: 0.4, goal: 0.6,
    info: "Gentle: 85% accuracy, 3 stars, 2 passes in a row, about 12 clean hits on each new key, lower speed goals." },
  medium: { name: "Medium", acc: 90, stars: 4, run: 2, keys: 0.65, goal: 0.8,
    info: "Balanced: 90% accuracy, 4 stars, 2 passes in a row, about 20 clean hits on each new key." },
  pro: { name: "Professional", acc: 95, stars: 5, run: 3, keys: 1, goal: 1,
    info: "Strict: 95% accuracy, 5 stars, 3 passes in a row, 30 clean hits on each new key." }
};
let diffId = "pro";
function applyDiff(id, persist) {
  const d = DIFFS[id] || DIFFS.pro; diffId = DIFFS[id] ? id : "pro";
  PASS_ACC = d.acc; STARS_NEEDED = d.stars; UNLOCK_RUN = d.run; KEY_F = d.keys; GOAL_MULT = d.goal;
  if (persist) { try { localStorage.setItem("keyforgeLevel", diffId); } catch (e) {} }
  if ((S.stars || 0) > STARS_NEEDED) S.stars = STARS_NEEDED;
  save();
}
const SHOWS = { stats: "Speed and stats", timer: "Timer", level: "Lesson info", last: "Last lesson", more: "Key progress", hint: "Hints" };
let show = {};
try { show = JSON.parse(localStorage.getItem("keyforgeShow")) || {}; } catch (e) {}
function applyShow() {
  Object.keys(SHOWS).forEach(k => $("practice").classList.toggle("h-" + k, show[k] === false));
  $("shows").innerHTML = Object.keys(SHOWS).map(k => `<button class="sw${show[k] !== false ? " sel" : ""}" data-show="${k}">${SHOWS[k]}</button>`).join("") +
    `<button class="sw" data-show="_off">Hide all</button><button class="sw" data-show="_on">Show all</button>`;
}
function pickShow(e) {
  const b = e.target.closest("[data-show]"); if (!b) return;
  const k = b.dataset.show;
  if (k === "_off" || k === "_on") Object.keys(SHOWS).forEach(x => show[x] = k === "_on");
  else show[k] = show[k] === false;
  try { localStorage.setItem("keyforgeShow", JSON.stringify(show)); } catch (err) {}
  applyShow(); b.blur();
}
function renderDiff() {
  $("diffs").innerHTML = Object.keys(DIFFS).map(k => `<button class="sw${k === diffId ? " sel" : ""}" data-diff="${k}">${DIFFS[k].name}</button>`).join("");
  $("diffInfo").textContent = DIFFS[diffId].info;
}
function pickDiff(e) {
  const b = e.target.closest("[data-diff]"); if (!b) return;
  applyDiff(b.dataset.diff, true); $("pick").hidden = true; renderDiff();
  if (sess) startFocus(0); else newLesson();
  b.blur();
}

/* full keyboard: "key:width" (width in key units) */
const parseKB = rows => rows.map(r => r.split(" ").map(t => { const [k, w] = t.split(":"); return { k, w: +w || 1 }; }));
const KB = parseKB([
  "` 1 2 3 4 5 6 7 8 9 0 - = Backspace:2",
  "Tab:1.5 q w e r t y u i o p [ ] \\:1.5",
  "Caps:1.8 a s d f g h j k l ; ' Enter:2.2",
  "Shift:2.3 z x c v b n m , . / Shift:2.7",
  "Ctrl:1.4 Alt:1.4 space:9.4 Alt:1.4 Ctrl:1.4"
]);
const KPAD = parseKB(["Num / * -", "7 8 9 +", "4 5 6 +", "1 2 3 Ent", "0:2 . Ent"]);

const $ = id => document.getElementById(id);
const rand = n => Math.floor(Math.random() * n);

/* ---------- saved data ---------- */
let S = load();
function load() {
  try {
    const s = JSON.parse(localStorage.getItem("typemaster"));
    if (s && s.k) {
      if (!s.v2) { s.u = START_LETTERS; s.stars = 0; s.v2 = 1; } s.d = s.d || 3;
      [s.w, s.p].forEach(o => { if (o) Object.keys(o).forEach(x => { if (/[\u21e7\u25a6]/.test(x)) delete o[x]; }); });   // old bug: Shift marker inside words
      return s;
    }
  } catch (e) {}
  return { k: {}, u: START_LETTERS, v2: 1, d: 3, l: 0, wpm: 0, acc: 100 };
}
function save() { try { localStorage.setItem("typemaster", JSON.stringify(S)); } catch (e) {} }

/* ---------- days, streak, warm-up ---------- */
function todayStr(off = 0) { return new Date(Date.now() - off * 864e5).toLocaleDateString("en-CA"); } // YYYY-MM-DD, local time
function gapDays() { return S.day ? Math.round((new Date(todayStr()) - new Date(S.day)) / 864e5) : 0; }
let warmLeft = (S.l > 0 && gapDays() >= WARM_DAYS) ? 2 : 0; // easy lessons first after a long break
let breaks = 0;                                              // break reminders shown in this visit
function logDay(ms, notes) { // streak + minutes practiced today
  const t = todayStr();
  if (S.day !== t) {
    S.streak = S.day === todayStr(1) ? (S.streak || 0) + 1 : 1;
    S.best = Math.max(S.best || 0, S.streak);
    S.day = t; S.tm = 0;
    if (S.streak > 1) notes.push(`${S.streak} day streak. Keep it going!`);
  }
  const before = S.tm || 0; S.tm = before + ms;
  if (before < DAILY_MS && S.tm >= DAILY_MS) notes.push("Daily goal reached. Great work today!");
}

/* ---------- small message bar ---------- */
let noteT = 0;
function notice(html) {
  $("noteTxt").innerHTML = html; $("note").hidden = false;
  clearTimeout(noteT); noteT = setTimeout(() => { $("note").hidden = true; }, 15000);
}
$("noteX").onclick = () => { $("note").hidden = true; };

/* ---------- letter skill ---------- */
const wpmOf = ms => 12000 / ms; // ms per key -> WPM
function conf(c) { // 0..1 progress
  const k = S.k[c];
  if (!k || k.n < 5) return 0;
  return Math.min(1, wpmOf(k.t) / TARGET_WPM) * Math.min(1, k.n / MIN_KEYS);
}
function weakest(U) {
  let w = U[0], m = 2;
  for (const c of U) { const v = conf(c); if (v < m) { m = v; w = c; } }
  return w;
}

/* ---------- frustration / flow detection: moves the difficulty dial ---------- */
function easeDown() { // two "bad" signals in a row -> easier words
  if ((S.bad || 0) >= 2 && (S.d || 3) > 1) {
    S.d = (S.d || 3) - 1; S.bad = 0; S.good = 0;
    return `This looks tough right now, so I switched to easier words (<b>${MODES[S.d]}</b>). No stress, you will get it.`;
  }
  return "";
}
function adapt(wpm, acc) { // called after every normal lesson, returns a message or ""
  const lv = playLevel(), prev = (S.h || []).slice(-6, -1).filter(x => x.lv === lv);
  const avg = prev.length >= 3 ? prev.reduce((a, x) => a + x.wpm, 0) / prev.length : 0;
  const slump = avg > 0 && wpm < avg * 0.7;              // speed suddenly dropped 30%
  const bad = acc < 85 || slump || stuck;                // stuck = same key missed 3+ times
  const low = (S.d || 3) < 3;                            // Easy / Very easy: coming back up to Normal is made easy
  const good = acc >= (low ? PASS_ACC : 97) && wpm >= goalFor(lv);
  S.bad = bad ? (S.bad || 0) + 1 : 0;
  S.good = good ? (S.good || 0) + 1 : 0;
  if (acc < 70) S.bad = Math.max(S.bad, 2);              // very bad lesson: ease down at once
  const m = easeDown();
  if (m) return m;
  if (S.good >= (low ? GOOD_BACK : 3) && (S.d || 3) < 5) { // 2 passes in a row bring you back up from Easy; 3 great lessons make Normal harder
    S.d = (S.d || 3) + 1; S.good = 0; S.bad = 0;
    return low ? `Nice work! Back to <b>${MODES[S.d]}</b> mode.` : `Great streak! Making it a little harder (<b>${MODES[S.d]}</b>).`;
  }
  return "";
}
function skipPenalty() { // pressing Esc in the middle of a lesson counts as frustration
  if (warmLeft === 0 && pos > 8 && pos < txt.length * 0.9) {
    S.bad = (S.bad || 0) + 1;
    const m = easeDown(); if (m) notice(m);
    save();
  }
}

/* ---------- lesson text (real words; combos only in focus sessions) ---------- */
function weightOf(w, focus, nk, d, need = []) {
  const tw = S.w && S.w[w] || 0;               // how often this word was typed wrong
  let x = 1 + Math.min(8, tw) * 4;             // weak words get a big weight
  if (need.length && need.some(c => w.includes(c))) x *= 8;   // new key still short of its clean hits: show it much more
  if (d <= 2 && tw >= 3) x *= 0.25;            // user is struggling: let the troublesome words rest
  if (d >= 4) x *= 1 + Math.max(0, w.length - 4) * 0.12 * (d - 3); // challenge: longer words
  if (w.includes(focus)) x *= 1.8;             // weakest key
  if (nk.some(c => w.includes(c))) x *= 1.5;   // keys of the current lesson
  return x;
}
function generate() {
  const warm = warmLeft > 0, d = dial();
  const lv = warm ? Math.max(1, playLevel() - 2) : playLevel(); // warm-up uses older, easier keys
  const L = LESSONS[lv - 1], U = lettersOfLevel(lv), nk = newKeys(lv), focus = weakest(U);
  const has = new Set(U), caps = has.has("⇧");
  const ok = w => [...w].every(c => c !== "\u21e7" && c !== "\u25a6" && (has.has(c) || (caps && c >= "A" && c <= "Z" && has.has(c.toLowerCase()))));
  if (L.kind) { // Numbers / Special Marks / Keypad
    const o = []; let n = 0, g = 0;
    while (n < lessonLen() && g++ < 500) { const t = tokenFor(L.kind, d); o.push(t); n += t.length + 1; }
    return o.join(" ");
  }
  const maxLen = d === 1 ? 4 : d === 2 ? 5 : 99;                 // easy modes: short words only
  const ease = a => { const e = a.filter(w => w.length <= maxLen); return e.length >= 8 ? e : a; };
  let pool = WORDS.filter(ok), drills = (LESSON_DRILLS[lv] || []).filter(ok);
  let fpSet = null;
  if (sess) { // focus session: words of this lesson's keys get extra weight, older words stay in the mix
    const fp = [...new Set(nk.flatMap(c => LETTER_WORDS[c] || []))].filter(ok);
    if (fp.length >= 5) { fpSet = new Set(fp); pool = [...new Set([...pool, ...fp])]; }
    drills = drills.concat(nk.flatMap(c => COMBOS[c] || []).filter(ok));
  }
  pool = ease(pool);
  if (!pool.length) pool = drills.length ? drills : ["fj"];
  /* unlock helper: new keys of the current lesson that still lack clean hits (e.g. J 22/30).
     Rare keys hardly appear in real words, so add short practice words that contain them. */
  const minHits = keysNeeded(lv);
  const need = (!warm && lv === curLevel()) ? nk.filter(c => c !== "\u21e7" && c !== "\u25a6" && !(S.k[c] && S.k[c].n >= minHits)) : [];
  if (need.length) {
    const base = [...has].filter(c => c >= "a" && c <= "z");
    if (base.length >= 2) {
      const extra = [];
      need.forEach(c => { for (let i = 0; i < 12; i++) {
        const len = 2 + rand(3), chars = Array.from({ length: len }, () => base[rand(base.length)]);
        if (/[a-z]/.test(c)) chars[rand(len)] = c; else chars.push(c);
        const w = chars.join(""); if (ok(w)) extra.push(w);
      } });
      drills = drills.concat(extra);
    }
  }
  const ws = pool.map(w => weightOf(w, focus, nk, d, need));
  if (fpSet) pool.forEach((w, i) => { if (fpSet.has(w)) ws[i] *= 4; });
  /* review: about 30% of the words use only older keys (weakest old keys first), so nothing is forgotten */
  const oldPool = lv > 1 ? pool.filter(w => !nk.some(c => w.toLowerCase().includes(c))) : [];
  const oldP = oldPool.length >= 8 ? 0.3 : 0;
  const ows = oldPool.map(w => 1 + 3 * Math.max(...[...w].map(ch => 1 - conf(ch.toLowerCase()))));
  const otot = ows.reduce((x, y) => x + y, 0);
  const pickOld = () => { let r = Math.random() * otot; for (let i = 0; i < oldPool.length; i++) { r -= ows[i]; if (r <= 0) return oldPool[i]; } return oldPool[0]; };
  const total = ws.reduce((a, b) => a + b, 0);
  const pick = () => { let r = Math.random() * total; for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; } return pool[0]; };
  const marks = [";", ",", ".", "?", "!"].filter(m => has.has(m) && (m !== ";" || nk.includes(";")));
  const dp = need.length ? 0.4 : sess ? 0.15 : (pool.length < 40 ? 0.3 : 0);
  const mp = d <= 2 ? 0.1 : 0.2 + 0.08 * (d - 3);                // chance of punctuation after a word
  const cp = d <= 2 ? 0.1 : 0.2 + 0.05 * (d - 3);                // chance of a capital letter
  const out = []; let len = 0, guard = 0;
  while (len < lessonLen() && guard++ < 500) {
    let w = (oldP && Math.random() < oldP) ? pickOld() : (drills.length && Math.random() < dp) ? drills[rand(drills.length)] : pick();
    if (pool.length > 1 && w === out[out.length - 1]) continue;
    if (caps && w[0] >= "a" && w[0] <= "z" && Math.random() < (nk.includes("⇧") ? 0.5 : cp)) w = w[0].toUpperCase() + w.slice(1);
    if (marks.length && /[A-Za-z]$/.test(w) && Math.random() < mp) {
      const m = marks.filter(x => nk.includes(x)), src = (m.length && Math.random() < 0.6) ? m : marks;
      w += src[rand(src.length)];
    }
    out.push(w); len += w.length + 1;
  }
  return out.join(" ");
}

/* ---------- timer: Enter / click starts or stops, pauses after 3s idle ---------- */
let total = 0, lessonMs = 0, lastKey = 0, running = false, locked = false; // locked = time is up, summary screen is open
const fmt = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
function tick(now) { // called on every typed key
  const gap = lastKey ? Math.min(now - lastKey, IDLE_MS) : 0;
  total += gap; lessonMs += gap;
  if (sess) sess.ms += gap;
  lastKey = now; running = true;
  if (sess && sess.ms >= sess.total) timeUp();   // timer finished: everything pauses
}
function toggleTimer() {
  if (locked) return;
  if (running) {
    const live = lastKey ? Math.min(performance.now() - lastKey, IDLE_MS) : 0;
    total += live; lessonMs += live; if (sess) sess.ms += live;
    running = false; lastKey = 0;
  } else running = true;
  showTime();
}
function showTime() {
  const now = performance.now(), live = running && lastKey ? Math.min(now - lastKey, IDLE_MS) : 0;
  const idle = running && lastKey && now - lastKey > IDLE_MS;
  if (sess && !locked && sess.ms + live >= sess.total) { timeUp(); return; }  // also fires when you are not typing
  $("sTime").textContent = fmt(total + live);
  $("timeCard").classList.toggle("on", running && !idle);
  $("tLabel").textContent = !running ? "stopped" : !lastKey ? "ready" : idle ? "paused" : "running";
  const f = $("fLeft"); if (sess && f) f.textContent = fmt(Math.max(0, sess.total - sess.ms - live));
}
setInterval(showTime, 250);

/* ---------- focus session (3 / 4 / 5 minutes on the newest keys) ---------- */
let sess = null;
function renderFocus() {
  const el = $("focus");
  if (!sess) {
    const fresh = keyLabel(playLevel());
    el.innerHTML = `<span class="mute" title="Timed practice with extra words for your newest keys (${fresh})">Timed:</span>` +
      [3, 4, 5].map(m => `<button class="mini" data-m="${m}">${m} min</button>`).join("");
  } else {
    el.innerHTML = `<b id="fLeft">${fmt(sess.total - sess.ms)}</b> left <button class="mini" data-m="0">Stop</button>`;
  }
}
function startFocus(m) {
  sess = m ? { total: m * 60000, ms: 0, min: m, n: 0, p: 0, w: 0, h: 0, m: 0, lw: [], keys: keyLabel(playLevel()) } : null;
  locked = false; $("sum").hidden = true;
  newLesson();
}

/* unlock checklist: shows exactly what is still missing for the next lesson */
function unlockHtml() {
  const lv = curLevel();
  if (lv >= maxLevel()) return `<span class="mute">Last lesson reached. Nothing more to unlock.</span>`;
  const m = keysNeeded(lv), st = S.stars || 0, run = S.run || 0, d = S.d || 3;
  const low = newKeys(lv).filter(c => !(S.k[c] && S.k[c].n >= m)).map(c => `${esc(c)} ${(S.k[c] && S.k[c].n) || 0}/${m}`);
  const it = (ok, t) => `<span class="${ok ? "up" : "down"}">${ok ? "&#10003;" : "&#10007;"} ${t}</span>`;
  return [
    it(st >= STARS_NEEDED, `Stars ${st}/${STARS_NEEDED}`),
    it(run >= UNLOCK_RUN, `Passes in a row ${run}/${UNLOCK_RUN}`),
    it(d >= 3, d >= 3 ? `Mode ${MODES[d]}` : `Mode ${MODES[d]}: pass ${S.good || 0}/${GOOD_BACK} lessons in a row to get back to Normal`),
    it(!low.length, low.length ? `Clean hits on new keys: ${low.join(", ")}` : "New keys practiced enough")
  ].join(" &nbsp;&middot;&nbsp; ");
}

/* time is up: pause everything, lock typing, show the summary */
function timeUp() {
  const s = sess; if (!s || locked) return;
  const live = running && lastKey ? Math.min(performance.now() - lastKey, IDLE_MS) : 0;
  total += live; lessonMs += live; s.ms = Math.min(s.total, s.ms + live);
  locked = true; running = false; lastKey = 0;
  const notes = []; logDay(lessonMs, notes); lessonMs = 0;   // the unfinished lesson still counts for today's minutes
  save();
  const tot = s.h + s.m, acc = tot ? Math.round(100 * s.h / tot) : 100;
  const wpm = Math.round(s.h / 5 / Math.max(s.ms / 60000, 0.1));
  const best = s.lw.length ? Math.max(...s.lw) : 0, lv = playLevel(), cur = lv === curLevel();
  const cells = [["Speed", wpm + " wpm"], ["Accuracy", acc + "%"], ["Mistakes", s.m], ["Lessons finished", s.n], ["Best lesson", best ? best + " wpm" : "-"]];
  if (cur) cells.push(["Passed", s.p + "/" + s.n]);
  $("sumTitle").textContent = `Time is up! ${s.min} minute${s.min > 1 ? "s" : ""} done`;
  $("sumBody").innerHTML = `<div class="sgrid">` + cells.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join("") + `</div>` +
    `<p class="note">Lesson ${lv}: ${LESSONS[lv - 1].name} &middot; goal ${goalFor(lv)} wpm and ${PASS_ACC}%` +
    (s.lw.length ? ` &middot; each lesson: ${s.lw.join(", ")} wpm` : "") + `</p>`;
  $("last").innerHTML = `Timer done: <b>${s.n}</b> lessons, <b>${wpm}</b> wpm, <b>${acc}%</b>, ${s.m} mistakes`;
  stats();                                                   // refresh the main graph, then copy it
  $("sumGraph").innerHTML = $("graph").innerHTML;
  $("sumUnlock").innerHTML = cur ? `<b>To unlock lesson ${curLevel() + 1}:</b><br>` + unlockHtml()
    : `<span class="mute">Practice mode: no stars here. Go back to your current lesson to unlock the next one.</span>`;
  $("sumGo").textContent = `Continue (${s.min} min again)`;
  $("sum").hidden = false;
  if (document.activeElement) document.activeElement.blur();
  if (notes.length) notice(notes.join("<br>"));
  showTime();
}
$("sumGo").onclick = () => startFocus(sess ? sess.min : 0);   // same timer again, new words
$("sumNew").onclick = () => startFocus(0);                    // no timer, free practice

/* new lesson unlocked: congratulations dialog */
function showCelebrate() {
  const lv = curLevel(), ks = newKeys(lv);
  running = false; lastKey = 0;
  $("celTitle").textContent = `Congratulations! Lesson ${lv} unlocked`;
  $("celMsg").innerHTML = `You passed lesson ${lv - 1} and unlocked <b>${esc(LESSONS[lv - 1].name)}</b>. Last lesson: <b>${S.wpm}</b> wpm, <b>${S.acc}%</b> accuracy.`;
  $("celKeys").innerHTML = ks.map(k => `<b>${esc(k === "\u21e7" ? "Shift" : k === "\u25a6" ? "Keypad" : k.toUpperCase())}</b>`).join("");
  $("celBack").disabled = lv <= 1;
  $("cel").hidden = false;
  if (document.activeElement) document.activeElement.blur();
}
$("celGo").onclick = () => { $("cel").hidden = true; startFocus(0); };
$("celTimer").onclick = () => { $("cel").hidden = true; startFocus(3); };
$("celBack").onclick = () => { $("cel").hidden = true; viewLevel = curLevel() - 1; startFocus(0); };

/* previous / next lesson buttons: practice any older lesson as long as you like */
function renderNav() {
  const lv = playLevel(), cur = curLevel();
  $("lvNav").innerHTML =
    `<button class="mini" data-go="-1" title="Practice the previous lesson" ${lv <= 1 ? "disabled" : ""}>&#9664; Prev</button>` +
    `<b>${lv === cur ? "current" : "practice"}</b>` +
    `<button class="mini" data-go="1" title="Next lesson" ${lv >= cur ? "disabled" : ""}>Next &#9654;</button>` +
    (lv !== cur ? `<button class="mini" data-go="0">Back to current</button>` : "");
}
$("lvNav").onclick = e => {
  const b = e.target.closest("[data-go]"); if (!b || b.disabled) return;
  const g = +b.dataset.go, t = g === 0 ? curLevel() : playLevel() + g;
  viewLevel = t === curLevel() ? 0 : t;
  newLesson();
};
$("focus").onclick = e => { const b = e.target.closest("[data-m]"); if (b) { startFocus(+b.dataset.m); b.blur(); } };

/* ---------- typing ---------- */
let txt = "", pos = 0, hits = 0, miss = 0, last = 0, errNow = false, wrong = new Set(), errCnt = {}, stuck = false;

function newLesson() {
  txt = generate(); pos = 0; hits = 0; miss = 0; last = 0; errNow = false; wrong = new Set(); errCnt = {}; stuck = false;
  lessonMs = 0; lastKey = 0;
  draw(); keyboard(); stats(); renderFocus(); renderNav(); showTime();
}
function ch(c, i) {
  const cls = i < pos ? "ok" + (wrong.has(i) ? " err" : "") : i === pos ? "cur" + (errNow ? " bad" : "") : "";
  return `<span class="${cls}">${esc(c)}</span>`;
}
function draw() { // every word is kept whole, so it never splits across two lines
  let html = "", i = 0;
  txt.split(" ").forEach((w, n) => {
    if (n) html += ch(" ", i++);
    html += `<span class="w">` + [...w].map((c, j) => ch(c, i + j)).join("") + `</span>`;
    i += w.length;
  });
  $("text").innerHTML = html;
  updateInfo();
}
function keyboard() {
  const lv = playLevel(), U = lettersOfLevel(lv), raw = txt[pos] || "", nx = baseKey(raw);
  const shift = needShift(raw), side = LEFTKEYS.includes(nx) ? 1 : 0;   // left-hand key -> right Shift
  const rows = LESSONS[lv - 1].kind === "pad" ? KPAD : KB;
  $("kb").classList.toggle("pad", rows === KPAD);
  $("kb").innerHTML = rows.map(r => { let sn = 0; return "<div>" + r.map(({ k, w }) => {
    const id = k === "space" ? " " : k, typed = k.length === 1, on = typed && U.includes(k);
    let hit = id === nx;
    if (k === "Shift") hit = shift && sn++ === side;
    const cls = (on ? "on" : typed ? "off" : "sp") + (hit ? " nx" : "") + (k === "f" || k === "j" ? " hm" : "");
    return `<i data-k="${id}" class="${cls}" style="flex:${w}${on ? ";--h:" + Math.round(conf(k) * 120) : ""}">${k === "space" ? "" : esc(k)}</i>`;
  }).join("") + "</div>"; }).join("");
}
function flash(key) {
  const el = [...document.querySelectorAll("#kb i")].find(x => x.dataset.k === key);
  if (el) { el.classList.add("pr"); setTimeout(() => el.classList.remove("pr"), 120); }
}
function renderKeys() { // "All keys" row
  $("keys").innerHTML = ORDER.map((c, i) => {
    const lock = i >= S.u;
    return `<u class="${lock ? "lk" : ""}${i === S.u - 1 ? " now" : ""}" ${lock ? "" : `style="--h:${Math.round(conf(c) * 120)}"`}>${esc(c.toUpperCase())}</u>`;
  }).join("");
}

document.addEventListener("keydown", e => {
  if (!$("pick").hidden || !$("cel").hidden) return;   // a dialog is open: typing is off
  if (locked) { if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) e.preventDefault(); return; } // time is up: typing is locked
  if (e.ctrlKey || e.metaKey || e.altKey || $("practice").hidden) return;
  if (e.key === "Escape") { e.preventDefault(); skipPenalty(); newLesson(); return; }
  if (e.key === "Enter") { e.preventDefault(); running = true; showTime(); return; }
  if (e.key.length !== 1) return;
  e.preventDefault();

  const now = performance.now(), want = txt[pos], isLetter = want !== " ";
  tick(now);
  if (locked) return;                           // this key ended the timer
  const sk = skey(want);
  if (isLetter && !S.k[sk]) S.k[sk] = { t: 500, n: 0, h: 0, m: 0 };
  const k = S.k[sk];

  if (e.key === want) {
    hits++; if (sess) sess.h++;
    if (isLetter) {
      k.h++; k.a = (k.a ?? 1) * 0.9 + 0.1;
      if (!errNow && last) { // only clean, timed keystrokes count for speed
        const dt = Math.min(2000, now - last);
        k.t = k.n === 0 ? dt : k.t * 0.8 + dt * 0.2;
        k.n++;
        trackPair(want, dt);
      }
    }
    errNow = false; pos++; last = now;
    draw(); keyboard(); flash(baseKey(e.key));
    if (pos === txt.length) finish();
  } else {
    if (!errNow) { // only the first wrong key at this position counts as a mistake
      miss++; wrong.add(pos); if (sess) sess.m++;
      if (isLetter) { k.m++; k.a = (k.a ?? 1) * 0.9; }
      trackPairMiss(want);
    }
    errCnt[pos] = (errCnt[pos] || 0) + 1;       // every wrong press on the same key...
    if (errCnt[pos] >= 3) stuck = true;         // ...3 times = user is stuck on it
    errNow = true;
    draw(); flash(baseKey(e.key));
  }
});

function finish() { // result goes to the "Last lesson" line, the next paragraph loads at once
  const wpm = Math.round((txt.length / 5) / (Math.max(lessonMs, 1000) / 60000));
  const acc = Math.round(100 * hits / (hits + miss));
  S.wpm = wpm; S.acc = acc; S.l++;
  trackLesson(wpm, acc);

  const notes = [], warm = warmLeft > 0;
  logDay(lessonMs, notes);

  const cur = playLevel() === curLevel() && !warm;
  let pass = false, unlocked = false;
  if (warm) {
    warmLeft--;
  } else {
    if (cur) {
      pass = acc >= PASS_ACC && wpm >= goalFor(playLevel());
      if (pass) S.stars = Math.min(STARS_NEEDED, (S.stars || 0) + 1);
      S.run = pass ? (S.run || 0) + 1 : 0;      // passes in a row
    }
    const n = adapt(wpm, acc); if (n) notes.push(n);
  }
  const hh = S.h[S.h.length - 1];            // mark this lesson on the graph
  if (hh) { hh.p = pass ? 1 : 0; hh.s = S.stars || 0; }
  if (sess) { sess.n++; sess.w += wpm; sess.lw.push(wpm); if (pass) sess.p++; }

  const starNow = S.stars || 0;
  let msg;
  if (warm) {
    msg = warmLeft ? `warm-up (${warmLeft} more)` : "warm-up done, back to your level";
  } else if (cur && curLevel() < maxLevel() && starNow >= STARS_NEEDED && (S.run || 0) >= UNLOCK_RUN && (S.d || 3) >= 3 && lessonReady(curLevel())) {
    S.u = ENDS[curLevel()]; S.stars = 0; S.run = 0; unlocked = true;
    msg = `<b class="up">Lesson ${curLevel()} unlocked: ${LESSONS[curLevel() - 1].name}</b>`;
  } else if (cur) {
    msg = pass ? `<span class="up">passed</span> (${starNow}/${STARS_NEEDED} stars)` : `not passed (need ${goalFor(playLevel())} wpm and ${PASS_ACC}%)`;
    if (starNow >= STARS_NEEDED && curLevel() < maxLevel()) { // stars are full: tell what is still missing
      const need = [];
      if ((S.run || 0) < UNLOCK_RUN) need.push(`${S.run || 0}/${UNLOCK_RUN} passes in a row`);
      if ((S.d || 3) < 3) need.push("Normal mode or above");
      if (!lessonReady(curLevel())) need.push("more clean practice on the new keys");
      if (need.length) msg += ` &middot; to unlock: ${need.join(", ")}`;
    }
  } else {
    msg = "practice mode";
  }
  if (total >= (breaks + 1) * BREAK_MS) {      // long session: suggest a break
    breaks++;
    notes.push(`You have been practicing for ${Math.round(total / 60000)} minutes. Take a 2 minute break, your fingers will thank you.`);
  }
  $("last").innerHTML = `<b>${wpm}</b> wpm &middot; <b>${acc}%</b> &middot; ${miss} mistakes &middot; ${msg}`;
  if (notes.length) notice(notes.join("<br>"));
  save();
  newLesson();
  if (unlocked) showCelebrate();
}

/* ---------- stats and profile ---------- */
function stats() {
  $("sWpm").textContent = S.wpm; $("sAcc").textContent = S.acc; $("sLes").textContent = S.l;
  const t = todayStr();
  $("sToday").textContent = fmt(S.day === t ? S.tm || 0 : 0);
  $("sStreak").textContent = (S.day === t || S.day === todayStr(1)) ? S.streak || 0 : 0;
  const h = S.h || [], d = h.length > 1 ? h[h.length - 1].wpm - h[h.length - 2].wpm : 0, e = $("dWpm");
  e.textContent = h.length > 1 ? (d >= 0 ? "+" : "") + d : "";
  e.className = d >= 0 ? "up" : "down";
  renderKeys(); renderGraph();
  $("unlock").innerHTML = unlockHtml();
}
function profile() {
  $("letters").innerHTML = ORDER.map((c, i) => {
    const k = S.k[c], lock = i >= S.u;
    const sp = k && k.n ? Math.round(wpmOf(k.t)) + " WPM" : "-";
    const ac = k && (k.h + k.m) ? Math.round(100 * k.h / (k.h + k.m)) + "%" : "";
    return `<div class="lt${lock ? " lk" : ""}"><b>${esc(c)}</b><div class="bar"><u style="width:${conf(c) * 100}%"></u></div><span>${sp}</span><span>${ac}</span></div>`;
  }).join("");
  renderWeak();
  renderLevels();
}

/* ---------- tabs, timer click, reset ---------- */
document.querySelectorAll("nav [data-tab]").forEach(b => b.onclick = () => {
  document.querySelectorAll("nav [data-tab]").forEach(x => x.classList.toggle("on", x === b));
  ["practice", "profile", "settings"].forEach(id => $(id).hidden = b.dataset.tab !== id);
  if (b.dataset.tab === "profile") profile();
});
$("timeCard").onclick = () => { toggleTimer(); $("timeCard").blur(); };
$("reset").onclick = () => {
  if (confirm("Delete all your progress?")) {
    S = { k: {}, u: START_LETTERS, v2: 1, d: 3, l: 0, wpm: 0, acc: 100 }; viewLevel = 0; sess = null; warmLeft = 0; locked = false; $("sum").hidden = true;
    save(); profile(); newLesson();
  }
};

initSettings();
$("pick").onclick = pickDiff; $("diffs").onclick = pickDiff; $("shows").onclick = pickShow; applyShow();
{ let id = null; try { id = localStorage.getItem("keyforgeLevel"); } catch (e) {}
  applyDiff(id, false); renderDiff(); if (!DIFFS[id]) $("pick").hidden = false; }   // first launch: ask for a level
newLesson();
if (warmLeft) notice(`Welcome back! You were away for ${gapDays()} days, so we start with ${warmLeft} easy warm-up lessons.`);
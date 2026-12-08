/* Tracking: slow letter pairs, weak words, lesson history, speed graph */

function trackPair(ch, dt) {          // called on a clean correct key
  const prev = txt[pos - 1];
  if (!prev || prev === " " || ch === " ") return;
  S.p = S.p || {};
  const r = S.p[prev + ch] || (S.p[prev + ch] = { t: dt, n: 0, m: 0 });
  r.t = r.n ? r.t * 0.8 + dt * 0.2 : dt;
  r.n++;
}
function trackPairMiss(ch) {          // called on a wrong key
  const prev = txt[pos - 1];
  if (!prev || prev === " " || ch === " ") return;
  S.p = S.p || {};
  const r = S.p[prev + ch] || (S.p[prev + ch] = { t: 500, n: 0, m: 0 });
  r.m++;
}
function trackLesson(wpm, acc) {      // called when a lesson ends
  S.w = S.w || {};
  let i = 0;
  for (const w of txt.split(" ")) {
    const bad = [...w].some((_, j) => wrong.has(i + j));
    if (bad) S.w[w] = Math.min(10, (S.w[w] || 0) + 1);                    // mistake: word gets stronger weight
    else if (S.w[w]) { S.w[w] -= 0.5; if (S.w[w] <= 0) delete S.w[w]; }  // clean: weight fades
    i += w.length + 1;
  }
  const ks = Object.keys(S.w);        // keep only the 200 worst words
  if (ks.length > 200) ks.sort((a, b) => S.w[a] - S.w[b]).slice(0, ks.length - 200).forEach(k => delete S.w[k]);
  S.h = S.h || [];
  S.h.push({ wpm, acc, lv: playLevel(), mk: miss, d: new Date().toISOString().slice(0, 10) });
  if (S.h.length > 100) S.h.shift();
}

function renderWeak() {
  const block = (title, items) => `<h3>${title}</h3>` +
    (items.length ? `<div class="chips">${items.map(x => `<span>${x}</span>`).join("")}</div>`
                  : `<p class="note">Not enough data yet. Keep practicing.</p>`);

  const letters = ORDER.slice(0, S.u).filter(c => S.k[c] && S.k[c].n >= 5)
    .sort((a, b) => conf(a) - conf(b)).slice(0, 5)
    .map(c => `<b>${esc(c)}</b> ${Math.round(wpmOf(S.k[c].t))} WPM,${Math.round(100 * S.k[c].h / ((S.k[c].h + S.k[c].m) || 1))}%`);

  const words = Object.entries(S.w || {}).sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([w, m]) => `<b>${esc(w)}</b> wrong ${Math.ceil(m)}x`);

  const slow = Object.entries(S.p || {}).filter(([, r]) => r.n >= 5)
    .sort((a, b) => b[1].t - a[1].t).slice(0, 6)
    .map(([k, r]) => `<b>${esc(k)}</b> ${Math.round(wpmOf(r.t))} WPM`);

  const bad = Object.entries(S.p || {}).filter(([, r]) => r.m > 0)
    .sort((a, b) => b[1].m - a[1].m).slice(0, 6)
    .map(([k, r]) => `<b>${esc(k)}</b> ${r.m} mistakes`);

  const hist = (S.h || []).slice(-8).reverse()
    .map(x => `Level ${x.lv}: <b>${x.wpm}</b> WPM, ${x.acc}%, ${x.mk} mistakes`);

  $("weak").innerHTML =
    block("Weak letters (slowest first)", letters) +
    block("Words you get wrong again and again", words) +
    block("Slowest letter pairs", slow) +
    block("Letter pairs with most mistakes", bad) +
    block("Recent lessons (newest first)", hist);
}

/* Speed graph (left panel): one point per lesson, star lessons are filled dots */
function renderGraph() {
  const h = (S.h || []).filter(x => x.lv === playLevel()).slice(-20), el = $("graph");   // only this lesson: starts fresh after every unlock
  if (h.length < 2) { el.innerHTML = `<small>Lesson ${playLevel()}: finish 2 paragraphs to see your speed graph.</small>`; return; }
  const W = 218, H = 130, L = 26, R = 6, T = 14, B = 10;
  const goal = goalFor(playLevel());
  const max = Math.max(goal, ...h.map(x => x.wpm)) * 1.1;
  const X = i => L + i / (h.length - 1) * (W - L - R);
  const Y = v => H - B - v / max * (H - B - T);

  const grid = [0, 0.5, 1].map(f => {
    const v = Math.round(max * f);
    return `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>` +
           `<text x="${L - 4}" y="${Y(v) + 3}" text-anchor="end" font-size="9" fill="var(--mute)">${v}</text>`;
  }).join("");
  const goalLine = `<line x1="${L}" x2="${W - R}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--ok)" stroke-dasharray="3 3"/>`;
  const line = h.map((x, i) => `${X(i)},${Y(x.wpm)}`).join(" ");
  const dots = h.map((x, i) =>
    `<circle cx="${X(i)}" cy="${Y(x.wpm)}" r="${x.p ? 4 : 3}" fill="${x.p ? "var(--accent)" : "var(--card)"}" stroke="var(--accent)" stroke-width="1.5">` +
    `<title>${x.p ? "Star " + x.s + "/" + STARS_NEEDED + " earned. " : ""}${x.wpm} WPM, ${x.acc}% accuracy</title></circle>`).join("");
  const labels = h.map((x, i) => x.p
    ? `<text x="${X(i)}" y="${Y(x.wpm) - 7}" text-anchor="middle" font-size="9" fill="var(--accent)">${x.s}&#9733;</text>` : "").join("");

  const best = Math.max(...h.map(x => x.wpm));
  const avg = Math.round(h.reduce((a, x) => a + x.wpm, 0) / h.length);
  el.innerHTML =
    `<svg viewBox="0 0 ${W} ${H}">${grid}${goalLine}<polyline points="${line}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>${dots}${labels}</svg>` +
    `<small>Lesson ${playLevel()} &middot; Last ${h[h.length - 1].wpm} WPM &middot; Best ${best} &middot; Avg ${avg}</small>` +
    `<small>&#9679; star earned &nbsp; &#9675; not passed &nbsp; - - goal ${goal} WPM</small>`;
}
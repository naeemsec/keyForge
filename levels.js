/* Levels: fixed lesson sequence (TypingMaster style). Each lesson adds new keys. */
let viewLevel = 0; // 0 = play current level, otherwise practice an older level

const LESSONS = [
  { name: "Home Row",           keys: "asdfjkl;" },
  { name: "E and I",            keys: "ei" },
  { name: "R and U",            keys: "ru" },
  { name: "T and O",            keys: "to" },
  { name: "Shift and Capitals", keys: "⇧" },            // ⇧ = pseudo key for capital letters
  { name: "Q W Y P",            keys: "qwyp" },
  { name: "G and H",            keys: "gh" },
  { name: "V N , .",            keys: "vn,." },
  { name: "C and M",            keys: "cm" },
  { name: "Z X B /",            keys: "zxb/" },
  { name: "' - ? !",            keys: "'-?!" },
  { name: "Numbers",            keys: "1234567890", kind: "num", min: 15 },
  { name: "Special Marks",      keys: "@#$%^&*()_+={}[]\\|:\"<>", kind: "sym", min: 4 },
  { name: "Numeric Keypad",     keys: "▦", kind: "pad", min: 80 }   // ▦ = pseudo key for keypad
];
const ORDER = LESSONS.flatMap(l => [...l.keys]);
const ENDS = []; { let n = 0; LESSONS.forEach(l => { n += [...l.keys].length; ENDS.push(n); }); }
const START_LETTERS = ENDS[0];

const SHIFTED = { "!":"1","@":"2","#":"3","$":"4","%":"5","^":"6","&":"7","*":"8","(":"9",")":"0",
  "_":"-","+":"=","{":"[","}":"]","|":"\\",":":";",'"':"'","<":",",">":".","?":"/" };
const LEFTKEYS = "`12345qwertasdfgzxcvb";            // left hand -> right Shift
const baseKey = c => SHIFTED[c] || c.toLowerCase();
const needShift = c => /[A-Z]/.test(c) || !!SHIFTED[c];
const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

const maxLevel = () => LESSONS.length;
const curLevel = () => { const i = ENDS.indexOf(S.u); return i < 0 ? 1 : i + 1; };
const playLevel = () => viewLevel || curLevel();
const lettersOfLevel = lv => ORDER.slice(0, ENDS[lv - 1]);   // all keys unlocked up to lesson lv
const newKeys = lv => [...LESSONS[lv - 1].keys];             // keys introduced by lesson lv
const keyLabel = lv => { const k = newKeys(lv); return esc(k.slice(0, 8).join(" ").toUpperCase()) + (k.length > 8 ? " ..." : ""); };
const skey = c => LESSONS[playLevel() - 1].kind === "pad" ? "▦" : (c >= "A" && c <= "Z") ? "⇧" : c; // stats key
const keysNeeded = lv => Math.max(2, Math.round((LESSONS[lv - 1].min || MIN_KEYS) * KEY_F)); // clean hits per new key (depends on level)
const lessonReady = lv => { const m = keysNeeded(lv); return newKeys(lv).every(c => (S.k[c] && S.k[c].n || 0) >= m); };
// goal grows slowly: lesson 1 = 10 WPM, up to TARGET_WPM
const targetWpm = lv => Math.round(Math.min(TARGET_WPM, 10 + (lv - 1) * 2));

/* difficulty dial: 1 very easy ... 3 normal ... 5 hard. It moves up and down by itself (see adapt() in app.js) */
const MODES = ["", "Very easy", "Easy", "Normal", "Challenge", "Hard"];
const GOAL_F = [0, 0.7, 0.85, 1, 0.95, 0.9];            // speed goal factor per mode
const dial = () => warmLeft > 0 ? 2 : (S.d || 3);        // warm-up lessons always use easy text
const goalFor = lv => Math.max(5, Math.round(targetWpm(lv) * GOAL_F[S.d || 3] * GOAL_MULT));

/* text for Numbers / Special Marks / Keypad lessons (d = difficulty dial) */
function tokenFor(kind, d = 3) {
  const mx = d <= 2 ? 2 : d >= 4 ? 5 : 4;
  const dg = [..."0123456789"], num = () => Array.from({ length: 1 + rand(mx) }, () => dg[rand(10)]).join("");
  const wd = () => WORDS[rand(WORDS.length)].replace(/[^a-z]/g, "") || "key";
  const T = {
    num: [num, () => num() + "." + num(), () => num() + "-" + num(), () => num() + "," + num(), () => num() + "/" + num(), wd],
    pad: [num, () => num() + "+" + num(), () => num() + "-" + num(), () => num() + "*" + num(), () => num() + "/" + num(), () => num() + "." + num()],
    sym: [() => wd() + "@" + wd() + ".com", () => "#" + wd(), () => "$" + num(), () => num() + "%", () => "(" + wd() + ")",
      () => wd() + "_" + wd(), () => num() + "+" + num() + "=" + num(), () => "{" + wd() + "}", () => "[" + wd() + "]",
      () => wd() + "|" + wd(), () => '"' + wd() + '"', () => "<" + wd() + ">", () => wd() + ":" + num(),
      () => num() + "*" + num(), () => wd() + "&" + wd(), () => num() + "^" + rand(10), () => "C:\\" + wd()]
  }[kind];
  return T[rand(T.length)]();
}

function updateInfo() {
  const lv = playLevel(), cur = lv === curLevel(), st = S.stars || 0;
  const stars = cur ? "&#9733;".repeat(st) + "&#9734;".repeat(STARS_NEEDED - st) : "practice mode";
  $("info").innerHTML =
    `Lesson <b>${lv}</b>/${maxLevel()} <b>${LESSONS[lv - 1].name}</b> &nbsp;&middot;&nbsp; Goal <b>${goalFor(lv)}</b> wpm, <b>${PASS_ACC}%</b> ` +
    `&nbsp;&middot;&nbsp; <span class="st">${stars}</span> &nbsp;&middot;&nbsp; Mode <b>${warmLeft > 0 ? "Warm-up" : MODES[S.d || 3]}</b> &nbsp;&middot;&nbsp; Mistakes <b class="${miss ? "bad" : ""}">${miss}</b>`;
}

function renderLevels() {
  const cur = curLevel(); let h = "";
  for (let lv = 1; lv <= maxLevel(); lv++) {
    const st = lv < cur ? "done" : lv === cur ? "cur" : "lock";
    const sel = playLevel() === lv ? " sel" : "";
    const sub = LESSONS[lv - 1].name;
    h += `<button class="lv ${st}${sel}" data-lv="${lv}" ${st === "lock" ? "disabled" : ""}><b>${lv}</b><small>${sub}</small></button>`;
  }
  $("levels").innerHTML = h;
  $("levels").querySelectorAll("button:not([disabled])").forEach(b => b.onclick = () => {
    viewLevel = +b.dataset.lv === curLevel() ? 0 : +b.dataset.lv;
    document.querySelector('nav [data-tab="practice"]').click();
    newLesson();
  });
}
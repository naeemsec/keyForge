/* Settings: themes, text size, lesson length, keyboard toggle, right panel, icons */
const THEMES = { light: "Light", dark: "Dark", midnight: "Midnight", forest: "Forest", sunset: "Sunset", mono: "Mono" };
const LENS = { Short: 80, Medium: 140, Long: 220 };
let CFG = { theme: "light", fs: 22, len: 140, kb: true, rail: false };
try { Object.assign(CFG, JSON.parse(localStorage.getItem("keyforgeCfg")) || {}); } catch (e) {}
const lessonLen = () => CFG.len;

const ICONS = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  zap: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  type: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'
};
function applyCfg() {
  document.documentElement.dataset.theme = CFG.theme;
  document.documentElement.style.setProperty("--fs", CFG.fs + "px");
  $("fsVal").textContent = CFG.fs;
  $("kb").style.display = CFG.kb ? "" : "none";
  $("kbToggle").textContent = CFG.kb ? "On" : "Off";
  $("rail").classList.toggle("open", CFG.rail);
  $("themes").innerHTML = Object.entries(THEMES).map(([k, n]) =>
    `<button class="sw${CFG.theme === k ? " sel" : ""}" data-t="${k}"><i class="dot t-${k}"></i>${n}</button>`).join("");
  $("lens").innerHTML = Object.entries(LENS).map(([n, v]) =>
    `<button class="sw${CFG.len === v ? " sel" : ""}" data-l="${v}">${n}</button>`).join("");
  try { localStorage.setItem("keyforgeCfg", JSON.stringify(CFG)); } catch (e) {}
}
function initSettings() {
  document.querySelectorAll("[data-ic]").forEach(el => el.outerHTML =
    `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[el.dataset.ic]}</svg>`);
  $("themes").onclick = e => { const b = e.target.closest("[data-t]"); if (b) { CFG.theme = b.dataset.t; applyCfg(); } };
  $("lens").onclick = e => { const b = e.target.closest("[data-l]"); if (b) { CFG.len = +b.dataset.l; applyCfg(); newLesson(); } };
  $("fsDown").onclick = () => { CFG.fs = Math.max(16, CFG.fs - 2); applyCfg(); };
  $("fsUp").onclick = () => { CFG.fs = Math.min(48, CFG.fs + 2); applyCfg(); };
  $("kbToggle").onclick = () => { CFG.kb = !CFG.kb; applyCfg(); };
  $("railToggle").onclick = () => { CFG.rail = !CFG.rail; applyCfg(); };
  applyCfg();
}
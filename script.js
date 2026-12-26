const views = {
  home: document.getElementById("homeView"),
  menu: document.getElementById("menuView"),
  compose: document.getElementById("composeView"),
  envelope: document.getElementById("envelopeView"),
};

function showView(name) {
  Object.values(views).forEach((el) => el.classList.add("hidden"));
  views[name].classList.remove("hidden");
}

const bunnyBtn = document.getElementById("bunnyBtn");
const bunnyImg = document.getElementById("bunnyImg");
const patHint = document.getElementById("patHint");

let isPatting = false;
let blinkTimer;

function playCuteChime() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const now = ctx.currentTime;

  [660, 880].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + i * 0.08);
    gain.gain.setValueAtTime(0.001, now + i * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + i * 0.08);
    osc.stop(now + i * 0.08 + 0.24);
  });
}

function scheduleBlink() {
  clearTimeout(blinkTimer);
  const nextIn = 2400 + Math.random() * 2600;
  blinkTimer = setTimeout(() => {
    if (!isPatting && !views.home.classList.contains("hidden")) {
      bunnyImg.src = "bunny-closed.png";
      setTimeout(() => {
        if (!isPatting) bunnyImg.src = "bunny-open.png";
        scheduleBlink();
      }, 150);
    } else {
      scheduleBlink();
    }
  }, nextIn);
}

scheduleBlink();

bunnyBtn.addEventListener("click", () => {
  if (isPatting) return;
  isPatting = true;
  bunnyBtn.classList.add("pat");
  bunnyImg.src = "bunny-closed.png";
  patHint.textContent = "Mmh~ happy dance ready ✨";
  playCuteChime();

  setTimeout(() => {
    bunnyBtn.classList.remove("pat");
    bunnyImg.src = "bunny-open.png";
    isPatting = false;
    patHint.textContent = "";
    showView("menu");
  }, 850);
});

const getLinkBtn = document.getElementById("getLinkBtn");
const inboxBox = document.getElementById("inboxBox");
const inboxUrl = document.getElementById("inboxUrl");
const copyBtn = document.getElementById("copyBtn");

getLinkBtn.addEventListener("click", () => {
  const code = localStorage.getItem("ny_inbox_code") || (() => {
    const c = Math.random().toString(36).slice(2, 8).toUpperCase();
    localStorage.setItem("ny_inbox_code", c);
    return c;
  })();
  const url = new URL(window.location.href);
  url.searchParams.set("inbox", code);
  inboxUrl.value = url.toString();
  inboxBox.classList.remove("hidden");
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(inboxUrl.value);
    copyBtn.textContent = "Copied";
    setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
  } catch {
    inboxUrl.select();
  }
});

document.getElementById("writeLetterBtn").addEventListener("click", () => showView("compose"));
document.getElementById("backHomeBtn").addEventListener("click", () => {
  showView("home");
  scheduleBlink();
});
document.getElementById("backMenuBtn").addEventListener("click", () => showView("menu"));

const templateSelect = document.getElementById("templateSelect");
const toInput = document.getElementById("toInput");
const msgInput = document.getElementById("msgInput");
const sealBtn = document.getElementById("sealBtn");
const shareResult = document.getElementById("shareResult");
const letterUrl = document.getElementById("letterUrl");

function encodeLetter(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeLetter(token) {
  const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(base64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

sealBtn.addEventListener("click", () => {
  const payload = {
    tpl: templateSelect.value,
    to: toInput.value.trim() || "Friend",
    msg: msgInput.value.trim() || "Happy New Year!",
  };
  const token = encodeLetter(payload);
  const url = new URL(window.location.href);
  url.searchParams.delete("inbox");
  url.searchParams.set("letter", token);
  letterUrl.value = url.toString();
  shareResult.classList.remove("hidden");
});

const envelopeEl = document.getElementById("envelope");
const letterToEl = document.getElementById("letterTo");
const letterBodyEl = document.getElementById("letterBody");

function renderEnvelope(payload) {
  views.envelope.className = "card";
  if (payload.tpl && payload.tpl !== "ivory") views.envelope.classList.add(`tpl-${payload.tpl}`);
  letterToEl.textContent = `Dear ${payload.to},`;
  letterBodyEl.textContent = payload.msg;
  envelopeEl.classList.remove("open");
  showView("envelope");
}

document.getElementById("openEnvelopeBtn").addEventListener("click", () => {
  const token = new URL(letterUrl.value).searchParams.get("letter");
  if (token) renderEnvelope(decodeLetter(token));
});

envelopeEl.addEventListener("click", () => envelopeEl.classList.toggle("open"));
document.getElementById("createNewBtn").addEventListener("click", () => showView("menu"));

const initialToken = new URLSearchParams(window.location.search).get("letter");
if (initialToken) {
  try { renderEnvelope(decodeLetter(initialToken)); } catch { showView("home"); }
}

const NAMES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
const CHROMATIC = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const BPM_MIN = 40, BPM_MAX = 240;
const ANGLE_START = -135, ANGLE_END = 135;
const KEY_ANGLE_START = 0, KEY_ANGLE_END = 360;

const DEFAULTS = {
  srcKeySemi: 0,
  srcKeyMinor: false,
  srcBpm: 120,
  dstKeySemi: 0,
  dstBpm: 120
};

const svgNS = "http://www.w3.org/2000/svg";

const I18N = {
  en: {
    title: "key <-> tempo (resampling)",
    info1: "This is a playback-speed (resampling) calculator: speeding up or slowing down a clip changes its pitch proportionally to tempo.",
    info2: "Pick the source key and tempo, then a target — either a key or a tempo. If the target is a key, choose direction (speed up or slow down).",
    srcKey: "source key",
    srcKeyTitle: "The key the clip is in",
    srcKeyPh: "A, Amin, F#m, Bb",
    srcTempo: "source tempo (BPM)",
    srcTempoTitle: "Tempo in beats per minute (dot or comma allowed)",
    srcTempoPh: "120",
    dstKey: "target key",
    dstKeyTitle: "Desired key",
    dstTempo: "target tempo (BPM)",
    dstTempoTitle: "Desired tempo",
    speedUp: "speed up",
    speedUpTitle: "Speed up (pitch goes up)",
    slowDown: "slow down",
    slowDownTitle: "Slow down (pitch goes down)",
    reset: "reset",
    resetTitle: "Reset everything to defaults",
    chooseDir: "choose speed up / slow down",
    resultKey: "key: ",
    resultTempo: "tempo: ",
    cents: " cents"
  },
  ru: {
    title: "тональность <-> темп (resampling)",
    info1: "Это калькулятор скорости воспроизведения (resampling): при ускорении или замедлении отрывка высота тона меняется пропорционально темпу.",
    info2: "Выберите исходную тональность и темп, затем цель — тональность или темп. Если цель — тональность, выберите направление (ускорить или замедлить).",
    srcKey: "исходная тональность",
    srcKeyTitle: "Тональность, в которой звучит отрывок",
    srcKeyPh: "A, Amin, F#m, Bb",
    srcTempo: "исходный темп (BPM)",
    srcTempoTitle: "Темп в ударах в минуту (можно точку или запятую)",
    srcTempoPh: "120",
    dstKey: "желаемая тональность",
    dstKeyTitle: "Желаемая тональность",
    dstTempo: "желаемый темп (BPM)",
    dstTempoTitle: "Желаемый темп",
    speedUp: "ускорить",
    speedUpTitle: "Ускорить (тональность повысится)",
    slowDown: "замедлить",
    slowDownTitle: "Замедлить (тональность понизится)",
    reset: "сброс",
    resetTitle: "Сбросить всё к значениям по умолчанию",
    chooseDir: "выберите: ускорить или замедлить",
    resultKey: "тональность: ",
    resultTempo: "темп: ",
    cents: " центов"
  }
};

let lang = "en";

function applyLang() {
  const dict = I18N[lang];
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (dict[key] != null) el.textContent = dict[key];
  });
  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    const key = el.getAttribute("data-i18n-title");
    if (dict[key] != null) el.setAttribute("title", dict[key]);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (dict[key] != null) el.setAttribute("placeholder", dict[key]);
  });
  document.documentElement.lang = lang;
  document.getElementById("langEn").classList.toggle("active", lang === "en");
  document.getElementById("langRu").classList.toggle("active", lang === "ru");
}

let gradCounter = 0;

function addGradientTo(svg) {
  const id = "wheelGrad_" + (++gradCounter);
  const defs = document.createElementNS(svgNS, "defs");
  const grad = document.createElementNS(svgNS, "linearGradient");
  grad.setAttribute("id", id);
  grad.setAttribute("gradientUnits", "objectBoundingBox");
  grad.setAttribute("x1", "0"); grad.setAttribute("y1", "0");
  grad.setAttribute("x2", "1"); grad.setAttribute("y2", "1");
  const s1 = document.createElementNS(svgNS, "stop");
  s1.setAttribute("offset", "0%");
  s1.setAttribute("stop-color", "#4f8cff");
  const s2 = document.createElementNS(svgNS, "stop");
  s2.setAttribute("offset", "100%");
  s2.setAttribute("stop-color", "#b06cff");
  grad.appendChild(s1); grad.appendChild(s2);
  defs.appendChild(grad);
  svg.insertBefore(defs, svg.firstChild);
  return id;
}

function noteIndex(s) {
  if (s.startsWith("c#") || s.startsWith("db")) return 1;
  if (s.startsWith("d#") || s.startsWith("eb")) return 3;
  if (s.startsWith("f#") || s.startsWith("gb")) return 6;
  if (s.startsWith("g#") || s.startsWith("ab")) return 8;
  if (s.startsWith("a#") || s.startsWith("bb")) return 10;
  if (s === "c") return 0;
  if (s === "d") return 2;
  if (s === "e") return 4;
  if (s === "f") return 5;
  if (s === "g") return 7;
  if (s === "a") return 9;
  if (s === "b" || s === "h") return 11;
  return -1;
}

function parseKey(input) {
  let buf = "";
  for (const ch of input) {
    const c = ch.toLowerCase();
    if ((c >= "a" && c <= "z") || c === "#") buf += c;
  }
  if (!buf) return null;
  let minor = false;
  if (buf.endsWith("minor")) { minor = true; buf = buf.slice(0, -5); }
  else if (buf.endsWith("major")) { buf = buf.slice(0, -5); }
  else if (buf.endsWith("min")) { minor = true; buf = buf.slice(0, -3); }
  else if (buf.endsWith("maj")) { buf = buf.slice(0, -3); }
  else if (buf.length >= 2 && buf.endsWith("m")) { minor = true; buf = buf.slice(0, -1); }
  const idx = noteIndex(buf);
  if (idx < 0) return null;
  return { semi: idx, minor };
}

function parseBpm(input) {
  const s = input.replace(/\s+/g, "").replace(",", ".");
  if (!s) return null;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const v = parseFloat(s);
  if (!isFinite(v) || v <= 0) return null;
  return v;
}

function polar(cx, cy, r, deg) {
  const rad = (deg - 90) * Math.PI / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}
function arcPath(cx, cy, r, a0, a1) {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 1 : 0;
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} ${sweep} ${x1} ${y1}`;
}

function makeWheel(svg, opts) {
  if (!svg) {
    console.error("makeWheel: svg element not found");
    return { getIndex: () => 0, setIndex: () => {}, setDimmed: () => {} };
  }

  const {
    count,
    angleStart, angleEnd,
    labels,
    valueIndex,
    onChange,
    majorEvery,
    valueToText,
    fullCircle,
    fullGradient
  } = opts;

  const gradId = addGradientTo(svg);

  const R_TRACK = 74, R_KNOB = 10;
  const LABEL_R = 52;
  const span = angleEnd - angleStart;
  const step = fullCircle ? span / count : (count > 1 ? span / (count - 1) : 0);

  function idxToAngle(i) { return angleStart + i * step; }
  function angleToIdx(a) {
    if (count <= 1) return 0;
    let t = (a - angleStart) / span;
    t = ((t % 1) + 1) % 1;
    let i = Math.round(t * (fullCircle ? count : (count - 1)));
    if (fullCircle) i = ((i % count) + count) % count;
    else {
      if (i < 0) i = 0;
      if (i > count - 1) i = count - 1;
    }
    return i;
  }

  const bg = document.createElementNS(svgNS, "path");
  if (fullCircle) {
    bg.setAttribute("d", `M 0 ${-R_TRACK} A ${R_TRACK} ${R_TRACK} 0 1 1 0 ${R_TRACK} A ${R_TRACK} ${R_TRACK} 0 1 1 0 ${-R_TRACK}`);
  } else {
    bg.setAttribute("d", arcPath(0, 0, R_TRACK, angleStart, angleEnd));
  }
  bg.setAttribute("fill", "none");
  bg.setAttribute("stroke", fullGradient ? `url(#${gradId})` : "var(--border)");
  bg.setAttribute("stroke-width", "12");
  bg.setAttribute("stroke-linecap", "round");
  svg.appendChild(bg);

  for (let i = 0; i < count; i++) {
    const a = idxToAngle(i);
    const [x0, y0] = polar(0, 0, R_TRACK - 16, a);
    const [x1, y1] = polar(0, 0, R_TRACK - 8, a);
    const major = majorEvery ? (i % majorEvery === 0) : true;
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", x0); line.setAttribute("y1", y0);
    line.setAttribute("x2", x1); line.setAttribute("y2", y1);
    line.setAttribute("stroke", major ? "var(--text-faint)" : "var(--border-strong)");
    line.setAttribute("stroke-width", major ? 2 : 1);
    svg.appendChild(line);

    if (major && labels && labels[i] != null) {
      const [tx, ty] = polar(0, 0, LABEL_R, a);
      const t = document.createElementNS(svgNS, "text");
      t.setAttribute("x", tx); t.setAttribute("y", ty);
      t.setAttribute("fill", "var(--text-faint)");
      t.setAttribute("font-size", "9");
      t.setAttribute("text-anchor", "middle");
      t.setAttribute("dominant-baseline", "central");
      t.textContent = labels[i];
      svg.appendChild(t);
    }
  }

  const active = document.createElementNS(svgNS, "path");
  active.setAttribute("fill", "none");
  active.setAttribute("stroke", `url(#${gradId})`);
  active.setAttribute("stroke-width", "12");
  active.setAttribute("stroke-linecap", "round");
  if (fullGradient) active.style.display = "none";
  svg.appendChild(active);

  const knob = document.createElementNS(svgNS, "circle");
  knob.setAttribute("r", R_KNOB);
  knob.setAttribute("fill", "#fff");
  knob.setAttribute("stroke", "var(--accent)");
  knob.setAttribute("stroke-width", "3");
  svg.appendChild(knob);

  let idx = valueIndex;

  function render() {
    if (fullGradient) {
      active.style.display = "none";
    } else if (fullCircle) {
      active.style.display = "";
      const a = idxToAngle(idx);
      const a0 = angleStart;
      const a1 = a0 + (a - a0 || 0.0001);
      const [sx, sy] = polar(0, 0, R_TRACK, a0);
      const [ex, ey] = polar(0, 0, R_TRACK, a1);
      const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
      const sweep = 1;
      active.setAttribute("d", `M ${sx} ${sy} A ${R_TRACK} ${R_TRACK} 0 ${large} ${sweep} ${ex} ${ey}`);
    } else {
      active.style.display = "";
      active.setAttribute("d", arcPath(0, 0, R_TRACK, angleStart, idxToAngle(idx)));
    }
    const [kx, ky] = polar(0, 0, R_TRACK, idxToAngle(idx));
    knob.setAttribute("cx", kx); knob.setAttribute("cy", ky);
    if (valueToText) valueToText(idx);
  }

  function setIndex(i, silent) {
    if (fullCircle) {
      i = ((i % count) + count) % count;
    } else {
      if (i < 0) i = 0;
      if (i > count - 1) i = count - 1;
    }
    if (i === idx) { render(); return; }
    idx = i;
    render();
    if (!silent && onChange) onChange(idx);
  }

  function pointerToAngle(evt) {
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = evt.clientX - cx;
    const dy = evt.clientY - cy;
    let deg = Math.atan2(dx, -dy) * 180 / Math.PI;
    if (deg < 0) deg += 360;
    if (fullCircle) return deg;
    if (deg > 180) deg -= 360;
    if (deg > angleEnd) deg = angleEnd;
    if (deg < angleStart) deg = angleStart;
    return deg;
  }

  let dragging = false;
  svg.addEventListener("pointerdown", (e) => {
    dragging = true;
    svg.setPointerCapture(e.pointerId);
    setIndex(angleToIdx(pointerToAngle(e)));
  });
  svg.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    setIndex(angleToIdx(pointerToAngle(e)));
  });
  svg.addEventListener("pointerup", (e) => {
    dragging = false;
    try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
  });
  svg.addEventListener("pointercancel", () => { dragging = false; });

  render();

  return {
    getIndex: () => idx,
    setIndex: (i, silent) => setIndex(i, silent),
    setDimmed: (d) => svg.classList.toggle("dimmed", d),
  };
}

const elKey = document.getElementById("key");
const elTempo = document.getElementById("tempo");
const elSrcKeyVal = document.getElementById("srcKeyVal");
const elSrcBpmVal = document.getElementById("srcBpmVal");
const elDstKeyVal = document.getElementById("dstKeyVal");
const elDstBpmVal = document.getElementById("dstBpmVal");
const elColKey = document.getElementById("colKey");
const elColTempo = document.getElementById("colTempo");
const elDirWrap = document.getElementById("dirWrap");
const elBtnUp = document.getElementById("btnUp");
const elBtnDown = document.getElementById("btnDown");
const elResult = document.getElementById("result");
const elReset = document.getElementById("reset");

let srcKeySemi = DEFAULTS.srcKeySemi;
let srcKeyMinor = DEFAULTS.srcKeyMinor;
let srcBpm = DEFAULTS.srcBpm;
let dstKeySemi = DEFAULTS.dstKeySemi;
let dstBpm = DEFAULTS.dstBpm;
let dir = null;
let targetMode = null;

const keyLabels = CHROMATIC.map(s => NAMES[s]);

const srcKeyWheel = makeWheel(document.getElementById("wheelSrcKey"), {
  count: 12,
  angleStart: KEY_ANGLE_START, angleEnd: KEY_ANGLE_END,
  fullCircle: true,
  fullGradient: true,
  labels: keyLabels,
  valueIndex: CHROMATIC.indexOf(srcKeySemi),
  majorEvery: 1,
  onChange: (i) => {
    srcKeySemi = CHROMATIC[i];
    elSrcKeyVal.textContent = NAMES[srcKeySemi] + (srcKeyMinor ? "m" : "");
    elKey.value = NAMES[srcKeySemi] + (srcKeyMinor ? "m" : "");
    compute();
  },
  valueToText: (i) => {
    srcKeySemi = CHROMATIC[i];
    elSrcKeyVal.textContent = NAMES[srcKeySemi] + (srcKeyMinor ? "m" : "");
  }
});

const srcBpmWheel = makeWheel(document.getElementById("wheelSrcBpm"), {
  count: BPM_MAX - BPM_MIN + 1,
  angleStart: ANGLE_START, angleEnd: ANGLE_END,
  labels: null,
  valueIndex: srcBpm - BPM_MIN,
  majorEvery: 40,
  onChange: (i) => {
    srcBpm = BPM_MIN + i;
    elSrcBpmVal.textContent = srcBpm;
    elTempo.value = String(srcBpm);
    compute();
  },
  valueToText: (i) => {
    srcBpm = BPM_MIN + i;
    elSrcBpmVal.textContent = srcBpm;
  }
});

const dstKeyWheel = makeWheel(document.getElementById("wheelDstKey"), {
  count: 12,
  angleStart: KEY_ANGLE_START, angleEnd: KEY_ANGLE_END,
  fullCircle: true,
  fullGradient: true,
  labels: keyLabels,
  valueIndex: CHROMATIC.indexOf(dstKeySemi),
  majorEvery: 1,
  onChange: (i) => {
    targetMode = "key";
    dstKeySemi = CHROMATIC[i];
    elDstKeyVal.textContent = NAMES[dstKeySemi];
    updateDim();
    if (dir === null) {
      elDirWrap.style.display = "flex";
      setResult(I18N[lang].chooseDir);
    } else {
      compute();
    }
  },
  valueToText: (i) => {
    dstKeySemi = CHROMATIC[i];
    elDstKeyVal.textContent = NAMES[dstKeySemi];
  }
});

const dstBpmWheel = makeWheel(document.getElementById("wheelDstBpm"), {
  count: BPM_MAX - BPM_MIN + 1,
  angleStart: ANGLE_START, angleEnd: ANGLE_END,
  labels: null,
  valueIndex: dstBpm - BPM_MIN,
  majorEvery: 40,
  onChange: (i) => {
    targetMode = "tempo";
    dstBpm = BPM_MIN + i;
    elDstBpmVal.textContent = dstBpm;
    updateDim();
    compute();
  },
  valueToText: (i) => {
    dstBpm = BPM_MIN + i;
    elDstBpmVal.textContent = dstBpm;
  }
});

function setDir(d) {
  dir = d;
  elBtnUp.classList.toggle("active", d === "u");
  elBtnDown.classList.toggle("active", d === "d");
  compute();
}

function setResult(text, isError) {
  elResult.textContent = text;
  elResult.classList.toggle("error", !!isError);
}

function updateDim() {
  const dimKey = targetMode === "tempo";
  const dimTempo = targetMode === "key";

  elColKey.classList.toggle("dimmed", dimKey);
  elColTempo.classList.toggle("dimmed", dimTempo);
  dstKeyWheel.setDimmed(dimKey);
  dstBpmWheel.setDimmed(dimTempo);

  if (targetMode === "tempo") {
    elDirWrap.style.display = "none";
  }
}

function compute() {
  if (targetMode === null) { setResult(""); return; }

  if (targetMode === "tempo") {
    const semisF = 12 * Math.log2(dstBpm / srcBpm);
    let semis = Math.round(semisF);
    let cents = Math.round((semisF - semis) * 100);
    if (cents === 100) { cents = 0; semis += 1; }
    if (cents === -100) { cents = 0; semis -= 1; }

    let dstSemi = (srcKeySemi + semis) % 12;
    if (dstSemi < 0) dstSemi += 12;

    let out = NAMES[dstSemi] + (srcKeyMinor ? "m" : "");
    if (cents !== 0) out += (cents > 0 ? " +" : " ") + cents + I18N[lang].cents;
    setResult(I18N[lang].resultKey + out);
  } else if (targetMode === "key") {
    if (dir === null) {
      elDirWrap.style.display = "flex";
      setResult(I18N[lang].chooseDir);
      return;
    }
    elDirWrap.style.display = "flex";

    let delta = dstKeySemi - srcKeySemi;
    if (dir === "u") {
      while (delta < 0) delta += 12;
      while (delta > 12) delta -= 12;
    } else {
      while (delta > 0) delta -= 12;
      while (delta < -12) delta += 12;
    }

    const resultBpm = srcBpm * Math.pow(2, delta / 12);
    setResult(I18N[lang].resultTempo + resultBpm.toFixed(2));
  }
}

elKey.addEventListener("input", () => {
  const k = parseKey(elKey.value);
  if (!k) return;
  srcKeySemi = k.semi;
  srcKeyMinor = k.minor;
  elSrcKeyVal.textContent = NAMES[srcKeySemi] + (srcKeyMinor ? "m" : "");
  const idx = CHROMATIC.indexOf(srcKeySemi);
  if (idx >= 0) srcKeyWheel.setIndex(idx, true);
  compute();
});

elTempo.addEventListener("input", () => {
  const v = parseBpm(elTempo.value);
  if (v === null) return;
  srcBpm = Math.round(v);
  srcBpm = Math.max(BPM_MIN, Math.min(BPM_MAX, srcBpm));
  elSrcBpmVal.textContent = srcBpm;
  srcBpmWheel.setIndex(srcBpm - BPM_MIN, true);
  compute();
});

elBtnUp.addEventListener("click", () => setDir("u"));
elBtnDown.addEventListener("click", () => setDir("d"));

elReset.addEventListener("click", () => {
  srcKeySemi = DEFAULTS.srcKeySemi;
  srcKeyMinor = DEFAULTS.srcKeyMinor;
  srcBpm = DEFAULTS.srcBpm;
  dstKeySemi = DEFAULTS.dstKeySemi;
  dstBpm = DEFAULTS.dstBpm;
  dir = null;
  targetMode = null;

  elKey.value = NAMES[srcKeySemi] + (srcKeyMinor ? "m" : "");
  elTempo.value = String(srcBpm);
  elSrcKeyVal.textContent = NAMES[srcKeySemi] + (srcKeyMinor ? "m" : "");
  elSrcBpmVal.textContent = String(srcBpm);
  elDstKeyVal.textContent = NAMES[dstKeySemi];
  elDstBpmVal.textContent = String(dstBpm);

  srcKeyWheel.setIndex(CHROMATIC.indexOf(srcKeySemi), true);
  srcBpmWheel.setIndex(srcBpm - BPM_MIN, true);
  dstKeyWheel.setIndex(CHROMATIC.indexOf(dstKeySemi), true);
  dstBpmWheel.setIndex(dstBpm - BPM_MIN, true);

  elBtnUp.classList.remove("active");
  elBtnDown.classList.remove("active");
  elDirWrap.style.display = "none";
  updateDim();
  setResult("");
});

document.getElementById("langEn").addEventListener("click", () => {
  lang = "en";
  applyLang();
  compute();
});
document.getElementById("langRu").addEventListener("click", () => {
  lang = "ru";
  applyLang();
  compute();
});

applyLang();
updateDim();
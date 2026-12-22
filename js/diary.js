"use strict";
// 합연 — 하루 기록: 그날이 실제로 어땠는지 적어 두고, 속궁합 점수와 맞는지 두 사람의 기록으로 확인한다.
// 저장은 이 브라우저에만: { "커플 이름": { "20261222": 1 좋았음 | 0 보통 | -1 안 좋았음 } }
const LS_DIARY = "hanyeon_diary", DIARY_V = [[1, "😊 좋았음"], [0, "😐 보통"], [-1, "😣 안 좋았음"]];
const diaryKey = () => `${ST.p1.name}·${ST.p2.name}`;
const loadDiary = () => { const o = lsRead(LS_DIARY, {}); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; };
function setDiary(ymd, v) {
  const all = loadDiary(), k = diaryKey(), my = { ...(all[k] || {}) };
  if (my[ymd] === v) delete my[ymd]; else my[ymd] = v; // 같은 단추를 다시 누르면 취소
  if (!lsWrite(LS_DIARY, { ...all, [k]: my })) { alert("이 브라우저에 저장할 수 없습니다."); return; }
  document.querySelectorAll(`[data-diary="${ymd}"]`).forEach(el => { el.innerHTML = diaryBtns(ymd); });
  if ($("diaryStat")) $("diaryStat").innerHTML = diaryStatHTML();
}
function diaryBtns(ymd) {
  const v = (loadDiary()[diaryKey()] || {})[ymd];
  return DIARY_V.map(([n, t]) => `<button onclick="setDiary(${ymd},${n})" aria-pressed="${v === n}" style="font-size:12.5px;padding:5px 9px;${v === n ? "border-color:var(--gold);color:var(--gold2);font-weight:700" : ""}">${t}</button>`).join("");
}
const diaryRow = (ymd, label) => ymd > ymdOf(today()) ? "" : `<div class="reason"><b>${label}</b><div class="chips" data-diary="${ymd}" style="margin:8px 0 0">${diaryBtns(ymd)}</div></div>`;

// 좋았던 날과 안 좋았던 날의 점수 평균 차이가 우연으로 볼 만한 크기인지 — 각 8일 이상 모이고, 차이가 오차의 2배를 넘어야 '맞는다/반대'라고 말한다
function diaryJudge(list) { // list: [{v, score}]
  const g = list.filter(x => x.v > 0).map(x => x.score), b = list.filter(x => x.v < 0).map(x => x.score), avg = a => a.reduce((s, x) => s + x, 0) / a.length;
  if (g.length < 8 || b.length < 8) return { k: "wait", g: g.length, b: b.length };
  const vr = a => { const m = avg(a); return a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1); };
  const diff = avg(g) - avg(b), se = Math.sqrt(vr(g) / g.length + vr(b) / b.length);
  return { k: Math.abs(diff) <= 2 * se ? "none" : diff > 0 ? "fit" : "anti", g: g.length, b: b.length, ga: Math.round(avg(g)), ba: Math.round(avg(b)) };
}
function diaryStatHTML() {
  const my = loadDiary()[diaryKey()] || {};
  const list = Object.entries(my).map(([d, v]) => ({ v, score: dailySync(ST.p1, ST.p2, new Date(Math.floor(d / 10000), Math.floor(d / 100) % 100 - 1, d % 100, 12)).score }));
  if (!list.length) return `<div class="note">지난 날도 <b>일별 궁합</b> 달력에서 날짜를 누르면 적을 수 있습니다.</div>`;
  const J = diaryJudge(list), n = `기록 ${list.length}일 (좋았음 ${J.g} · 안 좋았음 ${J.b})`;
  if (J.k === "wait") return `<div class="note">${n} — 좋았던 날과 안 좋았던 날이 각각 8일 이상 모이면, 이 사이트의 점수가 두 분에게 실제로 맞는지 알려 드립니다.</div>`;
  const msg = { fit: "점수가 높은 날에 실제로도 좋았습니다. 지금까지는 두 분에게 맞는 편입니다.", none: "점수와 실제 하루 사이에 뚜렷한 관계가 없습니다. 점수에 너무 매이지 마세요.", anti: "점수가 낮은 날에 오히려 더 좋았습니다. 두 분에게는 이 점수가 맞지 않습니다." }[J.k];
  return `<div class="reason" style="border-left-color:var(--gold)"><b>실제로 맞았나요?</b> — ${msg}<div class="rx">${n} · 좋았던 날 평균 ${J.ga}점, 안 좋았던 날 평균 ${J.ba}점. 점수를 먼저 보고 적으면 기록이 점수를 따라가기 쉬우니, 느낀 그대로 적어 주세요.</div></div>`;
}
function homeDiaryHTML(t) {
  return `<div class="card"><div class="sec-t">하루 기록 <small>점수가 실제와 맞는지 확인</small></div>${diaryRow(ymdOf(t), "오늘 두 분은 어땠나요?")}${diaryRow(ymdOf(addDays(t, -1)), "어제는 어땠나요?")}<div id="diaryStat">${diaryStatHTML()}</div></div>`;
}

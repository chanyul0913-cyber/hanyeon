"use strict";
// 합연 — 시간대별 운세·택일(좋은 날 고르기)·행운 요소 화면. 계산은 전부 engine.js(hourLuck·taekilScan·luckyOf).
const PICK_RANGE = [30, 60, 90];
const pickBtn = (on, act, label) => `<button onclick="${act}" style="font-size:12.5px;padding:5px 10px;${on ? "border-color:var(--gold);color:var(--gold2);font-weight:700" : ""}">${label}</button>`;
const signed = n => `<b style="color:${n > 0 ? "var(--good)" : n < 0 ? "var(--bad)" : "var(--sub)"}">${n > 0 ? "+" : ""}${n}</b>`;

// ---------- 시간대별 운세 ----------
function hoursHTML(p, isMale, t) {
  const hs = hourLuck(p, isMale, t), awake = hs.filter(h => h.awake);
  const best = awake.reduce((a, b) => b.score > a.score ? b : a), worst = awake.reduce((a, b) => b.score < a.score ? b : a);
  const now = ymdOf(t) === ymdOf(today()) ? hourIndexNow(today()) : -1;
  const q = p === ST.p1 ? ST.p2 : ST.p1, both = coupleHours(ST.p1, ST.p2, t).slice(0, 2);
  return `<div class="card gold"><div class="sec-t">시간대별 운세 <small>${esc(p.name)} · ${fmtYMD(t)} · 12시진</small></div>
    <div class="reason"><b>가장 좋은 시간</b> — ${best.range} (${best.name}시) · <b>조심할 시간</b> — ${worst.range} (${worst.name}시)<div class="rx">잠자는 시간(자정~아침 7:30)은 빼고 골랐습니다.</div></div>
    <div class="reason" style="border-left-color:var(--gold)"><b>💞 ${esc(q.name)}님에게 연락·만남 좋은 시간</b> — ${both.map(h => h.range).join(" · ")}<div class="rx">두 사람의 시간 점수를 평균 내어 함께 높은 때입니다.</div></div>
    ${hs.map((h, i) => `<div class="hour-row ${i === now ? "now" : ""}"><span class="hr-t"><b>${h.range}</b><small>${h.name}시 ${h.hanja}${i === now ? " · 지금" : ""}</small></span>
      <span class="hr-bar"><i style="width:${h.score}%;background:${h.score >= 68 ? "var(--good)" : h.score >= 45 ? "var(--gold)" : "var(--bad)"}"></i></span><b class="hr-s">${h.score}</b>
      <small class="hr-x">${esc(h.tags.join(" · ") || "무난")}</small></div>`).join("")}
    <div class="note">그날 일간으로 시간의 간지를 세우고(오자둔), 내 일주와의 십신·합충·천을귀인·도화·용신으로 점수를 냅니다. 시각은 이 사이트의 태양시 30분 보정을 따라 자시가 밤 11:30부터입니다. 밤 11:30~자정은 다음 날 자시로 봅니다.</div></div>`;
}

// ---------- 택일 ----------
function setPick(k, v) { ST.pick = { ...(ST.pick || {}), [k]: v }; ST.consult.scrollAfter = false; renderConsult(); }
function pickHTML(p, isMale, t) {
  const S = { key: "date", n: 30, we: false, ...(ST.pick || {}) }, T = TAEKIL[S.key];
  const who = T.both ? [[ST.p1, true], [ST.p2, false]] : [[p, isMale]];
  const all = taekilScan(who, S.key, t, S.n), list = S.we ? all.filter(x => x.dow === 0 || x.dow === 6) : all;
  const ranked = [...list].sort((a, b) => b.score - a.score || a.date - b.date);
  const top = ranked.filter(x => x.score >= 55 && !x.clash).slice(0, 5), bad = ranked.slice(-3).filter(x => x.score < 45 && !top.includes(x)).sort((a, b) => a.date - b.date);
  ST.pickTop = [...top].sort((a, b) => a.date - b.date).map(x => ({ date: x.date, key: S.key, title: `합연 ${T.ic} ${T.name} 좋은 날`, desc: x.why.filter(w => w.s > 0).map(w => w.t).join(" · ") })); // 달력에 넣기(transfer.js)
  const row = (x, i) => { const h = T.both ? coupleHours(ST.p1, ST.p2, x.d)[0] : hourLuck(p, isMale, x.d).filter(y => y.awake).reduce((a, b) => b.score > a.score ? b : a);
    return `<div class="reason" role="button" tabindex="0" onclick="openDayModal(${x.date})" style="cursor:pointer;${i === 0 ? "border-left-color:var(--gold)" : ""}"><span class="rt">${i + 1}. ${Math.floor(x.date / 10000)}년 ${fmtYMD(x.date)} <small>${x.hanja}일 · 음력 ${x.lm}/${x.ld} · ${x.jik}일</small></span><span class="rs" style="color:var(--good)">${x.score}점</span>
      <div class="rx">${x.why.filter(w => w.s > 0).map(w => `${esc(w.t)} ${signed(w.s)}`).join(" · ") || "크게 걸리는 것이 없는 날"}${x.why.some(w => w.s < 0) ? `<br>주의: ${x.why.filter(w => w.s < 0).map(w => `${esc(w.t)} ${signed(w.s)}`).join(" · ")}` : ""}<br>좋은 시간: ${h.range}</div></div>`; };
  return `<div class="card gold"><div class="sec-t">택일 <small>${fmtYMD(t)}부터 ${S.n}일</small></div>
    <div class="chips">${Object.entries(TAEKIL).map(([k, v]) => pickBtn(S.key === k, `setPick('key','${k}')`, `${v.ic} ${v.name}`)).join("")}</div>
    <div class="chips">${PICK_RANGE.map(n => pickBtn(S.n === n, `setPick('n',${n})`, `${n}일`)).join("")}${pickBtn(S.we, `setPick('we',${!S.we})`, "주말만")}</div>
    <div class="reason"><b>기준</b> — ${T.both ? `${esc(ST.p1.name)} · ${esc(ST.p2.name)} 두 사람` : esc(p.name)}<div class="rx">${T.tip}</div></div>
    <div class="sec-t">추천 날짜</div>${top.map(row).join("") || `<div class="reason">이 기간에는 뚜렷하게 좋은 날이 없습니다. 기간을 늘리거나 '주말만'을 꺼 보세요.</div>`}${top.length ? `<div style="text-align:center;margin:10px 0"><button onclick="icsPick()">📅 추천 날짜를 휴대폰 달력에 넣기</button></div>` : ""}
    ${bad.length ? `<div class="sec-t">피할 날짜</div>${bad.map(x => `<div class="reason" role="button" tabindex="0" onclick="openDayModal(${x.date})" style="cursor:pointer;border-left-color:var(--bad)"><span class="rt">${fmtYMD(x.date)} <small>${x.hanja}일 · ${x.jik}일</small></span><span class="rs" style="color:var(--bad)">${x.score}점</span><div class="rx">${x.why.filter(w => w.s < 0).map(w => `${esc(w.t)} ${signed(w.s)}`).join(" · ")}</div></div>`).join("")}` : ""}
    <div class="note">손 없는 날(음력 끝자리 9·0일), 건제십이신(날의 성격 12가지), 월파·세파, 일지 합충, 공망, 천을귀인, 목적별 십신을 합산합니다. 일지 충이나 파일이 걸린 날은 점수가 높아도 추천에서 뺍니다. 유파마다 기준이 달라 참고용입니다.</div></div>`;
}

// ---------- 행운 요소 ----------
const luckyLine = L => `색 ${L.color} · 숫자 ${L.nums.join(", ")} · 방향 ${L.dir} · 음식 ${L.food} · 귀인 띠 ${L.ddi.join("·")} · 좋은 시간 ${L.hour}`;
function homeLuckyHTML(t) {
  const cell = (p, male) => { const L = luckyOf(p, male, t); return `<div class="reason"><span class="rt">${esc(p.name)} <small>행운 오행 ${L.oh}</small></span>
    <div class="lucky"><span><i style="background:${OH_COLOR[L.oh]}"></i>${L.color}</span><span>🔢 ${L.nums.join(" · ")}</span><span>🧭 ${L.dir}</span><span>⏰ ${L.hour}</span><span>🤝 ${L.ddi.join("·")}띠</span><span>🍽 ${L.food}</span></div>
    <div class="rx">피할 색: ${L.avoid} · ${esc(L.why)}</div></div>`; };
  const both = coupleHours(ST.p1, ST.p2, t)[0];
  return `<div class="card"><div class="sec-t">오늘의 행운</div><div class="grid2" style="gap:0 16px">${cell(ST.p1, true)}${cell(ST.p2, false)}</div>
    <div class="reason" style="border-left-color:var(--gold)"><b>💞 두 사람이 함께 좋은 시간</b> — ${both.range}</div>
    <div class="note">색·숫자·방향은 타고난 용신에서 나와 날마다 크게 바뀌지 않습니다. 시간과 귀인 띠는 매일 달라집니다.</div></div>`;
}

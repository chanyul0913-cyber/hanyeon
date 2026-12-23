"use strict";
// 합연 — 시간대별 운세·택일(좋은 날 고르기)·행운 요소·만남 준비 화면. 계산은 전부 engine.js(hourLuck·taekilScan·luckyOf).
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
const luckyLine = L => `색 ${L.color} 바탕에 ${L.color2} · 숫자 ${L.nums.join(", ")} · 방향 ${L.dir} · 음식 ${L.food} · 귀인 띠 ${L.ddi.join("·")} · 좋은 시간 ${L.hour}`;
function homeLuckyHTML(t) {
  const cell = (p, male) => { const L = luckyOf(p, male, t); return `<div class="reason"><span class="rt">${esc(p.name)} <small>행운 오행 ${L.oh} + ${L.oh2}</small></span>
    <div class="lucky"><span><i style="background:${L.css}"></i>${L.color}</span><span><i style="background:${L.css2}"></i>포인트 ${L.color2}</span><span>🔢 ${L.nums.join(" · ")}</span><span>🧭 ${L.dir}</span><span>⏰ ${L.hour}</span><span>🤝 ${L.ddi.join("·")}띠</span><span>🍽 ${L.food}</span></div>
    <div class="rx">피할 색: ${L.avoid} · ${esc(L.why)}</div></div>`; };
  const both = coupleHours(ST.p1, ST.p2, t)[0], same = luckyOf(ST.p1, true, t).oh === luckyOf(ST.p2, false, t).oh;
  return `<div class="card"><div class="sec-t">오늘의 행운</div><div class="grid2" style="gap:0 16px">${cell(ST.p1, true)}${cell(ST.p2, false)}</div>
    <div class="reason" style="border-left-color:var(--gold)"><b>💞 두 사람이 함께 좋은 시간</b> — ${both.range}</div>
    <div style="text-align:center;margin:10px 0 4px"><button onclick="openConsultFrom('meet','m',${ymdOf(t)})">💑 오늘 만난다면 — 만남 준비 보기</button></div>
    <div class="note">${same ? "오늘은 두 사람에게 필요한 기운이 같아 바탕색 계열과 피할 색이 겹칩니다. " : ""}바탕색은 타고난 용신, 포인트 색은 사주에 모자란 기운에서 나오고, 색조·음식은 오늘이 나에게 어떤 날인지로, 띠와 방향은 내 사주와 오늘 글자의 합으로 고릅니다. 시간은 태어난 날의 영향이 커서 며칠씩 같을 수 있습니다.</div></div>`;
}

// ---------- 만남 준비 (상담 메뉴) ----------
// 상대의 그날 천간 십신 → [기분, 대화 주제, 어울리는 곳, 피할 말]
const MEET = {
  비견: ["자기 생각이 또렷해지는 날입니다. 대등하게 대해 줄 때 편안해합니다.", "요즘 혼자 해낸 일, 취미, 운동 이야기", "함께 걷거나 몸을 움직이는 곳", "\"내 말대로 해\" 같은 지시하는 말"],
  겁재: ["지기 싫은 마음이 올라오는 날입니다. 비교에 민감해집니다.", "상대가 잘한 일을 구체적으로 칭찬하기, 게임이나 내기", "볼링장·오락실처럼 가볍게 겨루는 곳", "다른 사람과 비교하는 말, 돈을 따지는 말"],
  식신: ["여유롭고 잘 웃는 날입니다. 맛있는 것이 기분을 좌우합니다.", "맛집, 요리, 어릴 때 좋아하던 음식", "음식이 맛있고 오래 앉을 수 있는 식당", "\"빨리 정해\"처럼 재촉하는 말"],
  상관: ["하고 싶은 말이 많은 날입니다. 재미있지만 말끝이 날카로울 수 있습니다.", "들어 주기 위주로, 영화·음악·재미있었던 일", "공연·전시처럼 이야깃거리가 생기는 곳", "말을 끊거나 틀렸다고 바로잡는 말"],
  정재: ["현실적이고 차분한 날입니다. 약속을 지키는지를 봅니다.", "앞으로의 계획, 살림, 여행 준비처럼 구체적인 이야기", "미리 예약해 둔 조용한 식당", "지키지 못할 약속, 얼버무리는 말"],
  편재: ["활동적이고 새로운 것을 반기는 날입니다.", "가 보고 싶은 곳, 새로 해 보고 싶은 일", "처음 가 보는 동네, 시장, 드라이브", "\"늘 하던 대로 하자\" 같은 말"],
  정관: ["예의와 태도를 눈여겨보는 날입니다. 단정한 모습에 마음이 놓입니다.", "일에서 보람 있었던 일, 서로 지켰으면 하는 것", "깔끔하고 분위기가 차분한 곳", "늦고도 가볍게 넘기는 말, 남 앞에서 놀리는 말"],
  편관: ["긴장과 피로가 쌓이기 쉬운 날입니다. 쉬게 해 주는 사람이 고맙습니다.", "힘들었던 일 들어 주기, 가벼운 농담", "가깝고 조용한 곳에서 짧게", "따지는 질문, 결정을 요구하는 말"],
  정인: ["보살핌받고 싶은 날입니다. 작은 배려를 오래 기억합니다.", "가족, 어린 시절, 요즘 마음 상태", "따뜻한 찻집, 책방", "\"그게 뭐가 힘들어\"처럼 가볍게 넘기는 말"],
  편인: ["생각이 많고 예민해지는 날입니다. 혼자 있을 틈도 필요합니다.", "깊은 이야기, 책·영화의 느낌, 꿈", "사람이 적은 카페, 밤 산책", "\"무슨 생각해?\"를 되풀이하거나 마음을 떠보는 말"]
};
// 나의 그날 천간 십신 → 내가 조심할 점
const MEET_ME = { 비견: "고집을 부리기 쉬우니 한 가지는 상대에게 맞춰 주세요.", 겁재: "기분에 휩쓸려 많이 쓰기 쉬우니 쓸 돈을 미리 정하세요.", 식신: "편한 분위기를 만드는 힘이 있습니다. 먹고 마시는 양만 조절하세요.", 상관: "재치가 살아나지만 농담이 지나칠 수 있습니다. 한 박자 쉬고 말하세요.",
  정재: "꼼꼼함이 돋보입니다. 비용이나 시간을 너무 따지지만 마세요.", 편재: "이끄는 힘이 좋습니다. 상대가 원하는 것도 먼저 물어보세요.", 정관: "믿음직해 보입니다. 딱딱해지지 않게 먼저 웃어 주세요.", 편관: "마음이 급해지기 쉽습니다. 결론을 서두르지 마세요.",
  정인: "잘 들어 주는 모습이 매력입니다. 마음도 한 번은 말로 표현하세요.", 편인: "속으로 짐작하기 쉽습니다. 궁금한 것은 짧게 물어보세요." };
function meetHTML(p, isMale, t) {
  const q = isMale ? ST.p2 : ST.p1, d = getDayGZ(t), M = MEET[shiShen(q.dmGan, d.gan)], mine = shiShen(p.dmGan, d.gan), L = luckyOf(p, isMale, t), Q = luckyOf(q, !isMale, t), r = dailySync(ST.p1, ST.p2, t);
  const hs = coupleHours(ST.p1, ST.p2, t), day = hs.find(h => h.ji < 9), eve = hs.find(h => h.ji >= 9), row = (t2, x) => scoreRow({ t: t2, s: 0, x });
  return `<div class="card gold"><div class="sec-t">만남 준비 <small>${esc(p.name)} → ${esc(q.name)} · ${fmtYMD(t)}</small></div>
    <div class="reason" style="border-left-color:var(--gold)"><b>이날 두 사람 궁합 ${r.score}점 · ${r.grade.label}</b><div class="rx">${r.flags.danger ? "부딪치기 쉬운 날이라 짧고 가볍게 만나는 편이 좋습니다." : r.score >= 68 ? "분위기가 잘 풀리는 날입니다." : "무리하지 말고 편안하게 만나세요."}</div></div>
    ${row("만나기 좋은 시간", `낮에는 ${day.range}, 저녁에는 ${eve.range}`)}
    ${row("입을 옷 색", `${josa(L.color, "을", "를")} 바탕으로, ${q.name}님에게 힘이 되는 ${Q.oh === L.oh ? Q.color2 : Q.color} 계열을 소품에 더해 보세요. 피할 색은 ${L.avoid}입니다.`)}
    ${row(`${q.name}님의 이날 기분`, M[0])}
    ${row("꺼내면 좋은 이야기", M[1])}
    ${row("어울리는 곳", M[2])}
    ${row("피할 말", M[3])}
    ${row("내가 조심할 점", MEET_ME[mine])}
    <div class="note">기분·대화·장소는 상대의 사주와 그날 천간의 관계(십신)로, 시간은 두 사람 시간 점수의 평균으로 고릅니다. 재미용 풀이이니 상대가 실제로 하는 말과 표정을 먼저 보세요. 상대가 원하지 않는 만남이나 접촉은 멈추는 것이 맞습니다.</div></div>`;
}

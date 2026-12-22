"use strict";
// 합연 — 앱 컨트롤러: 입력·공유 링크·탭·오늘 탭 렌더링.
// 각 탭의 실제 렌더링은 chart.js·couple.js·daily.js·western.js·luck.js·tojeong.js·tarot.js·shinjeom.js가 ST를 읽어 한다.

// ---------- 전역 상태 ----------
const LS_PROFILES = "hanyeon_profiles";
const ST = { profiles: null, p1: null, p2: null, calYear: 0, calMonth: 0, tab: "home" };
const today = () => new Date();

// ---------- 공용 유틸 ----------
// josa는 계산 엔진(engine.js) 쪽에 정의 — 계산 파일이 UI(app.js)에 의존하지 않게 하기 위함
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = id => document.getElementById(id);
const ymdStr = n => `${Math.floor(n / 10000)}-${String(Math.floor(n / 100) % 100).padStart(2, "0")}-${String(n % 100).padStart(2, "0")}`;
const fmtYMD = n => { if (n instanceof Date) n = ymdOf(n); return `${Math.floor(n / 100) % 100}/${String(n % 100).padStart(2, "0")}(${dowK[new Date(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100).getDay()]})`; };
const gradeCls = k => ({ peak: "grade-peak", good: "grade-good", normal: "grade-normal", care: "grade-care", bad: "grade-bad" }[k] || "grade-normal");

// 원형 게이지 SVG
function gaugeSVG(score, label) {
  const R = 54, C = 2 * Math.PI * R, pct = Math.max(0, Math.min(100, score)) / 100;
  const col = score >= 82 ? "#f0d98c" : score >= 68 ? "#5fb98a" : score >= 52 ? "#c8ccd8" : score >= 38 ? "#e2a15c" : "#e2655c";
  return `<svg class="gauge" viewBox="0 0 130 130">
    <circle cx="65" cy="65" r="${R}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="11"/>
    <circle cx="65" cy="65" r="${R}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round"
      stroke-dasharray="${(C * pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 65 65)"/>
    <text x="65" y="62" text-anchor="middle" font-size="30" font-weight="900" fill="${col}" font-family="Noto Serif KR">${score}</text>
    <text x="65" y="86" text-anchor="middle" font-size="11" fill="#9aa0b0">${esc(label || "")}</text></svg>`;
}

// 피크·합궁 배지 HTML
function peakBadge(isPeak, herStrong, westHap, danger) { // 오늘·일별·궁합 분석 공용
  return (danger ? `<span class="badge b-danger">⚡ 최고 위험</span>` : "") + (isPeak ? `<span class="badge b-love">⭐ 피크</span>` : "") + (herStrong ? `<span class="badge b-charge">✿ 합궁</span>` : "") + (westHap ? `<span class="badge b-west">✿ 서양합궁</span>` : "");
}
const lottoName = p => p === ST.p1 ? "🍀 남자로또" : "🍀 여자로또"; // 설정의 '남자'·'여자' 칸 기준 — 누가 입력·조회해도 같은 뜻
const lottoBadge = (l1, l2) => (l1 && l1.ok ? `<span class="badge b-lotto">${lottoName(ST.p1)}</span>` : "") + (l2 && l2.ok ? `<span class="badge b-lotto">${lottoName(ST.p2)}</span>` : "");
const westOf = date => window.Astronomy ? dailyWestSync(ST.p1, ST.p2, date) : null; // 서양합궁 판정용 (astronomy.js 없으면 null)
// ---------- 프로필(생년월일) ----------
function loadProfiles() {
  try { const j = localStorage.getItem(LS_PROFILES); return j ? JSON.parse(j) : null; } catch { return null; }
}
function saveProfiles(p) { localStorage.setItem(LS_PROFILES, JSON.stringify(p)); }

// 다중 프로필 — 여러 커플의 생년월일 쌍을 저장해 전환한다 (오리진 공유 규칙상 hanyeon_ 접두사 키만 사용)
const LS_SAVED = "hanyeon_saved";
function loadSavedList() { try { const o = JSON.parse(localStorage.getItem(LS_SAVED) || "null"); return o && Array.isArray(o.list) ? o.list : []; } catch { return []; } }
function saveSavedList(list) { try { localStorage.setItem(LS_SAVED, JSON.stringify({ list: list.slice(0, 8) })); } catch { alert("이 브라우저에 저장할 수 없습니다(비공개 모드이거나 저장 공간 부족)."); } }
function saveCurrentProfile() {
  if (!ST.profiles) return;
  const list = loadSavedList(), label = (ST.p1.name || "남자") + "·" + (ST.p2.name || "여자");
  const i = list.findIndex(x => x.label === label);
  const item = { id: i >= 0 ? list[i].id : "p" + Date.now().toString(36), label, prof1: ST.profiles[0], prof2: ST.profiles[1] };
  if (i < 0 && list.length >= 8) { alert("커플은 8쌍까지 저장됩니다. 목록에서 하나를 지운 뒤 다시 저장하세요.\n지금 커플은 화면에는 그대로 보입니다."); return; } // 가장 오래된 커플이 말없이 사라지지 않게
  if (i >= 0) list[i] = item; else list.unshift(item);
  saveSavedList(list); renderSavedChips();
}
function loadSavedProfile(id) {
  const item = loadSavedList().find(x => x.id === id); if (!item) return;
  let a, b; // 계산이 되는 것을 확인한 뒤에만 바꾼다
  try { a = calcPerson(item.prof1); b = calcPerson(item.prof2); }
  catch (e) { $("setMsg").textContent = "프로필 계산 실패: " + (e && e.message); return; }
  ST.profiles = [item.prof1, item.prof2]; ST.p1 = a; ST.p2 = b;
  try { saveProfiles(ST.profiles); } catch { alert("이 브라우저에 저장할 수 없어, 다음에 열면 이전 커플이 보일 수 있습니다."); }
  resetReadings(); $("modalSettings").hidden = true; renderAll();
}
function delSavedProfile(id) { if (!confirm("저장된 이 커플을 목록에서 지울까요?")) return; saveSavedList(loadSavedList().filter(x => x.id !== id)); renderSavedChips(); }
function renderSavedChips() {
  const el = $("savedList"); if (!el) return;
  const list = loadSavedList();
  const add = ST.profiles ? `<button onclick="saveCurrentProfile()" style="font-size:12px;padding:3px 8px">➕ 지금 커플 저장</button>` : "";
  el.innerHTML = add + (list.length ? list.map(x => `<span style="display:inline-flex;gap:2px;align-items:center"><button onclick="loadSavedProfile('${x.id}')" title="불러오기" style="font-size:12px;padding:3px 8px">📂 ${esc(x.label)}</button><button onclick="delSavedProfile('${x.id}')" title="삭제" style="font-size:12px;padding:3px 6px">✕</button></span>`).join("") : '<span style="color:var(--sub);font-size:12.5px">저장된 프로필 없음 — 저장하면 여러 커플을 전환해 볼 수 있습니다</span>');
}

// 커플이 바뀌면 이전 커플의 이별 날짜·뽑은 패가 새 이름으로 보이지 않게 비운다
function resetReadings() { ST.breakup = ST.sj = ST.tarot = null; ST.tarotSaved = false; if (ST.consult) ST.consult.tarot = null; }
function buildProfile(f) { // 폼 → profile 객체
  const nohour = f.nohour.checked;
  const h = nohour ? "" : f.h.value;
  const mi = nohour ? 0 : (+f.mi.value || 0);
  return {
    name: f.name.value.trim() || (f === form1 ? "남자" : "여자"),
    y: Math.trunc(+f.y.value), m: Math.trunc(+f.m.value), d: Math.trunc(+f.d.value),
    cal: f.cal.value, leap: f.leap.checked, h, mi
  };
}
function calcPersonSafe(p) { try { return calcPerson(p); } catch (e) { throw e; } }

function saveFromForms() {
  const msgs = [];
  let p1 = null, p2 = null;
  try {
    const pr1 = buildProfile(form1);
    if (!pr1.y || !pr1.m || !pr1.d) throw new Error("남자의 생년월일을 입력하세요.");
    p1 = calcPersonSafe(pr1);
  } catch (e) { msgs.push("남자: " + e.message); }
  try {
    const pr2 = buildProfile(form2);
    if (!pr2.y || !pr2.m || !pr2.d) throw new Error("여자의 생년월일을 입력하세요.");
    p2 = calcPersonSafe(pr2);
  } catch (e) { msgs.push("여자: " + e.message); }
  if (msgs.length) { $("setMsg").textContent = msgs.join(" / "); return; }
  ST.profiles = [buildProfile(form1), buildProfile(form2)];
  let stored = true;
  try { saveProfiles(ST.profiles); }
  catch { stored = false; const m = "브라우저 저장에 실패했습니다(비공개 모드·저장 공간 부족 추정). 오늘 화면은 동작하지만, 다음 접속 때 설정을 다시 입력해야 합니다."; $("setMsg").textContent = m; alert(m); }
  ST.p1 = p1; ST.p2 = p2; resetReadings();
  $("modalSettings").hidden = true;
  if (stored) saveCurrentProfile(); // 저장된 프로필 목록에 자동 등록 (전환·공유용)
  renderAll();
}

function fillForms() {
  const fill = (f, p) => {
    if (!p) return;
    f.name.value = p.name || "";
    f.y.value = p.y; f.m.value = p.m; f.d.value = p.d;
    f.cal.value = p.cal || "solar"; f.leap.checked = !!p.leap;
    f.nohour.checked = p.h === "";
    f.h.value = p.h === "" ? "" : p.h; f.mi.value = p.mi || 0;
    f.h.disabled = f.mi.disabled = p.h === "";
  };
  if (ST.profiles) { fill(form1, ST.profiles[0]); fill(form2, ST.profiles[1]); }
  else { ["form1", "form2"].forEach(id => { const f = $(id); f.nohour.checked = false; }); }
}

// ---------- 공유 링크 ----------
async function copyText(url, msg) {
  try { await navigator.clipboard.writeText(url); alert(msg); }
  catch { prompt("아래 링크를 복사해 보내세요:", url); }
}
// 기본 주소만 — 받은 사람에게는 빈 설정 창이 보인다
async function shareSite() {
  $("modalShare").hidden = true;
  await copyText(location.origin + location.pathname, "사이트 주소만 복사했습니다.\n두 사람의 이름과 생년월일은 들어 있지 않습니다.");
}
async function shareLink() {
  $("modalShare").hidden = true;
  if (!ST.profiles) { alert("먼저 설정에서 두 사람의 생년월일을 저장하세요."); return; }
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(ST.profiles)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const url = location.origin + location.pathname + "#d=" + b64;
  await copyText(url, "두 사람의 정보가 든 링크를 복사했습니다.\n이 링크를 받은 사람은 누구나 이름과 생년월일을 볼 수 있으니 상대에게만 보내세요.");
}
function loadFromHash() {
  const m = location.hash.match(/#d=([A-Za-z0-9\-_]+)/);
  if (!m) return false;
  try {
    const json = decodeURIComponent(escape(atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))));
    const arr = JSON.parse(json);
    if (Array.isArray(arr) && arr.length === 2) {
      const next = arr.map(cleanProfile), old = loadProfiles(); // 깨진 링크면 여기서 멈춘다 — 내 자료를 덮어쓰지 않게
      const list = mergeData({ app: "hanyeon", list: [...(old ? [{ prof1: old[0], prof2: old[1] }] : []), { prof1: next[0], prof2: next[1] }], log: [] }, loadSavedList(), []).list;
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), kept = !old || same(old, next) || list.some(x => same([x.prof1, x.prof2], old));
      history.replaceState(null, "", location.pathname + location.search); // 생년월일이 주소창·방문 기록에 남지 않게 지움
      if (!kept && !confirm("공유받은 커플을 열면 지금 보던 커플의 생년월일이 사라집니다(저장 목록에 없음). 계속할까요?")) return false;
      saveSavedList(list); saveProfiles(next);
      return true;
    }
  } catch { alert("공유 링크를 열지 못했습니다. 링크가 깨졌거나 이 브라우저에 저장할 수 없는 상태입니다. 지금 저장된 내용은 그대로입니다."); history.replaceState(null, "", location.pathname + location.search); }
  return false;
}

// ---------- 새 버전 알림 ----------
// 켜 둔 앱은 새로고침 전까지 옛 버전이라, 다시 볼 때마다 새 버전을 확인하고 받아지면 알린다(쓰던 화면이 날아가지 않게 저절로 새로고침하지는 않음)
function watchUpdate(sw) {
  let had = !!sw.controller; // 첫 설치는 새 버전이 아니다
  sw.addEventListener("controllerchange", () => { if (had) $("newVer").hidden = false; had = true; });
  sw.register("sw.js").then(reg => {
    let last = Date.now();
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - last > 6e5) { last = Date.now(); reg.update().catch(() => {}); } }); // 10분에 한 번까지
  }).catch(() => {});
}

// ---------- 탭 ----------
function switchTab(name) {
  document.querySelectorAll(".tabbar button").forEach(b => { b.classList.toggle("on", b.dataset.tab === name); b.setAttribute("aria-current", b.dataset.tab === name ? "page" : "false"); });
  document.querySelectorAll("main .tab").forEach(t => t.hidden = t.id !== "tab-" + name);
  history.replaceState(history.state, "", "#" + name);
  ST.tab = name;
  renderAll(name);
  syncBack();
}

// ---------- 휴대폰 뒤로 가기 ----------
// 창이 열려 있으면 창만 닫고, 다른 탭이면 오늘 탭으로, 오늘 탭이면 앱에서 나간다.
// 방문 기록의 깊이(state.d)를 화면 깊이(다른 탭 +1, 창 +1)에 맞춰 둔다.
let backBusy = false; // 우리가 부른 history.go가 끝나기를 기다리는 중
const openModals = () => [...document.querySelectorAll(".modal:not([hidden])")];
const backDepth = () => (ST.tab === "home" ? 0 : 1) + (openModals().length ? 1 : 0);
function syncBack() {
  if (backBusy) return;
  const want = backDepth();
  let d = history.state?.d || 0;
  if (d > want) { backBusy = true; history.go(want - d); return; }
  while (d < want) history.pushState({ d: ++d }, "", "#" + ST.tab);
}
function onBack() {
  if (location.hash.startsWith("#d=")) return location.reload(); // 앱을 켜 둔 채 공유 링크를 붙여 넣은 때
  if (!backBusy) {
    const d = history.state?.d || 0;
    if (d < backDepth()) openModals().forEach(m => m.hidden = true);
    if (d < backDepth()) switchTab("home");
  }
  backBusy = false;
  history.replaceState(history.state, "", "#" + ST.tab);
  syncBack();
}

// ---------- 렌더링 ----------
function renderAll(only) {
  if (!ST.p1 || !ST.p2) { // 처음 온 사람이 설정 창을 닫아도 빈 화면만 남지 않게
    $("homeToday").innerHTML = `<div class="card gold"><b>두 사람의 생년월일을 넣으면 시작합니다</b><p class="modal-note">오늘의 궁합·운세 상담·타로·토정비결 등을 볼 수 있습니다. 태어난 시간을 몰라도 됩니다. 입력한 정보는 이 기기에만 저장되고 밖으로 보내지 않습니다.</p><button type="button" class="primary" onclick="openSettings()">생년월일 넣기</button></div>`;
    openSettings();
    if (ST.badProfile) $("setMsg").textContent = "저장된 생년월일을 계산하지 못했습니다. 다시 입력하거나 저장 목록에서 골라 주세요.";
    return;
  }
  const t = today();
  ST.calYear = ST.calYear || t.getFullYear(); ST.fYear = ST.fYear || t.getFullYear(); ST.calMonth = ST.calMonth || (t.getMonth() + 1);
  // 보이는 탭만 그린다 — 다른 탭은 switchTab에서 열 때 그린다(첫 화면·저장·필터 속도)
  const R = { home: renderHome, consult: renderConsult, myeongban: renderMyeongban, couple: renderCouple, daily: renderDaily, western: renderWestern, luck: renderLuck, tojeong: renderTojeong, tarot: renderTarot, shinjeom: renderShinjeom };
  const sec = document.getElementById("tab-" + (only || ST.tab));
  if (sec) sec.querySelectorAll(".render-err").forEach(x => x.remove()); // 성공 렌더마다 이전 오류 카드 정리
  try { R[only || ST.tab](); }
  catch (e) { // 화면이 통째로 비어 보이지 않게 눈에 보이는 오류 카드로 알림
    console.error(e);
    if (sec) {
      const d = document.createElement("div");
      d.className = "card render-err";
      d.style.borderColor = "rgba(226,101,92,.55)";
      d.innerHTML = `<b style="color:var(--bad)">⚠ 이 화면을 그리는 중 문제가 생겼습니다.</b><div class="rx" style="color:var(--sub);font-size:12.5px;margin-top:4px">${esc(e && e.message || e)} — 새로고침하거나 설정을 다시 저장해 보세요. 문제가 반복되면 알려주세요.</div>`;
      sec.prepend(d);
    }
  }
}

function openSettings() { fillForms(); renderSavedChips(); $("setMsg").textContent = ""; $("modalSettings").hidden = false; }

// ---------- 오늘(홈) 탭 ----------
function renderHome() {
  const t = new Date();
  const r = dailySync(ST.p1, ST.p2, t);
  const hasW = !!window.Astronomy, w = westOf(t);
  const top3 = r.reasons.slice(0, 3);
  // 오늘의 합방합궁 상태 — 오늘이 아니면 30일 안의 다음 합궁·서양합궁일 안내
  const sHap = !!r.flags.herStrong, wHap = !!(w && w.herStrong);
  let hapLine;
  if (sHap || wHap) hapLine = `<b style="color:var(--gold2)">✿ 오늘은 ${sHap && wHap ? "합궁·서양합궁 둘 다인 날" : sHap ? "합궁일" : "서양합궁일"}</b>`;
  else {
    let nx = null;
    for (let i = 1; i <= 30 && !nx; i++) { const dt = addDays(t, i), rs = dailySync(ST.p1, ST.p2, dt), ww = westOf(dt); if (rs.flags.herStrong || ww?.herStrong) nx = { i, rs, w: !!ww?.herStrong }; }
    hapLine = nx ? `<span class="rank-row" role="button" tabindex="0" onclick="openDayModal(${nx.rs.date})" style="display:inline-flex;border:0;padding:0">다음 합방합궁: <b style="margin:0 6px">${fmtYMD(nx.rs.date)}</b><span style="color:var(--sub);margin-right:6px">${nx.i}일 후</span>${peakBadge(false, nx.rs.flags.herStrong, nx.w)}</span>` : `<span style="color:var(--sub)">향후 30일 안에 합방합궁일이 없습니다.</span>`;
  }
  $("homeToday").innerHTML = `<div class="card gold">
    <div class="sec-t">오늘의 궁합 <span class="today-date">${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")} (${dowK[t.getDay()]})</span></div>
    <div class="gauge-wrap">
      ${gaugeSVG(r.score, r.grade.label)}
      <div class="gauge-label">
        <div class="today-ilju">오늘 일주: ${r.dayGZ.hanja} (${r.dayGZ.ilju}) · ${r.dayGZ.oh}</div>
        <div style="margin:8px 0 4px">${peakBadge(r.grade.k === "peak", sHap, wHap, r.flags.danger)}${lottoBadge(lottoOf(ST.p1, 1, t, w), lottoOf(ST.p2, 2, t, w))}</div>
        <div style="font-size:13.5px;margin-bottom:6px">${hapLine}</div>
        <div>${top3.map(x => `<div class="reason"><span class="rt">${esc(x.t)}</span><span class="rs" style="color:${x.s >= 0 ? "var(--good)" : "var(--bad)"}">${x.s > 0 ? "+" : ""}${x.s}</span><div class="rx">${esc(x.x)}</div></div>`).join("")}</div>
        <div><button id="btnTodayMore" onclick="openDayModal(${ymdOf(t)})">상세 보기 ▸</button></div>
      </div>
    </div></div>`;

  $("homeNewYear").innerHTML = newYearHTML(t);
  $("homeLucky").innerHTML = homeLuckyHTML(t);
  $("homeBest").innerHTML = homeBestHTML(t);
  $("homeDiary").innerHTML = homeDiaryHTML(t);

  // 다가올 특별한 날 (다음 60일)
  let d = addDays(t, 1), list = [];
  for (let i = 0; i < 60; i++) { list.push(dailySync(ST.p1, ST.p2, d)); d = addDays(d, 1); }
  const peaks = [...list].sort((a, b) => b.score - a.score).slice(0, 5);
  $("homePeak").innerHTML = `<div class="card"><div class="sec-t">다가올 특별한 날 TOP 5 <small>(향후 60일)</small></div>
    ${peaks.map((x, i) => `<div class="rank-row" role="button" tabindex="0" onclick="openDayModal(${x.date})"><span class="rk">${i + 1}</span><span class="today-ilju">${fmtYMD(x.date)}</span>
      <span class="today-date">${x.dayGZ.hanja}(${x.dayGZ.ilju})</span><span style="flex:1">${peakBadge(x.grade.k === "peak", x.flags.herStrong, westOf(new Date(Math.floor(x.date / 10000), Math.floor(x.date / 100) % 100 - 1, x.date % 100, 12))?.herStrong)}</span>
      <b style="font-family:var(--serif);font-size:16px">${x.score}</b></div>`).join("")}</div>`;

  // 합방합궁 — 향후 30일: 합궁(✿)·서양합궁(✿), 둘 다인 날 먼저
  const days = list.slice(0, 30).map(x => {
    const wx = hasW ? dailyWestSync(ST.p1, ST.p2, new Date(Math.floor(x.date / 10000), Math.floor(x.date / 100) % 100 - 1, x.date % 100, 12)) : null;
    return { x, saju: !!x.flags.herStrong, west: !!(wx && wx.herStrong) };
  });
  const both = days.filter(o => o.saju && o.west), any = days.filter(o => o.saju || o.west);
  const pick = [...both, ...any.filter(o => !(o.saju && o.west))].slice(0, 10).sort((a, b) => a.x.date - b.x.date);
  const tag = o => (o.saju ? `<span class="badge b-charge">✿ 합궁</span>` : "") + (o.west ? `<span class="badge b-west">✿ 서양합궁</span>` : "");
  $("homeFlow").innerHTML = `<div class="card"><div class="sec-t">합방합궁 — 향후 30일</div>
    <div style="font-size:13px;margin-bottom:6px"><b style="color:var(--good)">✿ 합궁</b> ${days.filter(o => o.saju).length}일${hasW ? ` · <b style="color:#f39c3c">✿ 서양합궁</b> ${days.filter(o => o.west).length}일 · <b style="color:var(--gold2)">둘 다</b> ${both.length}일` : ""}</div>
    ${pick.length ? pick.map(o => `<div class="rank-row" role="button" tabindex="0" onclick="openDayModal(${o.x.date})"><span class="today-ilju">${fmtYMD(o.x.date)}</span><span class="today-date">${o.x.dayGZ.hanja}</span><span style="flex:1">${tag(o)}</span><b style="font-family:var(--serif);font-size:16px">${o.x.score}</b></div>`).join("") : '<div class="flow-item"><span class="fx">향후 30일 안에 합궁일이 없습니다.</span></div>'}</div>`;
}

// ---------- 일별 상세 모달 ----------
function openDayModal(ymd) {
  const d = new Date(Math.floor(ymd / 10000), Math.floor(ymd / 100) % 100 - 1, ymd % 100, 12);
  const r = dailySync(ST.p1, ST.p2, d);
  const reasons = r.reasons.map(x => `<div class="reason"><span class="rt">${esc(x.t)}</span><span class="rs" style="color:${x.s >= 0 ? "var(--good)" : "var(--bad)"}">${x.s > 0 ? "+" : ""}${x.s}</span><div class="rx">${esc(x.x)}</div></div>`).join("");
  const ss1 = r.ss1, ss2 = r.ss2, w = westOf(d), L1 = lottoOf(ST.p1, 1, d, w), L2 = lottoOf(ST.p2, 2, d, w);
  const lPart = `<div class="sec-t">🍀 로또 운</div>` + [[ST.p1, L1], [ST.p2, L2]].map(([p, L]) =>
    `<div class="reason"><span class="rt">${esc(p.name)}${L.ok ? " — 🍀 로또 사기 좋은 날" : ""}</span><span class="rs" style="color:${L.ok ? "var(--good)" : "var(--sub)"}">${L.score}</span><div class="rx">사주 재물 ${L.saju.raw}${L.saju.tags.length ? ` (${esc(L.saju.tags.join(" · "))})` : ""} × 4 + 서양 재물 ${L.west}${w ? "" : " (천문 계산 불가 — 사주만)"}${w && !L.ok && L.score >= 20 ? ` — 점수는 넘었지만 ${L.saju.raw < 2 ? "사주 재물이 2보다 작아" : "서양 재물이 받쳐 주지 않아"} 로또일은 아닙니다` : ""}</div></div>`).join("") +
    `<div style="font-size:12px;color:var(--sub)">${w ? "합계가 20 이상이면서 사주 재물이 2 이상, 서양 재물이 0보다 크면 로또일입니다." : "사주 재물이 4 이상이면 로또일입니다."} 재미로 보는 운입니다. 로또는 무작위 추첨이라 당첨과는 무관해요.</div>`;
  const wPart = w ? `<div class="sec-t">서양 점성술 <small>(오늘의 행성 × 두 출생 차트)</small></div>
    <div class="reason"><span class="rt">서양 점수 ${w.score} · ☾ ${w.moon ? esc(w.moon.sign) : ""}</span><span class="rs">${peakBadge(false, false, w.herStrong)}</span></div>
    ${w.reasons.map(x => `<div class="reason"><span class="rt">${esc(x.t)}</span><span class="rs" style="color:${x.s >= 0 ? "var(--good)" : "var(--bad)"}">${x.s > 0 ? "+" : ""}${x.s}</span><div class="rx">${esc(x.x)}</div></div>`).join("")}` : "";
  $("dayDetail").innerHTML = `
    <div class="modal-hd"><b>${ymdStr(ymd)} (${dowK[d.getDay()]}) — ${r.dayGZ.hanja}일 (${r.dayGZ.ilju})</b><button class="modal-x" data-close aria-label="닫기">✕</button></div>
    <div class="day-nav"><button type="button" ${ymd <= 19000101 ? "disabled" : ""} onclick="moveDay(${ymd},-1)">◀ 전날</button><button type="button" ${ymd >= 21001231 ? "disabled" : ""} onclick="moveDay(${ymd},1)">다음 날 ▶</button></div>
    <div class="gauge-wrap" style="margin-bottom:12px">${gaugeSVG(r.score, r.grade.label)}<div class="gauge-label">${peakBadge(r.grade.k === "peak", r.flags.herStrong, w && w.herStrong, r.flags.danger)}${lottoBadge(L1, L2)}
      <table class="mini-tbl" style="margin-top:10px">
        <tr><td>남자에게 오는 기운</td><td>${esc(ss1.십신)} · ${esc(ss1.운성)}운</td></tr>
        <tr><td>여자에게 오는 기운</td><td>${esc(ss2.십신)} · ${esc(ss2.운성)}운</td></tr>
        ${r.ss.length ? `<tr><td>신살</td><td>${r.ss.map(x => esc(`${x.who}: ${x.name}`)).join(" · ")}</td></tr>` : ""}
      </table></div></div>
    <div class="sec-t">점수 근거</div>${reasons || '<div class="reason">특별한 작용 없는 고요한 날</div>'}
    ${wPart}
    ${lPart}
    <div class="sec-t">조언</div><div class="reason">${esc(dayAdvice(r))}</div>
    <div class="sec-t">이날의 운세 상담 <small>종합·재물·건강 등 자세히</small></div>
    <div class="day-nav">${[[ST.p1, "m"], [ST.p2, "f"]].map(([p, k]) => `<button type="button" onclick="$('modalDay').hidden=true;openConsultFrom('all','${k}',${ymd})">${esc(p.name)} ▸</button>`).join("")}</div>
    ${diaryRow(ymd, "이날 두 분은 실제로 어땠나요?")}`;
  $("modalDay").hidden = false;
  $("dayDetail").querySelectorAll("[data-close]").forEach(b => b.onclick = () => $("modalDay").hidden = true);
}

function moveDay(ymd, dir) {
  openDayModal(ymdOf(addDays(new Date(Math.floor(ymd / 10000), Math.floor(ymd / 100) % 100 - 1, ymd % 100, 12), dir)));
  $("modalDay").scrollTop = 0;
  const b = $("dayDetail").querySelectorAll(".day-nav button"); (b[dir < 0 ? 0 : 1].disabled ? b[dir < 0 ? 1 : 0] : b[dir < 0 ? 0 : 1]).focus({ preventScroll: true }); // 새로 그리면 초점이 사라져서 누르던 단추로 돌려준다
}

function dayAdvice(r) {
  if (r.grade.k === "peak") return "두 사람 모두에게 기운이 열리는 날입니다. 소개팅·데이트·대화·약속 모두 좋습니다. 하고 싶었던 말을 이 날 꺼내세요.";
  if (r.grade.k === "good") return "부드럽게 흐르는 날. 함께 있는 시간을 만들면 자연스럽게 좋아집니다.";
  if (r.grade.k === "normal") return "무난한 날. 특별한 기대 없이 평소처럼 존중하면 충분합니다.";
  if (r.grade.k === "care") return "조금 예민해질 수 있는 날. 중요한 대화나 결정은 하루 미루는 것이 유리합니다.";
  return "긴장이 쉽게 생기는 날입니다. 같은 공간에서의 큰 결정·비판·요구는 피하고, 가볍게 지나가세요.";
}

// ---------- 초기화 ----------
document.addEventListener("DOMContentLoaded", async () => {
  if (!window.Solar || !window.Lunar || typeof calcPerson !== "function") { // 계산 파일을 못 받았으면 여기서 멈춘다 — 저장된 자료는 건드리지 않음
    document.body.innerHTML = `<div style="padding:40px 20px;text-align:center"><p>인터넷이 불안정해 필요한 파일을 다 받지 못했습니다.<br>저장한 생년월일과 기록은 그대로 있습니다.</p><button type="button" class="primary" onclick="location.reload()">다시 열기</button></div>`; return;
  }
  // PWA 서비스 워커 — 배포된 https 사이트에서만 등록 (localhost·file://에서는 개발 방해되니 끔)
  if (location.protocol === "https:" && !/localhost|127\.0\.0\.1/.test(location.hostname) && navigator.serviceWorker) {
    watchUpdate(navigator.serviceWorker);
  }
  $("btnSettings").onclick = openSettings;
  $("btnShare").onclick = () => { $("modalShare").hidden = false; };
  $("btnSaveProfile").onclick = saveFromForms;
  document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => b.closest(".modal").hidden = true);
  // 모달 닫기 강화 — ESC 키·배경(어두운 오버레이) 클릭으로도 닫히게
  history.scrollRestoration = "manual"; // 창을 닫을 때 화면이 튀지 않게
  addEventListener("popstate", onBack);
  const mo = new MutationObserver(syncBack);
  document.querySelectorAll(".modal").forEach(m => mo.observe(m, { attributes: true, attributeFilter: ["hidden"] }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".modal:not([hidden])").forEach(m => m.hidden = true); });
  // 줄·칸으로 만든 단추도 키보드(엔터·스페이스)로 눌리게
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.getAttribute("role") === "button" && e.target.tagName !== "BUTTON") { e.preventDefault(); e.target.click(); } });
  // 창이 열리면 초점을 창 안으로, 닫히면 원래 자리로
  document.querySelectorAll(".modal").forEach(m => { let back = null; new MutationObserver(() => { if (!m.hidden) { back = document.activeElement; m.querySelector(".modal-x")?.focus(); } else if (back && back.isConnected) back.focus({ preventScroll: true }); }).observe(m, { attributes: true, attributeFilter: ["hidden"] }); });
  document.querySelectorAll(".modal").forEach(m => m.onclick = e => { if (e.target === m) m.hidden = true; });
  ["form1", "form2"].forEach(id => { const f = $(id); f.nohour.onchange = () => { f.h.disabled = f.mi.disabled = f.nohour.checked; if (f.nohour.checked) { f.h.value = ""; } }; });
  document.querySelectorAll(".tabbar button").forEach(b => b.onclick = () => switchTab(b.dataset.tab));
  // 달·연도 이동은 lunar.js·조견표 안전 범위(1900~2100) 안에서만 — 밖으로 나가면 이동 자체를 막음
  const moveMonth = dir => { let y = ST.calYear, m = ST.calMonth + dir; if (m > 12) { m = 1; y++; } if (m < 1) { m = 12; y--; } if (y < 1900 || y > 2100) return; ST.calYear = y; ST.calMonth = m; renderAll("daily"); };
  const moveYear = dir => { const y = ST.fYear + dir; if (y < 1901 || y > 2099) return; ST.fYear = y; renderAll(); };
  $("calPrev").onclick = () => moveMonth(-1);
  $("calNext").onclick = () => moveMonth(1);
  $("luckPrev").onclick = $("tjPrev").onclick = $("sjPrev").onclick = () => moveYear(-1);
  $("luckNext").onclick = $("tjNext").onclick = $("sjNext").onclick = () => moveYear(1);
  ["fPeak", "fHerStrong", "fWestHap", "fDanger", "fLotto1", "fLotto2"].forEach(id => { $(id).onchange = () => renderAll("daily"); });

  // 공유 링크(hash) → 저장소 순으로 프로필 복원 후 사주 계산
  loadFromHash();
  ST.profiles = loadProfiles();
  if (ST.profiles) {
    try { ST.p1 = calcPerson(ST.profiles[0]); ST.p2 = calcPerson(ST.profiles[1]); }
    catch (e) { console.warn("저장된 프로필 계산 실패 — 다시 설정 필요", e); ST.profiles = ST.p1 = ST.p2 = null; ST.badProfile = true; } // 저장된 값은 지우지 않는다
    navigator.storage?.persist?.().catch(() => {}); // 저장 공간이 모자랄 때 브라우저가 기록을 먼저 지우지 않게 부탁
  }
  const hashTab = location.hash.match(/^#(home|consult|myeongban|couple|daily|western|luck|tojeong|tarot|shinjeom)$/);
  if (hashTab) switchTab(hashTab[1]); else renderAll(); // 잠금 없이 바로 표시(프로필 없으면 설정 창이 열림)
  if (location.search.includes("selftest")) selfTest().catch(() => {}); // 자동 점검은 ?selftest 일 때만(평소엔 콘솔 await selfTest())

  // 날짜가 바뀌면(밤새 켜둔 PWA 탭 등) 현재 탭을 자동으로 다시 그린다 — 어제의 '오늘'이 남지 않게
  let lastDay = ymdOf(today());
  const checkDay = () => {
    const old = lastDay, now = ymdOf(today());
    if (!ST.p1 || !ST.p2 || document.visibilityState !== "visible" || now === old) return;
    lastDay = now;
    // '오늘'을 보고 있었으면 새 날짜로 따라간다 — 일부러 고른 다른 날짜·달·해는 그대로 둔다
    if (ST.consult && ST.consult.date === old) ST.consult.date = now;
    if (ST.calYear * 100 + ST.calMonth === Math.floor(old / 100)) { ST.calYear = Math.floor(now / 10000); ST.calMonth = Math.floor(now / 100) % 100; }
    if (ST.fYear === Math.floor(old / 10000)) ST.fYear = Math.floor(now / 10000);
    renderAll();
  };
  document.addEventListener("visibilitychange", checkDay);
  setInterval(checkDay, 60000);
});

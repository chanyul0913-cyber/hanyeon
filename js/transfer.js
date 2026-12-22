"use strict";
// 합연 — 자료 옮기기(저장한 커플·타로 기록을 파일로 내보내고 다른 기기에서 가져오기)와 좋은 날을 휴대폰 달력 파일(.ics)로 만들기.
// 서버 없이 파일만 주고받는다. 가져온 파일은 믿지 않는다 — 필요한 칸만 골라 형식을 다시 만들고 사주 계산이 되는 것만 받는다.
function saveFile(name, type, text) {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([text], { type }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// ---------- 자료 옮기기 ----------
function exportData() {
  const list = loadSavedList().map(x => ({ label: x.label, prof1: x.prof1, prof2: x.prof2 }));
  if (ST.profiles && !list.some(x => JSON.stringify([x.prof1, x.prof2]) === JSON.stringify(ST.profiles))) list.unshift({ label: `${ST.p1.name}·${ST.p2.name}`, prof1: ST.profiles[0], prof2: ST.profiles[1] });
  const log = loadTarotLog(), diary = loadDiary(), dn = Object.values(diary).reduce((s, x) => s + Object.keys(x || {}).length, 0);
  if (!list.length && !log.length) { alert("내보낼 자료가 없습니다. 먼저 생년월일을 저장하세요."); return; }
  if (!confirm(`커플 ${list.length}쌍과 타로 기록 ${log.length}개, 하루 기록 ${dn}일을 파일로 저장합니다.\n파일에 이름과 생년월일이 그대로 들어 있으니 본인만 보관하세요.`)) return;
  saveFile(`합연-자료-${ymdOf(today())}.json`, "application/json", JSON.stringify({ app: "hanyeon", v: 1, list, log, diary }));
}
function cleanProfile(p) {
  const h = p.h === "" || p.h == null ? "" : String(Math.trunc(+p.h)), mi = Math.trunc(+p.mi) || 0;
  if (h !== "" && !(+h >= 0 && +h <= 23) || mi < 0 || mi > 59) throw new Error("시간이 올바르지 않습니다.");
  const q = { name: String(p.name || "").slice(0, 20) || "이름 없음", y: Math.trunc(+p.y), m: Math.trunc(+p.m), d: Math.trunc(+p.d), cal: p.cal === "lunar" ? "lunar" : "solar", leap: p.leap === true, h, mi };
  calcPerson(q); // 없는 날짜면 여기서 걸린다
  return q;
}
// 지금 자료는 지우지 않고 합친다. 같은 커플(이름 같음)은 이 기기 것을 남긴다
function mergeData(o, saved, log) {
  if (!o || o.app !== "hanyeon" || !Array.isArray(o.list) || !Array.isArray(o.log)) throw new Error("합연에서 내보낸 파일이 아닙니다.");
  const list = [...saved], r = { added: 0, same: 0, bad: 0, full: 0, logs: 0 };
  for (const x of o.list.slice(0, 50)) {
    let a, b; try { a = cleanProfile(x.prof1); b = cleanProfile(x.prof2); } catch { r.bad++; continue; }
    const label = `${a.name}·${b.name}`;
    if (list.some(y => y.label === label)) { r.same++; continue; }
    if (list.length >= 8) { r.full++; continue; }
    list.push({ id: "p" + Date.now().toString(36) + list.length, label, prof1: a, prof2: b }); r.added++;
  }
  const have = new Set(log.map(x => x.t));
  const more = o.log.slice(0, 200).filter(x => x && Number.isFinite(x.t) && !have.has(x.t) && Array.isArray(x.c) && x.c.length && x.c.length <= 10 && x.c.every(okCard))
    .map(x => ({ t: x.t, k: Object.keys(TAROT_KIND).includes(x.k) ? x.k : "her", q: String(x.q || "").slice(0, 100), n: String(x.n || "").slice(0, 300), c: x.c.map(c => ({ i: c.i, rev: c.rev === true })) }));
  const merged = [...log, ...more].sort((p, q) => q.t - p.t).slice(0, 60);
  r.logs = merged.filter(x => !have.has(x.t)).length;
  return { list, log: merged, r };
}
// 하루 기록 합치기 — 같은 날이면 이 기기 것을 남긴다
function mergeDiary(o, mine) {
  const out = { ...mine }; let n = 0;
  for (const [k, days] of Object.entries(o && typeof o === "object" ? o : {}).slice(0, 50)) {
    if (!k.includes("·") || k.length > 45 || !days || typeof days !== "object") continue;
    const cur = { ...(out[k] || {}) };
    for (const [d, v] of Object.entries(days).slice(0, 5000)) if (/^(19|20)\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(d) && [1, 0, -1].includes(v) && !(d in cur)) { cur[d] = v; n++; }
    out[k] = cur;
  }
  return { diary: out, n };
}
async function importData(input) {
  const f = input.files[0]; input.value = ""; if (!f) return;
  try {
    if (f.size > 1e6) throw new Error("파일이 너무 큽니다.");
    let o; try { o = JSON.parse(await f.text()); } catch { throw new Error("합연에서 내보낸 파일이 아닙니다."); }
    const { list, log, r } = mergeData(o, loadSavedList(), loadTarotLog()), D = mergeDiary(o.diary, loadDiary());
    if (!lsWrite(LS_SAVED, { list }) || !lsWrite(LS_TAROT_LOG, log) || !lsWrite(LS_DIARY, D.diary)) throw new Error("이 브라우저에 저장할 수 없습니다.");
    renderSavedChips();
    alert(`가져왔습니다 — 새 커플 ${r.added}쌍, 타로 기록 ${r.logs}개, 하루 기록 ${D.n}일` + (r.same ? ` · 이미 있는 ${r.same}쌍은 그대로 둠` : "") + (r.full ? ` · 8쌍이 가득 차 ${r.full}쌍은 넣지 못함` : "") + (r.bad ? ` · 날짜가 잘못된 ${r.bad}쌍은 뺌` : "") + (r.added ? ". 설정 창 위쪽의 📂 버튼을 눌러 불러오세요." : ""));
    if (ST.p1 && ST.p2) renderAll();
  } catch (e) { alert("가져오기 실패: " + (e && e.message || e)); }
}

// ---------- 휴대폰 달력 ----------
// 하루 종일 일정 + 그날 아침 9시 알림. 이름·생년월일은 넣지 않는다. days: [{date: 20261225, title, desc}]
function icsText(days) {
  const E = s => String(s).replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const fold = s => { let out = "", n = 0; for (const ch of s) { const b = ch < "\x80" ? 1 : ch.length > 1 ? 4 : 3; if (n + b > 73) { out += "\r\n "; n = 1; } out += ch; n += b; } return out; }; // 한 줄 75바이트 제한
  const next = n => ymdOf(addDays(new Date(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100, 12), 1)), now = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//hanyeon//KO", ...days.flatMap(x => ["BEGIN:VEVENT", `UID:${x.date}-${x.key}@hanyeon`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${x.date}`, `DTEND;VALUE=DATE:${next(x.date)}`, "TRANSP:TRANSPARENT",
    `SUMMARY:${E(x.title)}`, `DESCRIPTION:${E(x.desc)}`, "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT9H", `DESCRIPTION:${E(x.title)}`, "END:VALARM", "END:VEVENT"]), "END:VCALENDAR", ""].map(fold).join("\r\n");
}
function saveIcs(days) {
  const L = days.filter(x => x.date >= ymdOf(today()));
  if (!L.length) { alert("오늘 이후로 넣을 날짜가 없습니다."); return; }
  saveFile(`합연-좋은날-${L[0].date}.ics`, "text/calendar;charset=utf-8", icsText(L));
}
const icsConsult = () => saveIcs(ST.monthTop || []);
const icsPick = () => saveIcs(ST.pickTop || []);
const icsMonth = () => saveIcs((ST.calData || []).filter(x => x.grade.k === "peak" || x.flags.danger).map(x => x.flags.danger
  ? { date: x.date, key: "danger", title: "합연 ⚡ 말조심하는 날", desc: "예민한 이야기는 미루고 말투를 부드럽게" }
  : { date: x.date, key: "peak", title: "합연 ⭐ 기운이 좋은 날", desc: `속궁합 ${x.score}점` }));

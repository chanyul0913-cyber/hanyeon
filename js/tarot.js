"use strict";
// 합연 — 타로 탭: 78장 덱(메이저 22 + 마이너 56) 중 3장(과거·현재·미래)을 뽑아 '나를 향한 상대의 마음'을 읽는다.
// 방향 선택: 여자의 마음(남자가 뽑기) / 남자의 마음(여자가 뽑기). 카드 뜻은 주어 없이 써서 양방향 공용.
// 카드 뜻은 일반적으로 알려진 메이저 아르카나 의미를 연애 질문에 맞게 이 사이트가 정리한 것. 사주 계산과 무관.
// [번호, 이름, 영문, 기호, 정방향 뜻, 역방향 뜻, 정방향 톤, 역방향 톤] — 톤: 1 긍정 · 0 복합 · -1 주의
const TAROT = [
  [0, "바보", "The Fool", "🌱", "가볍고 설레는 호기심. 부담 없이 다가오고 싶어 하며 함께 있으면 자유롭다고 느낍니다.", "관계에 대한 확신이 아직 없습니다. 진지해지는 것을 망설이거나 즉흥적으로 행동합니다.", 1, -1],
  [1, "마법사", "The Magician", "✨", "당신에게 매력을 느끼고 적극적으로 표현하고 싶어 합니다. 먼저 움직일 준비가 되어 있습니다.", "마음과 말이 다를 수 있습니다. 표현이 서툴거나 상황을 재고 있습니다.", 1, -1],
  [2, "여사제", "The High Priestess", "🌙", "속마음을 드러내지 않지만 깊이 생각하고 있습니다. 조용하고 진지한 호감입니다.", "감정을 숨기고 거리를 둡니다. 말하지 않은 서운함이나 비밀이 있을 수 있습니다.", 0, -1],
  [3, "여황제", "The Empress", "🌸", "따뜻하게 보살피고 싶은 마음. 당신 곁에서 안정감과 애정을 느낍니다.", "애정 표현이 줄었거나 지쳐 있습니다. 돌봄을 받고 싶은 쪽은 상대일 수 있습니다.", 1, -1],
  [4, "황제", "The Emperor", "🏛️", "당신을 믿음직하게 보고 관계를 책임감 있게 지키려 합니다.", "통제받는다고 느끼거나 서로의 고집에 답답해합니다.", 1, -1],
  [5, "교황", "The Hierophant", "📜", "진지하고 안정된 관계를 원합니다. 신뢰와 약속을 중요하게 생각합니다.", "틀에 박힌 관계에 지쳤거나 가치관 차이를 느낍니다.", 1, 0],
  [6, "연인", "The Lovers", "💞", "강한 끌림과 마음이 통한다는 느낌. 당신을 사랑하는 마음이 분명합니다.", "마음이 엇갈리거나 선택 앞에서 흔들립니다. 대화가 필요합니다.", 1, -1],
  [7, "전차", "The Chariot", "🏇", "관계를 앞으로 끌고 가려는 의지가 강합니다. 함께 목표를 향해 가고 싶어 합니다.", "감정을 다스리기 어렵거나 서로 다른 방향을 보고 있습니다.", 1, -1],
  [8, "힘", "Strength", "🦁", "부드러운 인내와 깊은 애정. 당신의 부족한 점도 너그럽게 감싸려 합니다.", "참다가 지쳐 있습니다. 서운함이 쌓여 터지기 직전일 수 있습니다.", 1, -1],
  [9, "은둔자", "The Hermit", "🏮", "혼자 생각할 시간이 필요합니다. 마음은 진심이지만 조용히 정리하는 중입니다.", "마음을 닫고 거리를 두고 있습니다. 외로움을 느끼지만 말하지 않습니다.", 0, -1],
  [10, "운명의 수레바퀴", "Wheel of Fortune", "🎡", "당신을 인연이라고 느낍니다. 관계가 좋은 쪽으로 바뀌는 전환점입니다.", "타이밍이 어긋나고 감정 기복이 있습니다. 시간이 필요합니다.", 1, -1],
  [11, "정의", "Justice", "⚖️", "관계를 공정하게 바라보고 솔직한 대화를 원합니다.", "불공평하다고 느끼고 서운함이 쌓여 있습니다.", 0, -1],
  [12, "매달린 사람", "The Hanged Man", "🙃", "기다리며 관계를 다른 시각으로 보고 있습니다. 당신을 위해 양보하고 있습니다.", "멈춰 버린 관계에 답답해합니다. 기다림이 지쳐 갑니다.", 0, -1],
  [13, "죽음", "Death", "🦋", "관계가 새 단계로 바뀌는 중입니다. 예전 방식을 끝내고 새로 시작하고 싶어 합니다.", "변화를 두려워하거나 끝내지 못한 감정에 머물러 있습니다.", 0, -1],
  [14, "절제", "Temperance", "🍶", "균형 잡힌 편안한 마음. 서로 맞춰 가는 조화로운 관계라고 느낍니다.", "균형이 깨졌습니다. 한쪽만 애쓴다고 느낄 수 있습니다.", 1, -1],
  [15, "악마", "The Devil", "🔥", "강한 끌림과 집착. 몸과 마음이 강하게 묶여 있지만 건강한지 살펴야 합니다.", "얽매임에서 벗어나고 싶어 합니다. 부담을 덜어 주면 마음이 풀립니다.", 0, 0],
  [16, "탑", "The Tower", "⚡", "갑작스러운 감정 변화나 충격이 있습니다. 쌓인 것이 한꺼번에 드러날 수 있습니다.", "큰 위기는 피하려 하지만 불안이 남아 있습니다.", -1, 0],
  [17, "별", "The Star", "⭐", "희망과 순수한 호감. 당신과의 관계에서 위로와 치유를 느낍니다.", "실망하거나 자신감을 잃었습니다. 다정한 확신이 필요합니다.", 1, -1],
  [18, "달", "The Moon", "🌘", "마음이 불안하고 헷갈립니다. 오해나 확인되지 않은 걱정이 있습니다.", "오해가 풀리고 진심이 드러나기 시작합니다.", -1, 1],
  [19, "태양", "The Sun", "☀️", "밝고 행복한 감정. 당신과 함께 있으면 즐겁고 편안합니다.", "즐거움이 잠시 흐려졌지만 마음은 그대로입니다. 일시적인 서운함입니다.", 1, 0],
  [20, "심판", "Judgement", "📯", "관계를 다시 돌아보고 새롭게 시작하려 합니다. 다시 기회를 주고 싶어 합니다.", "지난 일에 머물러 결정을 내리지 못합니다.", 1, -1],
  [21, "세계", "The World", "🌍", "만족스럽고 완성된 마음. 오래 함께하고 싶다고 느낍니다.", "조금 아쉬움이 남아 있습니다. 마무리하지 못한 이야기가 있습니다.", 1, 0]
];
// 마이너 아르카나 56장 — 전문 타로 사이트처럼 78장 덱으로 뽑는다. [슈트, 기호, 영문, 정방향 뜻, 역방향 뜻, 정 톤, 역 톤] (2026-12-11 추가)
// 완드=열정·행동, 컵=감정·사랑, 소드=생각·갈등, 펜타클=현실·안정. 이름은 숫자가 아니라 문자열이라 표시는 tarotName()으로.
const TAROT_RANK = ["에이스", "2", "3", "4", "5", "6", "7", "8", "9", "10", "시종", "기사", "여왕", "왕"];
const TAROT_RANK_EN = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];
const TAROT_SUITS = [
  ["완드", "🌿", "Wands", [
    ["새 설렘과 적극적인 끌림이 시작됩니다.", "설렘이 식었거나 시작이 자꾸 미뤄집니다.", 1, -1],
    ["관계의 다음 단계를 계획하며 앞날을 그려 봅니다.", "망설이며 결정을 미루고 있습니다.", 1, -1],
    ["관계가 넓어지고 기다리던 소식이 다가옵니다.", "기대만큼 진전이 없어 답답합니다.", 1, -1],
    ["함께 있으면 편안하고 축하할 일이 생깁니다.", "겉으론 평온하지만 마음이 들뜨지 않습니다.", 1, 0],
    ["사소한 경쟁이나 말다툼이 오갑니다.", "다툼을 피하려 속으로 참고 있습니다.", -1, 0],
    ["당신을 자랑스러워하고 드러내고 싶어 합니다.", "인정받지 못했다는 서운함이 있습니다.", 1, -1],
    ["관계를 지키려고 버티고 있습니다.", "지쳐서 물러서고 싶어 합니다.", 0, -1],
    ["연락과 진전이 빠르게 이어집니다.", "연락이 엇갈리고 속도가 맞지 않습니다.", 1, -1],
    ["상처받을까 조심하며 경계하고 있습니다.", "경계를 풀지 못해 지쳐 갑니다.", 0, -1],
    ["관계에 부담과 책임을 크게 느낍니다.", "짐을 내려놓고 싶어 합니다.", -1, 0],
    ["호기심 어린 호감, 가벼운 연락이 옵니다.", "마음이 들떴다 식었다 합니다.", 1, -1],
    ["열정적으로 다가오지만 성급할 수 있습니다.", "충동적이거나 금방 식을 수 있습니다.", 1, -1],
    ["자신감 있고 따뜻한 매력으로 끌어당깁니다.", "질투나 자존심이 앞섭니다.", 1, -1],
    ["관계를 이끌고 책임지려는 든든한 마음입니다.", "고집과 성급함이 부딪힙니다.", 1, -1]]],
  ["컵", "🍷", "Cups", [
    ["새로운 사랑의 감정이 넘쳐흐릅니다.", "감정을 억누르거나 마음이 메말라 있습니다.", 1, -1],
    ["서로 마음이 통하는 깊은 교감입니다.", "마음이 엇갈리고 오해가 생겼습니다.", 1, -1],
    ["함께 즐겁고 축하할 일이 있습니다.", "주변 사람이나 제삼자 때문에 흔들립니다.", 1, -1],
    ["무덤덤하고 권태를 느낍니다.", "다시 관심을 가지기 시작합니다.", -1, 1],
    ["상실감과 후회가 남아 있습니다.", "아픔을 털고 남은 것을 보기 시작합니다.", -1, 1],
    ["옛 추억과 순수한 정이 떠오릅니다.", "과거에 머물러 앞으로 가지 못합니다.", 1, -1],
    ["상상만 많고 마음이 헷갈립니다.", "환상이 걷히고 현실을 보게 됩니다.", -1, 0],
    ["아쉬워도 떠나 더 나은 것을 찾으려 합니다.", "떠날지 머물지 망설입니다.", -1, 0],
    ["바라던 것이 이루어져 만족스럽습니다.", "만족한 척하지만 허전합니다.", 1, -1],
    ["함께 가정을 그리는 행복한 마음입니다.", "바라는 미래의 모습이 서로 다릅니다.", 1, -1],
    ["수줍은 고백이나 다정한 메시지가 옵니다.", "감정 기복이 크고 표현이 서툽니다.", 1, -1],
    ["로맨틱하게 다가오는 제안이 있습니다.", "말은 달콤하지만 진심인지 살펴야 합니다.", 1, -1],
    ["깊이 공감하고 보살피는 마음입니다.", "감정에 휩쓸려 예민합니다.", 1, -1],
    ["감정을 성숙하게 다스리는 너그러운 마음입니다.", "속마음을 숨기거나 감정 조절이 어렵습니다.", 1, -1]]],
  ["소드", "🗡️", "Swords", [
    ["마음을 분명히 정리하고 솔직하게 말하려 합니다.", "말이 날카로워 상처를 줄 수 있습니다.", 0, -1],
    ["마음을 닫고 결정을 피하고 있습니다.", "피하던 결정을 내리려 합니다.", -1, 0],
    ["마음의 상처와 아픔이 있습니다.", "상처가 조금씩 아물어 갑니다.", -1, 0],
    ["혼자 쉬며 마음을 추스르는 중입니다.", "다시 움직일 힘을 되찾습니다.", 0, 1],
    ["이기려는 다툼으로 서로 상처를 줍니다.", "다툼 뒤 화해의 여지를 찾습니다.", -1, 0],
    ["힘든 시기를 지나 차분한 곳으로 옮겨 갑니다.", "떠나지 못하고 문제에 머뭅니다.", 0, -1],
    ["숨기는 것이 있거나 속내를 다 말하지 않습니다.", "숨긴 것이 드러나거나 털어놓으려 합니다.", -1, 0],
    ["스스로 만든 걱정에 묶여 움직이지 못합니다.", "걱정에서 벗어나 자유로워집니다.", -1, 1],
    ["불안과 걱정으로 잠 못 이룹니다.", "걱정이 줄고 마음이 가벼워집니다.", -1, 0],
    ["바닥을 찍은 끝, 이제 다시 일어설 차례입니다.", "최악은 지나고 회복이 시작됩니다.", -1, 0],
    ["상대를 살피며 신중하게 탐색합니다.", "말을 옮기거나 의심이 앞섭니다.", 0, -1],
    ["생각을 바로 행동으로 옮기려 서두릅니다.", "성급한 말로 일을 그르칠 수 있습니다.", 0, -1],
    ["냉정하지만 솔직하고 분명한 태도입니다.", "차갑고 날카롭게 대합니다.", 0, -1],
    ["이성적으로 판단하고 공정하게 대하려 합니다.", "감정 없이 계산적으로 대합니다.", 0, -1]]],
  ["펜타클", "💰", "Pentacles", [
    ["현실적인 안정과 진지한 시작이 보입니다.", "현실 문제로 시작이 미뤄집니다.", 1, -1],
    ["바쁜 일상 속에서 관계를 맞춰 갑니다.", "일과 관계 사이에서 균형을 잃었습니다.", 0, -1],
    ["함께 노력해 관계를 쌓아 갑니다.", "손발이 맞지 않아 삐걱거립니다.", 1, -1],
    ["지키려는 마음이 강해 소유욕이 보입니다.", "붙잡던 것을 내려놓습니다.", 0, 0],
    ["외롭고 힘든 시기, 도움이 필요합니다.", "어려움이 지나고 손길이 닿습니다.", -1, 1],
    ["주고받음이 고르고 베풀려는 마음입니다.", "한쪽으로 기운 관계에 서운합니다.", 1, -1],
    ["결실을 기다리며 관계를 돌아봅니다.", "들인 노력에 비해 결과가 더딥니다.", 0, -1],
    ["성실하게 관계를 가꾸는 꾸준한 마음입니다.", "관계가 일처럼 느껴져 지칩니다.", 1, -1],
    ["혼자서도 당당하고 여유롭습니다.", "겉의 여유 뒤에 외로움이 있습니다.", 1, -1],
    ["가족과 미래까지 생각하는 안정된 마음입니다.", "집안이나 돈 문제로 갈등이 있습니다.", 1, -1],
    ["진지하게 알아 가려는 마음입니다.", "미적지근하고 진전이 느립니다.", 1, -1],
    ["느리지만 믿음직하게 다가옵니다.", "너무 신중해 답답합니다.", 1, -1],
    ["따뜻하게 챙기고 현실적으로 돌봅니다.", "현실 걱정에 마음의 여유가 없습니다.", 1, -1],
    ["든든하게 책임지려는 안정된 마음입니다.", "돈과 조건을 먼저 따집니다.", 1, -1]]]
];
for (const [suit, sym, en, rows] of TAROT_SUITS) rows.forEach((r, k) => TAROT.push([null, `${suit} ${TAROT_RANK[k]}`, `${TAROT_RANK_EN[k]} of ${en}`, sym, r[0], r[1], r[2], r[3]]));
// 카드 이름 표시 — 메이저는 "6. 연인", 마이너는 "컵 3"
function tarotName(t) { return t[0] === null ? t[1] : `${t[0]}. ${t[1]}`; }
const TAROT_POS = ["과거 — 그동안 나를 어떻게 느껴 왔나", "현재 — 지금 나를 향한 마음", "미래 — 앞으로 마음이 향하는 곳"];

// 78장에서 n장을 중복 없이 뽑는다(정·역방향 포함) — 타로 탭·운세 상담(타로운세·이별 5장) 공용. randN은 crypto 없는 환경 폴백 포함
function drawTarotCards(n) { const r = randN(n * 2), pool = TAROT.map((_, i) => i); return Array.from({ length: n }, (_, k) => ({ i: pool.splice(r[k] % pool.length, 1)[0], rev: r[n + k] % 2 === 1 })); }

function drawTarot() { ST.tarot = drawTarotCards(ST.tarotDir === "yn" ? 1 : TAROT_SPREADS[ST.tarotDir] ? TAROT_SPREADS[ST.tarotDir].pos.length : 3); ST.tarotSaved = false; renderTarot(); }

function setTarotDir(k) { ST.tarotDir = k; ST.tarot = null; ST.tarotSaved = false; renderTarot(); } // 질문이 바뀌면 새로 뽑기

function renderTarot() {
  const her = ST.tarotDir === "me" ? "남자" : "여자", me = ST.tarotDir === "me" ? "여자" : "남자"; // 마음의 주인·받는 사람 — 설정 칸(남자·여자) 기준
  const dirBtn = (k, label) => `<button onclick="setTarotDir('${k}')" style="${(ST.tarotDir || "her") === k ? "border-color:var(--gold);color:var(--gold2);font-weight:700" : ""}">${label}</button>`;
  const head = `<div class="chips" style="justify-content:center;margin-bottom:12px">${dirBtn("her", "여자의 마음 3장")}${dirBtn("me", "남자의 마음 3장")}${dirBtn("day", "☀️ 오늘의 카드")}${dirBtn("yn", "❓ 예/아니오")}${dirBtn("choice", "⚖️ 양자택일 5장")}${dirBtn("celtic", "✚ 켈틱 크로스 10장")}${dirBtn("log", "📓 기록")}</div>`;
  if (ST.tarotDir === "yn") return renderTarotYN(head);
  if (ST.tarotDir === "day") return renderTarotDay(head);
  if (ST.tarotDir === "log") return renderTarotLog(head);
  if (TAROT_SPREADS[ST.tarotDir]) return renderTarotSpread(head, TAROT_SPREADS[ST.tarotDir]);
  if (!ST.tarot) {
    $("tarotBody").innerHTML = head + `<div class="card gold" style="text-align:center"><div class="sec-t" style="justify-content:center">${her}의 마음 — 타로 3장</div>
      <div style="color:var(--sub);margin:6px 0 14px">마음속으로 ${her}를 떠올리고 카드를 뽑으세요. 과거 · 현재 · 미래 세 장으로 ${me}를 향한 마음을 읽습니다.</div>
      <button onclick="drawTarot()" style="font-size:16px;padding:10px 22px">🃏 카드 3장 뽑기</button></div>`;
    return;
  }
  const cards = ST.tarot.map((c, k) => { const t = TAROT[c.i]; return { k, t, rev: c.rev, tone: c.rev ? t[7] : t[6], text: c.rev ? t[5] : t[4] }; });
  const sum = cards.reduce((s, c) => s + c.tone, 0) + cards[1].tone; // 현재 카드는 한 번 더 반영
  const verdict = sum >= 3 ? `${her}의 마음은 지금 당신을 향해 따뜻하게 열려 있습니다. 표현을 아끼지 마세요.`
    : sum >= 1 ? `호감은 분명하지만 아직 조심스러운 부분이 있습니다. 서두르기보다 편안함을 쌓아 주세요.`
    : sum >= -1 ? `마음이 복잡하게 얽혀 있습니다. 한 번 진솔하게 이야기를 들어 주는 것이 좋겠습니다.`
    : `지금은 지치거나 서운한 마음이 큽니다. 요구보다 배려와 휴식을 먼저 건네 주세요.`;
  $("tarotBody").innerHTML = head + `<div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
    ${cards.map(c => `<div class="card ${c.tone > 0 ? "gold" : ""}" style="text-align:center">
      <div style="font-size:12px;color:var(--sub)">${TAROT_POS[c.k]}</div>
      <div style="font-size:46px;margin:8px 0;${c.rev ? "transform:rotate(180deg)" : ""}">${c.t[3]}</div>
      <b style="font-family:var(--serif);font-size:18px">${tarotName(c.t)}</b><div style="font-size:12px;color:var(--sub)">${c.t[2]} · ${c.rev ? "역방향" : "정방향"}</div>
      <div class="reason" style="text-align:left;margin-top:10px">${esc(c.text)}</div></div>`).join("")}
  </div>
  <div class="card"><div class="sec-t">종합 — ${me}를 향한 ${her}의 마음</div><div class="reason">${esc(verdict)}</div>${tarotInsight(ST.tarot)}
    <div class="chips" style="justify-content:center;margin-top:12px"><button onclick="drawTarot()">🔄 다시 뽑기</button>${tarotSaveBtn()}</div>
    <div style="font-size:12px;color:var(--sub);margin-top:8px">타로는 마음을 돌아보는 재미용 점입니다. 실제 마음은 대화로 확인하세요.</div></div>`;
}

// 예/아니오 한 장 — 전문 타로 사이트의 기본 메뉴. 질문 하나를 떠올리고 한 장으로 답한다(톤 1 예 · 0 조건부 · -1 아니오)
function renderTarotYN(head) {
  if (!ST.tarot || ST.tarot.length !== 1) {
    $("tarotBody").innerHTML = head + `<div class="card gold" style="text-align:center"><div class="sec-t" style="justify-content:center">예/아니오 — 타로 한 장</div>
      <div style="color:var(--sub);margin:6px 0 14px">"연락이 올까?", "이번 주에 만날까?"처럼 예·아니오로 답할 수 있는 질문 하나를 마음속으로 떠올리고 한 장을 뽑으세요. 78장 덱에서 뽑습니다.</div>
      <button onclick="drawTarot()" style="font-size:16px;padding:10px 22px">🃏 한 장 뽑기</button></div>`;
    return;
  }
  const c = ST.tarot[0], t = TAROT[c.i], tone = c.rev ? t[7] : t[6];
  const ans = tone > 0 ? ["예", "var(--good)", "흐름이 당신 편입니다. 망설이지 말고 움직여도 좋습니다."]
    : tone < 0 ? ["아니오", "var(--bad)", "지금은 기다리거나 방향을 바꾸는 편이 낫습니다. 때를 다시 보세요."]
    : ["조건부", "var(--sub)", "아직 정해지지 않았습니다. 당신이 어떻게 하느냐에 따라 답이 달라집니다."];
  $("tarotBody").innerHTML = head + `<div class="card gold" style="text-align:center">
    <div style="font-size:54px;margin:6px 0;${c.rev ? "transform:rotate(180deg)" : ""}">${t[3]}</div>
    <b style="font-family:var(--serif);font-size:18px">${tarotName(t)}</b><div style="font-size:12px;color:var(--sub)">${t[2]} · ${c.rev ? "역방향" : "정방향"}</div>
    <div style="font-size:30px;font-weight:800;margin:12px 0;color:${ans[1]}">${ans[0]}</div>
    <div class="reason" style="text-align:left">${esc(t[c.rev ? 5 : 4])}<div class="rx" style="margin-top:6px">${ans[2]}</div></div>
    <div class="chips" style="justify-content:center;margin-top:12px"><button onclick="drawTarot()">🔄 다른 질문으로 다시 뽑기</button>${tarotSaveBtn()}</div>
    <div style="font-size:12px;color:var(--sub);margin-top:8px">같은 질문을 여러 번 뽑으면 답이 흐려집니다. 질문 하나에 한 번만 뽑는 것이 타로의 원칙입니다.</div></div>`;
}

// ---------- 여러 장 배열 (전문 타로 앱의 대표 배열) ----------
// w: 종합 점수 가중치 — 결과·현재 자리를 무겁게 본다
const TAROT_SPREADS = {
  celtic: { name: "켈틱 크로스", intro: "한 가지 고민을 깊게 볼 때 쓰는 가장 유명한 배열입니다. 상황, 걸림돌, 속마음, 주변, 결과를 열 장으로 읽습니다.",
    pos: ["1. 지금의 상황", "2. 가로막는 것", "3. 바라는 목표", "4. 깊은 속마음", "5. 지나간 일", "6. 곧 다가올 일", "7. 나의 태도", "8. 상대와 주변", "9. 기대와 두려움", "10. 최종 결과"], w: [2, 1, 1, 1, 0, 2, 1, 1, 0, 3] },
  choice: { name: "양자택일", intro: "두 가지 길 사이에서 망설일 때 씁니다. 마음속으로 A와 B를 정한 뒤 뽑으세요.",
    pos: ["지금의 나", "A를 고르면", "A의 결과", "B를 고르면", "B의 결과"], w: [0, 1, 2, 1, 2] }
};
const tarotTone = c => TAROT[c.i][c.rev ? 7 : 6];
const tarotSuit = i => i < 22 ? "메이저" : TAROT_SUITS[Math.floor((i - 22) / 14)][0];
const TAROT_SUIT_TIP = { 메이저: "큰 흐름과 전환점의 카드가 많습니다. 가볍게 지나갈 일이 아닙니다.", 완드: "완드가 많습니다. 열정과 행동이 핵심입니다.", 컵: "컵이 많습니다. 감정과 사랑이 핵심입니다.", 소드: "소드가 많습니다. 생각과 갈등, 말이 핵심입니다.", 펜타클: "펜타클이 많습니다. 돈과 생활, 안정이 핵심입니다." };
// 카드 조합 해석 — 한 장씩이 아니라 전체에서 무엇이 많은지 본다. 메이저는 덱의 28%라 절반 이상일 때만
function tarotInsight(cards) {
  const n = cards.length, cnt = {}, out = []; cards.forEach(c => { const k = tarotSuit(c.i); cnt[k] = (cnt[k] || 0) + 1; });
  Object.entries(cnt).forEach(([k, v]) => { if (v >= 2 && v / n >= (k === "메이저" ? 0.5 : 0.4)) out.push(`${TAROT_SUIT_TIP[k]} (${v}장)`); });
  const rev = cards.filter(c => c.rev).length;
  if (rev / n >= 0.7) out.push(`역방향이 ${rev}장입니다. 기운이 안으로 막혀 있으니 서두르지 마세요.`); else if (rev === 0) out.push("모두 정방향입니다. 기운이 막힘없이 드러납니다.");
  return out.length ? `<div class="reason"><b>카드 조합</b><div class="rx">${out.join("<br>")}</div></div>` : "";
}
function renderTarotSpread(head, S) {
  if (!ST.tarot || ST.tarot.length !== S.pos.length) {
    $("tarotBody").innerHTML = head + `<div class="card gold" style="text-align:center"><div class="sec-t" style="justify-content:center">${S.name} — 타로 ${S.pos.length}장</div>
      <div style="color:var(--sub);margin:6px 0 14px">${S.intro}</div><button onclick="drawTarot()" style="font-size:16px;padding:10px 22px">🃏 카드 ${S.pos.length}장 뽑기</button></div>`;
    return;
  }
  const T = ST.tarot.map(tarotTone), sum = T.reduce((a, x, k) => a + x * S.w[k], 0);
  let verdict;
  if (S.pos.length === 5) { const a = T[1] + T[2] * 2, b = T[3] + T[4] * 2; verdict = a === b ? "두 길의 기운이 비슷합니다. 카드보다 내 마음이 더 끌리는 쪽을 고르세요." : `${a > b ? "A" : "B"} 쪽의 흐름이 더 좋습니다. ${Math.abs(a - b) >= 4 ? "차이가 뚜렷합니다." : "차이가 크지는 않으니 현실 조건도 함께 보세요."}`; }
  else verdict = sum >= 5 ? "전체 흐름이 밝습니다. 바라는 쪽으로 움직여도 좋습니다." : sum >= 1 ? "좋은 쪽으로 기울어 있습니다. 2번 '가로막는 것'만 풀면 한결 쉬워집니다." : sum >= -4 ? "좋고 나쁨이 섞여 있습니다. 7번 '나의 태도'가 결과를 바꿀 열쇠입니다." : "지금은 힘을 아낄 때입니다. 결론을 내리지 말고 4번 '깊은 속마음'부터 돌아보세요.";
  $("tarotBody").innerHTML = head + `<div class="card gold"><div class="sec-t">${S.name}</div>
    <div class="tspread">${ST.tarot.map((c, k) => { const t = TAROT[c.i], tone = T[k]; return `<div class="tcell" style="animation-delay:${k * 70}ms"><small>${S.pos[k]}</small><div class="tsym" style="${c.rev ? "transform:rotate(180deg)" : ""}">${t[3]}</div>
      <div class="tx"><b>${tarotName(t)}</b> <small style="color:${tone > 0 ? "var(--good)" : tone < 0 ? "var(--bad)" : "var(--sub)"}">${c.rev ? "역방향" : "정방향"} · ${tone > 0 ? "긍정" : tone < 0 ? "주의" : "복합"}</small><div>${esc(t[c.rev ? 5 : 4])}</div></div></div>`; }).join("")}</div>
    <div class="reason" style="border-left-color:var(--gold)"><b>종합</b> — ${verdict}</div>${tarotInsight(ST.tarot)}
    <div class="chips" style="justify-content:center;margin-top:12px"><button onclick="drawTarot()">🔄 새 질문으로 다시 뽑기</button>${tarotSaveBtn()}</div></div>`;
}

// ---------- 오늘의 카드 — 하루에 한 장, 자정까지 같은 카드 ----------
const LS_TAROT_DAY = "hanyeon_tarot_day", LS_TAROT_LOG = "hanyeon_tarot_log";
const lsRead = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const lsWrite = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const okCard = c => c && Number.isInteger(c.i) && !!TAROT[c.i];
function drawTarotDay() { const [c] = drawTarotCards(1); ST.tarotDay = { d: ymdOf(today()), i: c.i, rev: c.rev }; lsWrite(LS_TAROT_DAY, ST.tarotDay); ST.tarotSaved = false; renderTarot(); }
function renderTarotDay(head) {
  const c = ST.tarotDay || lsRead(LS_TAROT_DAY, null);
  if (!okCard(c) || c.d !== ymdOf(today())) {
    ST.tarot = null;
    $("tarotBody").innerHTML = head + `<div class="card gold" style="text-align:center"><div class="sec-t" style="justify-content:center">오늘의 카드</div>
      <div style="color:var(--sub);margin:6px 0 14px">하루에 한 장만 뽑습니다. 뽑은 카드는 자정까지 바뀌지 않습니다.</div><button onclick="drawTarotDay()" style="font-size:16px;padding:10px 22px">☀️ 오늘의 카드 뽑기</button></div>`;
    return;
  }
  ST.tarot = [{ i: c.i, rev: !!c.rev }];
  const t = TAROT[c.i], tone = tarotTone(c);
  $("tarotBody").innerHTML = head + `<div class="card gold" style="text-align:center"><div style="font-size:12px;color:var(--sub)">${fmtYMD(c.d)} 오늘의 카드</div>
    <div style="font-size:60px;margin:8px 0;${c.rev ? "transform:rotate(180deg)" : ""}">${t[3]}</div><b style="font-family:var(--serif);font-size:20px">${tarotName(t)}</b>
    <div style="font-size:12px;color:var(--sub)">${t[2]} · ${c.rev ? "역방향" : "정방향"} · ${tarotSuit(c.i)}</div>
    <div class="reason" style="text-align:left;margin-top:10px">${esc(t[c.rev ? 5 : 4])}<div class="rx" style="margin-top:4px">${tone > 0 ? "오늘은 마음을 표현하고 먼저 움직여도 좋습니다." : tone < 0 ? "오늘은 한 박자 쉬고, 중요한 말은 내일로 미루세요." : "오늘은 살피는 날입니다. 상대의 이야기를 먼저 들어 보세요."}</div></div>
    <div class="chips" style="justify-content:center">${tarotSaveBtn()}</div></div>`;
}

// ---------- 타로 기록 — 이 브라우저에만 저장, 최근 60개 ----------
const TAROT_KIND = { her: "여자의 마음", me: "남자의 마음", day: "오늘의 카드", yn: "예/아니오", choice: "양자택일", celtic: "켈틱 크로스" };
const loadTarotLog = () => { const a = lsRead(LS_TAROT_LOG, []); return Array.isArray(a) ? a.filter(x => x && Array.isArray(x.c) && x.c.length && x.c.every(okCard)) : []; };
const tarotSaveBtn = () => ST.tarotSaved ? `<button disabled>✓ 저장됨</button>` : `<button onclick="saveTarotLog()">📓 기록에 저장</button>`;
function saveTarotLog() {
  if (!ST.tarot) return;
  const q = prompt("무엇을 물었나요? (비워 두어도 됩니다)", ""); if (q === null) return;
  const ok = lsWrite(LS_TAROT_LOG, [{ t: Date.now(), k: ST.tarotDir || "her", q: q.trim().slice(0, 100), n: "", c: ST.tarot.map(c => ({ i: c.i, rev: c.rev })) }, ...loadTarotLog()].slice(0, 60));
  if (!ok) { alert("이 브라우저에 저장할 수 없습니다."); return; }
  ST.tarotSaved = true; renderTarot();
}
function noteTarotLog(t, v) { lsWrite(LS_TAROT_LOG, loadTarotLog().map(x => x.t === t ? { ...x, n: v.trim().slice(0, 300) } : x)); }
function delTarotLog(t) { if (!confirm("이 기록을 지울까요?")) return; lsWrite(LS_TAROT_LOG, loadTarotLog().filter(x => x.t !== t)); renderTarot(); }
function renderTarotLog(head) {
  const log = loadTarotLog(), all = log.flatMap(x => x.c), cnt = {}, suit = {};
  all.forEach(c => { cnt[c.i] = (cnt[c.i] || 0) + 1; const k = tarotSuit(c.i); suit[k] = (suit[k] || 0) + 1; });
  const often = Object.entries(cnt).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).slice(0, 3), pct = n => Math.round(n / all.length * 100);
  $("tarotBody").innerHTML = head + (log.length ? `<div class="card gold"><div class="sec-t">나의 타로 통계 <small>기록 ${log.length}개 · 카드 ${all.length}장</small></div>
    <div class="reason"><b>자주 나온 카드</b> — ${often.map(([i, v]) => `${TAROT[i][3]} ${tarotName(TAROT[i])} ${v}번`).join(" · ") || "아직 두 번 이상 나온 카드가 없습니다"}</div>
    <div class="reason"><b>무늬 비율</b> — ${["메이저", "완드", "컵", "소드", "펜타클"].filter(k => suit[k]).map(k => `${k} ${pct(suit[k])}%`).join(" · ")}<div class="rx">정방향 ${pct(all.filter(c => !c.rev).length)}% · 긍정 카드 ${pct(all.filter(c => tarotTone(c) > 0).length)}%</div></div></div>
    ${log.map(x => { const d = new Date(x.t); return `<div class="card"><div class="sec-t">${TAROT_KIND[x.k] || "타로"} <small>${fmtYMD(d)} ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}</small><span style="flex:1"></span><button onclick="delTarotLog(${Number(x.t)})" style="font-size:12px;padding:4px 10px">지우기</button></div>
      ${x.q ? `<div style="margin-bottom:6px"><b>${esc(x.q)}</b></div>` : ""}<div style="font-size:13px;color:var(--sub)">${x.c.map(c => `${TAROT[c.i][3]} ${tarotName(TAROT[c.i])}${c.rev ? "(역)" : ""}`).join(" · ")}</div>
      <input placeholder="실제로 어떻게 됐는지 적어 두세요" value="${esc(x.n || "")}" maxlength="300" onchange="noteTarotLog(${Number(x.t)}, this.value)" style="width:100%;margin-top:10px"></div>`; }).join("")}
    <div class="note">기록은 이 브라우저에만 저장되고 최근 60개까지 남습니다.</div>`
    : `<div class="card gold" style="text-align:center"><div class="sec-t" style="justify-content:center">타로 기록</div><div style="color:var(--sub)">아직 저장한 기록이 없습니다. 카드를 뽑은 뒤 '기록에 저장'을 누르세요. 나중에 맞았는지 적어 두면 통계도 볼 수 있습니다.</div></div>`);
}

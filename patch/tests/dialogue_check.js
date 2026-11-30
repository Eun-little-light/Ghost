// 대사 회귀 점검 — 이미 고친 오류가 다시 나오지 않는지 (릴리스 전에: bun patch/tests/dialogue_check.js)
//  브라우저 없이 huntpost.js만 읽어 장면 검사기(BC_POST · BC_SCENE_FIX)를 돌림. 실패하면 종료 코드 1
const fs = require('fs'), path = require('path');
globalThis.window = globalThis;
eval(fs.readFileSync(path.join(__dirname, '..', 'huntmore2.js'), 'utf8'));   // 반말 변환기(BC_GEN2.lv)
{ const src = fs.readFileSync(path.join(__dirname, '..', 'huntseq.js'), 'utf8'); const m = src.match(/function garment\(w\) \{[\s\S]*?\n  \}/); window.BC_HUNTSEQ = { garment: new Function(m[0] + '; return garment;')() };
  // 장소 기준표도 실제 코드 그대로 (장소 이름 → 키는 PLACES에서)
  const sets = src.match(/const NO_DRINK = new Set\(\[[^\]]*\]\), STAND_ONLY = new Set\(\[[^\]]*\]\);/)[0], keys = {}; for (const mm of src.matchAll(/^\s+(\w+): \{\s*n: "([^"]+)", bg:/gm)) keys[mm[2]] = mm[1];
  const pf = new Function(sets + ' return { NO_DRINK, STAND_ONLY };')();
  window.BC_HUNTSEQ.placeFlags = (pl) => { const k = keys[pl && pl.n] || '', bg = String((pl && pl.bg) || ''); return { key: k, drink: !pf.NO_DRINK.has(k), stand: pf.STAND_ONLY.has(k), mirror: /mirror/.test(bg), out: /outdoors|open-air/.test(bg), car: /car interior/.test(bg) }; }; }   // 옷 종류 판정 · 장소 기준표는 실제 코드 그대로
eval(fs.readFileSync(path.join(__dirname, '..', 'huntpost.js'), 'utf8'));
const NTR = { rel: 'lover', situ: 'ntr', absent: true, nb: 1, ng: 1, place: { n: '호텔 스위트룸', bg: 'hotel room, bed' }, pose: { n: '정상위' } };
const LOVE = { rel: 'lover', place: { n: '호텔 스위트룸', bg: 'hotel room, bed' }, pose: { n: '정상위' } };
const run = (sid, t, o = NTR, on = '타이트 오피스룩', wear) => BC_POST(t, sid, o, { si: 0, lw: 'crude', on, wear });
const fails = [];
let dateHits = 0, ntoriHits = 0;
const check = (name, cond) => { if (!cond) fails.push(name); };
for (let i = 0; i < 30; i++) {   // 무작위가 섞여서 여러 번
  // 이라마치오: 그녀는 말 못 함 · 말하거나 메시지 보내는 서술 없음 · 그의 말은 남음
  const irr = run('irrumatio', '[목 안까지]그는 끝까지 밀어 넣는다. "으응—안, 안 돼" 그녀가 어깨에 얼굴을 묻고 소리친다. "꽉 안아 줘요…!" 그가 숨 섞인 목소리로 말을 건넨다. "눈 떠"\n그녀가 당신에게 \'조금 늦어\'라고 보내고, 셔츠를 벗긴다.\n"불알도 빨아 줄까요?"');
  check('irrumatio: 그녀가 말함', !/안 돼|꽉 안아|불알도|소리친다|보내고/.test(irr));
  check('irrumatio: 그의 말 사라짐', /눈 떠/.test(irr));
  // 입으로: 문단 안 신음은 막힌 소리 · 또렷한 말엔 입을 떼는 머리말 · 받는 쪽 반응 없음 · 그의 말(건넨다)은 그대로
  const oral = run('oral', '[입으로]그녀가 머금는다. "하앙… 더, 더… 좋아…!" 그녀의 등이 멋대로 휜다. 그가 숨 섞인 목소리로 말을 건넨다. "꽉 잡아"\n"아… 남자친구는 여기 이렇게 안 만져요"\n"이런 방 처음 와 봐요…"\n"남자친구는 이 반도 안 돼요"');
  check('oral: 문단 안 신음말', !/더, 더… 좋아/.test(oral.split('\n')[0]));
  check('oral: 받는 쪽 반응', !/안 만져|등이 멋대로 휜|처음 와 봐요/.test(oral));
  check('oral: 그의 말이 바뀜', /"꽉 잡아"/.test(oral));
  const face = run('oral', '[입으로]그녀가 머금는다. 그녀가 시트에 뺨을 비비며 소리를 삼킨다. 그가 이마를 맞댄 채 중얼거린다. "조금 더 갈게." 그러고는 먼저 입술을 포갠다.');
  check('oral: 얼굴 맞대는 동작', !/뺨을 비비|이마를 맞댄|입술을 포갠/.test(face) && /그가 중얼거린다\. "조금 더 갈게\."/.test(face));
  check('oral: 입 안 떼고 말함', oral.split('\n').slice(1).every((ln) => !/^"(?!(으읍|읍|컥|음|응|쭈|츄|으음))[^"]*[가-힣]{2,} [가-힣]{2,}/.test(ln)));
  // 머금기: 또렷한 말 없음 · 그의 말 남음
  const hold = run('oral_hold', '[머금기]그녀가 볼을 부풀린다.\n"으응… (고개를 젓는다)"\n"오늘 하루 종일 이 생각만 했어요."\n그가 그녀의 턱을 들어 올리며 말한다. "착하네"');
  check('hold: 또렷한 말', !/하루 종일/.test(hold));
  check('hold: 그의 말 사라짐', /착하네/.test(hold));
  // 손으로 해 주기: 받는 쪽 반응 · 입으로 하는 말 없음
  const hj = run('handjob', '[손으로]그녀가 손을 움직인다. 그녀의 등이 활처럼 휜다. "거기 계속요…!"\n"침 범벅 된 자지 얼굴에 문질러 줘요"\n"이렇게 쥐면 돼요?"');
  check('handjob: 받는 반응/입으로 말', !/거기 계속|등이 활처럼|침 범벅/.test(hj));
  // 애무(받는 장면): 입으로 하는 말 · 삽입 말 없음
  const ca = run('caress', '[애무]그녀가 웃는다. "입에 넣어도 돼요?" 그녀가 낯선 자지에 박힐 때마다 운다.\n"오늘 하루 종일 이 생각만 했어요."');
  check('caress: 입으로/삽입 말', !/입에 넣|박힐/.test(ca));
  // 1명인데 여러 명 표현
  const one = run('caress', '[애무]남자들 사이에 누운 채 그녀가 웃는다. 그녀의 입과 아래가 동시에 채워진다.\n"둘이 같이 만지니까 미칠 것 같아요"');
  check('1명인데 여럿', !/남자들|입과 아래|둘이 같이/.test(one));
  // 집이 아닌 장소: 집 전제 문장 없음
  const home = run('after1', '[여운]그녀가 당신 칫솔 옆에 그 남자의 칫솔을 하나 더 꽂아 둔다. 그녀가 숨을 고른다.\n"여기… 남편이 자는 자리야."');
  check('호텔에 집 전제 문장', !/칫솔|자는 자리/.test(home));
  // 여운: 절정 말 없음
  const af = run('after1', '[여운]그녀가 숨을 고른다.\n"가요, 가요…!"\n"오늘 자고 가요."', LOVE);
  check('여운에 절정 말', !/가요, 가요/.test(af));
  // 대사 속 옷 전체 이름 없음 (서술은 그대로)
  const ot = run('pose1', '[정상위]타이트 오피스룩 차림의 그녀가 눕는다.\n"타이트 오피스룩 걷어 올리고 핥아 줘"', LOVE);
  check('대사 속 옷 이름', !/"[^"]*타이트 오피스룩/.test(ot) && /타이트 오피스룩 차림의/.test(ot));
  // 상황별 데이트 말: 네토라레 데이트엔 '빨리 보고 싶었다 · 거짓말하고 나왔다' 결의 말이 자주 나옴
  if (i < 10) ntoriHits += /남자친구 약속|반지|동창|생각만 나요|일주일|부르니까|휴대폰을 엎는다/.test(run('meet1', '[데이트 · 레스토랑]그녀가 앉는다.', { rel: 'lover', situ: 'ntori', nb: 1, ng: 1, place: { n: '호텔 스위트룸', bg: 'hotel room, bed' } })) ? 1 : 0;
  if (i < 10) dateHits +=/거짓말|하루 종일|휴대폰만|생각했어요|보고 싶었어요|못 보니까|기다렸어|일찍 나온|달려온|'야근'/.test(run('meet1', '[데이트 · 레스토랑]그녀가 앉는다.')) ? 1 : 0;
  // 상황별 영상통화: 그의 받아침이 있고 · 네토라레(남자친구)에 부부 생활 말 없음 · 네토리엔 남자친구 맥락
  const P = { n: '그녀의 원룸', bg: 'bedroom, bed' };
  const vn = run('video1', '[영상통화]', { rel: 'lover', situ: 'ntr', absent: true, nb: 1, place: P });
  check('영상통화 네토라레: 그의 말 없음', /화면 너머로/.test(vn));
  check('영상통화 네토라레: 부부 생활 말', !/출근하면|자는 옆|샤워해요|안으려고/.test(vn));
  check('영상통화 네토리: 남자친구 맥락 없음', /남자친구/.test(run('video1', '[영상통화]', { rel: 'lover', situ: 'ntori', nb: 1, place: P })));
  check('영상통화 홧김: 존댓말 캐릭터에 반말', !/싸웠어…|들어 줘"|안 나"|해 줘"/.test(run('video1', '[영상통화]', { rel: 'rebound', absent: true, nb: 1, place: P })));
  const vr = run('video1', '[영상통화]', { rel: 'rebound', absent: true, nb: 1, place: P }), vc = BC_POST('[영상통화]', 'video2', { rel: 'lover', situ: 'ntori', nb: 1, place: P }, { si: 2, lw: 'crude' });
  const vw = run('video1', '[영상통화]', { rel: 'cheat', absent: true, nb: 1, place: P });
  check('영상통화: 조사 (남편는)', !/남편는|남자친구은/.test(vr + vw));
  check('영상통화: 반말 변환 깨짐 (너이)', !/너이\b|너이"/.test(vc));
  check('영상통화: 짝 위치 말이 엇갈림', (vw.match(/샤워|옆에 누워|자는 옆|잠든|TV 보는/g) || []).length <= 1);
  for (const [nm, oo] of [['네토라레', { rel: 'lover', situ: 'ntr', absent: true, nb: 1, place: P }], ['네토리', { rel: 'lover', situ: 'ntori', nb: 1, place: P }], ['바람', { rel: 'cheat', absent: true, nb: 1, place: P }], ['불륜', { rel: 'affair', nb: 1, place: P }], ['홧김', { rel: 'rebound', absent: true, nb: 1, place: P }], ['연인', { rel: 'lover', nb: 1, place: P }]])
    for (const v of ['video3', 'video4']) { const t = run(v, '[영상통화]', oo); check(`영상통화 ${v} ${nm}: 비었거나 받아침 없음`, t.split('\n').length >= 3 && /화면 너머로/.test(t)); check(`영상통화 ${v} ${nm}: 자리표시`, !/\{[YWHM]/.test(t)); }
  // 입은 옷대로: 청바지면 치마 문구가 바지로 · 니트면 단추 대신 옷자락 · 안 신은 스타킹 말 없음 · 남자 셔츠 단추는 그대로
  const JEANS = '(white crop top:1.1), high-waisted jeans, navel, sneakers', KNIT = '(beige knit sweater:1.1), short pleated skirt, black thighhighs, ankle boots';
  const w1 = run('dt_wear', '[화장실]좁은 칸 안, 그녀가 치마를 허리까지 걷어 올리고 팬티를 무릎까지 내린다. 그녀가 치맛자락을 정리한다.\n"스타킹 신은 채로 해 줘요"', LOVE, '', JEANS);
  check('청바지인데 치마', !/치마|치맛/.test(w1) && /바지와 팬티를 한꺼번에/.test(w1));
  check('안 신은 스타킹', !/스타킹/.test(w1));
  const w2 = run('undress1', '[옷 벗기기]그녀가 블라우스 단추를 하나씩 풀어 간다. 그녀가 그의 셔츠 단추를 푼다.', LOVE, '', KNIT);
  check('니트인데 단추', !/블라우스/.test(w2) && /옷자락을 하나씩 걷어 올려/.test(w2) && /그의 셔츠 단추를 푼다/.test(w2));
  check('신은 스타킹 말이 빠짐', /스타킹/.test(run('pose1', '[정상위]그녀가 웃는다.\n"스타킹 신은 채로 해 줘요"', LOVE, '', KNIT)));
  // 바깥 장소: 방 · 커튼 · 문 잠그기 말 없음 (배경에 있는 건 그대로)
  const BEACH = { rel: 'lover', place: { n: '밤바다 모래사장', bg: '(beach at night:1.2), sand, waves, moonlight, starry sky, beach towel, outdoors, night' } };
  const bch = run('kiss', '[키스]그녀가 웃는다.\n"이런 방 처음 와 봐요… 커튼은 열어 둬요."\n"문 잠갔어요?"\n"파도 소리 들려요"', BEACH);
  check('바깥인데 방 · 커튼 · 문', !/이런 방|커튼|문 잠갔/.test(bch) && /파도 소리/.test(bch));
  check('바깥인데 시트', !/시트/.test(run('neck', '[목덜미]그녀가 웃는다. 그녀의 손가락이 시트를 하얗게 움켜쥔다.', BEACH)));
  // 술 없는 곳: 술 말이 빠져도 말한 사람(머리말)은 남음
  const EL = { rel: 'lover', place: { n: '멈춘 엘리베이터', bg: '(elevator interior:1.2), mirrored walls, handrail, dim emergency light, indoors' } };
  const el = run('warm_talk', '[대화]둘이 나란히 앉자 잔이 부딪힌다. 그녀가 웃는다.\n당신이 잔을 내려놓으며 말한다. "오늘 예쁘다"', EL);
  check('엘리베이터에 술 · 앉기', !/잔이|잔을|나란히 앉/.test(el));
  check('머리말이 빠져 말한 사람이 바뀜', /당신이 말한다\. "오늘 예쁘다"/.test(el));
  // 그림 보고 맞추기 경로도 검사기를 거침
  check('BC_SCENE_FIX 없음', typeof window.BC_SCENE_FIX === 'function' && !/안 돼/.test(BC_SCENE_FIX('[목 안까지]"안 돼, 빼 줘요"', 'irrumatio', null)));
  // 미약(합의): 그녀의 원래 말은 신음으로 · 합의하고 함께 마시는 도입 · 몸이 튕기는 반응 · 그의 반응 · 이라마치오는 여전히 말 없음
  const apT = '[x]그녀가 숨을 몰아쉰다. "오늘 회사에서 있었던 일 들어 볼래요?" 그녀가 웃는다.\n"이 노래 좋아해요"';
  const apK = BC_POST(apT, 'kiss', LOVE, { si: 0, lw: 'crude', ap: true });
  check('미약: 원래 말이 남음', !/회사에서|노래 좋아/.test(apK));
  check('미약: 함께 마시는 도입 없음', /나눠 마신다|함께 마신다/.test(apK));
  const apP = BC_POST(apT, 'pose1', LOVE, { si: 0, lw: 'crude', ap: true });
  check('미약: 튕김 · 움찔 반응 없음', /튕겨|움찔|경련|들썩|꿈틀|오그라든다|휘었다/.test(apP));
  check('미약: 그의 반응 없음', /(당신이|그가|그 남자가)[^"\n]*(말한다|웃는다|묻는다|중얼거린다|속삭인다|덧붙인다)\. "/.test(apP));
  check('미약: 이라마치오에 말', !/[가-힣]{2,} [가-힣]{2,}요/.test(BC_POST(apT, 'irrumatio', LOVE, { si: 0, lw: 'crude', ap: true }).split('\n').filter((l) => /^"/.test(l)).join('\n')));
  // 한 명인데 여러 명 표현 (남편 없는 경우만이 아니라 모든 1남 · 스와핑)
  const one1 = BC_POST('[목덜미]남자들의 손이 동시에 그녀의 옷 속으로 파고든다. 그녀가 두 남자의 손을 한꺼번에 제 가슴으로 이끈다.', 'neck', { ...LOVE, nb: 1 }, { si: 0, lw: 'crude' });
  check('1남인데 남자들 · 두 남자', !/남자들|두 남자/.test(one1) && /당신의 손/.test(one1));
  check('스와핑인데 남자들', !/남자들|두 남자/.test(BC_POST('[목덜미]남자들의 손이 동시에 그녀의 옷 속으로 파고든다.', 'neck', { ...LOVE, nb: 2, situ: 'swap' }, { si: 0, lw: 'crude' })));
  check('데이트 주변 남자들까지 바뀜', /남자들이/.test(BC_POST('[데이트]옆자리 남자들이 힐끔 본다.', 'dt_low', { ...LOVE, nb: 1 }, { si: 0, lw: 'crude' })));
  // 그녀가 앵기며 꼬드김: 매달리는 서술 · 반말 캐릭터는 조르는 말도 반말 · 입으로 장면엔 말 없음
  const lu = BC_POST('[키스]그녀가 웃는다.', 'kiss', LOVE, { si: 2, lw: 'crude', lu: true });
  check('꼬드김: 매달리는 서술 없음', /그녀가 [^\n]*(팔짱|무릎 위로|귓가|가슴팍|셔츠 깃|손가락에)/.test(lu));
  check('꼬드김: 반말 캐릭터에 존댓말', !/"[^"]*요[.?!…]*"/.test(lu.split('\n').filter((l) => /^"/.test(l)).join('\n')));
  check('꼬드김: 입으로 장면에 조르는 말', !/(가기 싫|만져 줘|저만 봐|다 받아)/.test(BC_POST('[입으로]그녀가 머금는다.', 'oral', LOVE, { si: 0, lw: 'crude', lu: true })));
  check('애무에 여운 반응', !/마른 눈물 자국|식어 가는 땀|아직도 간헐적으로/.test(run('caress', '[애무]그녀가 웃는다.', LOVE)));
}
if (ntoriHits < 7) fails.push(`네토리 데이트에 상황 말이 드묾 (${ntoriHits}/10)`);
if (dateHits < 7) fails.push(`네토라레 데이트에 상황 말이 드묾 (${dateHits}/10)`);
if (window.BC_GEN2 && BC_GEN2.lv) { const h = BC_GEN2.lv('나 이제 정액받이니까요♡ 정액받이예요♡ 좋아요~', 2); if (/요/.test(h)) fails.push('반말 변환 (♡ · ~ 끝): ' + h); }
if (window.BC_GEN2 && BC_GEN2.lv) { const c =BC_GEN2.lv('당신이 보라고 하면… 당신을 좋아해요. 당신은 몰라요', 2); if (!/네가 보라고/.test(c) || /너이|너을|너은/.test(c)) fails.push('반말 변환: ' + c); }
{ const p = BC_POLITE('여기 호텔인데… 나 원래 이렇지 않은데. 소리 내 줘요, 도망 못 가게'); if (p !== '여기 호텔인데요… 저 원래 이렇지 않은데요. 소리 내 줘요, 도망 못 가게요' || BC_POLITE('(고개를 젓는다)') !== '(고개를 젓는다)') fails.push('존댓말 정리: ' + p); }
// 모든 패치 모듈 문법 (하나라도 깨지면 묶인 app.js 전체가 안 뜸 — 한 줄 블록 안 // 주석 같은 실수)
for (const f of fs.readdirSync(path.join(__dirname, '..')).filter((x) => x.endsWith('.js'))) { try { new Function(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')); } catch (e) { fails.push(`문법 오류 ${f}: ${e.message}`); } }
const uniq = [...new Set(fails)];
console.log(uniq.length ? 'FAIL\n- ' + uniq.join('\n- ') : 'ALL OK (30회)');
process.exit(uniq.length ? 1 : 0);

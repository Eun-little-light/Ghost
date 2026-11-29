// 남자 얼굴 숨기기 보정 — 모든 생성 요청(/api/generate)에 적용 (Little Light · Ghost 공용)
//  태그 선택기·시퀀스의 '남자 얼굴 숨기기'는 긍정 끝에 faceless male을 붙이는데, 긴 프롬프트 맨 끝(100번째 이후)이라 거의 안 먹음
//  → 긍정에 faceless male이 있으면 인원 태그(1boy · 2boys · hetero …) 바로 뒤로 옮기고 가중치 1.3
//  → 부정의 male face · detailed male face(Danbooru 태그 아님)는 가중치 1.3으로
//  faceless male이 없으면(남자 얼굴 숨기기를 끈 경우) 아무것도 안 함
(() => {
  const norm = (t) => t.trim().replace(/^BREAK\s+/i, "").replace(/^\(+|\)+$/g, "").replace(/:[\d.]+$/, "").replace(/_/g, " ").toLowerCase();
  const HEAD = /^(\d\+?(boys?|girls?|others?)|multiple (boys|girls)|hetero|group sex|\dpeople)$/;
  // 남자 얼굴이 자꾸 나와서 부정을 세게: male face 1.5 + man's face
  // male head · male eyes · male focus는 뺌 — 남자를 통째로 지워서 남자 없는 그림 · 여자에게 성기가 붙는 그림이 나옴 (Anima 기록 144장 중 남자 없음 13장)
  const NEG_FACE = [["male face", 1.5], ["man's face", 1.4]];
  function fix(pos, neg, plain) {
    const W = 1.5, wt = (t, w) => (plain ? t : `(${t}:${w})`);
    const segs = String(pos || "").split(",").map((x) => x.trim()).filter(Boolean);
    const i = segs.findIndex((s) => norm(s) === "faceless male");
    if (i < 0) return null;
    const m = segs[i].match(/^(BREAK\s+)/i);
    segs.splice(i, 1, ...(m ? ["BREAK"] : []));                     // BREAK 구획은 유지
    let at = -1; segs.slice(0, 15).forEach((s, k) => { if (HEAD.test(norm(s))) at = k; });   // 앞쪽(15개 안) 인원 태그 중 마지막 것 바로 뒤
    segs.splice(at + 1, 0, wt("faceless male", W));
    const n = String(neg || "").split(",").map((x) => x.trim()).filter(Boolean)
      .filter((t) => !NEG_FACE.some(([k]) => norm(t) === k)).map((t) => (norm(t) === "detailed male face" && !plain ? wt("detailed male face", W) : t));
    n.push(...NEG_FACE.map(([k, w]) => wt(k, w)));
    return { positive: segs.join(", "), negative: n.join(", ") };
  }
  const _api = api;
  api = (url, opt) => {
    // Anima도 가중치를 붙임 → tidy.js가 맨 마지막에 앞쪽 순서로 바꿈
    if (url === "/api/generate" && opt && opt.json) { const r = fix(opt.json.positive, opt.json.negative, false); if (r) opt = { ...opt, json: { ...opt.json, ...r } }; }
    return _api(url, opt);
  };
  window.BC_FACELESS = { fix };
})();

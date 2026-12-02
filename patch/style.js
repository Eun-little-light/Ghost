// 그림체 선택 (대사판) — 기존 그림체 / 작가 그림체 프리셋 (Ghost의 모든 생성에)
//  프리셋: 작가 태그(가중치) + 그림체 태그 + 참고 그림(IPAdapter 화풍 참조)
//   - 참고 그림은 내 빌드에만(style_local.js의 BC_STYLE_REFS — 작가의 그림이라 저장소 · 배포용엔 없음) → 없으면 참조를 끄고 태그만
//   - 고른 워크플로의 IPAdapter가 보는 그림을 그 참고 그림으로 바꾼 숨김 사본(이름~style_프리셋)으로 생성
//  빠른 모드(fast.js) 뒤에 실행 → 이 감싸기가 먼저 돌고, 빠른 모드는 그 사본을 다시 빠르게 만듦
(() => {
  const KEY = "bc_style";
  const STYLES = {
    "": { n: "기존 그림체" },
    rata_bw: { n: "ratatatat74 · 흑백 원고", tag: "ratatatat74", extra: "(monochrome:1.2), greyscale, manga, sketch, thick lineart, screentone, hatching", ref: "rata_bw1.png", w: 0.7, lora: "Ratat_Ill.safetensors", lw: 0.8 },
    rata_color: { n: "ratatatat74 · 컬러", tag: "ratatatat74", extra: "flat color, cel shading, sketch lines, simple shading, muted colors", ref: "rata_color.png", w: 0.7, lora: "Ratat_Ill.safetensors", lw: 0.8 },
    // Anima 계열(SDXL 아님): 모델 · 텍스트 인코더 · VAE가 따로라 고른 워크플로 대신 아래 ANIMA 워크플로로 생성
    // 눈: Esah 기본 눈이 작아 감정이 덜 보임 → 같은 시드 비교에서 large · big · detailed · sparkling eyes가 그림체를 지키며 눈을 키움 (Esah 1.0 유지 — 0.8은 눈이 더 크지만 여자 둘이 늘어 사용자가 C를 고름)
    esah: { n: "Esah · Anima (부드러운 역광 · 파스텔)", anima: 1, tag: "@Esah", extra: "large eyes, big eyes, detailed eyes, sparkling eyes, pastel colors, soft colors, soft lighting", lora: "Esah_v01.safetensors", lw: 1 },
    // lQ: 웹툰 그림체 Anima LoRA (학습 메타에 트리거 없음 → 그림체 태그만)
    // 캐릭터 LoRA 그림체: 기존 그림체 · 참고 그림 · 빠른 모드를 섞지 않고 '베이스 모델 + 이 LoRA'만 (트리거 없음 — 인물은 캐릭터 목록에서)
    //  웹툰 둘: 만든 사람이 쓴 Fn-Moment Anima Base(터보 합쳐짐) · 15 steps · cfg 2 (cfg 1은 부정 태그가 안 먹음)
    lq: { n: "lQ · 웹툰 1 (Anima)", who: "c7", anima: 1, lora: "WebtoonJeongInHaLove_v1.safetensors", lw: 1, unet: "Fn-Moment-Anima-Base-V4.1.safetensors", steps: 15, neg: "speech bubble, text, english text, sound effects" },
    lq_gyuri: { n: "lQ · 웹툰 2 (Anima)", who: "c8", anima: 1, lora: "WebtoonHamGyuriLove_v1.safetensors", lw: 1, unet: "Fn-Moment-Anima-Base-V4.1.safetensors", steps: 15, neg: "speech bubble, text, english text, sound effects" },
    //  SDXL(Illustrious 계열) 캐릭터 LoRA → WAI Illustrious + 이 LoRA만
    cheonjeong: { n: "lQ · SDXL 3 (Illustrious)", who: "c9", lora: "jeongECB29CECA0952.jltS.safetensors", lw: 1, ckpt: "waiIllustriousSDXL_v170.safetensors" },
  };
  // 같은 시드 비교: anima turbo v1.1 · 12 steps · euler_ancestral/simple · Esah 1.0이 참고 그림에 가장 가까움
  //  CFG 2.0: 시퀀스 15장 비교에서 표정 · 반응 태그 평균 5.2 → 6.1개 (그림체 유지 · Esah를 0.8로 낮추면 그림체도 흐리고 둘째 여자 4/15)
  const ANIMA = { name: "Claude_Anima_Esah", unet: "anima_turboV11.safetensors", te: "qwen_3_06b_base.safetensors", vae: "qwen_image_vae.safetensors" };
  const animaGraph = (S) => ({
    1: { _meta: { title: "Anima model" }, class_type: "UNETLoader", inputs: { unet_name: S.unet || ANIMA.unet, weight_dtype: "default" } },
    2: { _meta: { title: "Text encoder (Qwen3 0.6B)" }, class_type: "CLIPLoader", inputs: { clip_name: ANIMA.te, type: "stable_diffusion" } },
    3: { _meta: { title: "VAE (Qwen image)" }, class_type: "VAELoader", inputs: { vae_name: ANIMA.vae } },
    4: { _meta: { title: "Style LoRA" }, class_type: "LoraLoaderModelOnly", inputs: { model: ["1", 0], lora_name: S.lora, strength_model: S.lw } },
    5: { _meta: { title: "Positive" }, class_type: "CLIPTextEncode", inputs: { clip: ["2", 0], text: "@Esah, 1girl, solo" } },
    6: { _meta: { title: "Negative" }, class_type: "CLIPTextEncode", inputs: { clip: ["2", 0], text: "worst quality, low quality, lowres, bad anatomy, bad hands, text, watermark" } },
    7: { _meta: { title: "Size" }, class_type: "EmptySD3LatentImage", inputs: { width: 896, height: 1152, batch_size: 1 } },
    8: { _meta: { title: "Sampler (turbo)" }, class_type: "KSampler", inputs: { model: ["4", 0], positive: ["5", 0], negative: ["6", 0], latent_image: ["7", 0], seed: 0, steps: S.steps || 12, cfg: 2.0, sampler_name: "euler_ancestral", scheduler: "simple", denoise: 1 } },
    9: { _meta: { title: "VAEDecode" }, class_type: "VAEDecode", inputs: { samples: ["8", 0], vae: ["3", 0] } },
    10: { _meta: { title: "SaveImage" }, class_type: "SaveImage", inputs: { images: ["9", 0], filename_prefix: "Claude/anima_esah" } },
  });
  // ComfyUI에 Anima 모델이 있는지 (1분마다 다시 확인)
  let unetList = { at: 0, names: null };
  async function hasUnet(name) {
    if (!unetList.names || Date.now() - unetList.at > 60000) {
      try { const j = await (await fetch("/comfy/object_info/UNETLoader")).json(); const l = j && j.UNETLoader && j.UNETLoader.input.required.unet_name; unetList = { at: Date.now(), names: Array.isArray(l) && Array.isArray(l[0]) ? l[0] : [] }; } catch { unetList = { at: Date.now(), names: [] }; }
    }
    return unetList.names.includes(name);
  }
  // 모델 · LoRA가 다 있으면 Anima 워크플로를 (처음 한 번) 등록하고 그 이름을, 없으면 원래 워크플로
  async function animaWf(baseName, S) {
    if (!(await hasUnet(S.unet || ANIMA.unet)) || !(await hasLora(S.lora))) { console.warn("Anima 모델 또는 LoRA가 ComfyUI에 없어 원래 워크플로로", S.unet || ANIMA.unet, S.lora); return baseName; }
    const prompt = animaGraph(S), js = JSON.stringify(prompt);
    if (made.get(ANIMA.name) !== js) {
      await _api("/api/workflows", { json: { name: ANIMA.name, prompt, positive: { node: "5", field: "text" }, negative: { node: "6", field: "text" }, seeds: [{ node: "8", field: "seed" }], checkpoint: null, latent: "7", sampler: "", source: "" } });
      made.set(ANIMA.name, js);
    }
    return ANIMA.name;
  }
  // SDXL 캐릭터 LoRA 그림체: 체크포인트 + LoRA만 있는 독립 워크플로 (원래 워크플로의 화가 태그 · LoRA · 참고 그림을 섞지 않음)
  const XL = "Claude_XLPure";
  const xlGraph = (S) => ({
    1: { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: S.ckpt } },
    2: { class_type: "LoraLoader", inputs: { model: ["1", 0], clip: ["1", 1], lora_name: S.lora, strength_model: S.lw, strength_clip: S.lw } },
    3: { class_type: "CLIPTextEncode", inputs: { clip: ["2", 1], text: "1girl" } },
    4: { class_type: "CLIPTextEncode", inputs: { clip: ["2", 1], text: "worst quality, low quality" } },
    5: { class_type: "EmptyLatentImage", inputs: { width: 832, height: 1216, batch_size: 1 } },
    6: { class_type: "KSampler", inputs: { model: ["2", 0], positive: ["3", 0], negative: ["4", 0], latent_image: ["5", 0], seed: 0, steps: 28, cfg: 6, sampler_name: "euler_ancestral", scheduler: "normal", denoise: 1 } },
    7: { class_type: "VAEDecode", inputs: { samples: ["6", 0], vae: ["1", 2] } },
    8: { class_type: "SaveImage", inputs: { images: ["7", 0], filename_prefix: "Claude/xl_pure" } },
  });
  async function xlWf(baseName, S) {
    if (!(await hasLora(S.lora))) { console.warn("LoRA가 ComfyUI에 없어 원래 워크플로로", S.lora); return baseName; }
    const prompt = xlGraph(S), js = JSON.stringify(prompt);
    if (made.get(XL) !== js) { await _api("/api/workflows", { json: { name: XL, prompt, positive: { node: "3", field: "text" }, negative: { node: "4", field: "text" }, seeds: [{ node: "6", field: "seed" }], checkpoint: null, latent: "5", sampler: "", source: "" } }); made.set(XL, js); }
    return XL;
  }
  let cur = ""; try { cur = localStorage.getItem(KEY) || ""; } catch {}
  if (cur === "ratatatat74") cur = "rata_bw";   // 예전 값
  if (!(cur in STYLES)) cur = "";
  const sels = new Set();
  const set = (v) => { cur = v in STYLES ? v : ""; try { localStorage.setItem(KEY, cur); } catch {} sels.forEach((s) => (s.value = cur)); };
  const make = () => {
    const s = document.createElement("select"); s.className = "bc-style-sel"; s.title = "그림체 — 작가 프리셋을 고르면 그 작가 태그 · 그림체 태그 · 참고 그림으로 생성";
    s.innerHTML = Object.entries(STYLES).map(([k, v]) => `<option value="${k}">${v.n}${v.who ? " · " + ((window.BC_CHARNAMES && BC_CHARNAMES.name(v.who)) || "") : ""}</option>`).join("");
    s.value = cur; s.onchange = () => set(s.value); sels.add(s); return s;
  };
  const prefix = (k = cur) => { const S = STYLES[k]; return S && S.tag ? [S.anima ? S.tag : `(${S.tag}:1.3)`, S.extra].filter(Boolean).join(", ") : ""; };   // Anima 트리거(@Esah)는 가중치 괄호 없이
  const refOf = (k) => { const S = STYLES[k], R = window.BC_STYLE_REFS || {}; return S && S.ref && R[S.ref] ? S.ref : ""; };
  // 참고 그림은 이번 실행에서 처음 쓸 때 ComfyUI input에 올림 (comfysetup.js와 같은 길)
  const upped = new Set();
  async function upload(name) {
    if (!name || upped.has(name)) return !!name;
    try {
      const fd = new FormData(); fd.append("image", await (await fetch(window.BC_STYLE_REFS[name])).blob(), name); fd.append("type", "input"); fd.append("overwrite", "true");
      const r = await fetch("/comfy/upload/image", { method: "POST", body: fd });
      if (r.ok) { upped.add(name); return true; }
    } catch (e) { console.warn("그림체 참고 그림 올리기 실패", name, e); }
    return false;
  }
  // 작가 LoRA가 ComfyUI에 있는지 (1분마다 다시 확인)
  let loraList = { at: 0, names: null };
  async function hasLora(name) {
    if (!name) return false;
    if (!loraList.names || Date.now() - loraList.at > 60000) {
      try { const r = await fetch("/comfy/object_info/LoraLoader"); const j = await r.json(); const l = j && j.LoraLoader && j.LoraLoader.input && j.LoraLoader.input.required && j.LoraLoader.input.required.lora_name; loraList = { at: Date.now(), names: Array.isArray(l) && Array.isArray(l[0]) ? l[0] : [] }; } catch { loraList = { at: Date.now(), names: [] }; }
    }
    return loraList.names.includes(name);
  }
  // 모델 · CLIP 줄의 맨 끝(마지막 LoRA, 없으면 체크포인트) 뒤에 LoRA 하나를 끼움
  function addLora(graph, name, w, nid = "9990") {
    const ids = Object.keys(graph), isLora = (id) => /^LoraLoader$/.test(String(graph[id].class_type));
    const feeds = (id) => ids.some((x) => isLora(x) && Array.isArray(graph[x].inputs.model) && graph[x].inputs.model[0] === id);
    const last = ids.find((id) => isLora(id) && !feeds(id)) || ids.find((id) => /CheckpointLoader/.test(String(graph[id].class_type)));
    if (!last) return false;
    for (const id of ids) for (const [k, v] of Object.entries(graph[id].inputs || {})) if (Array.isArray(v) && v[0] === last && (v[1] === 0 || v[1] === 1)) graph[id].inputs[k] = [nid, v[1]];
    graph[nid] = { class_type: "LoraLoader", inputs: { lora_name: name, strength_model: w, strength_clip: w, model: [last, 0], clip: [last, 1] } };
    return true;
  }
  const _api = api, made = new Map();
  async function wf(baseName, k) {
    try {
      const S = STYLES[k], ref = refOf(k), refOk = ref ? await upload(ref) : false, loraOk = await hasLora(S.lora);
      const L = !!(window.BC_FAST && window.BC_FAST.lightningOn);   // 초고속이면 그림체를 세게
      const list = await _api("/api/workflows"), base = list.find((w) => w.name === baseName);
      if (!base || !base.prompt) return baseName;
      let graph = base.prompt;
      if (base.source) { try { const u = await _api("/api/comfy/userworkflow?path=" + encodeURIComponent(base.source)); if (u && u.prompt) graph = u.prompt; } catch {} }
      graph = JSON.parse(JSON.stringify(graph));
      let n = 0;
      for (const id of Object.keys(graph)) {
        const nd = graph[id]; if (!nd || !/IPAdapter/.test(String(nd.class_type || "")) || !nd.inputs || typeof nd.inputs.weight !== "number") continue;
        nd.inputs.weight = refOk ? (loraOk ? (L ? 0.6 : 0.45) : (L ? 0.8 : S.w)) : 0; n++;   // LoRA가 그림체를 잡으면 참고 그림은 약하게 (구도 · 옷이 따라오지 않게)
        const li = Array.isArray(nd.inputs.image) && graph[nd.inputs.image[0]];   // 이 IPAdapter가 보는 그림
        if (refOk && li && li.class_type === "LoadImage") li.inputs.image = ref;
      }
      if (loraOk && addLora(graph, S.lora, L ? Math.min(1, S.lw + 0.2) : S.lw)) n++;
      if (!n) return baseName;   // 참조 그림 · LoRA 둘 다 없으면 그대로
      const name = baseName + "~style_" + k + (L ? "_L" : ""), js = JSON.stringify(graph), old = list.find((w) => w.name === name);
      if (made.get(name) !== js && !(old && JSON.stringify(old.prompt) === js))
        await _api("/api/workflows", { json: { name, prompt: graph, positive: base.positive, negative: base.negative, seeds: base.seeds || [], checkpoint: base.checkpoint || null, latent: base.latent || "", sampler: base.sampler || "", source: "" } });
      made.set(name, js);
      return name;
    } catch (e) { console.warn("그림체 사본을 만들지 못해 원래 워크플로로", e); return baseName; }
  }
  // 캐릭터 전용 LoRA: 그 캐릭터의 트리거 태그가 프롬프트에 있을 때만 붙임 (그림체 선택지엔 없음 · 다른 캐릭터엔 안 붙음)
  //  SDXL LoRA라 Anima 그림체에선 붙이지 않음(모델이 달라 못 씀 — 외모 태그로만)
  const CHAR_LORA = [{ id: "c10", trig: "shin haein", lora: "LoRA_Shin_Haein-15.safetensors", lw: 0.9 }];
  async function charWf(baseName, C) {
    try {
      if (!(await hasLora(C.lora))) return baseName;
      const list = await _api("/api/workflows"), base = list.find((w) => w.name === baseName);
      if (!base || !base.prompt) return baseName;
      let graph = base.prompt;
      if (base.source) { try { const u = await _api("/api/comfy/userworkflow?path=" + encodeURIComponent(base.source)); if (u && u.prompt) graph = u.prompt; } catch {} }
      graph = JSON.parse(JSON.stringify(graph));
      if (!addLora(graph, C.lora, C.lw, "9991")) return baseName;
      const name = baseName + "~char_" + C.id, js = JSON.stringify(graph), old = list.find((w) => w.name === name);
      if (made.get(name) !== js && !(old && JSON.stringify(old.prompt) === js))
        await _api("/api/workflows", { json: { name, prompt: graph, positive: base.positive, negative: base.negative, seeds: base.seeds || [], checkpoint: base.checkpoint || null, latent: base.latent || "", sampler: base.sampler || "", source: "" } });
      made.set(name, js);
      return name;
    } catch (e) { console.warn("캐릭터 LoRA 사본을 만들지 못해 원래 워크플로로", e); return baseName; }
  }
  async function withCharLora(url, opt) {
    if (url !== "/api/generate" || !opt || !opt.json) return opt;
    const wfn = String(opt.json.workflow || ""), C = CHAR_LORA.find((c) => String(opt.json.positive || "").includes(c.trig));
    if (!C || !wfn || wfn === "builtin" || /^Claude_Anima/.test(wfn) || wfn.includes("~char_")) return opt;
    return { ...opt, json: { ...opt.json, workflow: await charWf(wfn, C) } };
  }
  api = async (url, opt) => _api(url, await withCharLora(url, await withStyle(url, opt)));
  async function withStyle(url, opt) {
    const S = STYLES[cur];
    if (S && (S.tag || S.lora) && url === "/api/generate" && opt && opt.json) {
      const j = { ...opt.json };
      if (S.tag && !String(j.positive || "").includes(S.tag)) j.positive = prefix() + ", " + (j.positive || "");
      if (S.neg) j.negative = (j.negative ? j.negative + ", " : "") + S.neg;   // 웹툰 LoRA는 말풍선 · 글자를 같이 그림
      if (S.anima) {
        j.workflow = await animaWf(j.workflow, S);
        // (태그:1.3) 괄호는 tidy.js가 맨 마지막에 '가중치 → 앞쪽 순서'로 바꾸며 벗김 (여기서 벗기면 무엇이 강조였는지 잃음)
        // Anima는 가로 그림에서 같은 여자를 둘 그리는 일이 두 배 잦음(기록 154장: 가로 15% · 세로 8%) → 세로로
        if (j.workflow === ANIMA.name && j.params && j.params.width > j.params.height) j.params = { ...j.params, width: j.params.height, height: j.params.width };
      }
      else if (S.ckpt) j.workflow = await xlWf(j.workflow, S);
      else if (j.workflow && j.workflow !== "builtin" && !/~style/.test(j.workflow)) j.workflow = await wf(j.workflow, cur);
      opt = { ...opt, json: j };
    }
    return opt;
  }
  window.BC_STYLE = { get: () => cur, set, make, prefix, STYLES };
  // 생성 버튼 위 대기열 줄에 '그림체' 칸 (빠른 모드 옆)
  function addRow() {
    document.querySelectorAll(".bc-queue").forEach((q) => {
      if (q.querySelector(".bc-style-sel")) return;
      const l = document.createElement("label"); l.className = "check bc-style-row"; l.append("그림체 ", make()); q.append(l);
    });
  }
  { let k = 0; const t = setInterval(() => { addRow(); if (++k > 16) clearInterval(t); }, 500); }
})();

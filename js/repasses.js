/* Módulo Público de Repasses (v2 — Registro de Repasse Combinado)
 * - Grid visual com as CEGs cadastradas (Nacionais + Internacionais)
 * - Seleção múltipla em chips dos itens da planilha na CEG escolhida
 * - Verificação obrigatória de pagamento na planilha antes de liberar para análise
 * - Validação de campos obrigatórios, WhatsApp e proteção contra duplicidade
 */
const RepassesPublico = (() => {
  let cegsLista = [];
  let cegsCarregadas = false;
  let filtroTipoCeg = "todos";
  let buscaCeg = "";
  let cegSelecionada = null; // { nome, tipo }
  let itensEncontrados = [];
  let itensSelecionados = []; // [{ key, rowIndex, item }]
  let enviando = false;
  let currentRequestId = null;

  const ABAS_OCULTAS_FRONT = ["ctrl c", "ctrl + c", "ctrl+c", "importante !!", "inicio", "início", "menu"];
  const KEY_CACHE_CEGS = "bh_repasses_cegs_cache_v1";

  function gerarRequestId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "req_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
  }

  function escaparHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function limparTexto(txt) {
    return String(txt || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  function extrairUsuarioParaBusca(texto) {
    const raw = String(texto || "").trim();
    const match = raw.match(/@([^\s,()]+)/);
    if (match && match[1]) return match[1].trim();
    return raw;
  }

  function extrairTokensItens(texto) {
    const raw = String(texto || "").trim();
    if (!raw) return [];
    const temSeparador = /[,;\n]/.test(raw);
    const partes = temSeparador ? raw.split(/[,;\n]+/) : [raw];
    const tokens = [];

    partes.forEach(parte => {
      const p = String(parte || "").trim();
      if (!p) return;

      if (/\s+e\s+/i.test(p)) {
        const sub = p.split(/\s+e\s+/i).map(s => s.trim()).filter(Boolean);
        const todosCodigosCurtos = sub.length > 1 && sub.every(s => /^#?\d+[a-z]?$/i.test(s));
        if (temSeparador || todosCodigosCurtos) {
          sub.forEach(s => { if (!tokens.includes(s)) tokens.push(s); });
          return;
        }
      }

      if (!tokens.includes(p)) tokens.push(p);
    });

    return tokens.length > 0 ? tokens : [raw];
  }

  function formatarWhatsappInput(input) {
    if (!input) return;
    let d = String(input.value || "").replace(/\D/g, "").slice(0, 11);
    if (d.length > 6) {
      input.value = d.length === 11
        ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
        : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    } else if (d.length > 2) {
      input.value = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    } else if (d.length > 0) {
      input.value = `(${d}`;
    } else {
      input.value = "";
    }
  }

  function whatsappValido(valor) {
    const digitos = String(valor || "").replace(/\D/g, "");
    return digitos.length >= 10 && digitos.length <= 13;
  }

  function mostrarAlertaBloqueio(mensagem) {
    const box = document.getElementById("repAlertaBloqueio");
    if (!box) return;
    if (!mensagem) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    box.innerHTML = `
      <div class="flex items-start gap-2.5">
        <span class="mt-0.5 shrink-0">${SOFT_ICONS.alert}</span>
        <span>${mensagem}</span>
      </div>`;
    box.classList.remove("hidden");
    acionarShake(box);
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function inicializar() {
    if (!currentRequestId) currentRequestId = gerarRequestId();
    mostrarAlertaBloqueio("");
    atualizarBotoesFiltroCeg();
    atualizarBadgeCegSelecionada();
    renderizarSeletorItensPlanilha();

    if (cegsCarregadas) {
      renderizarGridCegs();
      return;
    }

    try {
      const cachedRaw = sessionStorage.getItem(KEY_CACHE_CEGS);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && Array.isArray(parsed.cegs) && (Date.now() - parsed.ts) < 5 * 60 * 1000) {
          cegsLista = parsed.cegs;
          cegsCarregadas = true;
          renderizarGridCegs();
          return;
        }
      }
    } catch (e) {}

    const grid = document.getElementById("repCegGrid");
    if (grid) {
      grid.innerHTML = `<div class="col-span-full py-8 text-center text-xs font-semibold text-soft-muted">Carregando CEGs cadastradas...</div>`;
    }

    try {
      const filtrarValidas = (arr, tipo) => (Array.isArray(arr) ? arr : [])
        .filter(nome => !ABAS_OCULTAS_FRONT.includes(String(nome || "").trim().toLowerCase()))
        .map(nome => ({ nome, tipo }));

      const reqs = [
        fetch(`${API_URL_NACIONAL}?action=listarCegsPublicas`)
          .then(r => r.json())
          .then(d => filtrarValidas(d.cegs, "nacional"))
          .catch(() => []),
        fetch(`${API_URL_INTER}?action=listarCegsPublicas`)
          .then(r => r.json())
          .then(d => filtrarValidas(d.cegs, "inter"))
          .catch(() => [])
      ];

      const [nacionais, inters] = await Promise.all(reqs);
      cegsLista = [...nacionais, ...inters];
      cegsCarregadas = true;
      try {
        sessionStorage.setItem(KEY_CACHE_CEGS, JSON.stringify({ ts: Date.now(), cegs: cegsLista }));
      } catch (e) {}
      renderizarGridCegs();
    } catch (e) {
      if (grid) {
        grid.innerHTML = `<div class="col-span-full py-6 text-center text-xs font-bold text-soft-pink-deep">Não foi possível carregar as CEGs agora. Tente recarregar a página.</div>`;
      }
    }
  }

  function filtrarTipo(tipo) {
    SoundFX.play("filter");
    filtroTipoCeg = tipo;
    atualizarBotoesFiltroCeg();
    renderizarGridCegs();
  }

  function atualizarBusca(valor) {
    buscaCeg = String(valor || "").trim().toLowerCase();
    renderizarGridCegs();
  }

  function atualizarBotoesFiltroCeg() {
    const estilos = {
      todos: {
        ativo: "bg-soft-pink text-white border-soft-pink shadow-soft-btn",
        inativo: "bg-soft-bg text-soft-muted border-soft-border hover:bg-soft-pink-soft hover:text-soft-pink-deep"
      },
      nacional: {
        ativo: "bg-soft-blue text-white border-soft-blue",
        inativo: "bg-soft-bg text-soft-muted border-soft-border hover:bg-soft-blue-soft hover:text-soft-blue-deep"
      },
      inter: {
        ativo: "bg-soft-lilac text-white border-soft-lilac",
        inativo: "bg-soft-bg text-soft-muted border-soft-border hover:bg-soft-lilac-soft hover:text-soft-lilac-deep"
      }
    };

    ["todos", "nacional", "inter"].forEach(k => {
      const btn = document.getElementById(`repCegFiltro-${k}`);
      if (!btn) return;
      const ativo = filtroTipoCeg === k;
      btn.className = `text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all cursor-pointer ${ativo ? estilos[k].ativo : estilos[k].inativo}`;
    });
  }

  function renderizarGridCegs() {
    const grid = document.getElementById("repCegGrid");
    if (!grid) return;

    const filtradas = cegsLista.filter(c => {
      if (filtroTipoCeg !== "todos" && c.tipo !== filtroTipoCeg) return false;
      if (buscaCeg && !c.nome.toLowerCase().includes(buscaCeg)) return false;
      return true;
    });

    if (filtradas.length === 0) {
      grid.innerHTML = `<div class="col-span-full py-6 text-center text-xs font-semibold text-soft-muted bg-soft-bg rounded-2xl border border-soft-divider">Nenhuma CEG encontrada com esse filtro.</div>`;
      return;
    }

    grid.innerHTML = filtradas.map(c => {
      const selecionada = cegSelecionada && cegSelecionada.nome === c.nome && cegSelecionada.tipo === c.tipo;
      const ehInter = c.tipo === "inter";
      const badgeTipo = ehInter
        ? `<span class="text-[10px] font-bold text-soft-lilac-deep bg-soft-lilac-soft border border-soft-lilac-border px-2 py-0.5 rounded-full">Inter</span>`
        : `<span class="text-[10px] font-bold text-soft-blue-deep bg-soft-blue-soft border border-soft-blue-border px-2 py-0.5 rounded-full">Nacional</span>`;

      const idxGlobal = cegsLista.indexOf(c);
      return `
        <button
          type="button"
          onclick="RepassesPublico.selecionarCeg(${idxGlobal})"
          class="rep-ceg-card text-left rounded-2xl border p-3 transition-all cursor-pointer flex flex-col justify-between gap-2 ${selecionada
            ? "is-selected bg-soft-pink-soft/80 border-soft-pink ring-2 ring-soft-pink-pastel/70 shadow-card"
            : "bg-white hover:bg-soft-blush/60 border-soft-border hover:border-soft-pink-border"}">
          <div class="flex items-center justify-between gap-1.5">
            ${badgeTipo}
            ${selecionada
              ? `<span class="w-5 h-5 rounded-full bg-soft-pink text-white inline-flex items-center justify-center shrink-0">
                   <svg class="w-3 h-3" viewBox="0 0 20 20" fill="none"><path d="M5 10.5L8.5 14L15 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
                 </span>`
              : `<span class="w-4 h-4 rounded-full border border-soft-border bg-soft-bg shrink-0"></span>`}
          </div>
          <p class="text-xs font-bold text-soft-ink leading-snug line-clamp-2" title="${escaparHtml(c.nome)}">${escaparHtml(c.nome)}</p>
        </button>`;
    }).join("");
  }

  async function selecionarCeg(idxGlobal) {
    const item = cegsLista[idxGlobal];
    if (!item) return;
    SoundFX.play("click");
    cegSelecionada = { nome: item.nome, tipo: item.tipo };
    itensEncontrados = [];
    itensSelecionados = [];
    sincronizarInputItens();
    mostrarAlertaBloqueio("");
    atualizarBadgeCegSelecionada();
    renderizarGridCegs();

    const enviaNome = (document.getElementById("repEnviaNome")?.value || "").trim();
    if (extrairUsuarioParaBusca(enviaNome).length >= 2) {
      await carregarItensPlanilha();
    } else {
      renderizarSeletorItensPlanilha("Preencha o <strong>Nome + @ de quem está enviando</strong> e clique em <strong>Carregar itens</strong> (ou digite os itens manualmente se preferir).");
    }
  }

  function atualizarBadgeCegSelecionada() {
    const badge = document.getElementById("repCegSelecionadaBadge");
    if (!badge) return;
    if (!cegSelecionada) {
      badge.innerHTML = `<span class="text-soft-faint">Nenhuma CEG selecionada ainda</span>`;
      return;
    }
    const labelTipo = cegSelecionada.tipo === "inter" ? "Internacional" : "Nacional";
    badge.innerHTML = `
      <span class="inline-flex items-center gap-1.5 text-soft-pink-deep font-bold">
        <span>Selecionada:</span>
        <strong class="text-soft-ink">${escaparHtml(cegSelecionada.nome)}</strong>
        <span class="text-[10px] px-2 py-0.5 rounded-full bg-white border border-soft-pink-border">${labelTipo}</span>
      </span>`;
  }

  function sincronizarInputItens() {
    const inp = document.getElementById("repItens");
    if (!inp || itensSelecionados.length === 0) return;
    inp.value = itensSelecionados.map(x => x.item).join(", ");
  }

  async function carregarItensPlanilha() {
    const enviaNome = (document.getElementById("repEnviaNome")?.value || "").trim();
    const termoBusca = extrairUsuarioParaBusca(enviaNome);

    if (!termoBusca || termoBusca.length < 2) {
      SoundFX.play("error");
      mostrarToast("Informe o @ de quem está enviando primeiro.", "aviso");
      document.getElementById("repEnviaNome")?.focus();
      return;
    }

    if (!cegSelecionada) {
      SoundFX.play("error");
      mostrarToast("Selecione uma CEG no grid antes de carregar os itens.", "aviso");
      return;
    }

    SoundFX.play("click");
    itensEncontrados = [];
    itensSelecionados = [];
    renderizarSeletorItensPlanilha(`Consultando seus itens em <strong>${escaparHtml(cegSelecionada.nome)}</strong>...`);

    try {
      const apiUrl = cegSelecionada.tipo === "inter" ? API_URL_INTER : API_URL_NACIONAL;
      const url = `${apiUrl}?action=listarItensJoinerCeg&ceg=${encodeURIComponent(cegSelecionada.nome)}&user=${encodeURIComponent(termoBusca)}&t=${Date.now()}`;
      const res = await fetch(url).then(r => r.json());

      if (!res || !res.sucesso) {
        renderizarSeletorItensPlanilha(escaparHtml(res?.erro || "Não foi possível carregar os itens desta CEG."));
        return;
      }

      itensEncontrados = Array.isArray(res.itens) ? res.itens : [];
      if (itensEncontrados.length === 0) {
        renderizarSeletorItensPlanilha(`Nenhum item encontrado para <strong>${escaparHtml(termoBusca)}</strong> na CEG <strong>${escaparHtml(cegSelecionada.nome)}</strong>. Você também pode preencher o campo de itens abaixo.`);
        return;
      }

      renderizarSeletorItensPlanilha();
    } catch (e) {
      renderizarSeletorItensPlanilha("Não foi possível consultar a planilha agora. Você pode preencher os itens manualmente abaixo.");
    }
  }

  function alternarItemPlanilha(rowIndex, itemTexto) {
    SoundFX.play("click");
    const r = Number(rowIndex);
    const it = String(itemTexto || "").trim();
    const key = `${r}::${it}`;
    const idx = itensSelecionados.findIndex(x => x.key === key);

    if (idx !== -1) {
      itensSelecionados.splice(idx, 1);
    } else {
      itensSelecionados.push({ key, rowIndex: r, item: it });
    }

    sincronizarInputItens();
    renderizarSeletorItensPlanilha();
  }

  function limparItensPlanilha() {
    SoundFX.play("click");
    itensSelecionados = [];
    const inp = document.getElementById("repItens");
    if (inp) inp.value = "";
    renderizarSeletorItensPlanilha();
  }

  function renderizarSeletorItensPlanilha(mensagemStatus = "") {
    const box = document.getElementById("repChipsItensBox");
    if (!box) return;

    if (mensagemStatus) {
      box.innerHTML = `<p class="text-[11px] text-soft-muted leading-relaxed">${mensagemStatus}</p>`;
      return;
    }

    if (itensEncontrados.length === 0) {
      box.innerHTML = `<p class="text-[11px] text-soft-faint">Clique em <strong>Carregar itens</strong> após informar o @ e selecionar a CEG para escolher em pílulas.</p>`;
      return;
    }

    const selecionadosKeys = new Set(itensSelecionados.map(x => x.key));

    const resumoHtml = itensSelecionados.length > 0 ? `
      <div class="mb-2 bg-soft-pink-soft/80 border border-soft-pink-border rounded-2xl px-3 py-2 flex items-center justify-between gap-2">
        <p class="text-[11px] text-soft-ink leading-snug">
          <strong class="text-soft-pink-deep">Selecionados (${itensSelecionados.length}):</strong>
          ${escaparHtml(itensSelecionados.map(x => x.item).join(", "))}
        </p>
        <button type="button" onclick="RepassesPublico.limparItensPlanilha()" class="text-[10px] font-bold text-soft-pink-deep underline shrink-0 cursor-pointer">Limpar</button>
      </div>` : ``;

    const gruposHtml = itensEncontrados.map(linha => {
      const tokens = extrairTokensItens(linha.item);
      if (tokens.length > 1) {
        return `
          <div class="bg-soft-bg/80 border border-soft-border rounded-2xl p-2.5 space-y-1.5">
            <p class="text-[10px] font-bold text-soft-faint">Linha #${Number(linha.rowIndex)} • toque nos itens que deseja repassar</p>
            <div class="flex flex-wrap gap-1.5">
              ${tokens.map(tok => {
                const key = `${Number(linha.rowIndex)}::${tok}`;
                const ativo = selecionadosKeys.has(key);
                const tokEsc = tok.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
                return `
                  <button
                    type="button"
                    onclick="RepassesPublico.alternarItemPlanilha(${Number(linha.rowIndex)}, '${tokEsc}')"
                    class="px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1 ${
                      ativo
                        ? "bg-soft-pink text-white border-soft-pink shadow-soft-btn"
                        : "bg-white hover:bg-soft-pink-soft text-soft-ink border-soft-border hover:border-soft-pink-border"
                    }">
                    <span>${escaparHtml(tok)}</span>
                    ${ativo ? `<span class="text-[10px]">✓</span>` : ``}
                  </button>`;
              }).join("")}
            </div>
          </div>`;
      }

      const tokUnico = tokens[0] || linha.item;
      const key = `${Number(linha.rowIndex)}::${tokUnico}`;
      const ativo = selecionadosKeys.has(key);
      const tokEsc = String(tokUnico).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

      return `
        <button
          type="button"
          onclick="RepassesPublico.alternarItemPlanilha(${Number(linha.rowIndex)}, '${tokEsc}')"
          class="w-full text-left px-3 py-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-between gap-2 ${
            ativo
              ? "bg-soft-pink-soft border-soft-pink text-soft-pink-deep"
              : "bg-soft-bg hover:bg-white border-soft-border text-soft-ink"
          }">
          <span class="truncate">${escaparHtml(tokUnico)}</span>
          <span class="text-[10px] font-semibold text-soft-faint shrink-0">Linha #${Number(linha.rowIndex)} ${ativo ? "• ✓" : ""}</span>
        </button>`;
    }).join("");

    box.innerHTML = `${resumoHtml}<div class="space-y-1.5 max-h-44 overflow-y-auto custom-scroll">${gruposHtml}</div>`;
  }

  async function verificarPagamentoNaPlanilha(enviaNome, cegObj) {
    const termoBusca = extrairUsuarioParaBusca(enviaNome);
    const urlApi = cegObj.tipo === "inter" ? API_URL_INTER : API_URL_NACIONAL;

    const res = await fetch(`${urlApi}?user=${encodeURIComponent(termoBusca)}&t=${Date.now()}`, {
      method: "GET",
      redirect: "follow"
    });
    const dados = await res.json();
    if (!Array.isArray(dados)) {
      return { liberado: false, motivo: "Não foi possível consultar a planilha agora. Tente novamente em instantes." };
    }

    const alvoCegLimpo = limparTexto(cegObj.nome);
    const itensNaCeg = dados.filter(item => limparTexto(item.ceg) === alvoCegLimpo);

    if (itensNaCeg.length === 0) {
      return {
        liberado: false,
        motivo: `Não encontramos <strong>${escaparHtml(termoBusca)}</strong> na CEG <strong>${escaparHtml(cegObj.nome)}</strong>. Digite o seu <strong>@</strong> exatamente como está na planilha.`
      };
    }

    const temPendente = itensNaCeg.some(item => {
      if (item.resumoPago !== "Pago") return true;
      if (Array.isArray(item.parcelas) && item.parcelas.some(p => !p.pago)) return true;
      return false;
    });

    if (temPendente) {
      return {
        liberado: false,
        motivo: `Repasse bloqueado: constam <strong>pagamentos pendentes</strong> para <strong>${escaparHtml(termoBusca)}</strong> na CEG <strong>${escaparHtml(cegObj.nome)}</strong>. Só é possível registrar o repasse após quitar todas as parcelas na planilha.`
      };
    }

    return { liberado: true };
  }

  async function enviarFormulario(evt) {
    if (evt) evt.preventDefault();
    if (enviando) return;
    mostrarAlertaBloqueio("");

    const enviaNomeEl = document.getElementById("repEnviaNome");
    const enviaWppEl = document.getElementById("repEnviaWhatsapp");
    const itensEl = document.getElementById("repItens");
    const recebeNomeEl = document.getElementById("repRecebeNome");
    const recebeWppEl = document.getElementById("repRecebeWhatsapp");
    const obsEl = document.getElementById("repObservacaoUsuario");
    const btn = document.getElementById("btnEnviarRepasse");

    const enviaNome = (enviaNomeEl?.value || "").trim();
    const enviaWhatsapp = (enviaWppEl?.value || "").trim();
    const itens = (itensEl?.value || "").trim();
    const recebeNome = (recebeNomeEl?.value || "").trim();
    const recebeWhatsapp = (recebeWppEl?.value || "").trim();
    const observacaoUsuario = (obsEl?.value || "").trim();

    if (!enviaNome) {
      SoundFX.play("error");
      acionarShake(enviaNomeEl);
      mostrarToast("Informe o nome e @ de quem está enviando o repasse.", "aviso");
      enviaNomeEl?.focus();
      return;
    }
    if (!whatsappValido(enviaWhatsapp)) {
      SoundFX.play("error");
      acionarShake(enviaWppEl);
      mostrarToast("Informe um WhatsApp válido (com DDD) de quem está enviando.", "aviso");
      enviaWppEl?.focus();
      return;
    }
    if (!cegSelecionada) {
      SoundFX.play("error");
      acionarShake(document.getElementById("repCegGridWrapper"));
      mostrarToast("Selecione a CEG no grid visual antes de enviar.", "aviso");
      return;
    }
    if (!itens) {
      SoundFX.play("error");
      acionarShake(itensEl);
      mostrarToast("Selecione ou descreva os itens exatamente como estão na planilha.", "aviso");
      itensEl?.focus();
      return;
    }
    if (!recebeNome) {
      SoundFX.play("error");
      acionarShake(recebeNomeEl);
      mostrarToast("Informe o nome e @ de quem vai receber o repasse.", "aviso");
      recebeNomeEl?.focus();
      return;
    }
    if (!whatsappValido(recebeWhatsapp)) {
      SoundFX.play("error");
      acionarShake(recebeWppEl);
      mostrarToast("Informe um WhatsApp válido (com DDD) de quem vai receber.", "aviso");
      recebeWppEl?.focus();
      return;
    }

    enviando = true;
    if (!currentRequestId) currentRequestId = gerarRequestId();

    try {
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.6" stroke-opacity="0.3"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>Verificando pagamento...</span>`;
      }

      const check = await verificarPagamentoNaPlanilha(enviaNome, cegSelecionada);
      if (!check.liberado) {
        SoundFX.play("error");
        mostrarAlertaBloqueio(check.motivo);
        mostrarToast("Repasse bloqueado: verifique o pagamento na planilha.", "erro");
        return;
      }

      if (btn) {
        btn.innerHTML = `<svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.6" stroke-opacity="0.3"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>Enviando registro...</span>`;
      }

      const res = await fetch(API_URL_INTER, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "registrarRepasse",
          requestId: currentRequestId,
          enviaNome,
          enviaWhatsapp,
          cegTipo: cegSelecionada.tipo,
          cegNome: cegSelecionada.nome,
          itens,
          recebeNome,
          recebeWhatsapp,
          observacaoUsuario
        })
      });

      const txt = await res.text();
      let json;
      try { json = JSON.parse(txt); } catch (e) { throw new Error("Resposta inválida do servidor."); }
      if (!json.sucesso) throw new Error(json.erro || "Não foi possível registrar o repasse.");

      SoundFX.play("success");
      mostrarToast("Repasse registrado com sucesso!", "sucesso");
      if (btn) {
        const rect = btn.getBoundingClientRect();
        soltarCelebracao(rect.left + rect.width / 2, rect.top, "sucesso");
      }

      const protEl = document.getElementById("repSucessoProtocolo");
      const resumoEl = document.getElementById("repSucessoResumo");
      if (protEl) protEl.textContent = json.id || "Registrado";
      if (resumoEl) {
        resumoEl.innerHTML = `
          <div><strong class="text-soft-ink">CEG:</strong> ${escaparHtml(cegSelecionada.nome)}</div>
          <div><strong class="text-soft-ink">Itens:</strong> ${escaparHtml(itens)}</div>
          <div><strong class="text-soft-ink">De:</strong> ${escaparHtml(enviaNome)} <span class="text-soft-pink-deep font-bold">→</span> <strong class="text-soft-ink">Para:</strong> ${escaparHtml(recebeNome)}</div>
          ${observacaoUsuario ? `<div><strong class="text-soft-ink">Observação:</strong> ${escaparHtml(observacaoUsuario)}</div>` : ``}`;
      }

      document.getElementById("repFormContainer")?.classList.add("hidden");
      document.getElementById("repSucessoContainer")?.classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: prefereMovimentoReduzido() ? "auto" : "smooth" });

      currentRequestId = gerarRequestId();
    } catch (err) {
      SoundFX.play("error");
      mostrarToast("Erro ao registrar: " + err.message, "erro");
    } finally {
      enviando = false;
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<span>Registrar Repasse</span>`;
      }
    }
  }

  function novoRegistro() {
    SoundFX.play("click");
    ["repEnviaNome", "repEnviaWhatsapp", "repItens", "repRecebeNome", "repRecebeWhatsapp", "repObservacaoUsuario", "repCegBusca"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    cegSelecionada = null;
    itensEncontrados = [];
    itensSelecionados = [];
    buscaCeg = "";
    filtroTipoCeg = "todos";
    currentRequestId = gerarRequestId();
    mostrarAlertaBloqueio("");
    atualizarBotoesFiltroCeg();
    atualizarBadgeCegSelecionada();
    renderizarGridCegs();
    renderizarSeletorItensPlanilha();

    document.getElementById("repSucessoContainer")?.classList.add("hidden");
    document.getElementById("repFormContainer")?.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: prefereMovimentoReduzido() ? "auto" : "smooth" });
  }

  return {
    inicializar,
    filtrarTipo,
    atualizarBusca,
    selecionarCeg,
    carregarItensPlanilha,
    alternarItemPlanilha,
    limparItensPlanilha,
    formatarWhatsappInput,
    enviarFormulario,
    novoRegistro
  };
})();

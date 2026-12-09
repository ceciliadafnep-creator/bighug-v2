/* Painel Administrativo BigHug CEGs (Soft Kawaii + Minimal Cute)
 * - Autenticação individual (usuário + senha SHA-256) validada no Hub (Internacionais)
 * - Tokens temporários salvos apenas em sessionStorage (nunca salva senha)
 */
const AdminPanel = (() => {
  const KEY_TOK_INTER = "bh_adm_tok_inter";
  const KEY_TOK_NAC = "bh_adm_tok_nac";
  const KEY_ADMIN_NAME = "bh_adm_name";

  let abaAtual = "comprovantes";
  let statusComprovanteAtual = "Pendentes";
  let comprovantesCache = [];
  let cegsCache = { nacional: [], inter: [] };
  let equipeCache = [];
  let feedbacksCache = [];
  let confirmCallback = null;

  function getTokenInter() { return sessionStorage.getItem(KEY_TOK_INTER) || ""; }
  function getTokenNac() { return sessionStorage.getItem(KEY_TOK_NAC) || ""; }
  function getAdminName() { return sessionStorage.getItem(KEY_ADMIN_NAME) || "Admin"; }
  function isLogado() { return Boolean(getTokenInter() && getTokenNac()); }

  function limparSessao() {
    sessionStorage.removeItem(KEY_TOK_INTER);
    sessionStorage.removeItem(KEY_TOK_NAC);
    sessionStorage.removeItem(KEY_ADMIN_NAME);
  }

  async function postApi(url, payload) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    const txt = await res.text();
    let json;
    try { json = JSON.parse(txt); } catch (e) { throw new Error("Resposta inválida do servidor."); }
    if (json.authError) {
      limparSessao();
      mostrarToast("Sessão expirada. Faça login novamente.", "aviso");
      fecharPainelParaInicio();
      abrirModalSuave("modalAdminLogin");
      throw new Error("Sessão expirada");
    }
    return json;
  }

  function lerArquivoBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(String(e.target.result).split(",")[1]);
      reader.onerror = () => reject(new Error("Erro ao ler arquivo."));
      reader.readAsDataURL(file);
    });
  }

  /* ==========================================
     ACESSO, LOGIN & LOGOUT
     ========================================== */
  function abrir() {
    SoundFX.play("click");
    if (isLogado()) {
      mostrarTelaPainel();
    } else {
      const passEl = document.getElementById("adminLoginPass");
      const errEl = document.getElementById("adminLoginErro");
      if (passEl) passEl.value = "";
      if (errEl) errEl.classList.add("hidden");
      abrirModalSuave("modalAdminLogin");
      setTimeout(() => document.getElementById("adminLoginNome")?.focus(), 200);
    }
  }

  async function fazerLogin(evt) {
    if (evt) evt.preventDefault();
    const usuario = (document.getElementById("adminLoginNome")?.value || "").trim();
    const password = document.getElementById("adminLoginPass")?.value || "";
    const btn = document.getElementById("btnAdminEntrar");
    const errEl = document.getElementById("adminLoginErro");

    if (!usuario || !password) {
      SoundFX.play("error");
      acionarShake(document.querySelector("#modalAdminLogin .modal-panel"));
      return;
    }

    if (errEl) errEl.classList.add("hidden");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Verificando...";
    }

    try {
      const resInter = await postApi(API_URL_INTER, { action: "adminLogin", usuario, password });

      if (!resInter.sucesso) {
        throw new Error(resInter.erro || "Usuário ou senha incorretos.");
      }

      sessionStorage.setItem(KEY_TOK_INTER, resInter.token);
      sessionStorage.setItem(KEY_TOK_NAC, resInter.token);
      sessionStorage.setItem(KEY_ADMIN_NAME, resInter.admin || usuario);

      SoundFX.play("success");
      fecharModalSuave("modalAdminLogin");
      mostrarToast(`Bem-vinda, ${resInter.admin || usuario}!`, "sucesso");
      setTimeout(() => mostrarTelaPainel(), 240);
    } catch (err) {
      SoundFX.play("error");
      if (errEl) {
        errEl.textContent = err.message || "Não foi possível entrar.";
        errEl.classList.remove("hidden");
      }
      acionarShake(document.querySelector("#modalAdminLogin .modal-panel"));
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Entrar no Painel";
      }
    }
  }

  function sair() {
    limparSessao();
    SoundFX.play("back");
    mostrarToast("Sessão administrativa encerrada.", "aviso");
    fecharPainelParaInicio();
  }

  function fecharPainelParaInicio() {
    const painel = document.getElementById("painelAdmin");
    if (painel) painel.classList.add("hidden");
    voltarParaInicio();
  }

  async function mostrarTelaPainel() {
    ["heroSection", "estadoInicial", "paginaInterna", "barraVoltarResultados", "painelResumo", "paginacaoContainer", "loading"]
      .forEach(id => document.getElementById(id)?.classList.add("hidden"));
    const resDiv = document.getElementById("resultados");
    if (resDiv) resDiv.innerHTML = "";

    const painel = document.getElementById("painelAdmin");
    const badgeNome = document.getElementById("adminBadgeNome");
    if (badgeNome) badgeNome.textContent = getAdminName();
    if (painel) painel.classList.remove("hidden", "is-leaving");

    window.scrollTo({ top: 0, behavior: prefereMovimentoReduzido() ? "auto" : "smooth" });
    trocarAba(abaAtual, true);
  }

  /* ==========================================
     MODAL DE CONFIRMAÇÃO
     ========================================== */
  function pedirConfirmacao({ titulo, mensagem, textoBotao = "Confirmar", perigoso = false, onConfirm }) {
    document.getElementById("adminConfirmTitulo").textContent = titulo;
    document.getElementById("adminConfirmMsg").textContent = mensagem;
    const btnOk = document.getElementById("btnAdminConfirmOk");
    btnOk.textContent = textoBotao;
    btnOk.className = perigoso
      ? "btn-interactive w-full bg-soft-pink-deep hover:bg-rose-700 text-white font-display font-medium py-2.5 rounded-2xl cursor-pointer text-sm"
      : "btn-interactive btn-sheen w-full bg-soft-pink hover:bg-soft-pink-hover text-white font-display font-medium py-2.5 rounded-2xl shadow-soft-btn cursor-pointer text-sm";

    confirmCallback = onConfirm;
    abrirModalSuave("modalAdminConfirm");
  }

  function executarConfirmacao() {
    const fn = confirmCallback;
    confirmCallback = null;
    fecharModalSuave("modalAdminConfirm");
    if (typeof fn === "function") fn();
  }

  /* ==========================================
     NAVEGAÇÃO ENTRE ABAS DO PAINEL
     ========================================== */
  function trocarAba(aba, silencioso = false) {
    if (!silencioso) SoundFX.play("filter");
    abaAtual = aba;

    const abas = ["comprovantes", "fotos", "feedbacks", "equipe", "repasses", "logs", "acessos"];
    abas.forEach(a => {
      const btn = document.getElementById(`adm-tab-${a}`);
      const sec = document.getElementById(`adm-sec-${a}`);
      const ativo = a === aba;
      if (btn) {
        btn.className = ativo
          ? "filtro-btn shrink-0 inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full border bg-soft-pink text-white border-soft-pink shadow-soft-btn cursor-pointer"
          : "filtro-btn shrink-0 inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full border bg-soft-bg hover:bg-soft-pink-soft text-soft-muted hover:text-soft-pink-deep border-transparent hover:border-soft-pink-border cursor-pointer";
      }
      if (sec) sec.classList.toggle("hidden", !ativo);
    });

    if (aba === "comprovantes") carregarComprovantes(statusComprovanteAtual);
    else if (aba === "fotos") inicializarAbaFotos();
    else if (aba === "feedbacks") carregarFeedbacksAdmin();
    else if (aba === "equipe") carregarEquipeAdmin();
    else if (aba === "logs") carregarLogsAdmin();
    else if (aba === "acessos") carregarUsuariosAdmin();
  }

  /* ==========================================
     1. COMPROVANTES DE PAGAMENTO
     ========================================== */
  async function carregarComprovantes(status = "Pendentes") {
    statusComprovanteAtual = status;
    ["Pendentes", "Aprovados", "Rejeitados"].forEach(st => {
      const b = document.getElementById(`adm-comp-st-${st}`);
      if (!b) return;
      b.className = st === status
        ? "text-xs font-bold px-3.5 py-1.5 rounded-full bg-soft-pink text-white shadow-soft-btn cursor-pointer"
        : "text-xs font-bold px-3.5 py-1.5 rounded-full bg-soft-bg text-soft-muted hover:bg-soft-pink-soft border border-soft-border cursor-pointer";
    });

    const listaEl = document.getElementById("admListaComprovantes");
    listaEl.innerHTML = `<div class="p-8 text-center text-xs font-semibold text-soft-muted">Carregando comprovantes (${status})...</div>`;

    try {
      const res = await postApi(API_URL_INTER, {
        action: "adminListarComprovantes",
        token: getTokenInter(),
        status
      });
      comprovantesCache = res.comprovantes || [];

      if (comprovantesCache.length === 0) {
        listaEl.innerHTML = `<div class="p-8 text-center text-xs font-semibold text-soft-muted bg-soft-bg rounded-2xl border border-soft-divider">Nenhum comprovante em <strong>${status}</strong>.</div>`;
        return;
      }

      listaEl.innerHTML = comprovantesCache.map((c, idx) => {
        const itensHtml = c.itens && c.itens.length > 0
          ? c.itens.map(it => `<span class="inline-block text-[11px] font-bold bg-soft-pink-soft text-soft-pink-deep border border-soft-pink-border px-2.5 py-0.5 rounded-full">${it.texto}</span>`).join(" ")
          : `<span class="text-[11px] text-soft-muted">${c.nome}</span>`;

        const botoesAcao = status === "Pendentes" ? `
          <button type="button" data-ripple onclick="AdminPanel.aprovarComprovante(${idx})" class="btn-interactive inline-flex items-center gap-1 bg-soft-mint hover:bg-soft-mint-deep text-white text-xs font-bold px-3.5 py-2 rounded-full cursor-pointer">
            <span>Aprovar e Dar Baixa</span>
          </button>
          <button type="button" data-ripple onclick="AdminPanel.rejeitarComprovante(${idx})" class="btn-interactive inline-flex items-center gap-1 bg-soft-pink-soft hover:bg-soft-pink text-soft-pink-deep hover:text-white border border-soft-pink-border text-xs font-bold px-3.5 py-2 rounded-full cursor-pointer">
            <span>Rejeitar</span>
          </button>` : ``;

        return `
          <div class="bg-white rounded-2xl border border-soft-border p-4 flex flex-col gap-3 shadow-card">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="font-display text-base font-semibold text-soft-ink truncate">${c.joiner || "Joiner não identificado"}</p>
                <p class="text-[11px] text-soft-faint font-semibold">${c.dataCriacao} ${c.valor ? "• <strong class='text-soft-pink-deep'>" + c.valor + "</strong>" : ""}</p>
              </div>
              <button type="button" data-ripple onclick="AdminPanel.visualizarComprovante('${c.id}')" class="btn-interactive text-xs font-bold text-soft-blue-deep bg-soft-blue-soft hover:bg-soft-blue-pastel/60 border border-soft-blue-border px-3 py-1.5 rounded-full cursor-pointer shrink-0">
                Ver Arquivo
              </button>
            </div>
            <div class="flex flex-wrap gap-1.5">${itensHtml}</div>
            ${botoesAcao ? `<div class="pt-2.5 border-t border-soft-divider flex flex-wrap gap-2">${botoesAcao}</div>` : ``}
          </div>`;
      }).join("");
    } catch (err) {
      if (err.message !== "Sessão expirada") {
        listaEl.innerHTML = `<div class="p-6 text-center text-xs font-bold text-soft-pink-deep">Erro ao carregar comprovantes: ${err.message}</div>`;
      }
    }
  }

  async function visualizarComprovante(fileId) {
    SoundFX.play("click");
    const box = document.getElementById("conteudoVerComprovante");
    const tit = document.getElementById("tituloVerComprovante");
    tit.textContent = "Carregando comprovante...";
    box.innerHTML = `<div class="py-12 text-center text-xs font-semibold text-soft-muted">Abrindo arquivo do Drive...</div>`;
    abrirModalSuave("modalVerComprovante");

    try {
      const res = await postApi(API_URL_INTER, {
        action: "adminVerComprovante",
        token: getTokenInter(),
        fileId
      });
      if (!res.sucesso) throw new Error(res.erro || "Erro ao abrir arquivo.");

      tit.textContent = res.nome;
      const dataUrl = `data:${res.mimeType};base64,${res.base64}`;
      if (String(res.mimeType).indexOf("pdf") !== -1) {
        box.innerHTML = `<iframe src="${dataUrl}" class="w-full h-[70vh] rounded-2xl border border-soft-border bg-white"></iframe>`;
      } else {
        box.innerHTML = `<img src="${dataUrl}" alt="${res.nome}" class="max-w-full max-h-[70vh] mx-auto rounded-2xl object-contain shadow-card">`;
      }
    } catch (err) {
      box.innerHTML = `<div class="py-10 text-center text-xs font-bold text-soft-pink-deep">Erro: ${err.message}</div>`;
    }
  }

  function aprovarComprovante(idx) {
    const comp = comprovantesCache[idx];
    if (!comp) return;
    const resumo = comp.itens.map(i => i.texto).join(", ") || comp.nome;

    pedirConfirmacao({
      titulo: "Aprovar comprovante?",
      mensagem: `Isso vai marcar como pago na planilha (${resumo}) para ${comp.joiner} e mover o arquivo para a pasta Aprovados.`,
      textoBotao: "Sim, aprovar e dar baixa",
      onConfirm: async () => {
        try {
          let baixasOk = 0;
          let naoEncontrados = [];

          for (const it of comp.itens) {
            if (!it.ceg || !it.parcela) continue;
            const rNac = await postApi(API_URL_NACIONAL, {
              action: "adminMarcarPagamento",
              token: getTokenNac(),
              joiner: comp.joiner,
              ceg: it.ceg,
              parcela: it.parcela
            });
            if (rNac.sucesso && rNac.resultado && rNac.resultado.encontrado) {
              baixasOk += rNac.resultado.atualizadas || 1;
              continue;
            }

            const rInter = await postApi(API_URL_INTER, {
              action: "adminMarcarPagamento",
              token: getTokenInter(),
              joiner: comp.joiner,
              ceg: it.ceg,
              parcela: it.parcela
            });
            if (rInter.sucesso && rInter.resultado && rInter.resultado.encontrado) {
              baixasOk += rInter.resultado.atualizadas || 1;
            } else {
              naoEncontrados.push(it.texto);
            }
          }

          const detalhes = `Baixas na planilha: ${baixasOk}` + (naoEncontrados.length ? ` | Não localizados: ${naoEncontrados.join(", ")}` : "");
          await postApi(API_URL_INTER, {
            action: "adminMoverComprovante",
            token: getTokenInter(),
            fileId: comp.id,
            destino: "Aprovados",
            detalhes
          });

          SoundFX.play("success");
          if (naoEncontrados.length > 0) {
            mostrarToast(`Aprovado (${baixasOk} baixa(s)). Confira manualmente: ${naoEncontrados.join(", ")}`, "aviso");
          } else {
            mostrarToast(`Comprovante aprovado! ${baixasOk} pagamento(s) marcado(s) na planilha.`, "sucesso");
          }
          carregarComprovantes(statusComprovanteAtual);
        } catch (err) {
          SoundFX.play("error");
          mostrarToast("Erro ao aprovar: " + err.message, "erro");
        }
      }
    });
  }

  function rejeitarComprovante(idx) {
    const comp = comprovantesCache[idx];
    if (!comp) return;
    pedirConfirmacao({
      titulo: "Rejeitar comprovante?",
      mensagem: `O arquivo de ${comp.joiner} será movido para a pasta Rejeitados (sem excluir o histórico) e nenhum pagamento será alterado na planilha.`,
      textoBotao: "Sim, rejeitar",
      perigoso: true,
      onConfirm: async () => {
        try {
          await postApi(API_URL_INTER, {
            action: "adminMoverComprovante",
            token: getTokenInter(),
            fileId: comp.id,
            destino: "Rejeitados",
            detalhes: "Rejeitado via painel"
          });
          SoundFX.play("click");
          mostrarToast("Comprovante movido para Rejeitados.", "aviso");
          carregarComprovantes(statusComprovanteAtual);
        } catch (err) {
          SoundFX.play("error");
          mostrarToast("Erro ao rejeitar: " + err.message, "erro");
        }
      }
    });
  }

  /* ==========================================
     2. FOTOS DAS CEGs
     ========================================== */
  async function inicializarAbaFotos() {
    const tipo = document.getElementById("admFotoTipo")?.value || "nacional";
    const select = document.getElementById("admFotoCegSelect");
    if (!select) return;

    if (cegsCache[tipo].length === 0) {
      select.innerHTML = `<option value="">Carregando CEGs...</option>`;
      try {
        const url = tipo === "inter" ? API_URL_INTER : API_URL_NACIONAL;
        const tok = tipo === "inter" ? getTokenInter() : getTokenNac();
        const res = await postApi(url, { action: "adminListarCegs", token: tok });
        cegsCache[tipo] = res.cegs || [];
      } catch (e) {
        cegsCache[tipo] = [];
      }
    }

    select.innerHTML = `<option value="">Selecione uma CEG...</option>` +
      cegsCache[tipo].map(c => `<option value="${c.replace(/"/g, '&quot;')}">${c}</option>`).join("");
    document.getElementById("admListaFotosCeg").innerHTML = `<div class="col-span-full p-6 text-center text-xs text-soft-muted">Selecione uma CEG para ver ou adicionar fotos.</div>`;
  }

  async function carregarFotosCegAdmin() {
    const tipo = document.getElementById("admFotoTipo").value;
    const ceg = document.getElementById("admFotoCegSelect").value;
    const grid = document.getElementById("admListaFotosCeg");
    if (!ceg) {
      grid.innerHTML = `<div class="col-span-full p-6 text-center text-xs text-soft-muted">Selecione uma CEG acima.</div>`;
      return;
    }

    grid.innerHTML = `<div class="col-span-full p-6 text-center text-xs text-soft-muted">Carregando fotos de ${ceg}...</div>`;
    try {
      const url = tipo === "inter" ? API_URL_INTER : API_URL_NACIONAL;
      const tok = tipo === "inter" ? getTokenInter() : getTokenNac();
      const res = await postApi(url, { action: "adminListarFotosCeg", token: tok, ceg });
      const fotos = res.fotos || [];

      if (fotos.length === 0) {
        grid.innerHTML = `<div class="col-span-full p-6 text-center text-xs text-soft-muted bg-soft-bg rounded-2xl border border-soft-divider">Nenhuma foto cadastrada ainda nesta CEG.</div>`;
        return;
      }

      grid.innerHTML = fotos.map(f => `
        <div class="bg-white rounded-2xl border border-soft-border p-3 flex flex-col gap-2 shadow-card">
          <img src="${f.url}" alt="${f.nome}" class="w-full h-36 object-cover rounded-xl bg-soft-bg">
          <p class="text-xs font-bold text-soft-ink truncate" title="${f.nome}">${f.nome}</p>
          ${f.subpasta ? `<span class="text-[10px] font-bold text-soft-lilac-deep bg-soft-lilac-soft px-2 py-0.5 rounded-full self-start">${f.subpasta}</span>` : ``}
          <div class="flex gap-1.5 pt-1">
            <button type="button" onclick="AdminPanel.renomearFotoCeg('${f.id}', '${f.nome.replace(/'/g, "\\'")}')" class="flex-1 text-[11px] font-bold bg-soft-blue-soft text-soft-blue-deep py-1.5 rounded-xl cursor-pointer">Renomear</button>
            <button type="button" onclick="AdminPanel.excluirFotoCeg('${f.id}', '${f.nome.replace(/'/g, "\\'")}')" class="flex-1 text-[11px] font-bold bg-soft-pink-soft text-soft-pink-deep py-1.5 rounded-xl cursor-pointer">Excluir</button>
          </div>
        </div>`).join("");
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full p-6 text-center text-xs font-bold text-soft-pink-deep">Erro: ${err.message}</div>`;
    }
  }

  async function enviarFotoCeg() {
    const tipo = document.getElementById("admFotoTipo").value;
    const ceg = document.getElementById("admFotoCegSelect").value;
    const userSub = (document.getElementById("admFotoSubpasta").value || "").trim();
    const input = document.getElementById("admFotoArquivo");
    const btn = document.getElementById("btnAdmUploadFoto");

    if (!ceg) { mostrarToast("Selecione uma CEG primeiro.", "aviso"); return; }
    if (!input.files || input.files.length === 0) { mostrarToast("Escolha pelo menos uma foto.", "aviso"); return; }

    btn.disabled = true;
    btn.textContent = "Enviando...";
    try {
      const url = tipo === "inter" ? API_URL_INTER : API_URL_NACIONAL;
      const tok = tipo === "inter" ? getTokenInter() : getTokenNac();

      for (const file of Array.from(input.files)) {
        const base64 = await lerArquivoBase64(file);
        const res = await postApi(url, {
          action: "adminUploadFotoCeg",
          token: tok,
          ceg,
          userSubpasta: userSub,
          fileName: file.name,
          mimeType: file.type || "image/jpeg",
          base64
        });
        if (!res.sucesso) throw new Error(res.erro || "Erro no upload.");
      }

      input.value = "";
      document.getElementById("admFotoSubpasta").value = "";
      SoundFX.play("success");
      mostrarToast("Foto(s) adicionada(s) ao Drive com sucesso!", "sucesso");
      carregarFotosCegAdmin();
    } catch (err) {
      SoundFX.play("error");
      mostrarToast("Erro ao enviar foto: " + err.message, "erro");
    } finally {
      btn.disabled = false;
      btn.textContent = "Enviar Foto(s)";
    }
  }

  async function renomearFotoCeg(fileId, nomeAtual) {
    const novo = prompt("Novo nome para o arquivo:", nomeAtual);
    if (!novo || novo.trim() === nomeAtual) return;
    const tipo = document.getElementById("admFotoTipo").value;
    try {
      const url = tipo === "inter" ? API_URL_INTER : API_URL_NACIONAL;
      const tok = tipo === "inter" ? getTokenInter() : getTokenNac();
      await postApi(url, { action: "adminRenomearFoto", token: tok, fileId, novoNome: novo.trim() });
      SoundFX.play("success");
      mostrarToast("Foto renomeada!", "sucesso");
      carregarFotosCegAdmin();
    } catch (err) {
      mostrarToast("Erro ao renomear: " + err.message, "erro");
    }
  }

  function excluirFotoCeg(fileId, nome) {
    const tipo = document.getElementById("admFotoTipo").value;
    pedirConfirmacao({
      titulo: "Excluir foto?",
      mensagem: `A foto "${nome}" será enviada para a lixeira do Google Drive.`,
      textoBotao: "Excluir foto",
      perigoso: true,
      onConfirm: async () => {
        try {
          const url = tipo === "inter" ? API_URL_INTER : API_URL_NACIONAL;
          const tok = tipo === "inter" ? getTokenInter() : getTokenNac();
          await postApi(url, { action: "adminExcluirFoto", token: tok, fileId });
          SoundFX.play("click");
          mostrarToast("Foto excluída.", "aviso");
          carregarFotosCegAdmin();
        } catch (err) {
          mostrarToast("Erro ao excluir: " + err.message, "erro");
        }
      }
    });
  }

  /* ==========================================
     3. FEEDBACKS
     ========================================== */
  async function carregarFeedbacksAdmin() {
    const grid = document.getElementById("admListaFeedbacks");
    grid.innerHTML = `<div class="col-span-full p-6 text-center text-xs text-soft-muted">Carregando feedbacks...</div>`;
    try {
      const res = await postApi(API_URL_INTER, { action: "adminListarFeedbacks", token: getTokenInter() });
      feedbacksCache = res.feedbacks || [];
      if (feedbacksCache.length === 0) {
        grid.innerHTML = `<div class="col-span-full p-6 text-center text-xs text-soft-muted bg-soft-bg rounded-2xl">Nenhum feedback cadastrado ainda.</div>`;
        return;
      }
      grid.innerHTML = feedbacksCache.map(fb => `
        <div class="bg-white rounded-2xl border border-soft-border p-3 flex flex-col gap-2 shadow-card">
          <img src="${fb.url}" alt="${fb.autor || 'Feedback'}" class="w-full h-36 object-cover rounded-xl bg-soft-bg">
          <p class="text-xs font-bold text-soft-ink truncate">${fb.autor || "Minihug"}</p>
          ${fb.legenda ? `<p class="text-[11px] text-soft-muted line-clamp-2">${fb.legenda}</p>` : ``}
          <div class="flex gap-1.5 pt-1 mt-auto">
            <button type="button" onclick="AdminPanel.editarFeedback('${fb.id}')" class="flex-1 text-[11px] font-bold bg-soft-blue-soft text-soft-blue-deep py-1.5 rounded-xl cursor-pointer">Editar</button>
            <button type="button" onclick="AdminPanel.excluirFeedback('${fb.id}')" class="flex-1 text-[11px] font-bold bg-soft-pink-soft text-soft-pink-deep py-1.5 rounded-xl cursor-pointer">Excluir</button>
          </div>
        </div>`).join("");
    } catch (err) {
      grid.innerHTML = `<div class="col-span-full p-6 text-center text-xs font-bold text-soft-pink-deep">Erro: ${err.message}</div>`;
    }
  }

  async function adicionarFeedback() {
    const autor = (document.getElementById("admFbAutor").value || "").trim();
    const legenda = (document.getElementById("admFbLegenda").value || "").trim();
    const input = document.getElementById("admFbArquivo");
    const btn = document.getElementById("btnAdmAddFb");

    if (!input.files || input.files.length === 0) { mostrarToast("Selecione uma imagem de feedback.", "aviso"); return; }

    btn.disabled = true;
    btn.textContent = "Enviando...";
    try {
      const file = input.files[0];
      const base64 = await lerArquivoBase64(file);
      const res = await postApi(API_URL_INTER, {
        action: "adminAdicionarFeedback",
        token: getTokenInter(),
        autor,
        legenda,
        fileName: file.name,
        mimeType: file.type || "image/jpeg",
        base64
      });
      if (!res.sucesso) throw new Error(res.erro);
      document.getElementById("admFbAutor").value = "";
      document.getElementById("admFbLegenda").value = "";
      input.value = "";
      SoundFX.play("success");
      mostrarToast("Feedback adicionado e publicado!", "sucesso");
      carregarFeedbacksAdmin();
    } catch (err) {
      SoundFX.play("error");
      mostrarToast("Erro: " + err.message, "erro");
    } finally {
      btn.disabled = false;
      btn.textContent = "Adicionar Feedback";
    }
  }

  async function editarFeedback(id) {
    const fb = feedbacksCache.find(f => f.id === id);
    if (!fb) return;
    const novoAutor = prompt("Autor / @ (opcional):", fb.autor || "");
    if (novoAutor === null) return;
    const novaLegenda = prompt("Legenda (opcional):", fb.legenda || "");
    if (novaLegenda === null) return;

    try {
      await postApi(API_URL_INTER, {
        action: "adminEditarFeedback",
        token: getTokenInter(),
        id,
        autor: novoAutor.trim(),
        legenda: novaLegenda.trim()
      });
      SoundFX.play("success");
      mostrarToast("Feedback atualizado!", "sucesso");
      carregarFeedbacksAdmin();
    } catch (err) {
      mostrarToast("Erro ao editar: " + err.message, "erro");
    }
  }

  function excluirFeedback(id) {
    pedirConfirmacao({
      titulo: "Excluir feedback?",
      mensagem: "O feedback será removido da página pública e a imagem enviada para a lixeira do Drive.",
      textoBotao: "Excluir",
      perigoso: true,
      onConfirm: async () => {
        try {
          await postApi(API_URL_INTER, { action: "adminExcluirFeedback", token: getTokenInter(), id });
          SoundFX.play("click");
          mostrarToast("Feedback excluído.", "aviso");
          carregarFeedbacksAdmin();
        } catch (err) {
          mostrarToast("Erro ao excluir: " + err.message, "erro");
        }
      }
    });
  }

  /* ==========================================
     4. NOSSA EQUIPE
     ========================================== */
  function normalizarLinkX(valor) {
    const raw = String(valor || "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    const handle = raw.replace(/^@/, "").replace(/^\/+/, "");
    return handle ? `https://x.com/${handle}` : "";
  }

  async function carregarEquipeAdmin() {
    const lista = document.getElementById("admListaEquipe");
    lista.innerHTML = `<div class="p-6 text-center text-xs text-soft-muted">Carregando equipe...</div>`;
    try {
      const res = await postApi(API_URL_INTER, { action: "adminListarEquipe", token: getTokenInter() });
      equipeCache = res.equipe || [];
      if (equipeCache.length === 0) {
        lista.innerHTML = `<div class="p-6 text-center text-xs text-soft-muted bg-soft-bg rounded-2xl">Nenhum integrante cadastrado ainda. Use o formulário acima para adicionar!</div>`;
        return;
      }
      lista.innerHTML = equipeCache.map((m, idx) => {
        const handleX = m.twitterUrl ? m.twitterUrl.replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, "@").replace(/\/$/, "") : "";
        return `
        <div class="bg-white rounded-2xl border border-soft-border p-3.5 flex items-center justify-between gap-3 shadow-card">
          <div class="flex items-center gap-3 min-w-0">
            ${m.fotoUrl
              ? `<img src="${m.fotoUrl}" alt="${m.nome}" class="w-12 h-12 rounded-full object-cover border border-soft-pink-border shrink-0">`
              : `<div class="w-12 h-12 rounded-full bg-soft-pink-soft border border-soft-pink-border flex items-center justify-center shrink-0">${SOFT_ICONS.user}</div>`}
            <div class="min-w-0">
              <p class="font-display text-sm font-semibold text-soft-ink truncate">${m.nome}</p>
              <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                ${m.funcao ? `<span class="text-[11px] font-bold text-soft-pink-deep truncate">${m.funcao}</span>` : ``}
                ${handleX ? `<span class="text-[10px] font-bold text-soft-blue-deep bg-soft-blue-soft border border-soft-blue-border px-2 py-0.5 rounded-full truncate">${handleX}</span>` : `<span class="text-[10px] font-semibold text-soft-faint">Sem link do X</span>`}
              </div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="AdminPanel.moverMembro(${idx}, -1)" ${idx === 0 ? "disabled" : ""} class="w-7 h-7 rounded-lg bg-soft-bg border border-soft-border text-xs font-bold disabled:opacity-30 cursor-pointer" title="Subir">↑</button>
            <button type="button" onclick="AdminPanel.moverMembro(${idx}, 1)" ${idx === equipeCache.length - 1 ? "disabled" : ""} class="w-7 h-7 rounded-lg bg-soft-bg border border-soft-border text-xs font-bold disabled:opacity-30 cursor-pointer" title="Descer">↓</button>
            <button type="button" onclick="AdminPanel.prepararEdicaoMembro('${m.id}')" class="text-[11px] font-bold bg-soft-blue-soft text-soft-blue-deep px-2.5 py-1.5 rounded-xl cursor-pointer">Editar</button>
            <button type="button" onclick="AdminPanel.excluirMembro('${m.id}', '${m.nome.replace(/'/g, "\\'")}')" class="text-[11px] font-bold bg-soft-pink-soft text-soft-pink-deep px-2.5 py-1.5 rounded-xl cursor-pointer">Remover</button>
          </div>
        </div>`;
      }).join("");
    } catch (err) {
      lista.innerHTML = `<div class="p-6 text-center text-xs font-bold text-soft-pink-deep">Erro: ${err.message}</div>`;
    }
  }

  function prepararEdicaoMembro(id) {
    const m = equipeCache.find(x => x.id === id);
    if (!m) return;
    document.getElementById("admEqId").value = m.id;
    document.getElementById("admEqNome").value = m.nome;
    document.getElementById("admEqFuncao").value = m.funcao;
    document.getElementById("admEqTwitter").value = m.twitterUrl || "";
    document.getElementById("admEqDesc").value = m.descricao;
    document.getElementById("btnAdmSalvarEq").textContent = "Salvar Alterações";
    document.getElementById("admEqNome").focus();
  }

  function limparFormMembro() {
    document.getElementById("admEqId").value = "";
    document.getElementById("admEqNome").value = "";
    document.getElementById("admEqFuncao").value = "";
    document.getElementById("admEqTwitter").value = "";
    document.getElementById("admEqDesc").value = "";
    document.getElementById("admEqFoto").value = "";
    document.getElementById("btnAdmSalvarEq").textContent = "Adicionar Integrante";
  }

  async function salvarMembroEquipe() {
    const id = document.getElementById("admEqId").value;
    const nome = (document.getElementById("admEqNome").value || "").trim();
    const funcao = (document.getElementById("admEqFuncao").value || "").trim();
    const twitterUrl = normalizarLinkX(document.getElementById("admEqTwitter").value);
    const descricao = (document.getElementById("admEqDesc").value || "").trim();
    const fotoInput = document.getElementById("admEqFoto");
    const btn = document.getElementById("btnAdmSalvarEq");

    if (!nome) { mostrarToast("Informe o nome do integrante.", "aviso"); return; }

    btn.disabled = true;
    btn.textContent = "Salvando...";
    try {
      const payload = {
        action: "adminSalvarMembroEquipe",
        token: getTokenInter(),
        id,
        nome,
        funcao,
        twitterUrl,
        descricao
      };
      if (fotoInput.files && fotoInput.files.length > 0) {
        const f = fotoInput.files[0];
        payload.base64 = await lerArquivoBase64(f);
        payload.fileName = f.name;
        payload.mimeType = f.type || "image/jpeg";
      }
      const res = await postApi(API_URL_INTER, payload);
      if (!res.sucesso) throw new Error(res.erro);
      limparFormMembro();
      SoundFX.play("success");
      mostrarToast("Integrante salvo com sucesso!", "sucesso");
      carregarEquipeAdmin();
    } catch (err) {
      SoundFX.play("error");
      mostrarToast("Erro ao salvar: " + err.message, "erro");
    } finally {
      btn.disabled = false;
      if (!document.getElementById("admEqId").value) btn.textContent = "Adicionar Integrante";
    }
  }

  async function moverMembro(idx, direcao) {
    const novoIdx = idx + direcao;
    if (novoIdx < 0 || novoIdx >= equipeCache.length) return;
    const copia = [...equipeCache];
    const [movido] = copia.splice(idx, 1);
    copia.splice(novoIdx, 0, movido);
    try {
      await postApi(API_URL_INTER, {
        action: "adminReordenarEquipe",
        token: getTokenInter(),
        ids: copia.map(m => m.id)
      });
      SoundFX.play("filter");
      carregarEquipeAdmin();
    } catch (err) {
      mostrarToast("Erro ao reordenar: " + err.message, "erro");
    }
  }

  function excluirMembro(id, nome) {
    pedirConfirmacao({
      titulo: "Remover integrante?",
      mensagem: `"${nome}" será removido(a) da página Nossa equipe.`,
      textoBotao: "Remover",
      perigoso: true,
      onConfirm: async () => {
        try {
          await postApi(API_URL_INTER, { action: "adminExcluirMembroEquipe", token: getTokenInter(), id });
          SoundFX.play("click");
          mostrarToast("Integrante removido.", "aviso");
          carregarEquipeAdmin();
        } catch (err) {
          mostrarToast("Erro ao remover: " + err.message, "erro");
        }
      }
    });
  }

  /* ==========================================
     5. LOGS ADMINISTRATIVOS
     ========================================== */
  async function carregarLogsAdmin() {
    const box = document.getElementById("admListaLogs");
    box.innerHTML = `<div class="p-6 text-center text-xs text-soft-muted">Carregando histórico...</div>`;
    try {
      const res = await postApi(API_URL_INTER, { action: "adminListarLogs", token: getTokenInter() });
      const logs = res.logs || [];
      if (logs.length === 0) {
        box.innerHTML = `<div class="p-6 text-center text-xs text-soft-muted">Nenhuma ação registrada ainda.</div>`;
        return;
      }
      box.innerHTML = logs.map(l => `
        <div class="bg-white rounded-2xl border border-soft-border px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
          <div>
            <span class="font-bold text-soft-pink-deep">${l.acao}</span>
            <span class="text-soft-muted"> • ${l.detalhes}</span>
          </div>
          <span class="text-[11px] text-soft-faint font-semibold shrink-0">${l.admin} • ${l.dataHora}</span>
        </div>`).join("");
    } catch (err) {
      box.innerHTML = `<div class="p-6 text-center text-xs font-bold text-soft-pink-deep">Erro: ${err.message}</div>`;
    }
  }

  /* ==========================================
     6. ACESSOS / STAFF
     ========================================== */
  async function carregarUsuariosAdmin() {
    const box = document.getElementById("admListaUsuarios");
    if (!box) return;
    box.innerHTML = `<div class="p-6 text-center text-xs text-soft-muted">Carregando acessos...</div>`;
    try {
      const res = await postApi(API_URL_INTER, { action: "adminListarUsuarios", token: getTokenInter() });
      const lista = res.usuarios || [];
      box.innerHTML = lista.map(u => `
        <div class="bg-white rounded-2xl border border-soft-border px-4 py-3 flex items-center justify-between gap-3 shadow-card">
          <div>
            <p class="font-display text-sm font-semibold text-soft-ink">${u.nome} <span class="text-xs font-normal text-soft-faint">(@${u.usuario})</span></p>
            <span class="text-[10px] font-bold text-soft-pink-deep bg-soft-pink-soft border border-soft-pink-border px-2 py-0.5 rounded-full">${u.cargo}</span>
          </div>
          <button type="button" onclick="AdminPanel.excluirUsuarioAdmin('${u.usuario}')" class="text-[11px] font-bold bg-soft-pink-soft text-soft-pink-deep px-3 py-1.5 rounded-xl cursor-pointer">Remover</button>
        </div>`).join("");
    } catch (err) {
      box.innerHTML = `<div class="p-6 text-center text-xs font-bold text-soft-pink-deep">Erro: ${err.message}</div>`;
    }
  }

  async function salvarUsuarioAdmin() {
    const usuario = (document.getElementById("admUsrLogin").value || "").trim();
    const nome = (document.getElementById("admUsrNome").value || "").trim();
    const cargo = (document.getElementById("admUsrCargo").value || "").trim() || "Staff";
    const senha = document.getElementById("admUsrSenha").value || "";
    const btn = document.getElementById("btnAdmSalvarUsr");

    if (!usuario) { mostrarToast("Informe o usuário.", "aviso"); return; }

    btn.disabled = true;
    btn.textContent = "Salvando...";
    try {
      const res = await postApi(API_URL_INTER, {
        action: "adminSalvarUsuario",
        token: getTokenInter(),
        usuario, nome: nome || usuario, cargo, senha
      });
      if (!res.sucesso) throw new Error(res.erro);
      document.getElementById("admUsrLogin").value = "";
      document.getElementById("admUsrNome").value = "";
      document.getElementById("admUsrCargo").value = "";
      document.getElementById("admUsrSenha").value = "";
      SoundFX.play("success");
      mostrarToast("Acesso salvo com sucesso!", "sucesso");
      carregarUsuariosAdmin();
    } catch (err) {
      SoundFX.play("error");
      mostrarToast("Erro: " + err.message, "erro");
    } finally {
      btn.disabled = false;
      btn.textContent = "Salvar Acesso";
    }
  }

  function excluirUsuarioAdmin(usuario) {
    pedirConfirmacao({
      titulo: "Remover acesso?",
      mensagem: `O usuário "${usuario}" não poderá mais entrar no Painel Administrativo.`,
      textoBotao: "Remover acesso",
      perigoso: true,
      onConfirm: async () => {
        try {
          const res = await postApi(API_URL_INTER, { action: "adminExcluirUsuario", token: getTokenInter(), usuario });
          if (!res.sucesso) throw new Error(res.erro);
          SoundFX.play("click");
          mostrarToast("Acesso removido.", "aviso");
          carregarUsuariosAdmin();
        } catch (err) {
          mostrarToast("Erro: " + err.message, "erro");
        }
      }
    });
  }

  return {
    abrir, fazerLogin, sair, trocarAba, executarConfirmacao,
    carregarComprovantes, visualizarComprovante, aprovarComprovante, rejeitarComprovante,
    inicializarAbaFotos, carregarFotosCegAdmin, enviarFotoCeg, renomearFotoCeg, excluirFotoCeg,
    carregarFeedbacksAdmin, adicionarFeedback, editarFeedback, excluirFeedback,
    carregarEquipeAdmin, prepararEdicaoMembro, limparFormMembro, salvarMembroEquipe, moverMembro, excluirMembro,
    carregarLogsAdmin,
    carregarUsuariosAdmin, salvarUsuarioAdmin, excluirUsuarioAdmin
  };
})();

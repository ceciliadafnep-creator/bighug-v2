/* Lógica Principal: Consulta, Navegação entre Páginas, Filtros, Paginação, Pagamentos, Envio e Conteúdo Público */
let cacheDados = [];
let listaFiltradaAtual = [];
let filtroAtual = "todos";
let paginaAtual = 1;
let todosExpandidos = false;
let ultimoTotalCarrinho = 0;
let transicaoGradeTimer = null;
let previewComprovanteDataUrl = null;
let paginaInternaAtual = null;
let feedbacksPublicosCache = [];

document.addEventListener("DOMContentLoaded", () => {
  const mapaFiltroIcones = {
    todos: SOFT_ICONS.bag,
    nacionais: SOFT_ICONS.house,
    inters: SOFT_ICONS.plane,
    pendentes: SOFT_ICONS.clock,
    nagom: SOFT_ICONS.parcel,
    recebidos: SOFT_ICONS.truck
  };
  Object.keys(mapaFiltroIcones).forEach(k => {
    const el = document.getElementById(`icon-filtro-${k}`);
    if (el) el.innerHTML = mapaFiltroIcones[k];
  });

  SoundFX.init();
  configurarGestosLightbox();
});

/* Atalhos de teclado globais */
document.addEventListener("keydown", (e) => {
  const lb = document.getElementById("lightboxOverlay");
  if (lb && !lb.classList.contains("hidden")) {
    if (e.key === "Escape") fecharLightbox();
    else if (e.key === "ArrowRight") navegarLightbox(1);
    else if (e.key === "ArrowLeft") navegarLightbox(-1);
    else if (e.key === "+" || e.key === "=") ajustarZoomLightbox(0.5);
    else if (e.key === "-") ajustarZoomLightbox(-0.5);
    else if (e.key === "0") resetarZoomLightbox();
    return;
  }

  if (e.key === "Escape") {
    fecharModalPagamento();
    fecharModalFoto();
    fecharModalEnvio();
    fecharModalSuave("modalAdminLogin");
    fecharModalSuave("modalAdminConfirm");
    fecharModalSuave("modalVerComprovante");
  }
});

/* ==========================================
   NAVEGAÇÃO ENTRE PÁGINAS INTERNAS (SPA)
   ========================================== */
async function abrirPaginaInterna(pagina) {
  SoundFX.play("click");

  const hero = document.getElementById("heroSection");
  const estadoInicial = document.getElementById("estadoInicial");
  const paginaInterna = document.getElementById("paginaInterna");
  const painelAdmin = document.getElementById("painelAdmin");
  const views = ["repasses", "equipe", "feedbacks"];

  if (painelAdmin && !painelAdmin.classList.contains("hidden")) {
    painelAdmin.classList.add("hidden");
  }
  if (hero && !hero.classList.contains("hidden")) {
    hero.classList.add("is-leaving");
  }
  if (estadoInicial && !estadoInicial.classList.contains("hidden")) {
    estadoInicial.classList.add("is-leaving");
  }

  await aguardar(180);

  if (hero) {
    hero.classList.add("hidden");
    hero.classList.remove("is-leaving");
  }
  if (estadoInicial) {
    estadoInicial.classList.add("hidden");
    estadoInicial.classList.remove("is-leaving");
  }

  views.forEach(v => {
    const el = document.getElementById(`view-${v}`);
    if (el) el.classList.toggle("hidden", v !== pagina);
  });

  paginaInternaAtual = pagina;

  if (paginaInterna) {
    paginaInterna.classList.remove("hidden", "is-leaving");
    const cards = paginaInterna.querySelectorAll(`#view-${pagina} .ceg-card-enter`);
    cards.forEach((c) => {
      c.style.animation = "none";
      void c.offsetWidth;
      c.style.animation = "";
    });
  }

  if (pagina === "equipe") carregarEquipePublica();
  if (pagina === "feedbacks") carregarFeedbacksPublicos();

  window.scrollTo({ top: 0, behavior: prefereMovimentoReduzido() ? "auto" : "smooth" });
}

/* ==========================================
   VOLTAR À TELA INICIAL / NOVA CONSULTA
   ========================================== */
async function voltarParaInicio() {
  const hero = document.getElementById("heroSection");
  const estadoInicial = document.getElementById("estadoInicial");
  const paginaInterna = document.getElementById("paginaInterna");
  const painelAdmin = document.getElementById("painelAdmin");
  const barraVoltar = document.getElementById("barraVoltarResultados");
  const painelResumo = document.getElementById("painelResumo");
  const resultadosDiv = document.getElementById("resultados");
  const paginacaoContainer = document.getElementById("paginacaoContainer");
  const inputEl = document.getElementById("userInput");

  const jaNoInicio =
    hero && !hero.classList.contains("hidden") &&
    estadoInicial && !estadoInicial.classList.contains("hidden") &&
    (!paginaInterna || paginaInterna.classList.contains("hidden")) &&
    (!painelAdmin || painelAdmin.classList.contains("hidden"));

  if (jaNoInicio) {
    window.scrollTo({ top: 0, behavior: prefereMovimentoReduzido() ? "auto" : "smooth" });
    return;
  }

  SoundFX.play("back");

  if (painelAdmin && !painelAdmin.classList.contains("hidden")) {
    painelAdmin.classList.add("is-leaving");
  }
  if (paginaInterna && !paginaInterna.classList.contains("hidden")) {
    paginaInterna.classList.add("is-leaving");
  }
  if (barraVoltar && !barraVoltar.classList.contains("hidden")) {
    barraVoltar.classList.add("is-leaving");
  }
  if (painelResumo && !painelResumo.classList.contains("hidden")) {
    painelResumo.classList.add("is-leaving");
  }
  if (paginacaoContainer && !paginacaoContainer.classList.contains("hidden")) {
    paginacaoContainer.classList.add("is-leaving");
  }

  const cardsAtuais = resultadosDiv.querySelectorAll(".ceg-card, [data-empty-state]");
  cardsAtuais.forEach((card, i) => {
    card.style.setProperty("--exit-delay", `${Math.min(i * 18, 90)}ms`);
    card.classList.add("ceg-card-exit");
  });

  await aguardar(220);

  if (painelAdmin) {
    painelAdmin.classList.add("hidden");
    painelAdmin.classList.remove("is-leaving");
  }
  if (paginaInterna) {
    paginaInterna.classList.add("hidden");
    paginaInterna.classList.remove("is-leaving");
  }
  paginaInternaAtual = null;

  if (barraVoltar) {
    barraVoltar.classList.add("hidden");
    barraVoltar.classList.remove("is-leaving");
  }
  if (painelResumo) {
    painelResumo.classList.add("hidden");
    painelResumo.classList.remove("is-leaving");
  }
  if (paginacaoContainer) {
    paginacaoContainer.classList.add("hidden");
    paginacaoContainer.classList.remove("is-leaving");
  }
  alternarBannerNaGom(false);
  resultadosDiv.innerHTML = "";

  if (hero) {
    hero.classList.remove("hidden", "is-leaving");
  }

  if (estadoInicial) {
    estadoInicial.classList.remove("hidden", "is-leaving");
    const cardsIniciais = estadoInicial.querySelectorAll(".welcome-card-anim");
    cardsIniciais.forEach((c, idx) => {
      c.style.setProperty("--delay", `${idx * 55}ms`);
      c.style.animation = "none";
      void c.offsetWidth;
      c.style.animation = "";
    });
  }

  window.scrollTo({ top: 0, behavior: prefereMovimentoReduzido() ? "auto" : "smooth" });

  if (inputEl) {
    inputEl.value = "";
    setTimeout(() => inputEl.focus(), 180);
  }
}

/* ==========================================
   AGRUPAMENTO & CONSULTA ÀS PLANILHAS
   ========================================== */
function agruparInternacionais(lista) {
  const nacionais = [];
  const intersMapa = {};

  lista.forEach(item => {
    if (item.tipo !== "inter") {
      nacionais.push(item);
    } else {
      const chave = item.ceg;
      if (!intersMapa[chave]) {
        intersMapa[chave] = {
          ...item,
          subItens: [{
            nomeItem: item.item,
            parcelas: item.parcelas || [],
            resumoPago: item.resumoPago
          }]
        };
      } else {
        intersMapa[chave].subItens.push({
          nomeItem: item.item,
          parcelas: item.parcelas || [],
          resumoPago: item.resumoPago
        });

        if (item.resumoPago !== "Pago") {
          intersMapa[chave].resumoPago = "A pagar";
        }
        if (item.statusEnvio === "solicitar") {
          intersMapa[chave].statusEnvio = "solicitar";
        } else if (item.statusEnvio === "solicitado" && intersMapa[chave].statusEnvio !== "solicitar") {
          intersMapa[chave].statusEnvio = "solicitado";
        }
      }
    }
  });

  const intersAgrupadas = Object.values(intersMapa).map(grupo => {
    const qtd = grupo.subItens.length;
    const nomesArray = grupo.subItens.map(s => s.nomeItem);

    let resumoItens = "";
    if (qtd <= 2) {
      resumoItens = `${qtd} ${qtd === 1 ? 'item' : 'itens'} (${nomesArray.join(", ")})`;
    } else {
      const primeiros = nomesArray.slice(0, 2).join(", ");
      resumoItens = `${qtd} itens (${primeiros} ...)`;
    }

    grupo.itemResumo = resumoItens;
    grupo.parcelas = grupo.subItens.flatMap(s => s.parcelas);
    return grupo;
  });

  return [...nacionais, ...intersAgrupadas];
}

function calcularResumoQtdItens(item) {
  if (item.tipo === "inter" && item.subItens && item.subItens.length > 0) {
    const qtd = item.subItens.length;
    const nomes = item.subItens.map(s => s.nomeItem);
    const listaCurta = qtd <= 2 ? nomes.join(", ") : `${nomes.slice(0, 2).join(", ")} +${qtd - 2}`;
    return {
      qtdTexto: `${qtd} ${qtd === 1 ? "item" : "itens"}`,
      descricao: listaCurta
    };
  }

  const raw = String(item.item || "").trim();
  if (/^\d+(?:(?:\s*,\s*|\s+e\s+)\d+)*$/i.test(raw)) {
    const partes = raw.split(/\s*,\s*|\s+e\s+/i).filter(Boolean);
    const qtd = partes.length;
    return {
      qtdTexto: `${qtd} ${qtd === 1 ? "item" : "itens"}`,
      descricao: raw
    };
  }

  return {
    qtdTexto: "Itens",
    descricao: raw || "—"
  };
}

function atualizarContadoresFiltros() {
  const contadores = {
    todos: cacheDados.length,
    nacionais: cacheDados.filter(i => i.tipo === "nacional").length,
    inters: cacheDados.filter(i => i.tipo === "inter").length,
    pendentes: cacheDados.filter(i => i.resumoPago !== "Pago").length,
    nagom: cacheDados.filter(i => i.statusEnvio === "solicitar" || i.statusEnvio === "solicitado").length,
    recebidos: cacheDados.filter(i => i.statusEnvio === "recebido").length
  };
  Object.keys(contadores).forEach(chave => {
    const el = document.getElementById(`count-${chave}`);
    if (el) el.textContent = contadores[chave];
  });
}

async function buscarItens() {
  const inputEl = document.getElementById("userInput");
  const input = inputEl.value.trim();
  const resultadosDiv = document.getElementById("resultados");
  const loading = document.getElementById("loading");
  const painelResumo = document.getElementById("painelResumo");
  const barraVoltar = document.getElementById("barraVoltarResultados");
  const textoUsuario = document.getElementById("textoUsuarioConsultado");
  const estadoInicial = document.getElementById("estadoInicial");
  const paginaInterna = document.getElementById("paginaInterna");
  const painelAdmin = document.getElementById("painelAdmin");
  const paginacaoContainer = document.getElementById("paginacaoContainer");
  const btnBuscar = document.getElementById("btnBuscar");

  if (!input) {
    SoundFX.play("error");
    acionarShake(document.getElementById("searchBoxWrapper"));
    mostrarToast("Digite o seu @ para consultar seus itens.", "aviso");
    inputEl.focus();
    return;
  }

  SoundFX.play("click");

  if (painelAdmin && !painelAdmin.classList.contains("hidden")) {
    painelAdmin.classList.add("hidden");
  }
  if (paginaInterna && !paginaInterna.classList.contains("hidden")) {
    paginaInterna.classList.add("hidden");
  }
  if (estadoInicial && !estadoInicial.classList.contains("hidden")) {
    estadoInicial.classList.add("is-leaving");
  }
  if (barraVoltar && !barraVoltar.classList.contains("hidden")) {
    barraVoltar.classList.add("is-leaving");
  }
  if (!painelResumo.classList.contains("hidden")) {
    painelResumo.classList.add("is-leaving");
  }
  if (!paginacaoContainer.classList.contains("hidden")) {
    paginacaoContainer.classList.add("is-leaving");
  }

  if (btnBuscar) {
    btnBuscar.disabled = true;
    btnBuscar.innerHTML = `<svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.6" stroke-opacity="0.3"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>Buscando...</span>`;
  }

  await aguardar(160);

  if (estadoInicial) {
    estadoInicial.classList.add("hidden");
    estadoInicial.classList.remove("is-leaving");
  }
  if (barraVoltar) {
    barraVoltar.classList.add("hidden");
    barraVoltar.classList.remove("is-leaving");
  }
  painelResumo.classList.add("hidden");
  painelResumo.classList.remove("is-leaving");
  paginacaoContainer.classList.add("hidden");
  paginacaoContainer.classList.remove("is-leaving");
  alternarBannerNaGom(false);
  resultadosDiv.innerHTML = "";

  loading.classList.remove("hidden", "is-leaving");

  try {
    const requisicoes = [
      fetch(`${API_URL_NACIONAL}?user=${encodeURIComponent(input)}&t=${Date.now()}`, { method: "GET", redirect: "follow" })
        .then(r => r.json())
        .then(d => Array.isArray(d) ? d.map(item => ({ ...item, tipo: "nacional" })) : [])
        .catch(() => [])
    ];

    if (API_URL_INTER && API_URL_INTER.startsWith("https://")) {
      requisicoes.push(
        fetch(`${API_URL_INTER}?user=${encodeURIComponent(input)}&t=${Date.now()}`, { method: "GET", redirect: "follow" })
          .then(r => r.json())
          .then(d => Array.isArray(d) ? d.map(item => ({ ...item, tipo: "inter" })) : [])
          .catch(() => [])
      );
    }

    const resultados = await Promise.all(requisicoes);
    const dadosBrutos = resultados.flat();
    const dados = agruparInternacionais(dadosBrutos);

    dados.sort((a, b) => {
      const getPrioridade = (item) => {
        const temVencida = item.parcelas && item.parcelas.some(p => p.vencida && !p.pago);
        if (temVencida) return 1;
        if (item.resumoPago !== "Pago") return 2;
        return 3;
      };
      return getPrioridade(a) - getPrioridade(b);
    });

    cacheDados = dados;
    todosExpandidos = false;

    loading.classList.add("is-leaving");
    await aguardar(180);
    loading.classList.add("hidden");
    loading.classList.remove("is-leaving");

    if (textoUsuario) textoUsuario.textContent = input;
    if (barraVoltar) barraVoltar.classList.remove("hidden");

    if (dados.length === 0) {
      resultadosDiv.innerHTML = `
        <div data-empty-state class="col-span-full ceg-card-enter bg-white p-10 rounded-[28px] text-center border border-soft-border shadow-card" style="--delay: 0ms;">
          <div class="w-14 h-14 rounded-2xl bg-soft-pink-soft border border-soft-pink-border flex items-center justify-center mx-auto mb-3.5 success-pop">
            <svg class="w-7 h-7" viewBox="0 0 28 28" fill="none">
              <rect x="4.5" y="10.5" width="19" height="12.5" rx="3" fill="#FFC4CF" stroke="#7A4E63" stroke-width="1.5"/>
              <path d="M3.5 10.5C3.5 9.1 4.6 8 6 8H22C23.4 8 24.5 9.1 24.5 10.5V11.5H3.5V10.5Z" fill="#FFF2CC" stroke="#7A4E63" stroke-width="1.5"/>
              <circle cx="11.2" cy="16.2" r="1.2" fill="#7A4E63"/>
              <circle cx="16.8" cy="16.2" r="1.2" fill="#7A4E63"/>
              <path d="M12.5 19.6C13.2 18.7 14.8 18.7 15.5 19.6" stroke="#7A4E63" stroke-width="1.4" stroke-linecap="round"/>
            </svg>
          </div>
          <h3 class="font-display text-lg font-semibold text-soft-ink">Nenhuma caixinha encontrada</h3>
          <p class="text-sm text-soft-muted mt-1 max-w-md mx-auto">
            Não localizamos itens para <strong class="text-soft-pink-deep">${input}</strong>. Verifique se o @ foi digitado exatamente como está na planilha.
          </p>
        </div>`;
      return;
    }

    const total = dados.length;
    const quitadas = dados.filter(i => i.resumoPago === "Pago").length;

    let somaTotalPendentes = 0;
    dados.forEach(item => {
      if (item.parcelas && Array.isArray(item.parcelas)) {
        item.parcelas.forEach(p => {
          if (!p.pago && p.valor) {
            let numLimpo = String(p.valor)
              .replace(/[^\d,.-]/g, "")
              .replace(/\./g, "")
              .replace(",", ".");
            let valorNum = parseFloat(numLimpo);
            if (!isNaN(valorNum)) {
              somaTotalPendentes += valorNum;
            }
          }
        });
      }
    });

    SoundFX.play("loaded");
    painelResumo.classList.remove("hidden");
    atualizarContadoresFiltros();
    animarEntradaPainelResumo();

    const elTotal = document.getElementById("statTotalCegs");
    const elQuit = document.getElementById("statQuitadas");
    const elPend = document.getElementById("statPendentes");

    animarNumero(elTotal, 0, total, null, 600, () => acionarPopIndicador(elTotal));
    setTimeout(() => {
      animarNumero(elQuit, 0, quitadas, null, 620, () => acionarPopIndicador(elQuit));
    }, 85);
    setTimeout(() => {
      animarNumero(
        elPend,
        0,
        somaTotalPendentes,
        v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
        700,
        () => acionarPopIndicador(elPend)
      );
    }, 170);

    atualizarBotaoExpandir(false);
    filtrarResultados("todos", true, 220, true);
  } catch (erro) {
    console.error(erro);
    SoundFX.play("error");
    loading.classList.add("is-leaving");
    await aguardar(160);
    loading.classList.add("hidden");
    loading.classList.remove("is-leaving");

    if (barraVoltar) barraVoltar.classList.remove("hidden");
    resultadosDiv.innerHTML = `
      <div data-empty-state class="col-span-full anim-shake bg-white p-8 rounded-[28px] text-center border border-soft-pink-border shadow-card">
        <div class="w-12 h-12 rounded-2xl bg-soft-pink-soft border border-soft-pink-border flex items-center justify-center mx-auto mb-3">
          ${SOFT_ICONS.alert}
        </div>
        <h3 class="font-display text-base font-semibold text-soft-ink">Erro ao conectar com a planilha</h3>
        <p class="text-xs text-soft-muted mt-1 max-w-md mx-auto">Verifique sua conexão ou se publicou uma "Nova versão" em Gerenciar implantações.</p>
      </div>`;
    mostrarToast("Não foi possível conectar com as planilhas.", "erro");
  } finally {
    if (btnBuscar) {
      btnBuscar.disabled = false;
      btnBuscar.innerHTML = `<span>Consultar</span><svg class="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1 shrink-0" viewBox="0 0 20 20" fill="none"><path d="M4.5 10H15.5M15.5 10L11 5.5M15.5 10L11 14.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
  }
}

/* ==========================================
   FILTROS & PAGINAÇÃO
   ========================================== */
function filtrarResultados(filtro, imediato = false, atrasoInicialCards = 0, silencioso = false) {
  if (!silencioso) SoundFX.play("filter");

  filtroAtual = filtro;
  paginaAtual = 1;
  todosExpandidos = false;
  atualizarBotaoExpandir(false);

  const estilosFiltro = {
    todos: {
      ativo: "is-active-filter bg-soft-pink text-white border-soft-pink shadow-soft-btn",
      inativo: "bg-soft-bg hover:bg-soft-pink-soft text-soft-muted hover:text-soft-pink-deep border-transparent hover:border-soft-pink-border",
      badgeAtivo: "bg-white/25 text-white",
      badgeInativo: "bg-white text-soft-muted border border-soft-border"
    },
    nacionais: {
      ativo: "is-active-filter bg-soft-blue text-white border-soft-blue shadow-[0_6px_16px_-6px_rgba(107,174,227,0.55)]",
      inativo: "bg-soft-bg hover:bg-soft-blue-soft text-soft-muted hover:text-soft-blue-deep border-transparent hover:border-soft-blue-border",
      badgeAtivo: "bg-white/25 text-white",
      badgeInativo: "bg-white text-soft-muted border border-soft-border"
    },
    inters: {
      ativo: "is-active-filter bg-soft-lilac text-white border-soft-lilac shadow-[0_6px_16px_-6px_rgba(158,122,232,0.55)]",
      inativo: "bg-soft-bg hover:bg-soft-lilac-soft text-soft-muted hover:text-soft-lilac-deep border-transparent hover:border-soft-lilac-border",
      badgeAtivo: "bg-white/25 text-white",
      badgeInativo: "bg-white text-soft-muted border border-soft-border"
    },
    pendentes: {
      ativo: "is-active-filter bg-soft-yellow text-white border-soft-yellow shadow-[0_6px_16px_-6px_rgba(230,167,60,0.5)]",
      inativo: "bg-soft-bg hover:bg-soft-yellow-soft text-soft-muted hover:text-soft-yellow-deep border-transparent hover:border-soft-yellow-border",
      badgeAtivo: "bg-white/25 text-white",
      badgeInativo: "bg-white text-soft-muted border border-soft-border"
    },
    nagom: {
      ativo: "is-active-filter bg-soft-pink-deep text-white border-soft-pink-deep shadow-soft-btn",
      inativo: "bg-soft-bg hover:bg-soft-pink-soft text-soft-muted hover:text-soft-pink-deep border-transparent hover:border-soft-pink-border",
      badgeAtivo: "bg-white/25 text-white",
      badgeInativo: "bg-white text-soft-muted border border-soft-border"
    },
    recebidos: {
      ativo: "is-active-filter bg-soft-mint text-white border-soft-mint shadow-[0_6px_16px_-6px_rgba(66,186,143,0.5)]",
      inativo: "bg-soft-bg hover:bg-soft-mint-soft text-soft-muted hover:text-soft-mint-deep border-transparent hover:border-soft-mint-border",
      badgeAtivo: "bg-white/25 text-white",
      badgeInativo: "bg-white text-soft-muted border border-soft-border"
    }
  };

  Object.keys(estilosFiltro).forEach(chave => {
    const btn = document.getElementById(`btn-${chave}`);
    const badge = document.getElementById(`count-${chave}`);
    if (!btn) return;
    const ativo = chave === filtro;
    const cfg = estilosFiltro[chave];
    const manterAnimEntrada = btn.classList.contains("filter-pill-enter") ? "filter-pill-enter" : "";
    btn.className = `filtro-btn ${manterAnimEntrada} shrink-0 inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full border cursor-pointer ${ativo ? cfg.ativo : cfg.inativo}`;
    if (badge) {
      badge.className = `text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums transition-colors ${ativo ? cfg.badgeAtivo : cfg.badgeInativo}`;
    }
  });

  let filtrados = cacheDados;
  if (filtro === "nacionais") {
    filtrados = cacheDados.filter(i => i.tipo === "nacional");
  } else if (filtro === "inters") {
    filtrados = cacheDados.filter(i => i.tipo === "inter");
  } else if (filtro === "pendentes") {
    filtrados = cacheDados.filter(i => i.resumoPago !== "Pago");
  } else if (filtro === "nagom") {
    filtrados = cacheDados.filter(i => i.statusEnvio === "solicitar" || i.statusEnvio === "solicitado");
  } else if (filtro === "recebidos") {
    filtrados = cacheDados.filter(i => i.statusEnvio === "recebido");
  }

  listaFiltradaAtual = filtrados;
  alternarBannerNaGom(filtro === "nagom" && filtrados.length > 0);
  transicionarRenderGrade(imediato, false, atrasoInicialCards);
}

function irParaPagina(novaPagina) {
  const totalPaginas = Math.max(1, Math.ceil(listaFiltradaAtual.length / ITENS_POR_PAGINA));
  const destino = Math.min(Math.max(1, novaPagina), totalPaginas);
  if (destino === paginaAtual) return;
  SoundFX.play("filter");
  paginaAtual = destino;
  todosExpandidos = false;
  atualizarBotaoExpandir(false);
  transicionarRenderGrade(false, true, 0);
}

function transicionarRenderGrade(imediato = false, rolarParaTopo = false, atrasoBase = 0) {
  const stage = document.getElementById("resultados");
  if (transicaoGradeTimer) {
    clearTimeout(transicaoGradeTimer);
    transicaoGradeTimer = null;
  }

  const executarEntrada = () => {
    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
    const fim = inicio + ITENS_POR_PAGINA;
    const fatia = listaFiltradaAtual.slice(inicio, fim);

    renderizarCards(fatia, atrasoBase);
    renderizarPaginacao();

    requestAnimationFrame(() => {
      stage.style.minHeight = "";
    });

    if (rolarParaTopo) {
      const painel = document.getElementById("painelResumo");
      if (painel) painel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const cardsAtuais = stage.querySelectorAll(".ceg-card, [data-empty-state]");
  if (imediato || prefereMovimentoReduzido() || cardsAtuais.length === 0) {
    executarEntrada();
    return;
  }

  const alturaAtual = stage.offsetHeight;
  if (alturaAtual > 0) {
    stage.style.minHeight = `${Math.min(alturaAtual, 420)}px`;
  }

  cardsAtuais.forEach((card, i) => {
    card.style.setProperty("--exit-delay", `${Math.min(i * 18, 90)}ms`);
    card.classList.add("ceg-card-exit");
  });

  transicaoGradeTimer = setTimeout(() => {
    transicaoGradeTimer = null;
    executarEntrada();
  }, 220);
}

function renderizarPaginacao() {
  const container = document.getElementById("paginacaoContainer");
  const info = document.getElementById("paginacaoInfo");
  const controles = document.getElementById("paginacaoControles");
  const topoMobile = document.getElementById("resumoPaginaTopo");

  const total = listaFiltradaAtual.length;
  const totalPaginas = Math.ceil(total / ITENS_POR_PAGINA);

  if (topoMobile) {
    topoMobile.textContent = total > 0 ? `${total} ${total === 1 ? "CEG" : "CEGs"}` : "";
  }

  if (totalPaginas <= 1) {
    container.classList.add("hidden");
    return;
  }

  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA + 1;
  const fim = Math.min(paginaAtual * ITENS_POR_PAGINA, total);
  info.textContent = `Mostrando ${inicio}–${fim} de ${total} CEGs`;

  let html = `
    <button
      type="button"
      data-ripple
      onclick="irParaPagina(${paginaAtual - 1})"
      ${paginaAtual === 1 ? "disabled" : ""}
      aria-label="Página anterior"
      class="btn-interactive inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border border-soft-border bg-soft-bg hover:bg-soft-pink-soft hover:text-soft-pink-deep hover:border-soft-pink-border text-soft-ink disabled:opacity-40 disabled:pointer-events-none cursor-pointer">
      <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none"><path d="M12.5 5.5L8 10L12.5 14.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="hidden sm:inline">Anterior</span>
    </button>
  `;

  const paginas = [];
  for (let p = 1; p <= totalPaginas; p++) {
    if (p === 1 || p === totalPaginas || Math.abs(p - paginaAtual) <= 1) {
      paginas.push(p);
    } else if (paginas[paginas.length - 1] !== "...") {
      paginas.push("...");
    }
  }

  paginas.forEach(p => {
    if (p === "...") {
      html += `<span class="px-1 text-xs font-semibold text-soft-faint select-none">…</span>`;
    } else if (p === paginaAtual) {
      html += `
        <button type="button" aria-current="page" class="w-8 h-8 rounded-full font-display text-sm font-medium bg-soft-pink text-white shadow-soft-btn tabular-nums cursor-default success-pop">
          ${p}
        </button>`;
    } else {
      html += `
        <button type="button" data-ripple onclick="irParaPagina(${p})" class="btn-interactive w-8 h-8 rounded-full font-display text-sm font-medium bg-soft-bg hover:bg-soft-pink-soft text-soft-muted hover:text-soft-pink-deep border border-transparent hover:border-soft-pink-border tabular-nums cursor-pointer">
          ${p}
        </button>`;
    }
  });

  html += `
    <button
      type="button"
      data-ripple
      onclick="irParaPagina(${paginaAtual + 1})"
      ${paginaAtual === totalPaginas ? "disabled" : ""}
      aria-label="Próxima página"
      class="btn-interactive inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border border-soft-border bg-soft-bg hover:bg-soft-pink-soft hover:text-soft-pink-deep hover:border-soft-pink-border text-soft-ink disabled:opacity-40 disabled:pointer-events-none cursor-pointer">
      <span class="hidden sm:inline">Próxima</span>
      <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none"><path d="M7.5 5.5L12 10L7.5 14.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
  `;

  controles.innerHTML = html;
  container.classList.remove("hidden");
}

/* ==========================================
   EXPANSÃO DE CARDS
   ========================================== */
function atualizarBotaoExpandir(expandido) {
  const btn = document.getElementById("btnExpandirTodos");
  if (!btn) return;
  btn.innerHTML = expandido
    ? `<svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none"><path d="M6 12L10 8L14 12M6 4L10 8L14 4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Recolher todos</span>`
    : `<svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none"><path d="M6 8L10 4L14 8M6 12L10 16L14 12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Expandir todos</span>`;
}

function alternarCard(elementoGatilho) {
  const card = elementoGatilho.closest(".ceg-card");
  if (!card) return;
  card.classList.toggle("aberto");
  const aberto = card.classList.contains("aberto");
  SoundFX.play(aberto ? "expand" : "collapse");

  const btn = card.querySelector("[data-card-toggle]");
  if (btn) btn.setAttribute("aria-expanded", aberto ? "true" : "false");
  const label = card.querySelector("[data-toggle-label]");
  if (label) label.textContent = aberto ? "Ocultar" : "Detalhes";
}

function alternarTodosCards() {
  todosExpandidos = !todosExpandidos;
  SoundFX.play(todosExpandidos ? "expand" : "collapse");
  const cards = document.querySelectorAll(".ceg-card");
  cards.forEach((card, idx) => {
    const aplicar = () => {
      if (todosExpandidos) card.classList.add("aberto");
      else card.classList.remove("aberto");
      const btn = card.querySelector("[data-card-toggle]");
      if (btn) btn.setAttribute("aria-expanded", todosExpandidos ? "true" : "false");
      const label = card.querySelector("[data-toggle-label]");
      if (label) label.textContent = todosExpandidos ? "Ocultar" : "Detalhes";
    };
    if (prefereMovimentoReduzido()) aplicar();
    else setTimeout(aplicar, Math.min(idx * 35, 210));
  });
  atualizarBotaoExpandir(todosExpandidos);
}

/* ==========================================
   RENDERIZAÇÃO DOS CARDS DE CEG
   ========================================== */
function montarParcelasGrid(parcelas, offsetIndice = 1) {
  if (!parcelas || parcelas.length === 0) return "";
  let html = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">`;

  parcelas.forEach((p, idx) => {
    let corSlip = "";
    let seloStatus = "";
    let clickAttr = "";

    if (p.pago) {
      corSlip = "bg-soft-mint-soft/75 border-soft-mint-border text-soft-ink";
      seloStatus = `
        <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white text-soft-mint-deep border border-soft-mint-border shrink-0">
          ${SOFT_ICONS.check}
          <span>Pago</span>
        </span>`;
    } else if (p.vencida) {
      corSlip = "btn-interactive bg-soft-pink-soft/85 border-soft-pink-border hover:border-soft-pink text-soft-ink cursor-pointer";
      seloStatus = `
        <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white text-soft-pink-deep border border-soft-pink-border shrink-0">
          ${SOFT_ICONS.alert}
          <span>Multa</span>
        </span>`;
      clickAttr = `data-ripple onclick="event.stopPropagation(); abrirModalPagamento()" title="Prazo vencido! Clique para ver dados de pagamento"`;
    } else {
      corSlip = "btn-interactive bg-soft-yellow-soft/90 border-soft-yellow-border hover:border-soft-yellow text-soft-ink cursor-pointer";
      seloStatus = `
        <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white text-soft-yellow-deep border border-soft-yellow-border shrink-0">
          ${SOFT_ICONS.clock}
          <span>A pagar</span>
        </span>`;
      clickAttr = `data-ripple onclick="event.stopPropagation(); abrirModalPagamento()" title="Clique para ver dados de pagamento"`;
    }

    const tituloLower = String(p.titulo).toLowerCase();
    let iconeTopo = SOFT_ICONS.calendar;
    let labelTopo = `Prazo: ${p.prazo}`;

    if (tituloLower.includes("frete inter")) {
      iconeTopo = SOFT_ICONS.plane;
      labelTopo = "Frete Inter";
    } else if (tituloLower.includes("frete")) {
      iconeTopo = SOFT_ICONS.truck;
      labelTopo = "Frete Nacional";
    } else if (tituloLower.includes("taxa")) {
      iconeTopo = SOFT_ICONS.tax;
      labelTopo = "Taxa";
    }

    const sIdx = Math.min(offsetIndice + idx, 7);
    html += `
      <div ${clickAttr} class="expand-stagger border rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 ${corSlip}" style="--stagger-i: ${sIdx};">
        <div class="min-w-0">
          <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-soft-muted truncate">
            ${iconeTopo}
            <span class="truncate">${labelTopo}</span>
          </span>
          <span class="font-display font-medium text-[15px] text-soft-ink tabular-nums block mt-0.5">${p.valor}</span>
        </div>
        ${seloStatus}
      </div>
    `;
  });

  html += `</div>`;
  return html;
}

function renderizarCards(lista, atrasoBase = 0) {
  const resultadosDiv = document.getElementById("resultados");
  resultadosDiv.innerHTML = "";

  if (lista.length === 0) {
    resultadosDiv.innerHTML = `
      <div data-empty-state class="col-span-full ceg-card-enter bg-white p-10 rounded-[28px] text-center border border-soft-border shadow-card" style="--delay: 0ms;">
        <div class="w-14 h-14 rounded-2xl bg-soft-lilac-soft border border-soft-lilac-border flex items-center justify-center mx-auto mb-3 success-pop">
          ${SOFT_ICONS.star}
        </div>
        <p class="font-display font-semibold text-soft-ink text-base">Nenhuma CEG neste filtro</p>
        <p class="text-xs text-soft-muted mt-1">Experimente selecionar outra categoria acima.</p>
      </div>`;
    return;
  }

  lista.forEach((item, index) => {
    const isTudoPago = item.resumoPago === "Pago";
    const temVencida = item.parcelas && item.parcelas.some(p => p.vencida && !p.pago);
    const resumoQtd = calcularResumoQtdItens(item);
    const ehInter = item.tipo === "inter";

    const badgeTipo = ehInter
      ? `<span class="inline-flex items-center gap-1 text-[11px] font-bold text-soft-lilac-deep bg-soft-lilac-soft border border-soft-lilac-border px-2.5 py-0.5 rounded-full">
           <span class="card-icon-react inline-flex">${SOFT_ICONS.plane}</span>
           <span>Inter</span>
         </span>`
      : `<span class="inline-flex items-center gap-1 text-[11px] font-bold text-soft-blue-deep bg-soft-blue-soft border border-soft-blue-border px-2.5 py-0.5 rounded-full">
           <span class="card-icon-react inline-flex">${SOFT_ICONS.house}</span>
           <span>Nacional</span>
         </span>`;

    let badgeFinanceiro = "";
    let corBolinhaStatus = "";
    if (isTudoPago) {
      corBolinhaStatus = "bg-soft-mint";
      badgeFinanceiro = `
        <span class="inline-flex items-center gap-1 text-[11px] font-bold text-soft-mint-deep bg-soft-mint-soft border border-soft-mint-border px-2.5 py-0.5 rounded-full">
          ${SOFT_ICONS.check}
          <span>Tudo Pago</span>
        </span>`;
    } else if (temVencida) {
      corBolinhaStatus = "bg-soft-pink-deep";
      badgeFinanceiro = `
        <span class="inline-flex items-center gap-1 text-[11px] font-bold text-soft-pink-deep bg-soft-pink-soft border border-soft-pink-border px-2.5 py-0.5 rounded-full">
          ${SOFT_ICONS.alert}
          <span>Multa</span>
        </span>`;
    } else {
      corBolinhaStatus = "bg-soft-yellow";
      badgeFinanceiro = `
        <span class="inline-flex items-center gap-1 text-[11px] font-bold text-soft-yellow-deep bg-soft-yellow-soft border border-soft-yellow-border px-2.5 py-0.5 rounded-full">
          ${SOFT_ICONS.clock}
          <span>A Pagar</span>
        </span>`;
    }

    let miniBadgeEnvio = "";
    if (item.statusEnvio === "recebido") {
      miniBadgeEnvio = `
        <span class="inline-flex items-center gap-1 text-[11px] font-bold text-soft-mint-deep bg-soft-mint-soft border border-soft-mint-border px-2.5 py-0.5 rounded-full">
          ${SOFT_ICONS.truck}
          <span>Enviado</span>
        </span>`;
    } else if (item.statusEnvio === "solicitado") {
      miniBadgeEnvio = `
        <span class="inline-flex items-center gap-1 text-[11px] font-bold text-soft-yellow-deep bg-soft-yellow-soft border border-soft-yellow-border px-2.5 py-0.5 rounded-full">
          ${SOFT_ICONS.letter}
          <span>Envio Solicitado</span>
        </span>`;
    } else if (item.statusEnvio === "solicitar") {
      miniBadgeEnvio = `
        <span class="inline-flex items-center gap-1 text-[11px] font-bold text-soft-pink-deep bg-soft-pink-soft border border-soft-pink-border px-2.5 py-0.5 rounded-full">
          ${SOFT_ICONS.bell}
          <span>Solicitar Envio</span>
        </span>`;
    }

    let temBannerEnvio = false;
    let bannerEnvioHTML = "";
    if (item.statusEnvio === "recebido") {
      temBannerEnvio = true;
      bannerEnvioHTML = `
        <div class="expand-stagger mb-3 bg-soft-mint-soft/80 border border-soft-mint-border text-soft-mint-deep px-3.5 py-2.5 rounded-2xl text-[11px] font-semibold flex items-start gap-2" style="--stagger-i: 1;">
          <span class="mt-0.5">${SOFT_ICONS.truck}</span>
          <span><strong class="font-bold">Itens enviados!</strong> Confira o código de rastreio na planilha da GOM.</span>
        </div>`;
    } else if (item.statusEnvio === "solicitado") {
      temBannerEnvio = true;
      bannerEnvioHTML = `
        <div class="expand-stagger mb-3 bg-soft-yellow-soft/85 border border-soft-yellow-border text-soft-yellow-deep px-3.5 py-2.5 rounded-2xl text-[11px] font-semibold flex items-start gap-2" style="--stagger-i: 1;">
          <span class="mt-0.5">${SOFT_ICONS.letter}</span>
          <span><strong class="font-bold">Envio já solicitado!</strong> Sua solicitação foi encaminhada para a GOM.</span>
        </div>`;
    } else if (item.statusEnvio === "solicitar") {
      temBannerEnvio = true;
      const limiteTexto = item.prazoEnvio ? `até <strong class="font-bold">${item.prazoEnvio}</strong>` : `até a data limite`;
      const chegadaTexto = item.dataChegada ? ` (chegou em ${item.dataChegada})` : "";
      bannerEnvioHTML = `
        <div class="expand-stagger mb-3 bg-soft-pink-soft/85 border border-soft-pink-border text-soft-pink-deep px-3.5 py-2.5 rounded-2xl text-[11px] font-semibold flex items-start gap-2" style="--stagger-i: 1;">
          <span class="mt-0.5">${SOFT_ICONS.bell}</span>
          <span><strong class="font-bold">Chegou na GOM${chegadaTexto}!</strong> Solicitar envio ${limiteTexto}.</span>
        </div>`;
    }

    const offsetParcelas = temBannerEnvio ? 2 : 1;

    let conteudoInternoHTML = "";
    if (ehInter && item.subItens && item.subItens.length > 0) {
      conteudoInternoHTML = `<div class="space-y-2.5">`;
      item.subItens.forEach((sub, idx) => {
        const subIdx = Math.min(offsetParcelas + idx, 6);
        conteudoInternoHTML += `
          <div class="expand-stagger bg-white border border-soft-border rounded-2xl p-3" style="--stagger-i: ${subIdx};">
            <div class="flex items-center gap-2 mb-2.5">
              <span class="w-5 h-5 rounded-full bg-soft-lilac-soft border border-soft-lilac-border text-soft-lilac-deep font-display text-[11px] font-medium inline-flex items-center justify-center shrink-0">${idx + 1}</span>
              ${SOFT_ICONS.tag}
              <span class="text-xs font-bold text-soft-ink truncate">${sub.nomeItem}</span>
            </div>
            ${montarParcelasGrid(sub.parcelas, subIdx)}
          </div>
        `;
      });
      conteudoInternoHTML += `</div>`;
    } else {
      conteudoInternoHTML = montarParcelasGrid(item.parcelas, offsetParcelas);
    }

    const cegNomeEscapado = String(item.ceg || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    const userEscapado = String(item.user || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    const atraso = atrasoBase + Math.min(index * 60, 420);
    const classeAberto = todosExpandidos ? "aberto" : "";

    resultadosDiv.innerHTML += `
      <article class="ceg-card ceg-card-enter ${classeAberto} bg-white rounded-3xl border border-soft-border shadow-card flex flex-col overflow-hidden" style="--delay: ${atraso}ms;">
        <div
          data-card-toggle
          role="button"
          tabindex="0"
          aria-expanded="${todosExpandidos ? "true" : "false"}"
          onclick="alternarCard(this)"
          onkeypress="if(event.key === 'Enter' || event.key === ' ') { event.preventDefault(); alternarCard(this); }"
          class="p-5 cursor-pointer select-none flex flex-col gap-3">

          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-1.5 flex-wrap">
              ${badgeTipo}
              ${miniBadgeEnvio}
            </div>
            ${badgeFinanceiro}
          </div>

          <div class="min-w-0">
            <h3 class="font-display text-lg font-semibold text-soft-ink leading-snug line-clamp-2" title="${item.ceg}">
              ${item.ceg}
            </h3>

            <div class="mt-2.5 flex items-center gap-2 text-xs text-soft-muted bg-soft-bg border border-soft-divider rounded-2xl px-3.5 py-2.5">
              <span class="inline-flex items-center gap-1 font-bold text-soft-pink-deep shrink-0">
                <span class="card-icon-react inline-flex">${SOFT_ICONS.tag}</span>
                <span>${resumoQtd.qtdTexto}</span>
              </span>
              <span class="text-soft-border">•</span>
              <span class="truncate text-soft-ink font-semibold" title="${resumoQtd.descricao}">${resumoQtd.descricao}</span>
            </div>
          </div>

          <div class="pt-3 border-t border-soft-divider flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2 h-2 rounded-full ${corBolinhaStatus} shrink-0"></span>
              <span class="text-xs font-semibold text-soft-muted truncate" title="Status: ${item.statusCeg}">
                ${item.statusCeg || "Em andamento"}
              </span>
            </div>

            <span class="details-pill-btn inline-flex items-center gap-1 text-[11px] font-bold text-soft-pink-deep bg-soft-pink-soft border border-soft-pink-border px-3 py-1 rounded-full shrink-0 transition-colors duration-200">
              <span data-toggle-label>${todosExpandidos ? "Ocultar" : "Detalhes"}</span>
              <span class="seta-indicador inline-flex">${SOFT_ICONS.chevron}</span>
            </span>
          </div>
        </div>

        <div class="detalhes-wrapper">
          <div class="detalhes-inner">
            <div class="px-5 pb-5 pt-3.5 border-t border-soft-divider bg-soft-blush/55">
              <div class="expand-stagger flex items-center justify-between gap-2 mb-3" style="--stagger-i: 0;">
                <span class="inline-flex items-center gap-1.5 text-xs text-soft-muted bg-white border border-soft-border px-2.5 py-1 rounded-full min-w-0 truncate">
                  ${SOFT_ICONS.user}
                  <strong class="text-soft-ink font-semibold truncate">${item.user}</strong>
                </span>

                <button
                  type="button"
                  data-ripple
                  onclick="event.stopPropagation(); abrirModalFoto('${cegNomeEscapado}', '${item.tipo}', '${userEscapado}')"
                  class="btn-interactive group inline-flex items-center gap-1.5 bg-white hover:bg-soft-pink-soft text-soft-pink-deep font-bold text-[11px] px-3 py-1.5 rounded-full border border-soft-pink-border cursor-pointer shrink-0">
                  <span class="icon-nudge inline-flex">${SOFT_ICONS.camera}</span>
                  <span>Ver Fotos</span>
                </button>
              </div>

              ${bannerEnvioHTML}
              ${conteudoInternoHTML}
            </div>
          </div>
        </div>
      </article>
    `;
  });
}

/* ==========================================
   MODAL DE PAGAMENTO & UPLOAD DE COMPROVANTE
   ========================================== */
function atualizarNomeArquivoComprovante(input) {
  const labelNome = document.getElementById("nomeArquivoSelecionado");
  const previewWrap = document.getElementById("previewComprovanteWrap");
  const previewImg = document.getElementById("previewComprovanteImg");

  previewComprovanteDataUrl = null;
  if (previewWrap) previewWrap.classList.add("hidden");

  if (!labelNome) return;
  if (input && input.files && input.files.length > 0) {
    SoundFX.play("click");
    const arquivo = input.files[0];
    labelNome.textContent = arquivo.name;
    labelNome.className = "text-xs text-soft-lilac-deep font-bold truncate max-w-full text-center sm:text-left success-pop";

    if (arquivo.type && arquivo.type.startsWith("image/") && previewWrap && previewImg) {
      const reader = new FileReader();
      reader.onload = (e) => {
        previewComprovanteDataUrl = e.target.result;
        previewImg.src = previewComprovanteDataUrl;
        previewWrap.classList.remove("hidden");
      };
      reader.readAsDataURL(arquivo);
    }
  } else {
    labelNome.textContent = "Nenhum arquivo selecionado";
    labelNome.className = "text-xs text-soft-muted font-semibold truncate max-w-full text-center sm:text-left";
  }
}

function abrirComprovanteNoLightbox(imgEl) {
  if (!previewComprovanteDataUrl) return;
  const nome = document.getElementById("nomeArquivoSelecionado")?.textContent || "Comprovante";
  abrirLightbox([{ url: previewComprovanteDataUrl, nome }], 0, imgEl);
}

function alternarSelecaoTodosPagamentos() {
  SoundFX.play("filter");
  const todos = document.querySelectorAll(".checkbox-pagamento");
  if (todos.length === 0) return;
  const todosMarcados = Array.from(todos).every(cb => cb.checked);
  todos.forEach(cb => { cb.checked = !todosMarcados; });
  atualizarSomaCarrinho(true);
}

function abrirModalPagamento() {
  const containerLista = document.getElementById("listaSeletorPagamento");
  const statusDiv = document.getElementById("statusEnvioComprovante");
  const inputArq = document.getElementById("inputArquivoComprovante");
  const btnSelTodos = document.getElementById("btnSelecionarTodosPag");

  ultimoTotalCarrinho = 0;
  containerLista.innerHTML = "";
  statusDiv.classList.add("hidden");
  if (inputArq) {
    inputArq.value = "";
    atualizarNomeArquivoComprovante(inputArq);
  }

  let htmlItens = "";
  let contadorPendentes = 0;

  cacheDados.forEach(item => {
    if (item.parcelas && Array.isArray(item.parcelas)) {
      item.parcelas.forEach(p => {
        if (!p.pago && p.valor) {
          contadorPendentes++;
          let numLimpo = String(p.valor)
            .replace(/[^\d,.-]/g, "")
            .replace(/\./g, "")
            .replace(",", ".");
          let valorNum = parseFloat(numLimpo) || 0;
          let nomeExibicao = `${item.ceg} (${p.titulo})`;
          let nomeSeguro = nomeExibicao.replace(/"/g, '&quot;');
          let tagVencida = p.vencida
            ? `<span class="text-[10px] font-bold text-soft-pink-deep bg-soft-pink-soft border border-soft-pink-border px-2 py-0.5 rounded-full shrink-0">Multa</span>`
            : ``;

          htmlItens += `
            <label class="flex items-center justify-between gap-2.5 bg-soft-bg/80 hover:bg-soft-pink-soft/65 px-3 py-2.5 rounded-xl border border-soft-divider hover:border-soft-pink-border transition-all cursor-pointer">
              <div class="flex items-center gap-2.5 min-w-0">
                <input type="checkbox" value="${valorNum}" data-nome="${nomeSeguro}" onchange="reagirCheckboxPagamento(this)" class="checkbox-pagamento w-4 h-4 accent-[#F27BA0] rounded cursor-pointer shrink-0">
                <span class="text-xs font-semibold text-soft-ink truncate">${nomeExibicao}</span>
                ${tagVencida}
              </div>
              <span class="font-display text-sm font-medium text-soft-pink-deep tabular-nums shrink-0">${p.valor}</span>
            </label>
          `;
        }
      });
    }
  });

  if (contadorPendentes === 0) {
    containerLista.innerHTML = `
      <div class="text-center py-6">
        <div class="w-11 h-11 rounded-2xl bg-soft-mint-soft border border-soft-mint-border flex items-center justify-center mx-auto mb-2">
          ${SOFT_ICONS.check}
        </div>
        <p class="text-xs font-semibold text-soft-muted">Nenhum item pendente! Tudo certinho por aqui.</p>
      </div>`;
    if (btnSelTodos) btnSelTodos.classList.add("hidden");
  } else {
    containerLista.innerHTML = htmlItens;
    if (btnSelTodos) btnSelTodos.classList.remove("hidden");
  }

  atualizarSomaCarrinho(false);
  abrirModalSuave("modalPagamento");
}

function reagirCheckboxPagamento(cb) {
  SoundFX.play("click");
  if (!prefereMovimentoReduzido()) {
    cb.classList.remove("checkbox-pop");
    void cb.offsetWidth;
    cb.classList.add("checkbox-pop");
  }
  atualizarSomaCarrinho(true);
}

function atualizarSomaCarrinho(animar = true) {
  const todos = document.querySelectorAll(".checkbox-pagamento");
  const checkboxes = document.querySelectorAll(".checkbox-pagamento:checked");
  let soma = 0;
  checkboxes.forEach(cb => {
    soma += parseFloat(cb.value) || 0;
  });

  const valorEl = document.getElementById("valorTotalSelecionado");
  const boxTotal = document.getElementById("boxTotalSelecionado");
  const formatarMoeda = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  if (valorEl) {
    if (animar && !prefereMovimentoReduzido()) {
      animarNumero(valorEl, ultimoTotalCarrinho, soma, formatarMoeda, 280);
      valorEl.classList.remove("value-pop");
      void valorEl.offsetWidth;
      valorEl.classList.add("value-pop");

      if (boxTotal) {
        boxTotal.classList.remove("total-glow");
        void boxTotal.offsetWidth;
        boxTotal.classList.add("total-glow");
      }
    } else {
      valorEl.textContent = formatarMoeda(soma);
    }
  }
  ultimoTotalCarrinho = soma;

  const qtdLabel = document.getElementById("qtdSelecionadaLabel");
  if (qtdLabel) {
    const n = checkboxes.length;
    qtdLabel.textContent = n === 0
      ? "Nenhum item selecionado"
      : `${n} ${n === 1 ? "parcela selecionada" : "parcelas selecionadas"}`;
  }

  const btnSelTodos = document.getElementById("btnSelecionarTodosPag");
  if (btnSelTodos && todos.length > 0) {
    btnSelTodos.textContent = (checkboxes.length === todos.length) ? "Limpar seleção" : "Selecionar todos";
  }
}

async function enviarComprovanteDrive(evt) {
  const checkboxes = document.querySelectorAll(".checkbox-pagamento:checked");
  const fileInput = document.getElementById("inputArquivoComprovante");
  const statusDiv = document.getElementById("statusEnvioComprovante");
  const btn = document.getElementById("btnEnviarComprovante");

  if (checkboxes.length === 0) {
    SoundFX.play("error");
    acionarShake(document.getElementById("listaSeletorPagamento"));
    mostrarToast("Selecione na lista acima quais CEGs/itens você está pagando.", "aviso");
    return;
  }

  if (!fileInput.files || fileInput.files.length === 0) {
    SoundFX.play("error");
    acionarShake(document.getElementById("areaUploadComprovante"));
    mostrarToast("Anexe o arquivo (JPG, PNG ou PDF) do comprovante.", "aviso");
    return;
  }

  SoundFX.play("click");

  const arquivo = fileInput.files[0];
  const userDigitado = document.getElementById("userInput").value.trim();
  const joinerNome = (cacheDados.length > 0 && cacheDados[0].user) ? cacheDados[0].user : userDigitado;
  const valorTotalTexto = document.getElementById("valorTotalSelecionado").textContent;

  const cegsSelecionadas = [];
  checkboxes.forEach(cb => {
    cegsSelecionadas.push(cb.getAttribute("data-nome"));
  });

  const ext = arquivo.name.split('.').pop() || 'png';
  const nomeLimpoCegs = cegsSelecionadas.join(", ").replace(/[\/\\?%*:|"<>]/g, "-");
  const nomeFinalArquivo = `${joinerNome} - ${valorTotalTexto} - [${nomeLimpoCegs}].${ext}`;

  btn.disabled = true;
  btn.innerHTML = `<svg class="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.6" stroke-opacity="0.3"/><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span>Enviando...</span>`;
  statusDiv.className = "mt-3 text-xs font-bold text-center py-2.5 px-3.5 rounded-xl bg-soft-yellow-soft text-soft-yellow-deep border border-soft-yellow-border flex items-center justify-center gap-2 success-pop";
  statusDiv.innerHTML = `
    <span>Enviando comprovante</span>
    <span class="inline-flex items-center gap-1">
      <span class="loader-dot w-1.5 h-1.5 rounded-full bg-soft-yellow" style="animation-delay: 0ms;"></span>
      <span class="loader-dot w-1.5 h-1.5 rounded-full bg-soft-pink" style="animation-delay: 150ms;"></span>
      <span class="loader-dot w-1.5 h-1.5 rounded-full bg-soft-lilac" style="animation-delay: 300ms;"></span>
    </span>
  `;

  const reader = new FileReader();
  reader.onload = async function(e) {
    const base64String = e.target.result.split(',')[1];
    try {
      const resposta = await fetch(API_URL_INTER, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({
          action: "uploadComprovante",
          fileName: nomeFinalArquivo,
          mimeType: arquivo.type || "application/octet-stream",
          base64: base64String
        })
      });

      const textoRes = await resposta.text();
      let resJson;
      try {
        resJson = JSON.parse(textoRes);
      } catch (errParse) {
        throw new Error("Resposta inválida do servidor: " + textoRes);
      }

      if (resJson.sucesso) {
        SoundFX.play("success");
        statusDiv.className = "mt-3 text-xs font-bold text-center py-3 px-4 rounded-xl bg-soft-mint-soft text-soft-mint-deep border border-soft-mint-border flex items-center justify-center gap-2.5 success-pop";
        statusDiv.innerHTML = `
          <svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle class="circle-path" cx="12" cy="12" r="9.5" fill="#CAF2E0" stroke="#21825F" stroke-width="1.8"></circle>
            <path class="check-path" d="M8 12.4l2.5 2.5L16 9.5" stroke="#21825F"></path>
          </svg>
          <span>Comprovante enviado com sucesso!</span>
        `;
        fileInput.value = "";
        atualizarNomeArquivoComprovante(fileInput);
        mostrarToast("Comprovante enviado com sucesso!", "sucesso");
        const rect = btn.getBoundingClientRect();
        soltarCelebracao(rect.left + rect.width / 2, rect.top, "sucesso");
      } else {
        throw new Error(resJson.erro || "Erro desconhecido no servidor");
      }
    } catch (err) {
      console.error(err);
      SoundFX.play("error");
      statusDiv.className = "mt-3 text-xs font-bold text-center py-2.5 px-3.5 rounded-xl bg-soft-pink-soft text-soft-pink-deep border border-soft-pink-border flex items-center justify-center gap-2 anim-shake";
      statusDiv.innerHTML = `${SOFT_ICONS.alert}<span>Erro ao enviar: ${err.message}</span>`;
      mostrarToast("Não foi possível enviar o comprovante.", "erro");
    } finally {
      btn.disabled = false;
      btn.innerHTML = `<svg class="w-4 h-4 icon-nudge shrink-0" viewBox="0 0 20 20" fill="none"><path d="M10 2.5L11.9 7.6L17.3 8.2L13.1 11.8L14.3 17.2L10 14.4L5.7 17.2L6.9 11.8L2.7 8.2L8.1 7.6L10 2.5Z" fill="#FFF2CC" stroke="#7A4E63" stroke-width="1.3" stroke-linejoin="round"/></svg><span>Confirmar Pagamento</span>`;
    }
  };
  reader.readAsDataURL(arquivo);
}

function fecharModalPagamento() {
  fecharModalSuave("modalPagamento");
}

function abrirModalEnvio() {
  abrirModalSuave("modalEnvio");
}

function fecharModalEnvio() {
  fecharModalSuave("modalEnvio");
}

/* ==========================================
   CARREGAMENTO PÚBLICO: EQUIPE & FEEDBACKS
   ========================================== */
async function carregarEquipePublica() {
  const container = document.getElementById("listaEquipePublica");
  if (!container) return;
  container.innerHTML = `<div class="col-span-full p-8 text-center text-xs font-semibold text-soft-muted">Carregando equipe...</div>`;
  try {
    const res = await fetch(`${API_URL_INTER}?action=equipe&t=${Date.now()}`);
    const equipe = await res.json();
    if (!Array.isArray(equipe) || equipe.length === 0) {
      container.innerHTML = `<div class="col-span-full bg-white rounded-3xl border border-soft-border p-8 text-center text-xs font-semibold text-soft-muted">Nossa equipe está sendo atualizada no painel administrativo!</div>`;
      return;
    }
    container.innerHTML = equipe.map((m, idx) => {
      const temLink = Boolean(m.twitterUrl && m.twitterUrl.trim());
      const urlPerfil = temLink
        ? (/^https?:\/\//i.test(m.twitterUrl.trim()) ? m.twitterUrl.trim() : `https://x.com/${m.twitterUrl.trim().replace(/^@/, "")}`)
        : "";
      const handleX = temLink
        ? urlPerfil.replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, "@").replace(/\/$/, "")
        : "";

      const tagAbertura = temLink
        ? `<a href="${urlPerfil}" target="_blank" rel="noopener noreferrer" data-ripple onclick="SoundFX.play('click')" aria-label="Abrir perfil de ${m.nome} no X" class="team-card team-card-clickable ceg-card-enter group relative overflow-hidden bg-white rounded-[28px] border border-soft-border p-6 text-center flex flex-col items-center cursor-pointer" style="--delay: ${Math.min(idx * 70, 350)}ms;">`
        : `<div class="team-card ceg-card-enter group relative overflow-hidden bg-white rounded-[28px] border border-soft-border p-6 text-center flex flex-col items-center" style="--delay: ${Math.min(idx * 70, 350)}ms;">`;
      const tagFechamento = temLink ? `</a>` : `</div>`;

      return `
        ${tagAbertura}
          <div class="team-card-ribbon absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-soft-pink-pastel via-soft-yellow-pastel to-soft-lilac-pastel"></div>

          <div class="relative mb-3.5">
            <div class="team-avatar-ring w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-soft-pink-pastel via-soft-yellow-pastel to-soft-blue-pastel transition-transform duration-300">
              ${m.fotoUrl
                ? `<img src="${m.fotoUrl}" alt="${m.nome}" class="w-full h-full rounded-full object-cover bg-white border-2 border-white">`
                : `<div class="w-full h-full rounded-full bg-soft-pink-soft border-2 border-white flex items-center justify-center">${SOFT_ICONS.user}</div>`}
            </div>
            ${temLink ? `
              <span class="team-sparkle-badge absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white border border-soft-pink-border shadow-card flex items-center justify-center text-soft-pink-deep">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </span>` : ``}
          </div>

          <h3 class="font-display text-[17px] font-semibold text-soft-ink group-hover:text-soft-pink-deep transition-colors">${m.nome}</h3>

          ${m.funcao ? `<span class="text-[11px] font-bold text-soft-pink-deep bg-soft-pink-soft border border-soft-pink-border px-3 py-0.5 rounded-full mt-1.5">${m.funcao}</span>` : ``}

          ${m.descricao ? `<p class="text-xs text-soft-muted mt-3 leading-relaxed">${m.descricao}</p>` : ``}

          ${temLink ? `
            <div class="mt-auto pt-4 w-full flex justify-center">
              <span class="team-x-pill inline-flex items-center gap-1.5 text-[11px] font-bold text-soft-blue-deep bg-soft-blue-soft/80 group-hover:bg-soft-pink-soft group-hover:text-soft-pink-deep border border-soft-blue-border group-hover:border-soft-pink-border px-3.5 py-1.5 rounded-full transition-colors">
                <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                <span class="truncate max-w-[140px]">${handleX}</span>
                <svg class="team-arrow w-3 h-3 shrink-0 transition-transform duration-200" viewBox="0 0 20 20" fill="none">
                  <path d="M6 14L14 6M14 6H8M14 6V12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
              </span>
            </div>` : ``}
        ${tagFechamento}`;
    }).join("");
  } catch (e) {
    container.innerHTML = `<div class="col-span-full p-8 text-center text-xs font-bold text-soft-pink-deep">Não foi possível carregar a equipe agora.</div>`;
  }
}

async function carregarFeedbacksPublicos() {
  const container = document.getElementById("listaFeedbacksPublicos");
  if (!container) return;
  container.innerHTML = `<div class="col-span-full p-8 text-center text-xs font-semibold text-soft-muted">Carregando feedbacks...</div>`;
  try {
    const res = await fetch(`${API_URL_INTER}?action=feedbacks&t=${Date.now()}`);
    const lista = await res.json();
    if (!Array.isArray(lista) || lista.length === 0) {
      container.innerHTML = `<div class="col-span-full bg-white rounded-3xl border border-soft-border p-8 text-center text-xs font-semibold text-soft-muted">Nenhum feedback publicado ainda.</div>`;
      return;
    }
    feedbacksPublicosCache = lista.map(f => ({ url: f.url, nome: f.autor || f.legenda || "Feedback BigHug" }));
    container.innerHTML = lista.map((fb, idx) => `
      <div class="foto-card group bg-white p-3.5 rounded-3xl border border-soft-border shadow-card flex flex-col gap-2.5" style="--delay: ${Math.min(idx * 65, 360)}ms;">
        <button type="button" onclick="abrirLightbox(feedbacksPublicosCache, ${idx}, this.querySelector('img'))" class="relative w-full overflow-hidden rounded-2xl bg-soft-bg cursor-zoom-in block">
          <img src="${fb.url}" alt="${fb.autor || 'Feedback'}" class="w-full h-64 object-cover rounded-2xl" loading="lazy">
        </button>
        ${(fb.autor || fb.legenda) ? `
          <div class="px-1 text-left">
            ${fb.autor ? `<p class="text-xs font-bold text-soft-pink-deep">${fb.autor}</p>` : ``}
            ${fb.legenda ? `<p class="text-xs text-soft-muted mt-0.5 leading-relaxed">${fb.legenda}</p>` : ``}
          </div>` : ``}
      </div>`).join("");
  } catch (e) {
    container.innerHTML = `<div class="col-span-full p-8 text-center text-xs font-bold text-soft-pink-deep">Não foi possível carregar os feedbacks agora.</div>`;
  }
}

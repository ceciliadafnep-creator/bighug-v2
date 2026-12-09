/* Helpers de UI, Animações, Modais, Toasts e Feedbacks Visuais */
const modalCloseTimers = {};

function aguardar(ms) {
  return new Promise(resolve => setTimeout(resolve, prefereMovimentoReduzido() ? 0 : ms));
}

function acionarShake(el) {
  if (!el || prefereMovimentoReduzido()) return;
  el.classList.remove("anim-shake");
  void el.offsetWidth;
  el.classList.add("anim-shake");
}

function soltarCelebracao(x, y, tipo = "copy", corExtra = null) {
  if (prefereMovimentoReduzido()) return;

  const presets = {
    copy: {
      qtd: 8,
      raioMin: 26,
      raioMax: 56,
      duracao: 0.72,
      cores: ["#F27BA0", "#FFE08A", "#8CC4F0", "#BCA0F5"]
    },
    sucesso: {
      qtd: 16,
      raioMin: 40,
      raioMax: 95,
      duracao: 0.92,
      cores: ["#F27BA0", "#FFE08A", "#72D4AF", "#8CC4F0", "#BCA0F5"]
    },
    gom: {
      qtd: 10,
      raioMin: 30,
      raioMax: 68,
      duracao: 0.78,
      cores: corExtra ? [corExtra, "#FFE08A", "#FFC4CF", "#FFFFFF"] : ["#F27BA0", "#FFE08A", "#BCA0F5"]
    }
  };

  const cfg = presets[tipo] || presets.copy;

  for (let i = 0; i < cfg.qtd; i++) {
    const el = document.createElement("div");
    el.className = "sparkle-particle";
    const angulo = (Math.PI * 2 * i) / cfg.qtd + (Math.random() * 0.4 - 0.2);
    const dist = cfg.raioMin + Math.random() * (cfg.raioMax - cfg.raioMin);
    const tx = Math.cos(angulo) * dist;
    const ty = Math.sin(angulo) * dist - (tipo === "sucesso" ? 24 : 12);
    const rot = (Math.random() * 140 - 70).toFixed(0);
    const cor = cfg.cores[i % cfg.cores.length];
    const forma = i % 3;

    el.style.left = `${x - 7}px`;
    el.style.top = `${y - 7}px`;
    el.style.setProperty("--tx", `${tx.toFixed(1)}px`);
    el.style.setProperty("--ty", `${ty.toFixed(1)}px`);
    el.style.setProperty("--rot", `${rot}deg`);
    el.style.setProperty("--dur", `${(cfg.duracao + Math.random() * 0.16).toFixed(2)}s`);

    if (forma === 0) {
      el.innerHTML = `<svg width="14" height="14" viewBox="0 0 20 20" fill="none"><path d="M10 2L11.9 7.6L17.5 8.3L13.2 12L14.4 17.5L10 14.5L5.6 17.5L6.8 12L2.5 8.3L8.1 7.6L10 2Z" fill="${cor}" stroke="#7A4E63" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
    } else if (forma === 1) {
      el.innerHTML = `<svg width="13" height="13" viewBox="0 0 20 20" fill="none"><path d="M10 16.8C10 16.8 3.6 12.8 3.6 8.2C3.6 6 5.3 4.4 7.4 4.4C8.6 4.4 9.5 5 10 5.8C10.5 5 11.4 4.4 12.6 4.4C14.7 4.4 16.4 6 16.4 8.2C16.4 12.8 10 16.8 10 16.8Z" fill="${cor}" stroke="#7A4E63" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
    } else {
      el.innerHTML = `<svg width="12" height="12" viewBox="0 0 20 20" fill="none"><path d="M10 1.5L12 8L18.5 10L12 12L10 18.5L8 12L1.5 10L8 8L10 1.5Z" fill="${cor}"/></svg>`;
    }

    document.body.appendChild(el);
    setTimeout(() => el.remove(), (cfg.duracao + 0.25) * 1000);
  }
}

function celebrarEscolhaGom(nomeGom, cor, evt) {
  SoundFX.play("success");
  if (evt && typeof evt.clientX === "number") {
    soltarCelebracao(evt.clientX, evt.clientY, "gom", cor);
  }
  mostrarToast(`Abrindo formulário de envio da ${nomeGom}!`, "sucesso");
}

function abrirModalSuave(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  if (modalCloseTimers[modalId]) {
    clearTimeout(modalCloseTimers[modalId]);
    delete modalCloseTimers[modalId];
  }
  SoundFX.play("modalOpen");
  modal.classList.remove("hidden", "modal-closing");
  document.body.style.overflow = "hidden";
  void modal.offsetWidth;
  requestAnimationFrame(() => {
    modal.classList.add("modal-visible");
  });
}

function fecharModalSuave(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal || modal.classList.contains("hidden")) return;
  SoundFX.play("modalClose");
  modal.classList.remove("modal-visible");
  modal.classList.add("modal-closing");

  const delay = prefereMovimentoReduzido() ? 0 : 250;
  modalCloseTimers[modalId] = setTimeout(() => {
    modal.classList.add("hidden");
    modal.classList.remove("modal-closing");
    delete modalCloseTimers[modalId];
    const algumAberto = ["modalPagamento", "modalFoto", "modalEnvio", "lightboxOverlay"]
      .some(id => !document.getElementById(id).classList.contains("hidden"));
    if (!algumAberto) {
      document.body.style.overflow = "";
    }
  }, delay);
}

function animarNumero(el, valorInicial, valorFinal, formatador, duracao = 580, aoTerminar = null) {
  if (!el) return;
  if (prefereMovimentoReduzido()) {
    el.textContent = formatador ? formatador(valorFinal) : String(valorFinal);
    if (aoTerminar) aoTerminar();
    return;
  }
  const inicio = performance.now();
  const diff = valorFinal - valorInicial;

  function passo(agora) {
    const progresso = Math.min((agora - inicio) / duracao, 1);
    const easing = 1 - Math.pow(1 - progresso, 4);
    const atual = valorInicial + diff * easing;
    el.textContent = formatador ? formatador(atual) : String(Math.round(atual));
    if (progresso < 1) {
      requestAnimationFrame(passo);
    } else {
      el.textContent = formatador ? formatador(valorFinal) : String(valorFinal);
      if (aoTerminar) aoTerminar();
    }
  }
  requestAnimationFrame(passo);
}

function acionarPopIndicador(el) {
  if (!el || prefereMovimentoReduzido()) return;
  el.classList.remove("stat-finish-pop");
  void el.offsetWidth;
  el.classList.add("stat-finish-pop");
}

function animarEntradaPainelResumo() {
  const statCards = document.querySelectorAll("[data-stat-card]");
  statCards.forEach((card) => {
    card.classList.remove("stat-card-enter");
    void card.offsetWidth;
    card.classList.add("stat-card-enter");
  });

  const filterBox = document.getElementById("filterBarBox");
  if (filterBox) {
    filterBox.classList.remove("filter-bar-enter");
    void filterBox.offsetWidth;
    filterBox.classList.add("filter-bar-enter");
  }

  const pills = document.querySelectorAll(".filtro-btn");
  pills.forEach((pill) => {
    pill.classList.remove("filter-pill-enter");
    void pill.offsetWidth;
    pill.classList.add("filter-pill-enter");
  });
}

function alternarBannerNaGom(visivel) {
  const wrap = document.getElementById("bannerNaGomWrap");
  if (!wrap) return;
  if (visivel) wrap.classList.add("panel-open");
  else wrap.classList.remove("panel-open");
}

function mostrarToast(mensagem, tipo = "sucesso") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const estilos = {
    sucesso: {
      borda: "border-soft-mint-border",
      iconeBg: "bg-soft-mint-soft border-soft-mint-border",
      barra: "bg-soft-mint",
      icone: SOFT_ICONS.check
    },
    aviso: {
      borda: "border-soft-yellow-border",
      iconeBg: "bg-soft-yellow-soft border-soft-yellow-border",
      barra: "bg-soft-yellow",
      icone: SOFT_ICONS.star
    },
    erro: {
      borda: "border-soft-pink-border",
      iconeBg: "bg-soft-pink-soft border-soft-pink-border",
      barra: "bg-soft-pink",
      icone: SOFT_ICONS.alert
    }
  };

  const cfg = estilos[tipo] || estilos.sucesso;
  const toast = document.createElement("div");
  toast.className = `toast-item pointer-events-auto flex items-center gap-2.5 bg-white px-4 py-3 rounded-2xl border shadow-card text-xs font-bold text-soft-ink max-w-sm ${cfg.borda}`;
  toast.innerHTML = `
    <span class="w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 ${cfg.iconeBg}">
      ${cfg.icone}
    </span>
    <span class="leading-snug">${mensagem}</span>
    <span class="toast-progress ${cfg.barra}"></span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("toast-out");
    setTimeout(() => toast.remove(), 240);
  }, 2900);
}

function copiarTexto(elementId, mensagemSucesso, botaoOrigem, evt) {
  const texto = document.getElementById(elementId).textContent;

  const aplicarFeedback = () => {
    SoundFX.play("copy");
    mostrarToast(mensagemSucesso, "sucesso");
    if (evt && typeof evt.clientX === "number") {
      soltarCelebracao(evt.clientX, evt.clientY, "copy");
    } else if (botaoOrigem) {
      const rect = botaoOrigem.getBoundingClientRect();
      soltarCelebracao(rect.left + rect.width / 2, rect.top + rect.height / 2, "copy");
    }

    if (botaoOrigem) {
      if (!botaoOrigem.dataset.originalHtml) {
        botaoOrigem.dataset.originalHtml = botaoOrigem.innerHTML;
      }
      botaoOrigem.innerHTML = `
        <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path class="check-path" d="M4.5 10.5L8.2 14.2L15.5 6.8"></path>
        </svg>
        <span>Copiado!</span>`;
      botaoOrigem.classList.add("checkbox-pop");
      clearTimeout(botaoOrigem._copyTimer);
      botaoOrigem._copyTimer = setTimeout(() => {
        botaoOrigem.innerHTML = botaoOrigem.dataset.originalHtml;
        botaoOrigem.classList.remove("checkbox-pop");
      }, 1900);
    }
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(aplicarFeedback).catch(() => {
      const temp = document.createElement("textarea");
      temp.value = texto;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      temp.remove();
      aplicarFeedback();
    });
  } else {
    const temp = document.createElement("textarea");
    temp.value = texto;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    temp.remove();
    aplicarFeedback();
  }
}

/* Ripple tátil global para elementos [data-ripple] */
document.addEventListener("pointerdown", (e) => {
  if (prefereMovimentoReduzido()) return;
  const alvo = e.target.closest("[data-ripple]");
  if (!alvo || alvo.disabled) return;

  const rect = alvo.getBoundingClientRect();
  const tamanho = Math.max(rect.width, rect.height) * 0.85;
  const dot = document.createElement("span");
  dot.className = "ripple-dot";
  dot.style.width = `${tamanho}px`;
  dot.style.height = `${tamanho}px`;
  dot.style.left = `${e.clientX - rect.left - tamanho / 2}px`;
  dot.style.top = `${e.clientY - rect.top - tamanho / 2}px`;
  alvo.appendChild(dot);
  setTimeout(() => dot.remove(), 580);
});

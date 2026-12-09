/* Galeria Vertical de Fotos + Lightbox Animado (FLIP, Zoom, Pan & Swipe) */
let galeriaFotosAtual = [];
let lbItens = [];
let lbIndice = 0;
let lbZoom = 1;
let lbPanX = 0;
let lbPanY = 0;
let lbCloseTimer = null;

function abrirLightbox(itens, indiceInicial = 0, elementoOrigem = null) {
  if (!itens || itens.length === 0) return;

  const overlay = document.getElementById("lightboxOverlay");
  const frame = document.getElementById("lbImageFrame");

  if (lbCloseTimer) {
    clearTimeout(lbCloseTimer);
    lbCloseTimer = null;
  }

  SoundFX.play("modalOpen");

  lbItens = itens;
  lbIndice = Math.min(Math.max(0, indiceInicial), itens.length - 1);
  lbZoom = 1;
  lbPanX = 0;
  lbPanY = 0;

  renderizarMiniaturasLightbox();
  atualizarConteudoLightbox(0);

  overlay.classList.remove("hidden", "lb-closing");
  document.body.style.overflow = "hidden";

  if (elementoOrigem && !prefereMovimentoReduzido()) {
    const origemRect = elementoOrigem.getBoundingClientRect();
    frame.style.transition = "none";
    frame.style.transform = "none";
    void overlay.offsetWidth;

    const destinoRect = frame.getBoundingClientRect();
    if (destinoRect.width > 0 && destinoRect.height > 0 && origemRect.width > 0) {
      const dx = (origemRect.left + origemRect.width / 2) - (destinoRect.left + destinoRect.width / 2);
      const dy = (origemRect.top + origemRect.height / 2) - (destinoRect.top + destinoRect.height / 2);
      const escala = Math.max(0.25, Math.min(0.95, origemRect.width / destinoRect.width));

      frame.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${escala})`;
      frame.style.opacity = "0.55";
      void frame.offsetWidth;

      requestAnimationFrame(() => {
        overlay.classList.add("lb-open");
        frame.style.transition = "transform 0.42s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.28s ease";
        frame.style.transform = "translate3d(0, 0, 0) scale(1)";
        frame.style.opacity = "1";
      });
      return;
    }
  }

  requestAnimationFrame(() => {
    overlay.classList.add("lb-open");
  });
}

function fecharLightbox() {
  const overlay = document.getElementById("lightboxOverlay");
  const frame = document.getElementById("lbImageFrame");
  if (!overlay || overlay.classList.contains("hidden")) return;

  SoundFX.play("modalClose");
  resetarZoomLightbox();
  overlay.classList.remove("lb-open");
  overlay.classList.add("lb-closing");

  if (!prefereMovimentoReduzido()) {
    frame.style.transition = "transform 0.24s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease";
    frame.style.transform = "translate3d(0, 12px, 0) scale(0.92)";
    frame.style.opacity = "0";
  }

  const delay = prefereMovimentoReduzido() ? 0 : 250;
  lbCloseTimer = setTimeout(() => {
    overlay.classList.add("hidden");
    overlay.classList.remove("lb-closing");
    frame.style.transition = "";
    frame.style.transform = "";
    frame.style.opacity = "";
    lbCloseTimer = null;

    const algumModalAberto = ["modalPagamento", "modalFoto", "modalEnvio"]
      .some(id => !document.getElementById(id).classList.contains("hidden"));
    if (!algumModalAberto) {
      document.body.style.overflow = "";
    }
  }, delay);
}

function navegarLightbox(direcao) {
  if (lbItens.length <= 1) return;
  SoundFX.play("filter");
  lbIndice = (lbIndice + direcao + lbItens.length) % lbItens.length;
  resetarZoomLightbox();
  atualizarConteudoLightbox(direcao);
}

function irParaFotoLightbox(novoIndice) {
  if (novoIndice === lbIndice || novoIndice < 0 || novoIndice >= lbItens.length) return;
  SoundFX.play("filter");
  const direcao = novoIndice > lbIndice ? 1 : -1;
  lbIndice = novoIndice;
  resetarZoomLightbox();
  atualizarConteudoLightbox(direcao);
}

function atualizarConteudoLightbox(direcao = 0) {
  const atual = lbItens[lbIndice];
  if (!atual) return;

  const img = document.getElementById("lbImage");
  const counter = document.getElementById("lbCounter");
  const caption = document.getElementById("lbCaption");
  const linkOriginal = document.getElementById("lbOpenOriginal");
  const btnPrev = document.getElementById("lbBtnPrev");
  const btnNext = document.getElementById("lbBtnNext");

  counter.textContent = `${lbIndice + 1} de ${lbItens.length}`;
  caption.textContent = atual.nome || "";
  if (linkOriginal) linkOriginal.href = atual.url;

  const mostrarSetas = lbItens.length > 1;
  if (btnPrev) btnPrev.style.display = mostrarSetas ? "" : "none";
  if (btnNext) btnNext.style.display = mostrarSetas ? "" : "none";

  img.classList.remove("lb-anim-next", "lb-anim-prev");
  img.src = atual.url;
  img.alt = atual.nome || "Foto ampliada";

  if (direcao !== 0 && !prefereMovimentoReduzido()) {
    void img.offsetWidth;
    img.classList.add(direcao > 0 ? "lb-anim-next" : "lb-anim-prev");
  }

  const thumbs = document.querySelectorAll("#lbThumbs .lb-thumb");
  thumbs.forEach((th, idx) => {
    if (idx === lbIndice) {
      th.classList.add("is-active");
      th.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    } else {
      th.classList.remove("is-active");
    }
  });

  if (lbItens.length > 1) {
    const prox = lbItens[(lbIndice + 1) % lbItens.length];
    const ant = lbItens[(lbIndice - 1 + lbItens.length) % lbItens.length];
    if (prox) { const i1 = new Image(); i1.src = prox.url; }
    if (ant) { const i2 = new Image(); i2.src = ant.url; }
  }
}

function renderizarMiniaturasLightbox() {
  const container = document.getElementById("lbThumbs");
  if (!container) return;

  if (lbItens.length <= 1) {
    container.classList.add("hidden");
    container.innerHTML = "";
    return;
  }

  container.innerHTML = lbItens.map((item, idx) => `
    <button
      type="button"
      onclick="event.stopPropagation(); irParaFotoLightbox(${idx})"
      aria-label="Ver imagem ${idx + 1}"
      class="lb-thumb ${idx === lbIndice ? "is-active" : ""} w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border-2 border-white/25 opacity-60 shrink-0 cursor-pointer bg-white/10">
      <img src="${item.url}" alt="${item.nome || `Miniatura ${idx + 1}`}" class="w-full h-full object-cover" loading="lazy">
    </button>
  `).join("");

  container.classList.remove("hidden");
}

function aplicarTransformZoom() {
  const img = document.getElementById("lbImage");
  const labelDesk = document.getElementById("lbZoomLabel");
  const labelMob = document.getElementById("lbZoomLabelMobile");
  if (!img) return;

  if (lbZoom <= 1) {
    lbZoom = 1;
    lbPanX = 0;
    lbPanY = 0;
  }

  img.style.transform = `translate3d(${lbPanX}px, ${lbPanY}px, 0) scale(${lbZoom})`;
  img.style.cursor = lbZoom > 1 ? "grab" : "zoom-in";

  const pct = `${Math.round(lbZoom * 100)}%`;
  if (labelDesk) labelDesk.textContent = pct;
  if (labelMob) labelMob.textContent = pct;
}

function ajustarZoomLightbox(delta) {
  SoundFX.play("click");
  lbZoom = Math.min(3, Math.max(1, +(lbZoom + delta).toFixed(2)));
  aplicarTransformZoom();
}

function resetarZoomLightbox() {
  lbZoom = 1;
  lbPanX = 0;
  lbPanY = 0;
  aplicarTransformZoom();
}

function alternarZoomDuploClique(evt) {
  evt.stopPropagation();
  SoundFX.play("click");
  if (lbZoom > 1) resetarZoomLightbox();
  else {
    lbZoom = 2;
    aplicarTransformZoom();
  }
}

function configurarGestosLightbox() {
  const stage = document.getElementById("lbStage");
  const img = document.getElementById("lbImage");
  if (!stage || !img) return;

  stage.addEventListener("wheel", (e) => {
    if (document.getElementById("lightboxOverlay").classList.contains("hidden")) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    lbZoom = Math.min(3, Math.max(1, +(lbZoom + delta).toFixed(2)));
    aplicarTransformZoom();
  }, { passive: false });

  let ativo = false;
  let startX = 0;
  let startY = 0;
  let initPanX = 0;
  let initPanY = 0;

  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    ativo = true;
    startX = e.clientX;
    startY = e.clientY;
    initPanX = lbPanX;
    initPanY = lbPanY;
    if (lbZoom > 1) {
      img.classList.add("is-panning");
      img.style.cursor = "grabbing";
    }
  });

  stage.addEventListener("pointermove", (e) => {
    if (!ativo) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (lbZoom > 1) {
      const limite = 260 * lbZoom;
      lbPanX = Math.max(-limite, Math.min(limite, initPanX + dx));
      lbPanY = Math.max(-limite, Math.min(limite, initPanY + dy));
      aplicarTransformZoom();
    }
  });

  const finalizarGesto = (e) => {
    if (!ativo) return;
    ativo = false;
    img.classList.remove("is-panning");
    if (lbZoom > 1) {
      img.style.cursor = "grab";
      return;
    }
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      navegarLightbox(dx < 0 ? 1 : -1);
    }
  };

  stage.addEventListener("pointerup", finalizarGesto);
  stage.addEventListener("pointercancel", finalizarGesto);
}

/* Modal de Fotos em Coluna Única Vertical */
async function abrirModalFoto(cegNome, tipoCeg, userName) {
  const conteudoDiv = document.getElementById("conteudoFotoModal");
  document.getElementById("tituloModalFoto").innerHTML = `
    <span class="w-9 h-9 rounded-2xl bg-white border border-soft-pink-border flex items-center justify-center shrink-0">
      ${SOFT_ICONS.camera}
    </span>
    <span class="truncate">${cegNome}</span>
  `;
  abrirModalSuave("modalFoto");

  conteudoDiv.innerHTML = `
    <div class="py-12 text-center">
      <div class="relative flex flex-col items-center justify-center mb-3">
        <div class="anim-parcel-loader w-12 h-12 rounded-2xl bg-soft-pink-soft border border-soft-pink-border flex items-center justify-center">
          ${SOFT_ICONS.camera}
        </div>
        <span class="anim-loader-shadow w-7 h-1.5 rounded-full bg-soft-pink-pastel mt-1"></span>
      </div>
      <p class="font-display text-sm font-medium text-soft-muted">Carregando fotos dos itens...</p>
    </div>`;

  const apiUrlAlvo = (tipoCeg === "inter" && API_URL_INTER.startsWith("https://")) ? API_URL_INTER : API_URL_NACIONAL;

  try {
    const res = await fetch(`${apiUrlAlvo}?action=fotos&ceg=${encodeURIComponent(cegNome)}&user=${encodeURIComponent(userName || '')}&t=${Date.now()}`);
    const arquivos = await res.json();
    exibirImagensNoModal(arquivos);
  } catch (e) {
    SoundFX.play("error");
    conteudoDiv.innerHTML = `
      <div class="py-10 text-center anim-shake">
        <div class="w-11 h-11 rounded-2xl bg-soft-pink-soft border border-soft-pink-border flex items-center justify-center mx-auto mb-2.5">
          ${SOFT_ICONS.alert}
        </div>
        <p class="text-sm font-bold text-soft-pink-deep">Não foi possível carregar as fotos.</p>
      </div>`;
  }
}

function exibirImagensNoModal(arquivos) {
  const conteudoDiv = document.getElementById("conteudoFotoModal");
  if (!arquivos || arquivos.length === 0) {
    galeriaFotosAtual = [];
    conteudoDiv.innerHTML = `
      <div class="py-10 text-center success-pop">
        <div class="w-12 h-12 rounded-2xl bg-soft-lilac-soft border border-soft-lilac-border flex items-center justify-center mx-auto mb-2.5">
          ${SOFT_ICONS.camera}
        </div>
        <p class="text-sm font-semibold text-soft-muted">Nenhuma foto encontrada para esta CEG.</p>
      </div>`;
    return;
  }

  galeriaFotosAtual = arquivos.map((arq) => {
    const url = typeof arq === "string" ? arq : arq.url;
    const nomeBruto = typeof arq === "object" && arq.nome ? arq.nome : "";
    const nomeLimpo = nomeBruto.replace(/\.[^/.]+$/, "").trim();
    const nomeExibivel = nomeLimpo && !/^img[\s_-]*\d+/i.test(nomeLimpo) && !/^\d+$/.test(nomeLimpo)
      ? nomeLimpo
      : "";
    return { url, nome: nomeExibivel };
  });

  let html = `
    <div class="inline-flex items-center gap-1.5 bg-soft-blue-soft border border-soft-blue-border text-soft-blue-deep text-xs font-semibold px-3.5 py-1.5 rounded-full success-pop">
      ${SOFT_ICONS.star}
      <span>Toque em qualquer foto para abrir em tela cheia com zoom</span>
    </div>
    <div class="flex flex-col gap-4 text-center">`;

  galeriaFotosAtual.forEach((foto, idx) => {
    const atraso = Math.min(idx * 75, 360);
    const etiquetaHTML = foto.nome
      ? `<div class="inline-flex items-center gap-1.5 bg-soft-pink-soft border border-soft-pink-border text-soft-pink-deep font-bold text-xs px-3 py-1 rounded-full mb-3 max-w-full">
           ${SOFT_ICONS.tag}
           <span class="truncate">${foto.nome}</span>
         </div>`
      : ``;

    html += `
      <div class="foto-card group w-full bg-white p-3.5 rounded-3xl border border-soft-border shadow-card flex flex-col items-center" style="--delay: ${atraso}ms;">
        ${etiquetaHTML}
        <button
          type="button"
          onclick="abrirLightbox(galeriaFotosAtual, ${idx}, this.querySelector('img'))"
          aria-label="Ampliar foto ${idx + 1}"
          class="relative w-full overflow-hidden rounded-2xl bg-soft-bg cursor-zoom-in block">
          <img src="${foto.url}" class="w-full h-auto max-h-[64vh] object-contain mx-auto rounded-2xl" alt="${foto.nome || `Foto ${idx + 1}`}" loading="lazy">
          <span class="absolute bottom-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 inline-flex items-center gap-1 bg-[#432D3A]/75 text-white text-[11px] font-bold px-2.5 py-1 rounded-full backdrop-blur-xs">
            <svg class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.8"/><path d="M13.5 13.5L17 17M9 6.8V11.2M6.8 9H11.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
            <span>Ampliar</span>
          </span>
        </button>
      </div>`;
  });

  html += `</div>`;
  conteudoDiv.innerHTML = html;
}

function fecharModalFoto() {
  fecharModalSuave("modalFoto");
}

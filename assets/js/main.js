import { buscarDemo, fotosDemo } from "./dados-demo.js";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const e = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const ic = (n, c = "") => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
let dados = [], filtro = "todos", todos = false, userAtual = "";

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove("on"), 2200); }
function aviso(titulo, texto) { const a = $("#aviso"); a.innerHTML = `<b>${e(titulo)}</b>${e(texto)}`; a.hidden = false; }

// Agrupa itens internacionais da mesma CEG em um só cartão (mesma regra do site antigo).
function agrupar(lista) {
  const nac = [], mapa = {};
  lista.forEach(i => {
    if (i.tipo !== "inter") return nac.push(i);
    const g = mapa[i.ceg] ??= { ...i, subItens: [], parcelas: [] };
    g.subItens.push({ nomeItem: i.item, parcelas: i.parcelas || [] });
    if (i.resumoPago !== "Pago") g.resumoPago = "A pagar";
    if (i.statusEnvio === "solicitar") g.statusEnvio = "solicitar";
    else if (i.statusEnvio === "solicitado" && g.statusEnvio !== "solicitar") g.statusEnvio = "solicitado";
  });
  Object.values(mapa).forEach(g => {
    const n = g.subItens.map(s => s.nomeItem);
    g.itemResumo = `${n.length} ${n.length === 1 ? "item" : "itens"} (${n.slice(0, 2).join(", ")}${n.length > 2 ? " …" : ""})`;
    g.parcelas = g.subItens.flatMap(s => s.parcelas);
  });
  return [...nac, ...Object.values(mapa)];
}
const venc = i => (i.parcelas || []).some(p => p.vencida && !p.pago);
const prioridade = i => venc(i) ? 1 : i.resumoPago !== "Pago" ? 2 : 3;

async function buscar(entrada) {
  if (!entrada.trim()) return;
  userAtual = entrada;
  ["#aviso", "#painel"].forEach(s => $(s).hidden = true); $("#resultados").innerHTML = ""; $("#carregando").hidden = false;
  try {
    dados = agrupar(await buscarDemo(entrada)).sort((a, b) => prioridade(a) - prioridade(b));
  } catch { $("#carregando").hidden = true; return aviso("Não deu para consultar agora", "Tente de novo em instantes. Se continuar, chame a Big Hug no WhatsApp."); }
  $("#carregando").hidden = true;
  if (!dados.length) return aviso("Não encontramos esse @", "Confira se digitou igual ao das suas claims.");
  $("#nTotal").textContent = dados.length;
  $("#nQuitadas").textContent = dados.filter(i => i.resumoPago === "Pago").length;
  $("#nPend").textContent = dados.filter(i => i.resumoPago !== "Pago").length;
  $("#painel").hidden = false; aplicarFiltro("todos");
}

function aplicarFiltro(f) {
  filtro = f; todos = false; $("#expandir").textContent = "Expandir todos";
  $$(".pilula").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === f));
  const regras = { todos: () => true, nacionais: i => i.tipo === "nacional", inters: i => i.tipo === "inter", pendentes: i => i.resumoPago !== "Pago",
    nagom: i => ["solicitar", "solicitado"].includes(i.statusEnvio), recebidos: i => i.statusEnvio === "recebido" };
  const lista = dados.filter(regras[f]);
  $("#bannerEnvio").hidden = !(f === "nagom" && lista.length);
  desenhar(lista);
}

const rotulo = t => { t = String(t).toLowerCase(); return t.includes("frete inter") ? "Frete inter" : t.includes("frete") ? "Frete nacional" : t.includes("taxa") ? "Taxa" : "Item"; };
function parcelas(ps = []) {
  return `<div class="parcelas">${ps.map(p => {
    const [cl, txt] = p.pago ? ["pago", "Pago"] : p.vencida ? ["venc", "Prazo vencido"] : ["pagar", "A pagar"];
    const abre = p.pago ? "" : ` type="button" data-pagar`;
    return `<${p.pago ? "div" : "button"} class="parc parc--${cl}"${abre}><span>${e(rotulo(p.titulo))}<br><small>até ${e(p.prazo)}</small></span><span>${p.pago ? ic("heart", "f") : ic("spark", "f")} ${txt}</span></${p.pago ? "div" : "button"}>`;
  }).join("")}</div>`;
}
function notaEnvio(i) {
  if (i.statusEnvio === "recebido") return `<div class="nota nota--azul">${ic("heart", "f")}<span><b>Itens enviados!</b> Os detalhes do envio chegam pela GOM.</span></div>`;
  if (i.statusEnvio === "solicitado") return `<div class="nota nota--creme">${ic("box")}<span><b>Envio já solicitado.</b> Sua solicitação foi encaminhada para a GOM.</span></div>`;
  if (i.statusEnvio === "solicitar") return `<div class="nota nota--rosa">${ic("spark", "f")}<span><b>A CEG chegou na GOM${i.dataChegada ? ` (dia ${e(i.dataChegada)})` : ""}!</b> Solicite o envio${i.prazoEnvio ? ` até <b>${e(i.prazoEnvio)}</b>` : " dentro do prazo"}.</span></div>`;
  return "";
}
function desenhar(lista) {
  const r = $("#resultados");
  if (!lista.length) { r.innerHTML = `<div class="aviso"><b>Nada por aqui</b>Nenhuma CEG neste filtro.</div>`; return; }
  r.innerHTML = lista.map((i, n) => {
    const pg = i.resumoPago === "Pago" ? ["azul", "Tudo pago"] : venc(i) ? ["rosa", "Prazo vencido"] : ["creme", "A pagar"];
    const env = { recebido: ["azul", "Enviado"], solicitado: ["creme", "Envio solicitado"], solicitar: ["rosa", "Solicitar envio"] }[i.statusEnvio];
    const corpo = i.tipo === "inter" && i.subItens ? i.subItens.map((s, k) => `<div class="sub"><b>${k + 1}. ${e(s.nomeItem)}</b>${parcelas(s.parcelas)}</div>`).join("") : parcelas(i.parcelas);
    return `<article class="cega" style="animation-delay:${n * 70}ms" data-i="${n}">
      <button class="cabeca" aria-expanded="false" aria-controls="c${n}">
        <span class="cabeca__txt"><span class="tags"><span class="tag tag--rosa">${e(i.ceg)}</span><span class="tag tag--${i.tipo === "inter" ? "lilas" : "azul"}">${i.tipo === "inter" ? "Inter" : "Nacional"}</span>${env ? `<span class="tag tag--${env[0]}">${env[1]}</span>` : ""}</span>
        <span class="cabeca__item">${e(i.tipo === "inter" && i.itemResumo ? i.itemResumo : i.item)}</span></span>
        <span class="cabeca__lado"><span class="tag tag--${pg[0]}">${pg[1]}</span><span>${e(i.statusCeg)}</span><span class="seta">${ic("chev")}</span></span>
      </button>
      <div class="corpo" id="c${n}"><div class="corpo__in"><div class="corpo__pad">
        <div class="meta"><span>@${e(i.user)}</span><button class="btn btn--foto" data-foto="${n}">${ic("cam")} Ver fotos</button></div>
        ${notaEnvio(i)}${corpo}</div></div></div></article>`;
  }).join("");
}

// Eventos
$("#busca").addEventListener("submit", ev => { ev.preventDefault(); buscar($("#entrada").value); });
$$("[data-demo]").forEach(b => b.addEventListener("click", () => { $("#entrada").value = "@" + b.dataset.demo; buscar(b.dataset.demo); }));
$$(".pilula").forEach(b => b.addEventListener("click", () => aplicarFiltro(b.dataset.f)));
$("#expandir").addEventListener("click", () => {
  todos = !todos; $$(".cega").forEach(c => { c.classList.toggle("aberta", todos); c.querySelector(".cabeca").setAttribute("aria-expanded", todos); });
  $("#expandir").textContent = todos ? "Recolher todos" : "Expandir todos";
});
$("#resultados").addEventListener("click", ev => {
  const cab = ev.target.closest(".cabeca"), foto = ev.target.closest("[data-foto]");
  if (foto) return abrirFotos(dados[+foto.dataset.foto]?.ceg || "");
  if (ev.target.closest("[data-pagar]")) return abrirPag();
  if (cab) { const c = cab.closest(".cega"); cab.setAttribute("aria-expanded", c.classList.toggle("aberta")); }
});
$("#abrirPag").addEventListener("click", abrirPag);
$("#bannerEnvio").addEventListener("click", () => $("#dlgEnvio").showModal());
$$("dialog").forEach(d => { d.addEventListener("click", ev => { if (ev.target === d || ev.target.closest("[data-fechar]")) d.close(); }); });
$$("[data-demo-link]").forEach(a => a.addEventListener("click", ev => { ev.preventDefault(); $("#statusEnv").hidden = false; }));
$$("[data-copiar]").forEach(b => b.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("#" + b.dataset.copiar).textContent); toast("Copiado ♡"); } catch { toast("Não deu para copiar. Selecione o texto."); }
}));

function abrirPag() {
  const itens = dados.flatMap(i => (i.parcelas || []).filter(p => !p.pago).map(p => `${i.ceg} (${rotulo(p.titulo)})`));
  $("#listaPag").innerHTML = itens.length ? itens.map(t => `<label><input type="checkbox" value="${e(t)}">${e(t)}</label>`).join("") : `<p class="mudo">Nenhum item pendente ✨</p>`;
  $("#statusPag").hidden = true; $("#arquivo").value = ""; $("#dlgPag").showModal();
}
$("#enviarPag").addEventListener("click", () => {
  const s = $("#statusPag"); s.hidden = false;
  if (!$$("#listaPag input:checked").length) return void (s.textContent = "Marque o que você está pagando.");
  if (!$("#arquivo").files.length) return void (s.textContent = "Anexe o comprovante (JPG, PNG ou PDF).");
  s.textContent = "Demonstração: nada foi enviado. O envio real chega em uma etapa futura.";
});
function abrirFotos(ceg) {
  $("#tFotoNome").textContent = ceg;
  $("#fotos").innerHTML = fotosDemo(ceg).map(f => `<figure class="foto"><img src="${f.url}" alt="${e(f.nome)}" loading="lazy"><figcaption>${e(f.nome)}</figcaption></figure>`).join("");
  $("#dlgFoto").showModal();
}

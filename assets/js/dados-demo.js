// DADOS FICTÍCIOS (etapa 2). Mesmo formato do site antigo, sem valores em R$ (modelo A).
// Na etapa 4, esta função será trocada pela busca segura no banco de dados.
const base = [
  { ceg:"Sorvete de Morango (demo)", tipo:"nacional", user:"mochi_demo", item:"Álbum Sweet Dream", statusCeg:"Na GOM", dataChegada:"05/12", prazoEnvio:"20/12", statusEnvio:"solicitar", resumoPago:"A pagar",
    parcelas:[{titulo:"Item",prazo:"10/11",pago:true,vencida:false},{titulo:"Frete nacional",prazo:"15/12",pago:false,vencida:false}] },
  { ceg:"Pop-up Nuvem (demo)", tipo:"inter", user:"mochi_demo", item:"Photocard set A", statusCeg:"A caminho", statusEnvio:"aguardando_ceg", resumoPago:"Pago",
    parcelas:[{titulo:"Item",prazo:"01/11",pago:true,vencida:false}] },
  { ceg:"Pop-up Nuvem (demo)", tipo:"inter", user:"mochi_demo", item:"Lucky draw B", statusCeg:"A caminho", statusEnvio:"aguardando_ceg", resumoPago:"A pagar",
    parcelas:[{titulo:"Frete inter",prazo:"01/12",pago:false,vencida:true},{titulo:"Taxa",prazo:"30/12",pago:false,vencida:false}] },
  { ceg:"Lojinha Estrelinha (demo)", tipo:"nacional", user:"mochi_demo", item:"Pelúcia 10cm", statusCeg:"Concluída", statusEnvio:"recebido", resumoPago:"Pago",
    parcelas:[{titulo:"Item",prazo:"02/10",pago:true,vencida:false},{titulo:"Frete nacional",prazo:"20/10",pago:true,vencida:false}] },
  { ceg:"Nuvem de Álbuns (demo)", tipo:"nacional", user:"luna_demo", item:"Álbum Moonlight", statusCeg:"Em andamento", statusEnvio:"aguardando_ceg", resumoPago:"A pagar",
    parcelas:[{titulo:"Item",prazo:"18/12",pago:false,vencida:false}] }
];
const norm = t => String(t ?? "").trim().toLowerCase().replace(/^@/, "");
export function buscarDemo(entrada) {
  const alvo = norm(entrada);
  return new Promise(ok => setTimeout(() => ok(alvo ? base.filter(i => norm(i.user) === alvo) : []), 700));
}
// Fotos fictícias (desenhos em SVG), apenas para a demonstração.
export function fotosDemo(ceg) {
  const cores = [["#ffd9e8","#c1a8f7"],["#dff0ff","#ffd9e8"]];
  return cores.map(([a, b], i) => ({ nome: i ? "Detalhe do set" : "Set completo", url:
    "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 260'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='400' height='260' rx='24' fill='url(#g)'/><text x='200' y='135' font-size='20' text-anchor='middle' fill='#6b4bb8' font-family='sans-serif'>foto fictícia ♡</text></svg>`) }));
}

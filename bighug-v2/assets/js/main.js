// Etapa 1: apenas confirma que o JavaScript do site está carregando.
const selo = document.getElementById("status-js-selo");
if (selo) {
  selo.textContent = "Pronto";
  selo.className = "selo selo--azul";
}

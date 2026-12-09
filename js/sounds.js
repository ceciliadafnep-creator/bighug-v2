/* Sistema de Efeitos Sonoros Soft Kawaii (Web Audio API)
 * - Não toca automaticamente ao entrar no site (respeita autoplay)
 * - Salva preferência do usuário em localStorage
 * - Evita sobreposição excessiva com controle de intervalo mínimo
 */
const SoundFX = (() => {
  const STORAGE_KEY = "bighug_sound_enabled";
  let ctx = null;
  let enabled = true;
  let lastPlayedAt = 0;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) enabled = saved === "true";
  } catch (e) {}

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone({ freq = 520, endFreq = null, duration = 0.08, delay = 0, type = "sine", volume = 0.045 }) {
    const audio = ensureContext();
    if (!audio) return;

    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function play(name) {
    if (!enabled) return;
    const now = performance.now();
    if (now - lastPlayedAt < 45) return;
    lastPlayedAt = now;

    switch (name) {
      case "click":
        tone({ freq: 540, endFreq: 640, duration: 0.055, type: "sine", volume: 0.04 });
        break;
      case "filter":
        tone({ freq: 620, endFreq: 760, duration: 0.065, type: "triangle", volume: 0.038 });
        break;
      case "loaded":
        tone({ freq: 659, duration: 0.08, delay: 0, type: "sine", volume: 0.036 });
        tone({ freq: 880, duration: 0.09, delay: 0.06, type: "sine", volume: 0.038 });
        tone({ freq: 1174, duration: 0.14, delay: 0.12, type: "triangle", volume: 0.032 });
        break;
      case "expand":
        tone({ freq: 494, duration: 0.075, delay: 0, type: "sine", volume: 0.036 });
        tone({ freq: 659, duration: 0.09, delay: 0.045, type: "sine", volume: 0.04 });
        break;
      case "collapse":
        tone({ freq: 560, endFreq: 420, duration: 0.08, type: "sine", volume: 0.032 });
        break;
      case "modalOpen":
        tone({ freq: 523, duration: 0.09, delay: 0, type: "sine", volume: 0.035 });
        tone({ freq: 659, duration: 0.11, delay: 0.05, type: "triangle", volume: 0.035 });
        break;
      case "modalClose":
        tone({ freq: 523, endFreq: 392, duration: 0.09, type: "sine", volume: 0.03 });
        break;
      case "copy":
        tone({ freq: 784, duration: 0.07, delay: 0, type: "sine", volume: 0.04 });
        tone({ freq: 1046, duration: 0.11, delay: 0.055, type: "triangle", volume: 0.042 });
        break;
      case "success":
        tone({ freq: 523, duration: 0.08, delay: 0, type: "sine", volume: 0.042 });
        tone({ freq: 659, duration: 0.09, delay: 0.065, type: "sine", volume: 0.045 });
        tone({ freq: 784, duration: 0.1, delay: 0.13, type: "triangle", volume: 0.045 });
        tone({ freq: 1046, duration: 0.18, delay: 0.2, type: "sine", volume: 0.042 });
        break;
      case "back":
        tone({ freq: 587, duration: 0.07, delay: 0, type: "sine", volume: 0.035 });
        tone({ freq: 440, duration: 0.09, delay: 0.05, type: "sine", volume: 0.035 });
        break;
      case "error":
        tone({ freq: 260, endFreq: 210, duration: 0.1, type: "triangle", volume: 0.04 });
        break;
    }
  }

  function updateToggleUI() {
    const btn = document.getElementById("btnToggleSom");
    const icon = document.getElementById("iconToggleSom");
    const label = document.getElementById("labelToggleSom");
    if (!btn || !icon) return;

    icon.innerHTML = enabled ? SOFT_ICONS.soundOn : SOFT_ICONS.soundOff;
    btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    btn.title = enabled ? "Desativar sons" : "Ativar sons";
    if (label) label.textContent = enabled ? "Sons" : "Mudo";

    if (enabled) {
      btn.classList.remove("opacity-70");
    } else {
      btn.classList.add("opacity-70");
    }
  }

  function toggle() {
    enabled = !enabled;
    try {
      localStorage.setItem(STORAGE_KEY, String(enabled));
    } catch (e) {}
    updateToggleUI();
    if (enabled) {
      lastPlayedAt = 0;
      play("copy");
      if (typeof mostrarToast === "function") {
        mostrarToast("Sons de interação ativados!", "sucesso");
      }
    } else if (typeof mostrarToast === "function") {
      mostrarToast("Sons silenciados.", "aviso");
    }
  }

  function init() {
    updateToggleUI();
  }

  return { play, toggle, init, isEnabled: () => enabled };
})();

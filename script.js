
const screens = [...document.querySelectorAll(".screen")];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const progressBar = document.querySelector("#progress span");

let current = screens.find(screen => screen.classList.contains("active")) || screens[0];
let busy = false;

// ==========================================================
// Música de fundo
// ==========================================================

const music = document.getElementById("backgroundMusic");
const musicToggle = document.getElementById("musicToggle");
const musicIcon = musicToggle.querySelector(".music-control-icon");
const musicLabel = musicToggle.querySelector(".music-control-label");

let musicStarted = false;
let toastTimer;

function updateMusicControl() {
  if (music.paused) {
    musicIcon.textContent = "♪";
    musicLabel.textContent = "Continuar";
    musicToggle.setAttribute("aria-label", "Continuar música");
    musicToggle.setAttribute("aria-pressed", "true");
  } else {
    musicIcon.textContent = "Ⅱ";
    musicLabel.textContent = "Música";
    musicToggle.setAttribute("aria-label", "Pausar música");
    musicToggle.setAttribute("aria-pressed", "false");
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 4000);
}

// Começa a música em 00:30 quando a pessoa entra no site.
async function startMusic() {
  if (musicStarted) return;

  try {
    music.currentTime = 30;
    await music.play();

    musicStarted = true;
    musicToggle.hidden = false;
    updateMusicControl();
  } catch (error) {
    console.error("Não foi possível iniciar a música:", error);
    showToast("Não consegui carregar a música. Confira o arquivo de áudio.");
  }
}

// Controle para pausar e continuar a reprodução.
musicToggle.addEventListener("click", async () => {
  if (music.paused) {
    try {
      await music.play();
    } catch (error) {
      console.error("Não foi possível continuar a música:", error);
      showToast("Não foi possível continuar a música.");
    }
  } else {
    music.pause();
  }

  updateMusicControl();
});

// Mantém o botão sincronizado com o estado do áudio.
music.addEventListener("play", updateMusicControl);
music.addEventListener("pause", updateMusicControl);

// Quando a música terminar, recomeça a partir de 00:30.
music.addEventListener("ended", async () => {
  try {
    music.currentTime = 30;
    await music.play();
  } catch (error) {
    console.error("Não foi possível repetir a música:", error);
  }
});

// ==========================================================
// Navegação entre as telas
// ==========================================================

// Barra fina de progresso: acompanha a etapa atual.
function updateProgress() {
  const step = screens.indexOf(current) + 1;
  progressBar.style.width = (step / screens.length * 100) + "%";
}

// Transição suave: a tela atual some e a próxima aparece.
function showScreen(id) {
  const next = document.getElementById(id);
  if (!next || next === current || busy) return;
  busy = true;

  const finish = () => {
    current.classList.remove("active", "leaving");
    next.classList.add("active");
    current = next;
    window.scrollTo(0, 0);
    updateProgress();
    busy = false;
  };

  if (reduceMotion) {
    finish();
  } else {
    current.classList.add("leaving");
    setTimeout(finish, 380);
  }
}

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    // A música começa somente quando a pessoa abre a experiência.
    if (button.dataset.go === "letter" && current.id === "welcome") {
      startMusic();
    }

    showScreen(button.dataset.go);
  });
});

// ==========================================================
// Cartões de mensagens
// ==========================================================

const messageBox = document.getElementById("messageReveal");

document.querySelectorAll(".memory-card").forEach(card => {
  card.addEventListener("click", () => {
    document.querySelectorAll(".memory-card").forEach(item => {
      item.classList.remove("selected");
    });

    card.classList.add("selected");
    messageBox.textContent = card.dataset.message;

    // Reinicia a animação de revelação a cada cartão.
    messageBox.classList.remove("pop");
    void messageBox.offsetWidth;
    messageBox.classList.add("pop");
  });
});

// ==========================================================
// Reiniciar experiência
// ==========================================================

document.getElementById("restart").addEventListener("click", () => {
  showScreen("welcome");
});

// Inicialização.
updateProgress();

// ==========================================================
// Partículas discretas no fundo (canvas leve, sem bibliotecas)
// ==========================================================

(function sparkles() {
  const canvas = document.getElementById("sparkles");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1, particles = [];

  // Brilho pré-renderizado uma única vez, para o desenho ficar leve.
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;

  const sctx = sprite.getContext("2d");
  const glow = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);

  glow.addColorStop(0, "rgba(255, 224, 232, 1)");
  glow.addColorStop(.25, "rgba(240, 169, 188, .6)");
  glow.addColorStop(1, "rgba(240, 169, 188, 0)");

  sctx.fillStyle = glow;
  sctx.fillRect(0, 0, 64, 64);

  function make(randomY) {
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + 20,
      size: 5 + Math.random() * 14,
      speed: 4 + Math.random() * 9,
      drift: (Math.random() - .5) * 6,
      phase: Math.random() * Math.PI * 2,
      twinkle: .4 + Math.random() * .8,
      alpha: .25 + Math.random() * .45
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;

    canvas.width = w * dpr;
    canvas.height = h * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = w < 650 ? 26 : 44;
    particles = Array.from({ length: count }, () => make(true));

    if (reduceMotion) draw(0);
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);

    for (const p of particles) {
      const tw = .55 + .45 * Math.sin(t * p.twinkle + p.phase);

      ctx.globalAlpha = p.alpha * tw;
      ctx.drawImage(
        sprite,
        p.x - p.size / 2,
        p.y - p.size / 2,
        p.size,
        p.size
      );
    }

    ctx.globalAlpha = 1;
  }

  let last = 0;

  function frame(now) {
    const t = now / 1000;
    const dt = Math.min(t - last, .05);
    last = t;

    for (const p of particles) {
      p.y -= p.speed * dt;
      p.x += p.drift * dt;

      if (p.y < -20) {
        Object.assign(p, make(false), {
          x: Math.random() * w
        });
      }
    }

    draw(t);
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);

  resize();

  if (!reduceMotion) {
    requestAnimationFrame(frame);
  }
})();

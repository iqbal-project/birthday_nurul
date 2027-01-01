window.Slide2Voice = (() => {
  let blown = false;
  let recognition = null;

  function spawnConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#f4a7b9", "#ffd1dc", "#e6c39c", "#fffdf9"];
    const pieces = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 200,
      r: 4 + Math.random() * 5,
      vy: 2 + Math.random() * 3.5,
      vx: -1.5 + Math.random() * 3,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.r, p.r * 0.65);
      });
      frames += 1;
      if (frames < 180) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    tick();
  }

  function blowOut() {
    if (blown) return;
    blown = true;
    document.getElementById("candle-flame")?.classList.add("is-out");
    document.getElementById("candle-smoke")?.classList.add("is-active");
    const status = document.getElementById("voice-status");
    if (status) status.textContent = "Lilinnya padam. Selamat ulang tahun, Nurul!";
    spawnConfetti();
    setTimeout(() => {
      document.getElementById("btn-to-slide-3")?.classList.remove("is-hidden");
    }, 1500);
  }

  function startMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const status = document.getElementById("voice-status");
    if (!SR) {
      if (status) status.textContent = "Browser tidak mendukung mic otomatis, pakai 'Tiup Manual' ya.";
      return;
    }
    recognition = new SR();
    recognition.lang = "id-ID";
    recognition.interimResults = true;
    if (status) status.textContent = "Mendengarkan... ucapkan 'I love you Iqbal'";

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript.toLowerCase())
        .join(" ");
      if (transcript.includes("love you") || transcript.includes("iqbal")) {
        recognition.stop();
        blowOut();
      }
    };
    recognition.start();
  }

  function init() {
    const frame = document.getElementById("photo-3d-frame");
    const stage = document.querySelector(".cake-stage");
    stage?.addEventListener("pointermove", (e) => {
      const rect = stage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      if (frame) frame.style.transform = `rotateY(${nx * 24}deg) rotateX(${-ny * 20}deg)`;
    });

    document.getElementById("btn-mic")?.addEventListener("click", startMic);
    document.getElementById("btn-blow-manual")?.addEventListener("click", blowOut);
  }

  return { init };
})();
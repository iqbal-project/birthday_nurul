window.Slide4Game = (() => {
  let isGiftLocked = false;

  function evadeNoButton() {
    const btnNo = document.getElementById("btn-no");
    const frame = document.getElementById("letter-box");
    if (!btnNo || !frame) return;

    // Pastikan tombol bergerak relatif di dalam frame .letter-box
    const pad = 16;
    const frameRect = frame.getBoundingClientRect();
    const btnW = btnNo.offsetWidth || 88;
    const btnH = btnNo.offsetHeight || 42;

    const maxX = Math.max(pad, frameRect.width - btnW - pad);
    const maxY = Math.max(pad, frameRect.height - btnH - pad);

    // Posisi acak baru di dalam frame (minimal geser agak jauh dari posisi lama)
    const prevX = parseFloat(btnNo.style.left) || 0;
    const prevY = parseFloat(btnNo.style.top) || 0;

    let x = pad;
    let y = pad;
    for (let i = 0; i < 8; i++) {
      x = pad + Math.random() * (maxX - pad);
      y = pad + Math.random() * (maxY - pad);
      if (Math.hypot(x - prevX, y - prevY) > 60) break;
    }

    btnNo.style.position = "absolute";
    btnNo.style.left = `${Math.round(x)}px`;
    btnNo.style.top = `${Math.round(y)}px`;
    btnNo.style.zIndex = "15";
    btnNo.style.transition = "left 0.18s ease, top 0.18s ease";
  }

  function init(onGiftClick) {
    const btnNo = document.getElementById("btn-no");
    const btnYes = document.getElementById("btn-yes");
    const btnGift = document.getElementById("btn-take-gift");

    if (btnNo) {
      // Kabur saat disentuh, diarahkan kursor, atau dicoba diklik
      btnNo.addEventListener("pointerenter", evadeNoButton);
      btnNo.addEventListener(
        "touchstart",
        (e) => {
          e.preventDefault();
          evadeNoButton();
        },
        { passive: false }
      );
      btnNo.addEventListener("click", (e) => {
        e.preventDefault();
        evadeNoButton();
      });
    }

    btnYes?.addEventListener("click", () => {
      if (btnNo) btnNo.style.display = "none";
      document.getElementById("question-state")?.classList.add("is-hidden");
      document.getElementById("hope-state")?.classList.remove("is-hidden");
    });

    btnGift?.addEventListener("click", () => {
      if (isGiftLocked) return;
      isGiftLocked = true;
      btnGift.disabled = true;
      onGiftClick?.(() => {
        isGiftLocked = false;
        btnGift.disabled = false;
      });
    });
  }

  return { init };
})();
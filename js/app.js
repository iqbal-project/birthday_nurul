document.addEventListener("DOMContentLoaded", () => {
  const data = window.BIRTHDAY_DATA;
  const slides = Array.from(document.querySelectorAll(".slide"));
  const unboxingVideo = document.getElementById("unboxing-video");
  const INTERLUDE_DURATION_MS = 7000; // ubah ke 8000 / 10000 sesuai selera
  let interludeTimer = null;

  function syncSlideBodyState(targetNumber) {
    document.body.classList.toggle("on-slide-2", targetNumber === 2);
    if (targetNumber !== 2) {
      document.querySelector(".festive-layer")?.classList.remove("is-active");
    }
  }

  function syncUnboxingVideo(targetNumber) {
    if (!unboxingVideo) return;
    if (targetNumber === 5) {
      unboxingVideo.muted = true;
      unboxingVideo.loop = true;
      unboxingVideo.play().catch(() => {});
    } else if (!unboxingVideo.paused) {
      unboxingVideo.pause();
    }
  }

  function goToSlide(targetNumber) {
    const current = document.querySelector(".slide.is-active");
    const next = document.getElementById(`slide-${targetNumber}`);
    if (!next || current === next) return;

    syncSlideBodyState(targetNumber);

    if (current) {
      current.classList.remove("is-visible");
      current.classList.add("is-leaving");
      setTimeout(() => {
        current.classList.remove("is-active", "is-leaving");
      }, 450);
    }

    setTimeout(() => {
      next.classList.add("is-active");
      requestAnimationFrame(() => next.classList.add("is-visible"));

      syncUnboxingVideo(targetNumber);

      if (targetNumber === 6) {
        window.Slide6Booth?.startCamera?.();
      } else {
        window.Slide6Booth?.stopCamera?.();
      }
    }, 320);
  }

  // Isi teks & foto utama dari data.js
  document.getElementById("riddle-text").textContent = data.riddle;
  document.getElementById("question-text").textContent = data.question2027;
  document.getElementById("hope-text").textContent = data.hope2027;
  document.getElementById("booth-date").textContent = data.boothDate;

  const heroImg = document.querySelector("#photo-3d-frame img");
  const heroCap = document.querySelector("#photo-3d-frame .photo-3d-caption");
  if (heroImg && data.heroPhoto?.src) heroImg.src = data.heroPhoto.src;
  if (heroCap && data.heroPhoto?.caption) heroCap.textContent = data.heroPhoto.caption;

  // Slide 1: OTP 6 digit
  const otpBoxes = Array.from(document.querySelectorAll(".otp-box"));
  otpBoxes.forEach((box, i) => {
    box.addEventListener("input", () => {
      box.value = box.value.replace(/\D/g, "").slice(0, 1);
      if (box.value && i < otpBoxes.length - 1) otpBoxes[i + 1].focus();
    });
    box.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !box.value && i > 0) otpBoxes[i - 1].focus();
    });
  });

  document.getElementById("btn-unlock")?.addEventListener("click", () => {
    const code = otpBoxes.map((b) => b.value).join("");
    const err = document.getElementById("otp-error");
    if (code === data.passcode) {
      err.textContent = "";
      goToSlide(2);
    } else {
      err.textContent = "Belum tepat, coba ingat lagi ya.";
      const card = document.querySelector(".otp-card");
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
    }
  });

  // Init modul slide
  window.Slide2Voice?.init?.();
  window.Slide3Deck?.init?.(data.memories);
  window.Slide4Game?.init?.((unlockGift) => {
    const overlay = document.getElementById("interlude-overlay");
    const text = document.getElementById("interlude-text");
    if (!overlay || !text) {
      goToSlide(5);
      unlockGift?.();
      return;
    }

    text.textContent = data.interludeText;
    overlay.classList.add("is-open", "is-active", "is-visible");
    overlay.setAttribute("aria-hidden", "false");

    const finishInterlude = () => {
      clearTimeout(interludeTimer);
      interludeTimer = null;
      overlay.removeEventListener("click", finishInterlude);
      overlay.classList.remove("is-open", "is-active", "is-visible");
      overlay.setAttribute("aria-hidden", "true");
      goToSlide(5);
      unlockGift?.();
    };

    clearTimeout(interludeTimer);
    overlay.addEventListener("click", finishInterlude, { once: true });
    interludeTimer = setTimeout(finishInterlude, INTERLUDE_DURATION_MS);
  });
  window.Slide6Booth?.init?.(data.boothDate);

  // Navigasi lanjutan
  document.getElementById("btn-to-slide-3")?.addEventListener("click", () => goToSlide(3));
  document.getElementById("btn-to-slide-4")?.addEventListener("click", () => goToSlide(4));
  document.getElementById("btn-to-slide-6")?.addEventListener("click", () => goToSlide(6));

  // Restart dari Slide 6
  document.getElementById("btn-restart")?.addEventListener("click", () => {
    clearTimeout(interludeTimer);
    interludeTimer = null;
    syncUnboxingVideo(1);
    window.Slide6Booth?.stopCamera?.();
    syncSlideBodyState(1);
    slides.forEach((s) => s.classList.remove("is-active", "is-visible", "is-leaving"));
    document.getElementById("slide-1").classList.add("is-active", "is-visible");
  });
});
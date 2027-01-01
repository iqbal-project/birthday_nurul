(() => {
  const festiveLayer = document.querySelector(".festive-layer");
  const slide2 = document.getElementById("slide-2");
  const balloonField = document.querySelector(".balloon-field");
  const glitterField = document.querySelector(".glitter-field");

  let candleBlown = false;
  let fadeTimer = null;

  function clearParticles() {
    if (balloonField) balloonField.innerHTML = "";
    if (glitterField) glitterField.innerHTML = "";
  }

  function spawnParticles() {
    if (!balloonField || !glitterField) return;
    clearParticles();

    const palette = ["#f7b2c4", "#f9d6a5", "#fff3e6", "#e89ab0", "#d9b382"];

    for (let i = 0; i < 12; i++) {
      const b = document.createElement("span");
      b.className = "festive-balloon";
      b.style.left = `${(i * 8.3 + Math.random() * 4).toFixed(1)}%`;
      b.style.setProperty("--size", `${28 + Math.round(Math.random() * 16)}px`);
      b.style.setProperty("--color", palette[i % palette.length]);
      b.style.setProperty("--dur", `${7.5 + Math.random() * 4.5}s`);
      b.style.setProperty("--delay", `${-(Math.random() * 2.5)}s`);
      balloonField.appendChild(b);
    }

    for (let i = 0; i < 48; i++) {
      const g = document.createElement("span");
      g.className = "festive-glitter";
      g.style.left = `${(Math.random() * 100).toFixed(1)}%`;
      g.style.setProperty("--size", `${5 + Math.round(Math.random() * 7)}px`);
      g.style.setProperty("--color", i % 3 === 0 ? "#ffd166" : palette[i % palette.length]);
      g.style.setProperty("--dur", `${4 + Math.random() * 3.8}s`);
      g.style.setProperty("--delay", `${-(Math.random() * 2)}s`);
      glitterField.appendChild(g);
    }
  }

  function isSlide2Active() {
    if (!slide2) return false;
    const rect = slide2.getBoundingClientRect();
    const visibleByClass =
      slide2.classList.contains("active") ||
      slide2.classList.contains("is-active") ||
      slide2.dataset.active === "true";
    const visibleByRect =
      rect.width > 0 &&
      Math.abs(rect.left) < window.innerWidth * 0.5 &&
      rect.height > 100;
    return visibleByClass || visibleByRect;
  }

  function stopFestiveLayer() {
    window.clearTimeout(fadeTimer);
    document.body.classList.remove("on-slide-2");
    festiveLayer?.classList.remove("is-active");

    fadeTimer = window.setTimeout(() => {
      if (!isSlide2Active()) {
        clearParticles();
      }
    }, 350);
  }

  function syncFestiveWithSlide() {
    if (isSlide2Active() && candleBlown) {
      window.clearTimeout(fadeTimer);
      document.body.classList.add("on-slide-2", "candle-blown");
      slide2?.classList.add("is-blown");
      festiveLayer?.classList.add("is-active");
      if (!balloonField?.childElementCount) {
        spawnParticles();
      }
    } else {
      stopFestiveLayer();
    }
  }

  const prevTrigger = window.triggerCandleBlown;
  window.triggerCandleBlown = () => {
    candleBlown = true;
    prevTrigger?.();
    if (isSlide2Active()) {
      document.body.classList.add("on-slide-2", "candle-blown");
      slide2?.classList.add("is-blown");
      festiveLayer?.classList.add("is-active");
      spawnParticles();
    }
  };

  window.stopFestiveLayer = stopFestiveLayer;

  // Langsung hentikan balon & glitter saat tombol buka kenangan / navigasi diklik
  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target.closest("button, a, [data-slide], [data-target]");
      if (!btn) return;
      const label = (btn.textContent || "").toLowerCase();
      if (
        /buku kenangan|lanjut|berikutnya|next|prev|slide-3|kenangan/.test(label) ||
        (btn.closest("#slide-2") &&
          btn !== document.getElementById("btn-blow-manual") &&
          btn !== document.getElementById("btn-mic") &&
          !/tiup|mic/i.test(label))
      ) {
        window.setTimeout(syncFestiveWithSlide, 60);
      }
    },
    true
  );

  // Pantau perubahan class/style slide (untuk router/carousel custom)
  if (slide2) {
    const slideObserver = new MutationObserver(syncFestiveWithSlide);
    slideObserver.observe(slide2, {
      attributes: true,
      attributeFilter: ["class", "style", "data-active"],
    });
  }

  window.addEventListener("hashchange", syncFestiveWithSlide);
  window.addEventListener("popstate", syncFestiveWithSlide);
})();
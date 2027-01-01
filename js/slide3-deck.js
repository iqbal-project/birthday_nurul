window.Slide3Deck = (() => {
  let index = 0;
  let cards = [];

  function updateUI() {
    const total = cards.length;
    const counter = document.getElementById("deck-counter");
    if (counter) {
      counter.textContent = `${String(Math.min(index + 1, total)).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    }
    cards.forEach((card, i) => {
      const offset = i - index;
      if (offset < 0) {
        card.classList.add("is-flipped");
      } else {
        card.classList.remove("is-flipped");
        const tilt = (i % 2 === 0 ? 1 : -1) * Math.min(offset * 1.4, 5);
        card.style.zIndex = String(total - offset);
        card.style.transform = `translateY(${offset * 4}px) rotate(${tilt}deg)`;
      }
    });
    if (index >= total - 1) {
      document.getElementById("btn-to-slide-4")?.classList.remove("is-hidden");
    }
  }

  function next() {
    if (index < cards.length - 1) {
      index += 1;
      updateUI();
    }
  }

  function prev() {
    if (index > 0) {
      index -= 1;
      updateUI();
    }
  }

  function init(memories) {
    const stage = document.getElementById("deck-stage");
    if (!stage) return;
    stage.innerHTML = "";
    cards = memories.map((m, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      const el = document.createElement("article");
      el.className = "deck-card";
      el.innerHTML = `
        <div class="deck-media">
          <img src="${m.src}" alt="${m.caption}" onload="this.nextElementSibling.style.display='none'" onerror="this.style.display='none'" />
          <div class="deck-placeholder">Foto ${num}<br /><span>Belum di-upload</span></div>
        </div>
        <p class="deck-caption"><small>${num}.</small> ${m.caption}</p>
      `;
      el.addEventListener("click", next);
      stage.appendChild(el);
      return el;
    });
    updateUI();

    document.getElementById("btn-next-card")?.addEventListener("click", next);
    document.getElementById("btn-prev-card")?.addEventListener("click", prev);
  }

  return { init };
})();
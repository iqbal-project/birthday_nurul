window.Slide6Booth = (() => {
  let stream = null;
  let facingMode = "user";
  let photos = [];
  let isCapturing = false;
  let boothDateText = "";

  const STRIP_TEMPLATE_CANDIDATES = [
    "assets/images/strip-frame.png",
    "assets/images/strip-frame.jpg",
    "assets/images/strip-frame.jpeg",
    "./assets/images/strip-frame.png",
    "/assets/images/strip-frame.png",
  ];

  // Koordinat [x, y, w, h] rasio 0..1 untuk 3 slot foto jika memakai template gambar eksternal
  const SLOT_RECTS = [
    [0.24, 0.285, 0.52, 0.168],
    [0.24, 0.472, 0.52, 0.168],
    [0.24, 0.658, 0.52, 0.168],
  ];

  const els = () => ({
    video: document.getElementById("booth-video"),
    canvas: document.getElementById("booth-canvas"),
    badge: document.getElementById("countdown-badge"),
    flash: document.getElementById("flash-overlay"),
    slots: Array.from(document.querySelectorAll("#booth-slots .slot")),
    timerSelect: document.getElementById("timer-select"),
    switchBtn: document.getElementById("btn-switch-cam"),
    startBtn: document.getElementById("startBoothBtn"),
    snapBtn: document.getElementById("btn-snap"),
    captureActions: document.getElementById("booth-capture-actions"),
    resultActions: document.getElementById("booth-result-actions"),
    downloadBtn: document.getElementById("btn-download"),
    retakeBtn: document.getElementById("btn-retake"),
    fallbackInput: document.getElementById("boothFallbackInput"),
    status: document.getElementById("boothStatus"),
    dateLabel: document.getElementById("booth-date"),
  });

  function setStatus(msg) {
    const { status } = els();
    if (status) status.textContent = msg;
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
    }
  }

  function renderSlots() {
    const { slots, captureActions, resultActions } = els();
    slots.forEach((slot, idx) => {
      const src = photos[idx];
      if (src) {
        slot.innerHTML = `<img src="${src}" alt="Foto ${idx + 1}" />`;
      } else {
        slot.textContent = String(idx + 1);
      }
    });

    const complete = photos.length === 3;
    captureActions?.classList.toggle("is-hidden", complete);
    resultActions?.classList.toggle("is-hidden", !complete);
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function runCountdown(seconds) {
    const { badge } = els();
    if (!badge) return;
    badge.classList.remove("is-hidden");
    for (let i = seconds; i >= 1; i--) {
      badge.textContent = String(i);
      await sleep(1000);
    }
    badge.classList.add("is-hidden");
  }

  function triggerFlash() {
    const { flash } = els();
    if (!flash) return;
    flash.classList.add("is-flash");
    setTimeout(() => flash.classList.remove("is-flash"), 260);
  }

  function captureFrameFromVideo() {
    const { video, canvas } = els();
    if (!video || !canvas || !video.videoWidth || !video.videoHeight) return null;

    const targetW = 960;
    const targetH = 720;
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    ctx.save();
    if (facingMode === "user") {
      ctx.translate(targetW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, targetW, targetH);
    ctx.restore();
    triggerFlash();
    return canvas.toDataURL("image/jpeg", 0.92);
  }

  async function startCamera() {
    const { video } = els();
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("Kamera tidak didukung browser. Gunakan mode pilih foto.");
      return false;
    }

    stopCamera();
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => {});
      }
      setStatus("Kamera aktif. Siap ambil 3 foto!");
      return true;
    } catch {
      setStatus("Kamera tidak aktif atau izin ditolak. Tap Ambil 3 Foto untuk pilih foto.");
      return false;
    }
  }

  async function takeThreePhotos() {
    if (isCapturing) return;
    const { timerSelect, fallbackInput } = els();

    const active = stream || (await startCamera());
    if (!active) {
      fallbackInput?.click();
      return;
    }

    isCapturing = true;
    photos = [];
    renderSlots();

    const sec = Number(timerSelect?.value || 3);
    for (let i = 0; i < 3; i++) {
      setStatus(`Bersiap foto ${i + 1} dari 3...`);
      await runCountdown(sec);
      const dataUrl = captureFrameFromVideo();
      if (dataUrl) {
        photos.push(dataUrl);
        renderSlots();
      } else {
        setStatus(`Frame foto ${i + 1} belum siap, coba aktifkan kamera lagi.`);
        break;
      }
      if (i < 2) await sleep(550);
    }

    isCapturing = false;
    setStatus(
      photos.length === 3
        ? "Selesai! Strip foto siap disimpan."
        : "Foto terhenti, coba lagi ya."
    );
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Gagal memuat: ${src}`));
      img.src = src;
    });
  }

  async function loadStripTemplate() {
    const candidates = window.STRIP_FRAME_URL
      ? [window.STRIP_FRAME_URL, ...STRIP_TEMPLATE_CANDIDATES]
      : STRIP_TEMPLATE_CANDIDATES;

    for (const src of candidates) {
      try {
        const img = await loadImage(src);
        return { img, src };
      } catch {
        // lanjut
      }
    }
    return { img: null, src: null };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawCoverImage(ctx, img, x, y, w, h, radius = 22) {
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;

    if (imgRatio > boxRatio) {
      sw = img.height * boxRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / boxRatio;
      sy = (img.height - sh) / 2;
    }

    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  function wrapTextLines(ctx, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = "";

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawBow(ctx, cx, cy, scale = 1, color = "#E11D48", dark = "#881337") {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.fillStyle = color;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";

    // Pita menjuntai di belakang
    ctx.beginPath();
    ctx.moveTo(-10, 12);
    ctx.lineTo(-34, 58);
    ctx.lineTo(-10, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, 12);
    ctx.lineTo(34, 58);
    ctx.lineTo(10, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sayap kiri & kanan
    ctx.beginPath();
    ctx.ellipse(-38, 0, 38, 24, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(38, 0, 38, 24, 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Simpul tengah
    roundRectPath(ctx, -16, -16, 32, 32, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawCherry(ctx, cx, cy, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#5A0D21";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-20, 12);
    ctx.quadraticCurveTo(-8, -38, 10, -54);
    ctx.moveTo(22, 16);
    ctx.quadraticCurveTo(18, -28, 10, -54);
    ctx.stroke();

    ctx.fillStyle = "#E11D48";
    ctx.strokeStyle = "#7F1D1D";
    ctx.lineWidth = 5;

    [-20, 22].forEach((bx, idx) => {
      const by = idx === 0 ? 16 : 20;
      ctx.beginPath();
      ctx.arc(bx, by, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(bx - 7, by - 7, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#E11D48";
    });
    ctx.restore();
  }

  function drawPartyHat(ctx, cx, cy, scale = 1, angle = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(38, 30);
    ctx.lineTo(-38, 30);
    ctx.closePath();
    ctx.fillStyle = "#FFE4EC";
    ctx.fill();
    ctx.strokeStyle = "#C40C2E";
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.fillStyle = "#D61A3C";
    ctx.fillRect(-19, -10, 38, 12);
    ctx.fillRect(-31, 14, 62, 12);

    ctx.beginPath();
    ctx.arc(0, -60, 12, 0, Math.PI * 2);
    ctx.fillStyle = "#FF335B";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawSparkle(ctx, cx, cy, r = 18, fill = "#D61A3C", stroke = "#FFFDF9") {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.34;
      const a = (i * Math.PI) / 4;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawScallopBorder(ctx, x, y, w, h, radius = 44) {
    ctx.save();
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, "#FFE5EE");
    grad.addColorStop(0.5, "#FFFDF9");
    grad.addColorStop(1, "#FFD6E5");

    ctx.fillStyle = grad;
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.fill();

    // Lis merah menyala luar & dalam
    ctx.strokeStyle = "#D61A3C";
    ctx.lineWidth = 10;
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.stroke();

    ctx.strokeStyle = "#FF4D6D";
    ctx.lineWidth = 3;
    roundRectPath(ctx, x + 16, y + 16, w - 32, h - 32, Math.max(12, radius - 14));
    ctx.stroke();
    ctx.restore();
  }

  function buildProceduralStripCanvas(imgs) {
    const W = 1040;
    const H = 2820;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Dasar pink lembut ala strip tiket
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#FFE5EE");
    bg.addColorStop(0.5, "#FFF3F7");
    bg.addColorStop(1, "#FFD6E5");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Bingkai tiket utama dengan lis merah menyala
    drawScallopBorder(ctx, 44, 44, W - 88, H - 88, 50);

    const tearTopY = 395;
    const tearBottomY = H - 430;

    // Garis sobekan atas & bawah
    [tearTopY, tearBottomY].forEach((py) => {
      ctx.save();
      ctx.setLineDash([18, 16]);
      ctx.strokeStyle = "#D61A3C";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(86, py);
      ctx.lineTo(W - 86, py);
      ctx.stroke();
      ctx.restore();
    });

    // Header
    drawBow(ctx, 165, 138, 0.95);
    drawCherry(ctx, W - 165, 155, 0.98);
    drawSparkle(ctx, 290, 118, 18, "#D61A3C", "#FFFDF9");
    drawSparkle(ctx, W - 290, 315, 16, "#E11D48", "#FFFDF9");

    ctx.fillStyle = "#5A0D21";
    ctx.textAlign = "center";
    ctx.font = 'italic 700 86px "Cormorant Garamond", Georgia, serif';
    ctx.fillText("happy birthday", W / 2, 212);
    ctx.fillText("sayangku", W / 2, 298);

    if (boothDateText) {
      ctx.fillStyle = "#C40C2E";
      ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(boothDateText, W / 2, 355);
    }

    // 3 Slot foto vertikal + ornamen besar & tegas
    const slotW = W - 228;
    const slotH = 555;
    const slotX = 114;
    const slotStartY = 460;
    const slotGap = 86;

    imgs.slice(0, 3).forEach((img, i) => {
      const y = slotStartY + i * (slotH + slotGap);

      // Backing merah-pink
      ctx.fillStyle = "#FFE0EA";
      roundRectPath(ctx, slotX - 16, y - 16, slotW + 32, slotH + 32, 34);
      ctx.fill();

      if (img) {
        drawCoverImage(ctx, img, slotX, y, slotW, slotH, 24);
      } else {
        ctx.fillStyle = "#FFFDF9";
        roundRectPath(ctx, slotX, y, slotW, slotH, 24);
        ctx.fill();
      }

      ctx.strokeStyle = "#D61A3C";
      ctx.lineWidth = 9;
      roundRectPath(ctx, slotX, y, slotW, slotH, 24);
      ctx.stroke();

      // Badge nomor kecil di kiri atas foto
      ctx.fillStyle = "#D61A3C";
      roundRectPath(ctx, slotX + 18, y + 18, 48, 48, 14);
      ctx.fill();
      ctx.fillStyle = "#FFFDF9";
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(String(i + 1), slotX + 42, y + 51);

      // Ornamen besar & tegas di luar/sudut bingkai tiap foto
      if (i === 0) {
        drawBow(ctx, slotX + slotW - 10, y - 6, 1.32);
        drawPartyHat(ctx, slotX + 12, y + slotH + 6, 1.25, -0.45);
        drawSparkle(ctx, slotX + slotW - 22, y + slotH + 14, 22, "#D61A3C", "#FFFDF9");
      } else if (i === 1) {
        drawPartyHat(ctx, slotX + slotW - 10, y + 8, 1.28, 0.42);
        drawCherry(ctx, slotX + 14, y + slotH + 6, 1.25);
        drawSparkle(ctx, slotX + slotW - 18, y + slotH + 14, 22, "#E11D48", "#FFFDF9");
      } else {
        drawCherry(ctx, slotX + slotW - 14, y - 4, 1.25);
        drawBow(ctx, slotX + 12, y + slotH + 10, 1.3);
        drawSparkle(ctx, slotX + slotW - 18, y + slotH + 14, 22, "#D61A3C", "#FFFDF9");
      }
    });

    // Footer: ucapan doa tanpa tabrakan dengan ornamen
    drawSparkle(ctx, 145, tearBottomY + 62, 18, "#D61A3C", "#FFFDF9");
    drawSparkle(ctx, W - 145, tearBottomY + 62, 18, "#D61A3C", "#FFFDF9");

    ctx.fillStyle = "#5A0D21";
    ctx.textAlign = "center";
    ctx.font = 'italic 700 50px "Cormorant Garamond", Georgia, serif';
    const footerText =
      "semoga dengan bertambahnya usiamu segala impian dan cita citamu dikabulkan ya sayang";
    const lines = wrapTextLines(ctx, footerText, W - 210);
    const lineHeight = 64;
    const textStartY = tearBottomY + 128;

    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, textStartY + idx * lineHeight);
    });

    return canvas.toDataURL("image/png");
  }

  async function buildStripDataUrl() {
    const imgs = await Promise.all(
      photos.slice(0, 3).map((src) => loadImage(src).catch(() => null))
    );

    const { img: frameImg, src: templateSrc } = await loadStripTemplate();
    if (!frameImg) {
      return {
        url: buildProceduralStripCanvas(imgs),
        usedTemplate: false,
        templateSrc: null,
      };
    }

    const stripCanvas = document.createElement("canvas");
    stripCanvas.width = frameImg.naturalWidth || frameImg.width;
    stripCanvas.height = frameImg.naturalHeight || frameImg.height;
    const ctx = stripCanvas.getContext("2d");

    ctx.drawImage(frameImg, 0, 0, stripCanvas.width, stripCanvas.height);

    SLOT_RECTS.forEach(([rx, ry, rw, rh], i) => {
      const img = imgs[i];
      if (!img) return;
      drawCoverImage(
        ctx,
        img,
        rx * stripCanvas.width,
        ry * stripCanvas.height,
        rw * stripCanvas.width,
        rh * stripCanvas.height,
        20
      );
    });

    return { url: stripCanvas.toDataURL("image/png"), usedTemplate: true, templateSrc };
  }

  async function downloadStrip() {
    if (photos.length < 3) {
      setStatus("Ambil 3 foto dulu sebelum menyimpan.");
      return;
    }
    const { url, usedTemplate, templateSrc } = await buildStripDataUrl();
    const link = document.createElement("a");
    link.href = url;
    link.download = "photobooth-happy-birthday-sayangku.png";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setStatus(
      usedTemplate
        ? `Strip foto berhasil disimpan! (${templateSrc})`
        : "Strip foto berhasil disimpan! (mode strip bawaan)"
    );
  }

  function handleFallbackFiles(files) {
    if (!files?.length) return;
    const picked = Array.from(files).slice(0, 3 - photos.length);
    let pending = picked.length;

    picked.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string" && photos.length < 3) {
          photos.push(reader.result);
          renderSlots();
        }
        pending -= 1;
        if (pending === 0) {
          setStatus(
            photos.length === 3
              ? "3 foto siap! Klik Simpan Foto."
              : `Terpasang ${photos.length}/3 foto. Pilih lagi.`
          );
        }
      };
      reader.readAsDataURL(file);
    });
  }

  function init(boothDate) {
    boothDateText = boothDate || "";
    const {
      startBtn,
      snapBtn,
      switchBtn,
      downloadBtn,
      retakeBtn,
      fallbackInput,
      dateLabel,
    } = els();

    if (dateLabel && boothDateText) dateLabel.textContent = boothDateText;

    startBtn?.addEventListener("click", () => startCamera());
    snapBtn?.addEventListener("click", () => takeThreePhotos());

    switchBtn?.addEventListener("click", async () => {
      facingMode = facingMode === "user" ? "environment" : "user";
      await startCamera();
    });

    downloadBtn?.addEventListener("click", () => downloadStrip());

    retakeBtn?.addEventListener("click", () => {
      photos = [];
      renderSlots();
      setStatus("Siap foto ulang.");
      startCamera();
    });

    fallbackInput?.addEventListener("change", (e) => {
      handleFallbackFiles(e.target.files);
      e.target.value = "";
    });

    renderSlots();
  }

  return { init, startCamera, stopCamera };
})();
(() => {
  const $ = (id) => document.getElementById(id);

  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");

  const photoInput = $("photoInput");
  const pickPhotoBtn = $("pickPhoto");

  const zoomInput = $("zoom");
  const rotateInput = $("rotate");
  const zoomOutOutput = $("zoomOut");
  const rotateOutOutput = $("rotateOut");

  const zoomInBtn = $("zoomInBtn");
  const zoomOutBtn = $("zoomOutBtn");
  const resetBtn = $("resetBtn");
  const downloadBtn = $("download");

  const moveUpBtn = $("moveUp");
  const moveDownBtn = $("moveDown");
  const moveLeftBtn = $("moveLeft");
  const moveRightBtn = $("moveRight");

  const hint = $("hint");

  // Frame dicari berurutan: folder frame/ dulu, lalu satu folder dengan index.html
  const FRAME_CANDIDATES = ["frame/hutchinson.png", "hutchinson.png"];
  const CANVAS_SIZE = 1080;
  const MOVE_STEP = 15;

  canvas.width = CANVAS_SIZE;
  canvas.height = CANVAS_SIZE;

  const frameImg = new Image();
  let frameReady = false;
  let photoImg = null;

  let baseScale = 1;
  let scale = 1;
  let rotation = 0;
  let posX = 0;
  let posY = 0;

  let isDragging = false;
  let startX = 0;
  let startY = 0;

  let initialPinchDistance = null;
  let initialScale = 1;

  // Rasio ukuran canvas internal (1080) terhadap ukuran tampil di layar
  function getRatio() {
    const rect = canvas.getBoundingClientRect();
    return CANVAS_SIZE / rect.width;
  }

  function initFixedFrame() {
    let index = 0;
    frameImg.onload = () => {
      frameReady = true;
      render();
    };
    frameImg.onerror = () => {
      console.error("Frame tidak ditemukan:", FRAME_CANDIDATES[index]);
      index += 1;
      if (index < FRAME_CANDIDATES.length) {
        frameImg.src = FRAME_CANDIDATES[index] + "?v=" + Date.now();
      } else {
        console.error("Semua nama frame gagal. Cek nama dan lokasi file di repo.");
      }
    };
    frameImg.src = FRAME_CANDIDATES[index] + "?v=" + Date.now();
  }

  function setControlsEnabled(enabled) {
    zoomInput.disabled = !enabled;
    rotateInput.disabled = !enabled;
    zoomInBtn.disabled = !enabled;
    zoomOutBtn.disabled = !enabled;
    resetBtn.disabled = !enabled;
    downloadBtn.disabled = !enabled;

    if (moveUpBtn) moveUpBtn.disabled = !enabled;
    if (moveDownBtn) moveDownBtn.disabled = !enabled;
    if (moveLeftBtn) moveLeftBtn.disabled = !enabled;
    if (moveRightBtn) moveRightBtn.disabled = !enabled;

    if (enabled && hint) hint.hidden = false;
  }

  function render() {
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (photoImg) {
      ctx.save();
      ctx.translate(CANVAS_SIZE / 2 + posX, CANVAS_SIZE / 2 + posY);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(scale, scale);
      ctx.drawImage(
        photoImg,
        -photoImg.width / 2,
        -photoImg.height / 2,
        photoImg.width,
        photoImg.height
      );
      ctx.restore();
    }

    if (frameReady) {
      ctx.drawImage(frameImg, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
    }
  }

  function clampScale(s) {
    return Math.min(parseFloat(zoomInput.max), Math.max(parseFloat(zoomInput.min), s));
  }

  function updateControlsUI() {
    zoomInput.value = scale;
    zoomOutOutput.textContent = Math.round((scale / baseScale) * 100) + "%";

    rotateInput.value = rotation;
    rotateOutOutput.textContent = rotation + "°";
  }

  function resetTransform() {
    if (!photoImg) return;
    baseScale = Math.max(
      CANVAS_SIZE / photoImg.width,
      CANVAS_SIZE / photoImg.height
    );
    scale = baseScale;
    rotation = 0;
    posX = 0;
    posY = 0;

    zoomInput.min = baseScale * 0.2;
    zoomInput.max = baseScale * 5;
    zoomInput.step = baseScale / 100;

    updateControlsUI();
    render();
  }

  // ---------- Pilih foto ----------
  pickPhotoBtn.addEventListener("click", () => photoInput.click());

  photoInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const img = new Image();
      img.onload = () => {
        photoImg = img;
        resetTransform();
        setControlsEnabled(true);
      };
      img.onerror = () => {
        alert("Foto tidak bisa dibuka. Coba format JPG atau PNG.");
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
    photoInput.value = ""; // supaya foto yang sama bisa dipilih ulang
  });

  // ---------- Slider & tombol ----------
  zoomInput.addEventListener("input", (e) => {
    scale = parseFloat(e.target.value);
    updateControlsUI();
    render();
  });

  rotateInput.addEventListener("input", (e) => {
    rotation = parseInt(e.target.value, 10);
    updateControlsUI();
    render();
  });

  zoomInBtn.addEventListener("click", () => {
    scale = clampScale(scale * 1.1);
    updateControlsUI();
    render();
  });

  zoomOutBtn.addEventListener("click", () => {
    scale = clampScale(scale / 1.1);
    updateControlsUI();
    render();
  });

  resetBtn.addEventListener("click", resetTransform);

  if (moveUpBtn) moveUpBtn.addEventListener("click", () => { posY -= MOVE_STEP; render(); });
  if (moveDownBtn) moveDownBtn.addEventListener("click", () => { posY += MOVE_STEP; render(); });
  if (moveLeftBtn) moveLeftBtn.addEventListener("click", () => { posX -= MOVE_STEP; render(); });
  if (moveRightBtn) moveRightBtn.addEventListener("click", () => { posX += MOVE_STEP; render(); });

  // ---------- Drag mouse ----------
  canvas.addEventListener("mousedown", (e) => {
    if (!photoImg) return;
    isDragging = true;
    const r = getRatio();
    startX = e.clientX * r - posX;
    startY = e.clientY * r - posY;
  });

  window.addEventListener("mousemove", (e) => {
    if (!isDragging) return;
    const r = getRatio();
    posX = e.clientX * r - startX;
    posY = e.clientY * r - startY;
    render();
  });

  window.addEventListener("mouseup", () => { isDragging = false; });

  // ---------- Touch: geser 1 jari, pinch 2 jari ----------
  canvas.addEventListener("touchstart", (e) => {
    if (!photoImg) return;
    const r = getRatio();
    if (e.touches.length === 1) {
      isDragging = true;
      startX = e.touches[0].clientX * r - posX;
      startY = e.touches[0].clientY * r - posY;
    } else if (e.touches.length === 2) {
      isDragging = false;
      initialPinchDistance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialScale = scale;
    }
  }, { passive: false });

  window.addEventListener("touchmove", (e) => {
    if (!photoImg) return;

    if (isDragging && e.touches.length === 1) {
      e.preventDefault();
      const r = getRatio();
      posX = e.touches[0].clientX * r - startX;
      posY = e.touches[0].clientY * r - startY;
      render();
    } else if (e.touches.length === 2 && initialPinchDistance !== null) {
      e.preventDefault();
      const currentDistance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      scale = clampScale(initialScale * (currentDistance / initialPinchDistance));
      updateControlsUI();
      render();
    }
  }, { passive: false });

  window.addEventListener("touchend", (e) => {
    if (e.touches.length === 0) isDragging = false;
    initialPinchDistance = null;

    // Kalau tinggal 1 jari setelah pinch, lanjut geser tanpa lompat
    if (e.touches.length === 1 && photoImg) {
      const r = getRatio();
      isDragging = true;
      startX = e.touches[0].clientX * r - posX;
      startY = e.touches[0].clientY * r - posY;
    }
  });

  // ---------- Zoom scroll mouse ----------
  canvas.addEventListener("wheel", (e) => {
    if (!photoImg) return;
    e.preventDefault();
    scale = clampScale(scale * (e.deltaY < 0 ? 1.05 : 0.95));
    updateControlsUI();
    render();
  }, { passive: false });

  // ---------- Download ----------
  downloadBtn.addEventListener("click", () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "the_hutchinson_" + Date.now() + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  });

  setControlsEnabled(false);
  if (hint) hint.hidden = true;
  initFixedFrame();
})(); 
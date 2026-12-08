
/* ---------- SOFT CURSOR TRAIL ---------- */

(() => {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const duration = 1400;
  const opacity = 0.30;
  const blur = 10;
  const width = 10;

  const cursor = document.createElement("div");
  cursor.className = "comet-cursor";
  document.body.appendChild(cursor);

  const canvas = document.createElement("canvas");
  canvas.className = "cursor-trail-canvas";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  const mask = document.createElement("canvas");
  const m = mask.getContext("2d");

  if (!ctx || !m) return;

  let points = [];
  let frameId = null;
  let dpr = 1;

  function resize() {
    dpr = window.devicePixelRatio || 1;

    canvas.width = mask.width =
      Math.round(window.innerWidth * dpr);

    canvas.height = mask.height =
      Math.round(window.innerHeight * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    m.setTransform(dpr, 0, 0, dpr, 0, 0);

    points = [];
  }

  resize();
  window.addEventListener("resize", resize);

  document.addEventListener("mousemove", (e) => {
    const x = e.clientX;
    const y = e.clientY;
    const now = performance.now();

    cursor.style.left = `${x}px`;
    cursor.style.top = `${y}px`;

    document.documentElement.classList.add("custom-cursor-active");

    const last = points[points.length - 1];

    if (last && now - last.t > duration) {
      points = [];
    }

    if (!last || !points.length ||
        Math.hypot(x - last.x, y - last.y) > 0.5) {
      points.push({ x, y, t: now });
    }

    if (frameId === null) {
      frameId = requestAnimationFrame(draw);
    }
  });

  function hideCursor() {
    document.documentElement.classList.remove("custom-cursor-active");
    points = [];
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  document.documentElement.addEventListener("mouseleave", hideCursor);
  window.addEventListener("blur", hideCursor);

  function draw(time) {
    frameId = null;

    const w = window.innerWidth;
    const h = window.innerHeight;

    ctx.clearRect(0, 0, w, h);
    m.clearRect(0, 0, w, h);

    points = points.filter(p => time - p.t < duration);

    if (points.length > 1) {
      const left = [];
      const right = [];

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(points.length - 1, i + 1)];

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 1;

        const age = Math.max(0, 1 - (time - p.t) / duration);

        let radius = width * 0.5 * Math.pow(age, 1.6);
        radius *= Math.min(1, i / 3);

        left.push({
          x: p.x - dy / distance * radius,
          y: p.y + dx / distance * radius
        });

        right.push({
          x: p.x + dy / distance * radius,
          y: p.y - dx / distance * radius
        });
      }

      const outline = left.concat(right.reverse());

      m.fillStyle = "#ffff00";
      m.beginPath();
      m.moveTo(outline[0].x, outline[0].y);

      for (let i = 1; i < outline.length - 1; i++) {
        const p = outline[i];
        const q = outline[i + 1];

        m.quadraticCurveTo(
          p.x,
          p.y,
          (p.x + q.x) / 2,
          (p.y + q.y) / 2
        );
      }

      const end = outline[outline.length - 1];

      m.lineTo(end.x, end.y);
      m.closePath();
      m.fill();

      const newest = points[points.length - 1];

      ctx.globalAlpha =
        opacity * Math.max(0, 1 - (time - newest.t) / duration);

      ctx.filter = `blur(${blur * dpr}px)`;
      ctx.drawImage(mask, 0, 0, w, h);
      ctx.filter = "none";
      ctx.globalAlpha = 1;
    }

    if (points.length > 0) {
      frameId = requestAnimationFrame(draw);
    }
  }
})();


/* ---------- IMAGE LIGHTBOX ---------- */

document.addEventListener("DOMContentLoaded", () => {

  const images = Array.from(
    document.querySelectorAll(".project-image")
  );

  if (!images.length) return;

  let currentIndex = 0;

  const lightbox = document.createElement("div");
  lightbox.className = "lightbox";

  const enlargedImage = document.createElement("img");
  enlargedImage.className = "lightbox-image";

  const caption = document.createElement("div");
  caption.className = "lightbox-caption";

  const figure = document.createElement("div");
  figure.className = "lightbox-figure";

  figure.appendChild(enlargedImage);
  figure.appendChild(caption);

  const controls = document.createElement("div");
  controls.className = "lightbox-controls";

  const previousButton = document.createElement("button");
  previousButton.className = "lightbox-button";
  previousButton.innerHTML = "←";
  previousButton.setAttribute("aria-label", "Previous image");

  const nextButton = document.createElement("button");
  nextButton.className = "lightbox-button";
  nextButton.innerHTML = "→";
  nextButton.setAttribute("aria-label", "Next image");

  const closeButton = document.createElement("button");
  closeButton.className = "lightbox-close";
  closeButton.innerHTML = "×";
  closeButton.setAttribute("aria-label", "Close");

  controls.appendChild(previousButton);
  controls.appendChild(nextButton);

  lightbox.appendChild(figure);
  lightbox.appendChild(controls);
  lightbox.appendChild(closeButton);

  document.body.appendChild(lightbox);


  /* ---------- SHOW IMAGE AND CAPTION ---------- */

  function showImage(index) {
    currentIndex = index;

    enlargedImage.src = images[currentIndex].src;
    enlargedImage.alt = images[currentIndex].alt || "";

    const originalCaption = images[currentIndex]
      .closest(".image-row")
      ?.querySelector(".image-caption");

    caption.innerHTML = originalCaption
      ? originalCaption.innerHTML
      : "";

    caption.scrollTop = 0;

    previousButton.style.visibility =
      currentIndex === 0 ? "hidden" : "visible";

    nextButton.style.visibility =
      currentIndex === images.length - 1 ? "hidden" : "visible";
  }


  /* ---------- OPEN LIGHTBOX ---------- */

  images.forEach((image, index) => {
    image.addEventListener("click", () => {
      showImage(index);
      lightbox.classList.add("active");
    });
  });


  /* ---------- PREVIOUS IMAGE ---------- */

  previousButton.addEventListener("click", (event) => {
    event.stopPropagation();

    if (currentIndex > 0) {
      showImage(currentIndex - 1);
    }
  });


  /* ---------- NEXT IMAGE ---------- */

  nextButton.addEventListener("click", (event) => {
    event.stopPropagation();

    if (currentIndex < images.length - 1) {
      showImage(currentIndex + 1);
    }
  });


  /* ---------- CLOSE LIGHTBOX ---------- */

  function closeLightbox() {
    lightbox.classList.remove("active");
  }

  closeButton.addEventListener("click", (event) => {
    event.stopPropagation();
    closeLightbox();
  });

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) {
      closeLightbox();
    }
  });


  /* ---------- KEYBOARD NAVIGATION ---------- */

  document.addEventListener("keydown", (event) => {
    if (!lightbox.classList.contains("active")) return;

    if (event.key === "Escape") {
      closeLightbox();
    }

    if (
      event.key === "ArrowLeft" ||
      event.key === "ArrowUp"
    ) {
      event.preventDefault();

      if (currentIndex > 0) {
        showImage(currentIndex - 1);
      }
    }

    if (
      event.key === "ArrowRight" ||
      event.key === "ArrowDown"
    ) {
      event.preventDefault();

      if (currentIndex < images.length - 1) {
        showImage(currentIndex + 1);
      }
    }
  });
});


/* ---------- SHARED NAVIGATION ---------- */

document.addEventListener("DOMContentLoaded", async () => {
  const nav = document.querySelector("nav.nav");

  if (!nav) return;
  if (window.location.pathname.endsWith("/nav.html")) return;

  try {
    const response = await fetch("nav.html", {
      cache: "no-cache"
    });

    if (!response.ok) return;

    const html = await response.text();

    const doc = new DOMParser().parseFromString(
      html,
      "text/html"
    );

    const sharedNav = doc.querySelector("nav.nav");

    if (sharedNav) {
      nav.innerHTML = sharedNav.innerHTML;
    }

  } catch (error) {
    console.error("Navigation could not be loaded:", error);
  }
});

(() => {
  "use strict";

  const canvas = document.querySelector("#game-canvas");
  const clockwiseButton = document.querySelector("#rotate-clockwise");
  const counterclockwiseButton = document.querySelector("#rotate-counterclockwise");
  const angleReadout = document.querySelector("#angle-readout");
  const scoreReadout = document.querySelector("#score-readout");
  const statusMessage = document.querySelector("#status-message");
  const statusIndicator = document.querySelector(".status-indicator");
  const context = canvas.getContext("2d");

  if (!context) {
    statusMessage.textContent = "Canvas is unavailable in this browser.";
    clockwiseButton.disabled = true;
    counterclockwiseButton.disabled = true;
    return;
  }

  const TAU = Math.PI * 2;
  const targetAngle = 42;
  const revealThreshold = 13;
  const state = {
    angle: 0,
    elapsed: 0,
    width: 0,
    height: 0,
    pixelRatio: 1,
    score: 0,
    scored: false,
  };
  const stars = Array.from({ length: 95 }, (_, index) => ({
    x: ((index * 127.1) % 997) / 997,
    y: ((index * 311.7) % 991) / 991,
    radius: 0.5 + ((index * 17) % 10) / 10,
    phase: (index * 2.4) % TAU,
  }));

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    state.width = bounds.width;
    state.height = bounds.height;
    state.pixelRatio = pixelRatio;
    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(bounds.height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function drawGear(x, y, radius, teeth, rotation, alpha) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.globalAlpha = alpha;
    context.strokeStyle = "#b69a65";
    context.lineWidth = Math.max(1, radius * 0.035);

    context.beginPath();
    for (let tooth = 0; tooth < teeth * 4; tooth += 1) {
      const angle = (tooth / (teeth * 4)) * TAU;
      const toothRadius = radius * ([0, 1].includes(tooth % 4) ? 1 : 0.84);
      const xPoint = Math.cos(angle) * toothRadius;
      const yPoint = Math.sin(angle) * toothRadius;
      if (tooth === 0) context.moveTo(xPoint, yPoint);
      else context.lineTo(xPoint, yPoint);
    }
    context.closePath();
    context.stroke();
    context.beginPath();
    context.arc(0, 0, radius * 0.67, 0, TAU);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, radius * 0.13, 0, TAU);
    context.stroke();
    context.restore();
  }

  function drawBackground(width, height) {
    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, "#171923");
    background.addColorStop(0.52, "#22212a");
    background.addColorStop(1, "#121721");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    stars.forEach((star) => {
      const shimmer = 0.32 + (Math.sin(state.elapsed * 0.8 + star.phase) + 1) * 0.2;
      context.globalAlpha = shimmer;
      context.fillStyle = "#e7d8b8";
      context.beginPath();
      context.arc(star.x * width, star.y * height, star.radius, 0, TAU);
      context.fill();
    });
    context.globalAlpha = 1;

    const gearScale = Math.min(width, height);
    drawGear(width * 0.13, height * 0.24, gearScale * 0.14, 14, state.elapsed * 0.04, 0.23);
    drawGear(width * 0.84, height * 0.78, gearScale * 0.2, 16, -state.elapsed * 0.03, 0.3);
    drawGear(width * 0.88, height * 0.15, gearScale * 0.075, 12, state.elapsed * 0.05, 0.2);
  }

  function drawWatch(centerX, centerY, radius) {
    const halo = context.createRadialGradient(centerX, centerY, radius * 0.55, centerX, centerY, radius * 1.65);
    halo.addColorStop(0, "rgb(204, 167, 99, 0.14)");
    halo.addColorStop(1, "rgb(204, 167, 99, 0)");
    context.fillStyle = halo;
    context.beginPath();
    context.arc(centerX, centerY, radius * 1.65, 0, TAU);
    context.fill();

    const caseGradient = context.createRadialGradient(
      centerX - radius * 0.35,
      centerY - radius * 0.48,
      radius * 0.12,
      centerX,
      centerY,
      radius,
    );
    caseGradient.addColorStop(0, "#50483b");
    caseGradient.addColorStop(0.7, "#292a2c");
    caseGradient.addColorStop(1, "#b18d52");

    context.fillStyle = caseGradient;
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, TAU);
    context.fill();
    context.strokeStyle = "#d1b16e";
    context.lineWidth = radius * 0.035;
    context.stroke();

    context.strokeStyle = "rgb(226, 203, 151, 0.55)";
    context.lineWidth = radius * 0.015;
    context.beginPath();
    context.arc(centerX, centerY, radius * 0.91, 0, TAU);
    context.stroke();

    const faceGradient = context.createRadialGradient(
      centerX - radius * 0.24,
      centerY - radius * 0.3,
      radius * 0.05,
      centerX,
      centerY,
      radius * 0.85,
    );
    faceGradient.addColorStop(0, "#33343a");
    faceGradient.addColorStop(1, "#191c22");
    context.fillStyle = faceGradient;
    context.beginPath();
    context.arc(centerX, centerY, radius * 0.83, 0, TAU);
    context.fill();

    for (let mark = 0; mark < 60; mark += 1) {
      const angle = (mark / 60) * TAU - Math.PI / 2;
      const major = mark % 5 === 0;
      const innerRadius = radius * (major ? 0.71 : 0.76);
      const outerRadius = radius * 0.8;
      context.strokeStyle = major ? "#d5bc83" : "rgb(213, 188, 131, 0.46)";
      context.lineWidth = radius * (major ? 0.013 : 0.006);
      context.beginPath();
      context.moveTo(centerX + Math.cos(angle) * innerRadius, centerY + Math.sin(angle) * innerRadius);
      context.lineTo(centerX + Math.cos(angle) * outerRadius, centerY + Math.sin(angle) * outerRadius);
      context.stroke();
    }

    drawGear(centerX - radius * 0.28, centerY + radius * 0.21, radius * 0.2, 10, state.elapsed * 0.12, 0.56);
    drawGear(centerX + radius * 0.27, centerY - radius * 0.19, radius * 0.14, 9, -state.elapsed * 0.16, 0.65);
    drawStressLines(centerX, centerY, radius);
    drawFilter(centerX, centerY, radius);
    drawCrown(centerX, centerY, radius);
  }

  function drawStressLines(centerX, centerY, radius) {
    const difference = Math.abs(((state.angle - targetAngle + 540) % 360) - 180);
    const visibility = Math.max(0, 1 - difference / 35);
    if (visibility <= 0) return;

    context.save();
    context.globalAlpha = visibility;
    context.strokeStyle = "#bde9e1";
    context.shadowColor = "#8fffea";
    context.shadowBlur = 12 * visibility;
    context.lineWidth = Math.max(1.3, radius * 0.015);

    [-1, 1].forEach((side) => {
      context.beginPath();
      context.moveTo(centerX - radius * 0.4, centerY + side * radius * 0.23);
      context.bezierCurveTo(
        centerX - radius * 0.15,
        centerY - side * radius * 0.1,
        centerX + radius * 0.05,
        centerY + side * radius * 0.43,
        centerX + radius * 0.4,
        centerY - side * radius * 0.19,
      );
      context.stroke();
    });

    context.restore();
  }

  function drawFilter(centerX, centerY, radius) {
    const difference = Math.abs(((state.angle - targetAngle + 540) % 360) - 180);
    const alignment = Math.max(0, 1 - difference / 35);
    const rotation = (state.angle * Math.PI) / 180;

    context.save();
    context.translate(centerX, centerY);
    context.rotate(rotation);
    context.strokeStyle = `rgba(144, 209, 205, ${0.22 + alignment * 0.55})`;
    context.lineWidth = radius * 0.012;
    context.beginPath();
    context.arc(0, 0, radius * 0.53, -0.62, 0.62);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, radius * 0.53, Math.PI - 0.62, Math.PI + 0.62);
    context.stroke();
    context.fillStyle = `rgba(128, 190, 188, ${0.035 + alignment * 0.09})`;
    context.beginPath();
    context.moveTo(-radius * 0.53, 0);
    context.arc(0, 0, radius * 0.53, Math.PI - 0.62, Math.PI + 0.62);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawCrown(centerX, centerY, radius) {
    const crownY = centerY - radius * 0.98;
    context.fillStyle = "#786342";
    context.strokeStyle = "#d1b16e";
    context.lineWidth = radius * 0.018;
    context.beginPath();
    context.roundRect(centerX - radius * 0.11, crownY - radius * 0.14, radius * 0.22, radius * 0.21, radius * 0.05);
    context.fill();
    context.stroke();
    context.strokeStyle = "rgb(235, 213, 168, 0.45)";
    for (let line = -1; line <= 1; line += 1) {
      context.beginPath();
      context.moveTo(centerX + line * radius * 0.055, crownY - radius * 0.1);
      context.lineTo(centerX + line * radius * 0.055, crownY + radius * 0.03);
      context.stroke();
    }
  }

  function updateReadout() {
    angleReadout.textContent = `${String(state.angle).padStart(3, "0")}°`;
    const difference = Math.abs(((state.angle - targetAngle + 540) % 360) - 180);
    const found = difference <= revealThreshold;
    if (found && !state.scored) {
      state.score += 100;
      state.scored = true;
    }
    scoreReadout.textContent = String(state.score).padStart(3, "0");
    statusMessage.textContent = found
      ? "A hidden stress line is shining through."
      : "Rotate the filter to find a hidden glimmer.";
    statusIndicator.classList.toggle("is-found", found);
  }

  function rotateFilter(direction) {
    state.angle = (state.angle + direction * 6 + 360) % 360;
    updateReadout();
  }

  function render(timestamp) {
    state.elapsed = timestamp / 1000;
    const { width, height } = state;
    context.clearRect(0, 0, width, height);
    drawBackground(width, height);

    const radius = Math.min(width * 0.19, height * 0.34, 138);
    drawWatch(width * 0.5, height * 0.51, radius);
    window.requestAnimationFrame(render);
  }

  clockwiseButton.addEventListener("click", () => rotateFilter(1));
  counterclockwiseButton.addEventListener("click", () => rotateFilter(-1));
  window.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      rotateFilter(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      rotateFilter(-1);
    }
  });

  if ("ResizeObserver" in window) {
    new ResizeObserver(resizeCanvas).observe(canvas);
  } else {
    window.addEventListener("resize", resizeCanvas);
  }

  resizeCanvas();
  updateReadout();
  window.requestAnimationFrame(render);
})();

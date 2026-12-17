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
    context.lineWidth = Math.max(0.8, Math.min(2.5, radius * 0.035));
    context.strokeStyle = "#e0bd79";
    context.shadowColor = "rgb(215, 164, 83, 0.24)";
    context.shadowBlur = Math.min(12, radius * 0.12);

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
    const body = context.createRadialGradient(0, 0, radius * 0.12, 0, 0, radius);
    body.addColorStop(0, "#41352a");
    body.addColorStop(0.58, "#a57b43");
    body.addColorStop(0.83, "#d0a65e");
    body.addColorStop(1, "#57432b");
    context.fillStyle = body;
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.strokeStyle = "rgb(245, 220, 166, 0.65)";
    context.lineWidth = Math.max(0.7, radius * 0.012);
    context.beginPath();
    context.arc(0, 0, radius * 0.67, 0, TAU);
    context.stroke();
    context.strokeStyle = "rgb(48, 37, 26, 0.78)";
    context.lineWidth = Math.max(0.8, radius * 0.045);
    for (let spoke = 0; spoke < 6; spoke += 1) {
      const angle = (spoke / 6) * TAU;
      context.beginPath();
      context.moveTo(Math.cos(angle) * radius * 0.24, Math.sin(angle) * radius * 0.24);
      context.lineTo(Math.cos(angle) * radius * 0.63, Math.sin(angle) * radius * 0.63);
      context.stroke();
    }
    context.fillStyle = "#302a24";
    context.beginPath();
    context.arc(0, 0, radius * 0.21, 0, TAU);
    context.fill();
    context.strokeStyle = "#dfba72";
    context.lineWidth = Math.max(0.8, radius * 0.025);
    context.beginPath();
    context.arc(0, 0, radius * 0.21, 0, TAU);
    context.stroke();
    context.restore();
  }

  function drawScrew(x, y, radius, rotation) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    const head = context.createLinearGradient(-radius, -radius, radius, radius);
    head.addColorStop(0, "#f0d99d");
    head.addColorStop(0.42, "#967344");
    head.addColorStop(1, "#403b34");
    context.fillStyle = head;
    context.strokeStyle = "rgb(250, 224, 168, 0.72)";
    context.lineWidth = Math.max(0.65, radius * 0.17);
    context.beginPath();
    context.arc(0, 0, radius, 0, TAU);
    context.fill();
    context.stroke();
    context.strokeStyle = "rgb(35, 34, 32, 0.9)";
    context.lineWidth = Math.max(0.7, radius * 0.24);
    context.beginPath();
    context.moveTo(-radius * 0.56, 0);
    context.lineTo(radius * 0.56, 0);
    context.stroke();
    context.restore();
  }

  function drawMetalPlatform(x, y, width, height) {
    const bevel = Math.min(height * 0.3, width * 0.08, 8);
    const plate = context.createLinearGradient(0, y - height / 2, 0, y + height / 2);
    plate.addColorStop(0, "#d1b578");
    plate.addColorStop(0.18, "#59616a");
    plate.addColorStop(0.55, "#293541");
    plate.addColorStop(0.82, "#7f6746");
    plate.addColorStop(1, "#262e36");

    context.save();
    context.beginPath();
    context.moveTo(x + bevel, y - height / 2);
    context.lineTo(x + width - bevel, y - height / 2);
    context.lineTo(x + width, y - height / 2 + bevel);
    context.lineTo(x + width, y + height / 2 - bevel);
    context.lineTo(x + width - bevel, y + height / 2);
    context.lineTo(x + bevel, y + height / 2);
    context.lineTo(x, y + height / 2 - bevel);
    context.lineTo(x, y - height / 2 + bevel);
    context.closePath();
    context.fillStyle = plate;
    context.fill();
    context.strokeStyle = "rgb(224, 185, 112, 0.66)";
    context.lineWidth = 1;
    context.stroke();
    context.strokeStyle = "rgb(220, 238, 239, 0.28)";
    context.beginPath();
    context.moveTo(x + bevel, y - height * 0.19);
    context.lineTo(x + width - bevel, y - height * 0.19);
    context.stroke();
    context.strokeStyle = "rgb(15, 22, 29, 0.7)";
    for (let seam = 1; seam <= 2; seam += 1) {
      const seamX = x + (width * seam) / 3;
      context.beginPath();
      context.moveTo(seamX, y - height * 0.24);
      context.lineTo(seamX, y + height * 0.25);
      context.stroke();
    }
    context.restore();

    const screwRadius = Math.max(2.2, Math.min(4, height * 0.19));
    drawScrew(x + height * 0.43, y, screwRadius, 0.35);
    drawScrew(x + width - height * 0.43, y, screwRadius, -0.48);
  }

  function drawGlassBridge(x1, y1, x2, y2, thickness) {
    const gradient = context.createLinearGradient(x1, y1 - thickness, x2, y2 + thickness);
    gradient.addColorStop(0, "rgb(87, 147, 161, 0.25)");
    gradient.addColorStop(0.48, "rgb(146, 222, 231, 0.34)");
    gradient.addColorStop(1, "rgb(69, 122, 142, 0.26)");

    context.save();
    context.lineCap = "round";
    context.shadowColor = "rgb(127, 218, 234, 0.45)";
    context.shadowBlur = thickness * 0.9;
    context.strokeStyle = "rgb(189, 159, 105, 0.8)";
    context.lineWidth = thickness + 3;
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
    context.shadowBlur = 0;
    context.strokeStyle = gradient;
    context.lineWidth = thickness;
    context.stroke();
    context.strokeStyle = "rgb(232, 255, 255, 0.74)";
    context.lineWidth = Math.max(0.8, thickness * 0.09);
    context.beginPath();
    context.moveTo(x1, y1 - thickness * 0.22);
    context.lineTo(x2, y2 - thickness * 0.22);
    context.stroke();
    context.strokeStyle = "rgb(36, 76, 91, 0.55)";
    context.lineWidth = Math.max(0.8, thickness * 0.08);
    context.beginPath();
    context.moveTo(x1, y1 + thickness * 0.3);
    context.lineTo(x2, y2 + thickness * 0.3);
    context.stroke();
    context.restore();

    const screwRadius = Math.max(2.3, Math.min(4, thickness * 0.31));
    drawScrew(x1, y1, screwRadius, 0.4);
    drawScrew(x2, y2, screwRadius, -0.7);
  }

  function drawBackground(width, height) {
    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, "#18232e");
    background.addColorStop(0.5, "#202b34");
    background.addColorStop(1, "#111923");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    const gearScale = Math.min(width, height);
    const drive = state.elapsed * 0.11;
    drawMetalPlatform(width * 0.035, height * 0.86, width * 0.25, height * 0.055);
    drawMetalPlatform(width * 0.715, height * 0.86, width * 0.25, height * 0.055);
    drawMetalPlatform(width * 0.035, height * 0.12, width * 0.17, height * 0.045);
    drawMetalPlatform(width * 0.795, height * 0.12, width * 0.17, height * 0.045);
    drawGlassBridge(width * 0.34, height * 0.12, width * 0.66, height * 0.12, Math.max(5, height * 0.023));
    drawGlassBridge(width * 0.22, height * 0.76, width * 0.39, height * 0.72, Math.max(5, height * 0.021));
    drawGlassBridge(width * 0.61, height * 0.72, width * 0.78, height * 0.76, Math.max(5, height * 0.021));

    const leftDriveX = width * 0.105;
    const leftDriveY = height * 0.43;
    drawGear(leftDriveX, leftDriveY, gearScale * 0.17, 16, drive, 0.9);
    drawGear(width * 0.265, height * 0.43, gearScale * 0.095, 9, -drive * (16 / 9), 0.88);
    drawGear(width * 0.11, height * 0.69, gearScale * 0.065, 8, drive * 1.7, 0.75);
    drawGear(width * 0.895, height * 0.67, gearScale * 0.17, 18, -drive * 0.82, 0.88);
    drawGear(width * 0.735, height * 0.67, gearScale * 0.09, 10, drive * 0.82 * (18 / 10), 0.82);
    drawGear(width * 0.89, height * 0.3, gearScale * 0.065, 8, -drive * 1.65, 0.78);

    const screwSize = Math.max(2.5, gearScale * 0.009);
    drawScrew(width * 0.035, height * 0.055, screwSize, 0.2);
    drawScrew(width * 0.965, height * 0.055, screwSize, -0.5);
    drawScrew(width * 0.035, height * 0.945, screwSize, 0.8);
    drawScrew(width * 0.965, height * 0.945, screwSize, -0.3);

    stars.forEach((star) => {
      const shimmer = 0.32 + (Math.sin(state.elapsed * 0.8 + star.phase) + 1) * 0.2;
      context.globalAlpha = shimmer;
      context.fillStyle = "#e7d8b8";
      context.beginPath();
      context.arc(star.x * width, star.y * height, star.radius, 0, TAU);
      context.fill();
    });
    context.globalAlpha = 1;
  }

  function drawPolariscopeNodes(centerX, centerY, radius) {
    const nodeRadius = radius * 0.11;
    const nodeOffset = radius * 0.235;
    const panelWidth = radius * 0.76;
    const panelHeight = radius * 0.29;
    const panelLeft = centerX - panelWidth / 2;
    const panelTop = centerY - panelHeight / 2;
    const panel = context.createLinearGradient(panelLeft, panelTop, panelLeft + panelWidth, panelTop + panelHeight);
    panel.addColorStop(0, "rgb(94, 72, 43, 0.95)");
    panel.addColorStop(0.5, "rgb(30, 48, 56, 0.96)");
    panel.addColorStop(1, "rgb(94, 72, 43, 0.95)");

    context.save();
    context.shadowColor = "rgb(104, 221, 231, 0.2)";
    context.shadowBlur = radius * 0.08;
    context.fillStyle = panel;
    context.strokeStyle = "rgb(230, 193, 124, 0.86)";
    context.lineWidth = Math.max(0.8, radius * 0.012);
    context.beginPath();
    context.roundRect(panelLeft, panelTop, panelWidth, panelHeight, panelHeight * 0.26);
    context.fill();
    context.stroke();
    context.shadowBlur = 0;

    const bridge = context.createLinearGradient(centerX - nodeOffset, centerY, centerX + nodeOffset, centerY);
    bridge.addColorStop(0, "rgb(115, 224, 230, 0.38)");
    bridge.addColorStop(0.5, "rgb(199, 255, 246, 0.86)");
    bridge.addColorStop(1, "rgb(115, 224, 230, 0.38)");
    context.strokeStyle = bridge;
    context.lineWidth = Math.max(1.5, radius * 0.035);
    context.shadowColor = "#8fffea";
    context.shadowBlur = radius * 0.1;
    context.beginPath();
    context.moveTo(centerX - nodeOffset, centerY);
    context.lineTo(centerX + nodeOffset, centerY);
    context.stroke();
    context.shadowBlur = 0;

    [-1, 1].forEach((side) => {
      const nodeX = centerX + side * nodeOffset;
      const rim = context.createRadialGradient(
        nodeX - nodeRadius * 0.35,
        centerY - nodeRadius * 0.45,
        nodeRadius * 0.08,
        nodeX,
        centerY,
        nodeRadius,
      );
      rim.addColorStop(0, "#f1d89e");
      rim.addColorStop(0.55, "#a37a43");
      rim.addColorStop(1, "#413326");
      context.fillStyle = rim;
      context.strokeStyle = "rgb(242, 217, 164, 0.94)";
      context.lineWidth = Math.max(0.8, radius * 0.012);
      context.beginPath();
      context.arc(nodeX, centerY, nodeRadius, 0, TAU);
      context.fill();
      context.stroke();

      const lens = context.createRadialGradient(
        nodeX - nodeRadius * 0.22,
        centerY - nodeRadius * 0.3,
        nodeRadius * 0.05,
        nodeX,
        centerY,
        nodeRadius * 0.72,
      );
      lens.addColorStop(0, "rgb(210, 255, 246, 0.94)");
      lens.addColorStop(0.28, "rgb(94, 199, 205, 0.78)");
      lens.addColorStop(1, "rgb(24, 64, 77, 0.94)");
      context.fillStyle = lens;
      context.beginPath();
      context.arc(nodeX, centerY, nodeRadius * 0.7, 0, TAU);
      context.fill();
      context.strokeStyle = "rgb(218, 255, 248, 0.78)";
      context.lineWidth = Math.max(0.6, radius * 0.008);
      context.beginPath();
      context.arc(nodeX, centerY, nodeRadius * 0.44, 0, TAU);
      context.stroke();
      context.fillStyle = "#e1fff1";
      context.beginPath();
      context.arc(nodeX, centerY, Math.max(1, radius * 0.018), 0, TAU);
      context.fill();
    });

    const pulseX = centerX + Math.sin(state.elapsed * 1.4) * nodeOffset * 0.72;
    context.fillStyle = "#e5fff7";
    context.shadowColor = "#8fffea";
    context.shadowBlur = 9;
    context.beginPath();
    context.arc(pulseX, centerY, Math.max(1, radius * 0.018), 0, TAU);
    context.fill();
    context.restore();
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

    context.fillStyle = "#e2c991";
    context.font = `500 ${Math.max(7, radius * 0.09)}px "DM Mono", monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    [
      { label: "12", angle: -Math.PI / 2 },
      { label: "3", angle: 0 },
      { label: "6", angle: Math.PI / 2 },
      { label: "9", angle: Math.PI },
    ].forEach(({ label, angle }) => {
      context.fillText(
        label,
        centerX + Math.cos(angle) * radius * 0.63,
        centerY + Math.sin(angle) * radius * 0.63,
      );
    });

    drawGear(centerX - radius * 0.43, centerY + radius * 0.34, radius * 0.095, 10, state.elapsed * 0.18, 0.8);
    drawGear(centerX + radius * 0.43, centerY - radius * 0.34, radius * 0.075, 8, -state.elapsed * 0.225, 0.82);
    drawPolariscopeNodes(centerX, centerY, radius);
    drawStressLines(centerX, centerY, radius);
    drawFilter(centerX, centerY, radius);
    for (let screw = 0; screw < 4; screw += 1) {
      const angle = Math.PI / 4 + (screw / 4) * TAU;
      drawScrew(
        centerX + Math.cos(angle) * radius * 0.93,
        centerY + Math.sin(angle) * radius * 0.93,
        Math.max(1.7, radius * 0.023),
        angle,
      );
    }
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

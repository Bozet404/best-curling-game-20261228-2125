// Aurora Sheet — all canvas drawing: ice, house, stones, brush trails,
// the aiming line and the sweeping brooms.

import { SHEET, distanceToButton, inHouse } from "./physics.js";

export const TEAM_COLORS = {
  you: { main: "#e23b3b", dark: "#9c1f1f", light: "#ff8a7a", label: "YOU" },
  ai: { main: "#f5b921", dark: "#a97a08", light: "#ffd968", label: "AURORA CC" },
};

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawIce(ctx, pebbleSeed) {
  const grad = ctx.createLinearGradient(0, 0, 0, SHEET.height);
  grad.addColorStop(0, "#eef6fb");
  grad.addColorStop(0.5, "#dceef7");
  grad.addColorStop(1, "#cfe6f2");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SHEET.width, SHEET.height);
  // Pebbled ice texture, deterministic so frames do not shimmer.
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  let seed = pebbleSeed;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 900; i++) {
    ctx.beginPath();
    ctx.arc(rand() * SHEET.width, rand() * SHEET.height, 1.1 + rand() * 1.6, 0, 7);
    ctx.fill();
  }
  // Aurora wash across the top of the sheet.
  const aurora = ctx.createLinearGradient(0, 0, SHEET.width, 240);
  aurora.addColorStop(0, "rgba(64,224,170,0.20)");
  aurora.addColorStop(0.55, "rgba(90,140,255,0.13)");
  aurora.addColorStop(1, "rgba(190,90,255,0.16)");
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, SHEET.width, 260);
}

export function drawHouse(ctx) {
  const { houseX: x, houseY: y } = SHEET;
  const rings = [
    [SHEET.houseR, "#2f6fb4"],
    [86, "#f4f9fc"],
    [56, "#d64545"],
    [26, "#f4f9fc"],
  ];
  for (const [r, color] of rings) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "rgba(20,50,80,0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, 7);
  ctx.fillStyle = "#173a5c";
  ctx.fill();
  // Centre line, tee line, hog line, back line and hacks.
  ctx.strokeStyle = "rgba(23,58,92,0.4)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, SHEET.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(SHEET.width, y);
  ctx.stroke();
  ctx.strokeStyle = "#d64545";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, SHEET.hogY);
  ctx.lineTo(SHEET.width, SHEET.hogY);
  ctx.stroke();
  ctx.strokeStyle = "rgba(23,58,92,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, SHEET.backY);
  ctx.lineTo(SHEET.width, SHEET.backY);
  ctx.stroke();
  ctx.fillStyle = "#173a5c";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("HOG LINE", 10, SHEET.hogY - 8);
  for (const hx of [x - 26, x + 26]) {
    roundedRect(ctx, hx - 7, SHEET.hackY + 16, 14, 26, 4);
    ctx.fillStyle = "#274b6d";
    ctx.fill();
  }
  // Sheet border boards.
  ctx.strokeStyle = "#173a5c";
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, SHEET.width, SHEET.height);
}

export function drawBrushTrail(ctx, trail) {
  for (const mark of trail) {
    const alpha = Math.max(0, 0.55 * (1 - mark.age / 2.6));
    if (alpha <= 0) continue;
    ctx.save();
    ctx.translate(mark.x, mark.y);
    ctx.rotate(mark.angle);
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(i * 7 - 2, -16, 4, 32);
    }
    ctx.restore();
  }
}

export function drawStone(ctx, stone, isShot) {
  const colors = TEAM_COLORS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.beginPath();
  ctx.ellipse(3, 5, SHEET.stoneR, SHEET.stoneR * 0.82, 0, 0, 7);
  ctx.fillStyle = "rgba(15,40,70,0.28)";
  ctx.fill();
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, SHEET.stoneR + 2);
  body.addColorStop(0, "#fdfdfd");
  body.addColorStop(0.55, "#cfd8de");
  body.addColorStop(1, "#8d9aa4");
  ctx.beginPath();
  ctx.arc(0, 0, SHEET.stoneR, 0, 7);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "#5d6b75";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, SHEET.stoneR * 0.72, 0, 7);
  ctx.fillStyle = colors.main;
  ctx.fill();
  ctx.strokeStyle = colors.dark;
  ctx.stroke();
  // Handle, turned by the stone's spin.
  ctx.rotate(stone.angle);
  roundedRect(ctx, -3.5, -13, 7, 17, 3.5);
  ctx.fillStyle = colors.dark;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -11, 5.5, 0, 7);
  ctx.fillStyle = colors.light;
  ctx.fill();
  ctx.restore();
  if (isShot) {
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, SHEET.stoneR + 6, 0, 7);
    ctx.strokeStyle = "rgba(255,190,40,0.95)";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function drawBrooms(ctx, stone, sweeping, time) {
  if (!stone || sweeping <= 0.05) return;
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  for (const side of [-1, 1]) {
    const wobble = Math.sin(time * 26 + side * 2) * 13;
    const bx = stone.x + ux * 34 - uy * (side * 24 + wobble);
    const by = stone.y + uy * 34 + ux * (side * 24 + wobble);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);
    roundedRect(ctx, -17, -5, 34, 10, 4);
    ctx.fillStyle = "#f2c14e";
    ctx.fill();
    ctx.strokeStyle = "#9c7414";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = "rgba(120,90,30,0.8)";
    for (let i = -14; i <= 14; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i, 5);
      ctx.lineTo(i, 11);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Predicted line: dotted curve showing where the stone should curl to.
export function drawAimLine(ctx, aimX, curlDir, power) {
  const startX = SHEET.houseX;
  const startY = SHEET.hackY;
  ctx.save();
  ctx.strokeStyle = "rgba(23,58,92,0.75)";
  ctx.lineWidth = 3;
  ctx.setLineDash([3, 9]);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  const steps = 42;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const y = startY - t * (startY - SHEET.houseY + 40) * (0.45 + power * 0.62);
    const bend = curlDir * 46 * t * t * (0.5 + power * 0.5);
    const x = startX + (aimX - startX) * t + bend;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(aimX, SHEET.houseY, 9, 0, 7);
  ctx.strokeStyle = "#d64545";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

export function shotStoneOf(stones) {
  const live = stones.filter(inHouse)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  return live[0] || null;
}

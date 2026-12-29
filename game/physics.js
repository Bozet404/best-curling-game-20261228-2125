// Aurora Sheet — stone physics: sliding, curl, sweeping and collisions.
// The sheet is measured in canvas pixels, house at the top, hack at the bottom.

export const SHEET = {
  width: 560,
  height: 900,
  houseX: 280,
  houseY: 168,
  houseR: 118,
  hackY: 812,
  hogY: 300,
  backY: 36,
  stoneR: 17,
};

export const ICE = {
  friction: 58,        // px/s^2 of plain sliding deceleration
  sweptFriction: 30,   // while the brushes are working
  curlAccel: 10,       // sideways acceleration from the turn on the stone
  sweptCurl: 19,       // sweeping bends the line harder toward the turn
  stopSpeed: 7,
  restitution: 0.92,
};

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0,
    angle: Math.random() * Math.PI * 2,
    spin: 0, moving: false, out: false, swept: 0,
  };
}

export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

// Advance one stone. curlDir is -1 (in-turn) or +1 (out-turn);
// sweeping is 0..1 brush pressure applied by whoever owns the stone.
export function stepStone(stone, dt, curlDir, sweeping) {
  const speed = speedOf(stone);
  if (speed <= 0) return;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const friction = ICE.friction + (ICE.sweptFriction - ICE.friction) * sweeping;
  const curl = (ICE.curlAccel + (ICE.sweptCurl - ICE.curlAccel) * sweeping) * curlDir;
  // Curl acts across the line of travel, strongest while the stone is slow.
  const curlScale = Math.min(1, 190 / Math.max(speed, 60));
  stone.vx += (-uy * curl * curlScale - ux * friction) * dt;
  stone.vy += (ux * curl * curlScale - uy * friction) * dt;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt;
  stone.swept = Math.max(0, stone.swept - dt * 2.2) + sweeping * dt * 3;
  if (speedOf(stone) < ICE.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
    stone.moving = false;
  }
}

// Equal-mass elastic collision with a little energy loss.
export function collideStones(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = SHEET.stoneR * 2;
  if (dist === 0 || dist >= minDist) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const push = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (push <= 0) return false;
  const impulse = push * ICE.restitution;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;
  a.moving = speedOf(a) > 0;
  b.moving = speedOf(b) > 0;
  return true;
}

export function stepAllStones(stones, dt, activeStone, curlDir, sweeping, onHit) {
  for (const stone of stones) {
    if (stone.out || !stone.moving) continue;
    if (stone.x < -30 || stone.x > SHEET.width + 30 || stone.y < -40) {
      stone.out = true;
      stone.moving = false;
      stone.vx = 0;
      stone.vy = 0;
      continue;
    }
    const isActive = stone === activeStone;
    stepStone(stone, dt, isActive ? curlDir : 0, isActive ? sweeping : 0);
  }
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i];
      const b = stones[j];
      if (a.out || b.out) continue;
      if (collideStones(a, b) && onHit) onHit(a, b);
    }
  }
}

export function anyMoving(stones) {
  return stones.some((s) => !s.out && s.moving);
}

// A stone is out when it leaves the sheet or crosses the back line,
// and a thrown stone that stops short of the hog line is removed.
export function markOutOfPlay(stones, thrownStone) {
  for (const stone of stones) {
    if (stone.out || stone.moving) continue;
    const offSheet =
      stone.x < SHEET.stoneR || stone.x > SHEET.width - SHEET.stoneR ||
      stone.y < SHEET.backY - SHEET.stoneR || stone.y > SHEET.height - 8;
    const shortOfHog = stone === thrownStone && stone.y > SHEET.hogY;
    if (offSheet || shortOfHog) stone.out = true;
  }
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
}

export function inHouse(stone) {
  return !stone.out && distanceToButton(stone) <= SHEET.houseR + SHEET.stoneR;
}

// Classic scoring: only the team with the closest stone scores,
// one point per stone closer than the opponent's best.
export function scoreEnd(stones) {
  const live = stones.filter(inHouse)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (!live.length) return { team: null, points: 0, counting: [] };
  const winner = live[0].team;
  const counting = [];
  for (const stone of live) {
    if (stone.team !== winner) break;
    counting.push(stone);
  }
  return { team: winner, points: counting.length, counting };
}

// Speed needed to slide a given distance on this ice.
export function drawSpeed(distance, swept = 0) {
  const friction = ICE.friction + (ICE.sweptFriction - ICE.friction) * swept;
  return Math.sqrt(2 * friction * Math.max(distance, 1));
}

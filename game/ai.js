// Aurora Sheet — the opposing skip. Reads the house, picks a shot
// (draw, guard, freeze or take-out) and throws it with human error.

import { SHEET, distanceToButton, drawSpeed, inHouse } from "./physics.js";

export const SKIPS = {
  club: { name: "Club Skip", aimError: 26, weightError: 0.075, aggression: 0.45 },
  provincial: { name: "Provincial Skip", aimError: 15, weightError: 0.045, aggression: 0.65 },
  world: { name: "World Skip", aimError: 8, weightError: 0.026, aggression: 0.85 },
};

function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

function closestOf(stones, team) {
  const live = stones.filter((s) => s.team === team && inHouse(s));
  live.sort((a, b) => distanceToButton(a) - distanceToButton(b));
  return live[0] || null;
}

// Decide the shot: returns { kind, targetX, targetY, speed, curlDir, call }.
export function planAiShot(stones, stonesLeft, hasHammer, skip) {
  const mine = closestOf(stones, "ai");
  const theirs = closestOf(stones, "you");
  const lastStone = stonesLeft === 1;
  let kind = "draw";
  let targetX = SHEET.houseX;
  let targetY = SHEET.houseY;
  let call = "Draw to the button";

  if (theirs && (!mine || distanceToButton(theirs) < distanceToButton(mine))) {
    // Losing the house: take their shot stone out, or freeze onto it late.
    if (lastStone && hasHammer && Math.random() < 0.4) {
      kind = "freeze";
      targetX = theirs.x;
      targetY = theirs.y + SHEET.stoneR * 2 + 2;
      call = "Freeze to their shot stone";
    } else if (Math.random() < skip.aggression + 0.25) {
      kind = "takeout";
      targetX = theirs.x;
      targetY = theirs.y;
      call = "Take-out on the shot stone";
    }
  } else if (mine && !lastStone && Math.random() < 0.55) {
    // Sitting shot: put a guard in front of the house.
    kind = "guard";
    targetX = mine.x + gauss() * 18;
    targetY = SHEET.houseY + SHEET.houseR + 58;
    call = "Guard the shot stone";
  } else if (mine && lastStone && hasHammer) {
    kind = "draw";
    targetX = SHEET.houseX + gauss() * 30;
    targetY = SHEET.houseY + 26;
    call = "Draw for a second point";
  }

  const dx = targetX - SHEET.houseX;
  const dy = SHEET.hackY - targetY;
  const distance = Math.hypot(dx, dy);
  let speed = drawSpeed(distance, 0.55); // own sweepers carry it farther
  if (kind === "takeout") speed *= 1.42;          // hit weight
  if (kind === "guard") speed *= 0.985;
  const curlDir = dx >= 0 ? 1 : -1;
  // Aim off-line so the curl brings the stone back to the target.
  const aimX = targetX - curlDir * (kind === "takeout" ? 14 : 34);
  return { kind, targetX, targetY, aimX, speed, curlDir, call };
}

// Apply the skip's error and produce the actual release velocity.
export function throwAiShot(plan, skip) {
  const aimX = plan.aimX + gauss() * skip.aimError;
  const speed = plan.speed * (1 + gauss() * skip.weightError);
  const dx = aimX - SHEET.houseX;
  const dy = SHEET.hackY - plan.targetY;
  const len = Math.hypot(dx, dy);
  return {
    vx: (dx / len) * speed,
    vy: -(dy / len) * speed,
    curlDir: plan.curlDir,
    call: plan.call,
    kind: plan.kind,
  };
}

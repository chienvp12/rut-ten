const width = 1000;
const height = 550;
const tau = Math.PI * 2;

export const sportsMotion = {
  badminton: {
    duration: 2.72,
    start: [0.72, 0.74],
    flights: [
      { end: 0.48, x: -0.48, z: 0.27, lift: 205 },
      { end: 1, x: 0.48, z: 0.72, lift: 166 },
    ],
    firstReveal: 0.48,
    secondReveal: 1,
  },
  pickleball: {
    duration: 2.45,
    start: [0.72, 0.21],
    flights: [
      { end: 0.35, x: -0.51, z: 0.61, lift: 130 },
      { end: 0.66, x: -0.07, z: 0.63, lift: 94 },
      { end: 0.83, x: 0.29, z: 0.72, lift: 53 },
      { end: 1, x: 0.52, z: 0.75, lift: 29 },
    ],
    firstReveal: 0.35,
    secondReveal: 1,
  },
};

function project(x, z, lift = 0) {
  return {
    x: 500 + x * (194 + 219 * z),
    y: 180 + z * 298 - lift * (0.52 + z * 0.48),
  };
}

function gradient(ctx, x1, y1, x2, y2, stops) {
  const fill = ctx.createLinearGradient(x1, y1, x2, y2);
  for (const [offset, color] of stops) fill.addColorStop(offset, color);
  return fill;
}

function glow(ctx, x, y, radius, color) {
  const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
  fill.addColorStop(0, color);
  fill.addColorStop(1, 'transparent');
  ctx.fillStyle = fill;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function shape(ctx, points, fill, stroke, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function line(ctx, from, to, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function ellipse(ctx, x, y, radiusX, radiusY, color, stroke = false) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, tau);
  if (stroke) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function drawArena(ctx, outdoor) {
  ctx.fillStyle = gradient(ctx, 0, 0, 40, height, outdoor
    ? [[0, '#101e37'], [0.37, '#266476'], [0.43, '#152c38'], [1, '#091819']]
    : [[0, '#080f16'], [0.45, '#173a36'], [0.48, '#132a28'], [1, '#0c1918']]);
  ctx.fillRect(0, 0, width, height);

  if (outdoor) {
    glow(ctx, 762, 112, 255, '#fbbd624f');
    ellipse(ctx, 780, 95, 32, 32, '#e9b775');
    ctx.fillStyle = '#102b32';
    ctx.beginPath();
    ctx.moveTo(0, 208);
    for (let x = 0; x <= width; x += 25) {
      const y = 161 + 17 * Math.sin(x * 0.011) + 7 * Math.cos(x * 0.083);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, 217);
    ctx.closePath();
    ctx.fill();
    for (let x = 37; x < width; x += 40) {
      line(ctx, { x, y: 134 }, { x, y: 213 }, '#95c6bf35', 2);
    }
    for (let y = 137; y < 208; y += 9) {
      line(ctx, { x: 0, y }, { x: width, y }, '#95c6bf23');
    }
  } else {
    for (let x = 0; x < width; x += 86) {
      const lit = x % 172 === 0;
      ctx.fillStyle = lit ? '#578c7a12' : '#060d135c';
      ctx.fillRect(x, 18, lit ? 49 : 11, 180);
      line(ctx, { x: x + 48, y: 0 }, { x: x + 48, y: 184 }, '#70998f2b');
    }
    for (const y of [30, 66, 115, 145, 175, 195]) {
      line(ctx, { x: 0, y }, { x: width, y }, '#8ebbad32', 2);
    }
    for (const x of [220, 500, 780]) {
      const beam = gradient(ctx, x, 52, x, 240, [[0, '#b4ffe832'], [1, '#b4ffe800']]);
      shape(ctx, [{ x: x - 23, y: 54 }, { x: x + 23, y: 54 }, { x: x + 137, y: 240 }, { x: x - 137, y: 240 }], beam);
      glow(ctx, x, 55, 53, '#b3ffe76b');
      ctx.fillStyle = '#b2ffe0';
      ctx.fillRect(x - 23, 53, 46, 4);
      ctx.fillStyle = '#e0ffed';
      ctx.fillRect(x - 15, 53, 30, 2);
    }
  }

  for (let index = -7; index <= 7; index += 1) {
    line(ctx, { x: 500 + index * 35, y: 179 }, { x: 500 + index * 113, y: height }, '#73c5b41b');
  }
  for (const y of [201, 220, 248, 286, 336, 403, 487, 534]) {
    line(ctx, { x: 0, y }, { x: width, y }, '#9cf8c61a');
  }
}

function drawSurface(ctx, outdoor) {
  const shadow = [project(-1.12, -0.053), project(1.12, -0.053), project(1.12, 1.09), project(-1.12, 1.09)];
  const floor = [project(-1, 0), project(1, 0), project(1, 1), project(-1, 1)];
  const perimeter = gradient(ctx, 0, 170, 140, 510, [
    [0, outdoor ? '#304b4e' : '#2f5049'],
    [1, outdoor ? '#326b64' : '#1b443b'],
  ]);
  const court = gradient(ctx, 325, 170, 590, 508, outdoor
    ? [[0, '#426b8d'], [0.48, '#3b638b'], [1, '#2c4b75']]
    : [[0, '#236754'], [0.5, '#2e845f'], [1, '#1e5c49']]);
  const edge = outdoor ? '#c5e9edcc' : '#c0f4d9cf';

  shape(ctx, shadow.map((point) => ({ ...point, y: point.y + 9 })), '#050e12bb');
  shape(ctx, shadow, perimeter, '#91dfc757', 2);
  shape(ctx, floor, court, edge, 2.5);

  ctx.save();
  ctx.clip();
  for (let i = 0; i < 40; i += 1) {
    const z = i / 40;
    line(ctx, project(-1, z), project(1, z), i % 4 === 0 ? '#c5f9dc0e' : '#06181510');
  }
  for (const x of [-0.75, -0.5, -0.25, 0.25, 0.5, 0.75]) {
    line(ctx, project(x, 0), project(x, 1), '#cdfcea12');
  }
  glow(ctx, 513, 337, 343, outdoor ? '#74bbff46' : '#69e19a43');
  ctx.restore();

  if (outdoor) {
    shape(ctx, [project(-1, 0.35), project(1, 0.35), project(1, 0.65), project(-1, 0.65)], '#77cbd336');
    for (const z of [0.35, 0.65]) line(ctx, project(-1, z), project(1, z), edge, 2);
    line(ctx, project(0, 0), project(0, 0.35), edge, 2);
    line(ctx, project(0, 0.65), project(0, 1), edge, 2);
  } else {
    for (const x of [-0.84, 0.84]) line(ctx, project(x, 0), project(x, 1), edge, 1.7);
    for (const z of [0.1, 0.32, 0.68, 0.9]) line(ctx, project(-1, z), project(1, z), edge, 1.7);
    line(ctx, project(0, 0), project(0, 0.32), edge, 1.7);
    line(ctx, project(0, 0.68), project(0, 1), edge, 1.7);
  }
}

function drawNet(ctx, outdoor) {
  const z = 0.5;
  const top = outdoor ? 42 : 66;
  const bottom = outdoor ? 7 : 18;
  const left = project(-1.04, z, top);
  const right = project(1.04, z, top);
  const nearLeft = project(-1.04, z, bottom);
  const nearRight = project(1.04, z, bottom);
  shape(ctx, [left, right, nearRight, nearLeft], '#132b38ad');
  for (let i = 0; i <= 52; i += 1) {
    const x = -1.04 + i * 2.08 / 52;
    line(ctx, project(x, z, top), project(x, z, bottom), '#c6e9e858');
  }
  for (let level = bottom + 6; level < top; level += 7) {
    line(ctx, project(-1.04, z, level), project(1.04, z, level), '#c6e9e854');
  }
  for (const x of [-1.04, 1.04]) {
    const post = project(x, z);
    ellipse(ctx, post.x, post.y + 2, 9, 3, '#071c1d9e');
    line(ctx, post, project(x, z, top + 6), '#292f3d', 8);
    line(ctx, post, project(x, z, top + 6), outdoor ? '#ade7ef' : '#b0e6c8', 3);
  }
  line(ctx, left, right, '#d8f5eb', 3);
  line(ctx, nearLeft, nearRight, '#c2ede685', 1.5);
}

function drawRacket(ctx, outdoor, x, z, angle, scale) {
  const base = project(x, z);
  ellipse(ctx, base.x + 11, base.y + 6, 52 * scale, 13 * scale, '#071c1b64');
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  line(ctx, { x: -41, y: 0 }, { x: 0, y: 0 }, '#d4edf0', 6);
  line(ctx, { x: -48, y: 0 }, { x: -25, y: 0 }, '#0f242b', 11);
  for (let offset = -46; offset < -27; offset += 4) {
    line(ctx, { x: offset, y: -4 }, { x: offset + 2, y: 4 }, '#abc1b179', 1);
  }
  if (outdoor) {
    ctx.beginPath();
    ctx.roundRect(-13, -24, 66, 48, 15);
    ctx.fillStyle = gradient(ctx, 0, -28, 28, 24, [[0, '#56baca'], [1, '#293c59']]);
    ctx.fill();
    ctx.strokeStyle = '#98e1e6';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    line(ctx, { x: 18, y: -14 }, { x: 28, y: 14 }, '#c6ffcc', 4);
    line(ctx, { x: 26, y: -14 }, { x: 36, y: 14 }, '#c6ffcc', 4);
  } else {
    ellipse(ctx, 23, 0, 34, 24, '#c1f7d8');
    ellipse(ctx, 23, 0, 30, 20, '#213f38');
    ctx.save();
    ctx.clip();
    for (let i = -10; i <= 56; i += 5) line(ctx, { x: i, y: -25 }, { x: i, y: 25 }, '#d1ffe48f');
    for (let i = -23; i < 25; i += 5) line(ctx, { x: -11, y: i }, { x: 56, y: i }, '#d1ffe48f');
    ctx.restore();
  }
  ctx.restore();
}

function movingPosition(motion, time) {
  let previousTime = 0;
  let [previousX, previousZ] = motion.start;
  for (const flight of motion.flights) {
    if (time <= flight.end) {
      const progress = (time - previousTime) / (flight.end - previousTime);
      return {
        x: previousX + (flight.x - previousX) * progress,
        z: previousZ + (flight.z - previousZ) * progress,
        lift: 10 + 4 * flight.lift * progress * (1 - progress),
      };
    }
    previousTime = flight.end;
    previousX = flight.x;
    previousZ = flight.z;
  }
  return { x: previousX, z: previousZ, lift: 10 };
}

function drawImpact(ctx, flight, age, color) {
  const point = project(flight.x, flight.z);
  const expansion = 15 + Math.min(age * 360, 32);
  glow(ctx, point.x, point.y - 3, 33, color + (age > 0.15 ? '26' : '60'));
  ellipse(ctx, point.x, point.y, expansion, expansion * 0.34, color + (age > 0.15 ? '77' : 'dd'), true);
}

function drawProjectile(ctx, outdoor, motion, time) {
  const position = movingPosition(motion, time);
  const ground = project(position.x, position.z);
  const center = project(position.x, position.z, position.lift);
  const scale = 0.67 + 0.56 * position.z;
  const color = outdoor ? '#e3fa7c' : '#ecffe4';

  if (time > 0 && time < 0.995) {
    for (let i = 8; i >= 1; i -= 1) {
      const old = movingPosition(motion, Math.max(0, time - i * 0.012));
      const trail = project(old.x, old.z, old.lift);
      ctx.globalAlpha = (9 - i) * 0.027;
      ellipse(ctx, trail.x, trail.y, 4.5 * scale, 4.5 * scale, color);
    }
    ctx.globalAlpha = 1;
  }

  const shadowWidth = (17 + position.lift * 0.08) * scale;
  ellipse(ctx, ground.x, ground.y, shadowWidth, shadowWidth * 0.26, position.lift > 38 ? '#0b151f46' : '#0b151f99');
  glow(ctx, center.x, center.y, 33 * scale, outdoor ? '#dffa7d78' : '#a7ffde7c');

  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.scale(scale, scale);
  if (outdoor) {
    ctx.rotate(time * 16);
    const fill = gradient(ctx, -13, -13, 14, 16, [[0, '#f4ffb9'], [0.6, '#d4f674'], [1, '#7ba641']]);
    ellipse(ctx, 0, 0, 15, 15, fill);
    ellipse(ctx, 0, 0, 15, 15, '#f1ffaa', true);
    for (const [x, y, radius] of [[-5, -8, 2.4], [3, -6, 2.6], [9, 1, 2.2], [0, 3, 2.6], [-8, 1, 2.5], [-5, 9, 2.0], [5, 10, 2.1]]) {
      ellipse(ctx, x, y, radius, radius, '#41632e');
    }
  } else {
    const before = movingPosition(motion, Math.max(0, time - 0.009));
    const after = movingPosition(motion, Math.min(1, time + 0.009));
    const prior = project(before.x, before.z, before.lift);
    const next = project(after.x, after.z, after.lift);
    ctx.rotate(time === 1 ? 1.3 : Math.atan2(next.y - prior.y, next.x - prior.x));
    shape(ctx, [{ x: 7, y: -5 }, { x: -22, y: -14 }, { x: -25, y: 0 }, { x: -23, y: 14 }, { x: 7, y: 5 }],
      gradient(ctx, -22, -12, 4, 12, [[0, '#f1ffdb'], [1, '#7cbe98']]), '#e2ffd9', 1.2);
    for (const y of [-9, -4, 2, 8]) line(ctx, { x: -22, y }, { x: 5, y: y / 3 }, '#476e62', 1.15);
    line(ctx, { x: 5, y: -6 }, { x: 5, y: 6 }, '#397258', 3);
    ellipse(ctx, 10, 0, 6, 6, '#faf9cf');
  }
  ctx.restore();
}

function drawSceneObjects(ctx, outdoor, motion, time, foreground) {
  if (foreground) {
    const serveSwing = Math.max(0, 1 - time / 0.12);
    drawRacket(ctx, outdoor, 0.65, 0.78, -0.74 - (outdoor ? 0 : 0.43 * serveSwing), 1.12);
  } else if (outdoor) {
    const serveSwing = Math.max(0, 1 - time / 0.10);
    drawRacket(ctx, outdoor, 0.62, 0.225, -0.26 - 0.52 * serveSwing, 0.88);
  } else {
    const returnSwing = Math.max(0, 1 - Math.abs(time - motion.firstReveal) / 0.105);
    drawRacket(ctx, outdoor, -0.57, 0.26, -0.13 + 0.63 * returnSwing, 0.86);
  }
  if (time >= motion.firstReveal) {
    const firstFlight = motion.flights[0];
    if ((firstFlight.z >= 0.5) === foreground) drawImpact(ctx, firstFlight, time - firstFlight.end, '#8cfed2');
    const lastFlight = motion.flights.at(-1);
    if (time >= motion.secondReveal && (lastFlight.z >= 0.5) === foreground) {
      drawImpact(ctx, lastFlight, Math.max(0, time - lastFlight.end), '#f5d671');
    }
  }
  const flight = movingPosition(motion, time);
  if ((flight.z >= 0.5) === foreground) drawProjectile(ctx, outdoor, motion, time);
}

export function paintCourt(canvas, mode, time) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const outdoor = mode === 'pickleball';
  const motion = sportsMotion[mode];
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  drawArena(ctx, outdoor);
  drawSurface(ctx, outdoor);
  drawSceneObjects(ctx, outdoor, motion, time, false);
  drawNet(ctx, outdoor);
  drawSceneObjects(ctx, outdoor, motion, time, true);

  ctx.fillStyle = gradient(ctx, 0, 486, 0, height, [[0, '#0c151500'], [1, '#080e13dc']]);
  ctx.fillRect(0, 480, width, 70);
}

const width = 1000;
const height = 550;
const tau = Math.PI * 2;

const contactPaths = {
  badminton: {
    near: [
      { x: 0.366, z: 0.81, lift: 154 },
      { x: 0.377, z: 0.81, lift: 148 },
      { x: 0.37, z: 0.81, lift: 160 },
      { x: 0.40, z: 0.80, lift: 156 },
    ],
    far: [
      { x: -0.34, z: 0.24, lift: 163 },
      { x: -0.329, z: 0.24, lift: 165 },
      { x: -0.36, z: 0.25, lift: 157 },
      { x: -0.335, z: 0.24, lift: 171 },
    ],
    arcs: [63, 57, 62, 71],
  },
  pickleball: {
    near: [
      { x: 0.368, z: 0.80, lift: 90 },
      { x: 0.40, z: 0.80, lift: 89 },
      { x: 0.37, z: 0.80, lift: 91 },
      { x: 0.385, z: 0.79, lift: 87 },
    ],
    far: [
      { x: -0.33, z: 0.25, lift: 105 },
      { x: -0.36, z: 0.25, lift: 103 },
      { x: -0.345, z: 0.24, lift: 108 },
      { x: -0.335, z: 0.25, lift: 101 },
    ],
    arcs: [28, 24, 25, 36],
  },
};

export function createRallyMotion(mode, rallyCount) {
  const path = contactPaths[mode];
  const preparation = 0.29;
  const exchange = 0.72;
  const duration = preparation + (rallyCount - 1) * exchange + 0.94;
  const serveAt = preparation / duration;
  const start = path.near[0];
  const flights = Array.from({ length: rallyCount - 1 }, (_, index) => {
    const strikeNumber = index + 1;
    const side = strikeNumber % 2 === 0 ? path.near : path.far;
    const position = side[Math.floor(strikeNumber / 2) % side.length];
    return {
      ...position,
      end: (preparation + strikeNumber * exchange) / duration,
      arc: path.arcs[index % path.arcs.length],
      strike: true,
    };
  });
  const strikes = [
    { time: serveAt, ...start },
    ...flights.map((flight) => ({ time: flight.end, ...flight })),
  ];

  const landsNear = rallyCount % 2 === 0;
  const direction = landsNear ? 1 : -1;
  if (mode === 'pickleball') {
    flights.push(
      { end: 1 - 0.41 / duration, x: direction * 0.23, z: landsNear ? 0.63 : 0.37, lift: 10, arc: 22 },
      { end: 1, x: direction * 0.46, z: landsNear ? 0.73 : 0.27, lift: 10, arc: 25 },
    );
  } else {
    flights.push({ end: 1, x: direction * 0.46, z: landsNear ? 0.69 : 0.31, lift: 7, arc: -7 });
  }

  return { mode, duration, serveAt, start, flights, strikes };
}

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

function drawRacket(ctx, outdoor, hand, angle) {
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(angle);
  ctx.scale(0.59, 0.59);
  ctx.translate(38, 0);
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
  let previousTime = motion.serveAt;
  let previous = motion.start;
  if (time <= previousTime) return previous;

  for (const flight of motion.flights) {
    if (time <= flight.end) {
      const progress = (time - previousTime) / (flight.end - previousTime);
      return {
        x: previous.x + (flight.x - previous.x) * progress,
        z: previous.z + (flight.z - previous.z) * progress,
        lift: previous.lift + (flight.lift - previous.lift) * progress + 4 * flight.arc * progress * (1 - progress),
      };
    }
    previousTime = flight.end;
    previous = flight;
  }
  return previous;
}

function drawPlayer(ctx, outdoor, foreground, strikes, time) {
  const base = foreground ? project(0.55, 0.84) : project(-0.53, 0.19);
  const facing = foreground ? -1 : 1;
  const size = foreground ? 1.13 : 0.86;
  const shirt = foreground ? '#88efbb' : '#f6ce82';
  const shirtShade = foreground ? '#337f6c' : '#a88757';
  const shorts = foreground ? '#193b38' : '#273947';
  const skin = foreground ? '#d99b76' : '#b78367';
  const strike = strikes
    .filter(({ z }) => (z >= 0.5) === foreground)
    .reduce((nearest, current) => Math.abs(current.time - time) < Math.abs(nearest.time - time) ? current : nearest);
  const offset = time - strike.time;
  const reach = Math.max(0, 1 - Math.abs(offset) / 0.062);
  const windup = Math.max(0, 1 - Math.abs(offset + 0.064) / 0.073) * (1 - reach);
  const release = Math.max(0, 1 - Math.abs(offset - 0.055) / 0.074) * (1 - reach);
  const jump = !outdoor && strike === strikes.at(-1) ? 16 * Math.max(0, 1 - Math.abs(offset) / 0.085) : 0;
  const lean = 10 * reach + 7 * release - 5 * windup;
  const target = project(strike.x, strike.z, strike.lift);
  const shoulder = { x: 8 + lean, y: -76 };
  const resting = { x: 46 - 34 * windup + 13 * release, y: (outdoor ? -64 : -99) - windup * 16 + release * 33 };
  const head = {
    x: resting.x + ((target.x - base.x) * facing / size - resting.x) * reach,
    y: resting.y + ((target.y - base.y + jump) / size - resting.y) * reach,
  };
  const angle = Math.atan2(head.y - shoulder.y, head.x - shoulder.x);
  const wrist = { x: head.x - 36 * Math.cos(angle), y: head.y - 36 * Math.sin(angle) };
  const elbow = { x: (shoulder.x + wrist.x) / 2 - 3, y: (shoulder.y + wrist.y) / 2 + 10 };

  ellipse(ctx, base.x, base.y + 3, (34 + jump * 0.25) * size, 8 * size, '#081c22a0');
  ctx.save();
  ctx.translate(base.x, base.y - jump);
  ctx.scale(facing * size, size);
  ctx.lineCap = 'round';

  const backKnee = { x: -16 - windup * 6, y: -22 };
  const frontKnee = { x: 15 + reach * 7, y: -22 };
  line(ctx, { x: -7, y: -42 }, backKnee, '#152c35', 13);
  line(ctx, backKnee, { x: -21, y: -5 }, '#846754', 9);
  line(ctx, { x: 8, y: -41 }, frontKnee, shorts, 14);
  line(ctx, frontKnee, { x: 19 + reach * 5, y: -4 }, skin, 9);
  line(ctx, { x: -25, y: -2 }, { x: -13, y: -2 }, '#b9dad4', 6);
  line(ctx, { x: 17 + reach * 5, y: -2 }, { x: 31 + reach * 5, y: -2 }, '#f1eee0', 6);
  line(ctx, { x: -9 + lean, y: -77 }, { x: -24 + lean - windup * 5, y: -58 }, shirtShade, 11);
  line(ctx, { x: -24 + lean - windup * 5, y: -58 }, { x: -18 + lean, y: -45 }, skin, 8);
  shape(ctx, [
    { x: -13 + lean, y: -80 }, { x: 6 + lean, y: -84 },
    { x: 15 + lean, y: -77 }, { x: 9 + lean * 0.4, y: -39 }, { x: -12 + lean * 0.4, y: -40 },
  ], gradient(ctx, -13, -80, 16, -40, [[0, shirt], [1, shirtShade]]), '#e6fbe461', 1.2);
  line(ctx, { x: -5 + lean, y: -76 }, { x: -1 + lean * 0.55, y: -47 }, '#f1fff478', 2.2);
  line(ctx, { x: 2 + lean, y: -81 }, { x: 3 + lean, y: -94 }, skin, 8);
  ellipse(ctx, 4 + lean, -98, 11, 13, skin);
  ellipse(ctx, -1 + lean, -105, 10.5, 8.5, '#192623');
  ellipse(ctx, 13 + lean, -98, 3.6, 3.4, skin);

  line(ctx, shoulder, elbow, shirt, 10.5);
  line(ctx, elbow, wrist, skin, 8.5);
  drawRacket(ctx, outdoor, wrist, angle);
  ellipse(ctx, wrist.x, wrist.y, 5.3, 5, skin);
  ctx.restore();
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

  if (time > motion.serveAt && time < 0.995) {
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
  const { strikes } = motion;
  for (const flight of motion.flights) {
    const age = time - flight.end;
    if (!flight.strike && (flight.z >= 0.5) === foreground && age >= 0 && age < 0.10) {
      drawImpact(ctx, flight, age, '#f5d671');
    }
  }
  drawPlayer(ctx, outdoor, foreground, strikes, time);

  const flight = movingPosition(motion, time);
  if ((flight.z >= 0.5) === foreground) drawProjectile(ctx, outdoor, motion, time);

  for (const strike of strikes) {
    const age = time - strike.time;
    if ((strike.z >= 0.5) !== foreground || age < 0 || age >= 0.047) continue;
    const point = project(strike.x, strike.z, strike.lift);
    const spread = 13 + age * 360;
    ctx.save();
    ctx.globalAlpha = 1 - age / 0.047;
    glow(ctx, point.x, point.y, spread + 19, outdoor ? '#f0fb8eb0' : '#caffdfbd');
    ellipse(ctx, point.x, point.y, spread, spread * 0.76, '#eaffd9', true);
    ctx.restore();
  }
}

export function paintCourt(canvas, motion, time) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const outdoor = motion.mode === 'pickleball';
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  drawArena(ctx, outdoor);
  drawSurface(ctx, outdoor);
  drawSceneObjects(ctx, outdoor, motion, time, false);
  drawNet(ctx, outdoor);
  drawSceneObjects(ctx, outdoor, motion, time, true);

  ctx.fillStyle = gradient(ctx, 0, 486, 0, height, [[0, '#0c151500'], [1, '#080e13dc']]);
  ctx.fillRect(0, 480, width, 70);
}

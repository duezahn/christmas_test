// Thay lời chúc ở đây.
const CONFIG = {
  greeting:
    "Gửi bạn mùa giáng sinh này, chúc bạn học giỏi ngày càng đẹp trai hơn\n" +
    "Chúc bạn một mùa Giáng sinh thật bình an, luôn giữ được nụ cười rạng rỡ trên môi và có những khoảnh khắc thật trọn vẹn bên gia đình, người thương.\n\n" +
    "Mong rằng dưới ánh sao đêm Noel, mọi điều dịu dàng nhất và những ước mơ cậu ấp ủ sẽ nhẹ nhàng trở thành hiện thực. Giáng sinh an lành nhé! ❄️✨",
  rotationSpeed: 0.24,
  revealDuration: 4.5
};
const canvas = document.querySelector('#scene'), ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let treeReady = false, treeState = 'normal', disperseProgress = 0;
let camYaw = 0, camPitch = 0, camZoom = 1;
let W, H, S, cx, base, dpr, angle = 0, paused = reduced, last = 0, start = null, burst = 0;
const rand = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
const tree = [], ornaments = [], snow = [], stars = [], butterflies = [];
const palette = ['#b2e7d0', '#75c5aa', '#358772', '#286b5a', '#d2f2de', '#94cbb0'];
const colors = ['#ffe6a0', '#ff9eb9', '#a7d9ff', '#f9f8e8'];
function resize() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5); canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); S = Math.min(H * .61, W * .79); cx = W * .5; base = H * .865; }
addEventListener('resize', resize); resize();
// Một hình dáng tán cây dùng chung cho lá, đèn và bóng trang trí.
function branchRadius(height, azimuth) {
  const taper = Math.pow(1 - height, .91);
  const branch = .89 + .065 * Math.cos(height * TAU * 8) + .045 * Math.sin(azimuth * 9 + height * 17);
  return .43 * taper * branch;
}
for (let i = 0; i < 7500; i++) {
  const height = Math.random();
  const azimuth = rand(0, TAU);
  const radius = branchRadius(height, azimuth) * (.56 + .44 * Math.sqrt(Math.random()));
  tree.push({
    x: radius * Math.cos(azimuth), z: radius * Math.sin(azimuth),
    y: .065 + height * .935, c: palette[i % palette.length],
    s: rand(.3, 1.12), phase: rand(0, TAU)
  });
}
const baubleColors = ['#ffe9a8', '#f7a9c0', '#b9eaff', '#fff7e2', '#e8bfde'];
for (let i = 0; i < 84; i++) {
  const height = .07 + (i + .5) / 84 * .85;
  const azimuth = i * 2.399963;
  const radius = branchRadius(height, azimuth) * 1.015;
  ornaments.push({
    x: radius * Math.cos(azimuth), z: radius * Math.sin(azimuth),
    y: .065 + height * .935, c: baubleColors[i % 5],
    s: rand(.0065, .011), phase: rand(0, TAU), kind: i % 7 === 0 ? 'bow' : i % 6 === 0 ? 'star' : 'ball'
  });
}
for (let i = 0; i < 120; i++)snow.push({ x: Math.random(), y: Math.random(), r: rand(.6, 2.4), v: rand(.025, .12), p: rand(0, TAU) });
for (let i = 0; i < 100; i++)stars.push({ x: Math.random(), y: Math.random(), r: rand(.35, 1.3), p: rand(0, TAU) });
for (let i = 0; i < 8; i++) {
  const col = i % 4, row = Math.floor(i / 4);
  butterflies.push({
    x: .1 + (col + rand(.15, .85)) * .2,
    y: .14 + (row + rand(.15, .85)) * .33,
    heading: rand(0, TAU),
    speed: rand(26, 46),
    phase: rand(0, TAU),
    freq: rand(.45, .95),
    c: ['#c1dcff', '#f5d5ff', '#ffe0a1', '#ffd6e7'][i % 4],
    size: rand(.058, .085)
  });
}
const glowCache = new Map();
function getGlowSprite(c) {
  let sprite = glowCache.get(c);
  if (sprite) return sprite;
  sprite = document.createElement('canvas');
  sprite.width = 64; sprite.height = 64;
  const gctx = sprite.getContext('2d');
  const g = gctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, c);
  g.addColorStop(1, 'transparent');
  gctx.fillStyle = g;
  gctx.fillRect(0, 0, 64, 64);
  glowCache.set(c, sprite);
  return sprite;
}
function dot(x, y, r, c, a = 1) {
  ctx.globalAlpha = a < 0 ? 0 : a > 1 ? 1 : a;
  ctx.fillStyle = c;
  if (r <= 1.15) {
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  } else {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
}
function glow(x, y, r, c, a) {
  ctx.globalAlpha = a < 0 ? 0 : a > 1 ? 1 : a;
  ctx.drawImage(getGlowSprite(c), x - r, y - r, r * 2, r * 2);
}
function snowY(x) {
  const wave = x / W * TAU * 1.65 + .45;
  const centerWave = .5 * TAU * 1.65 + .45;
  return base + Math.sin(wave) * H * .028 - Math.sin(centerWave) * H * .028;
}
function project(p, rotation = angle) {
  let x = p.x * Math.cos(rotation) - p.z * Math.sin(rotation), z = p.x * Math.sin(rotation) + p.z * Math.cos(rotation), k = 2.8 / (2.8 - z); const screenX = cx + x * S * k;
  const ground = p.groundX === undefined ? base : snowY(cx + p.groundX * S * (2.8 / (2.8 - p.groundZ)));
  return { x: screenX, y: ground - p.y * S * k, z, k };
}
function star(x, y, r, t, alpha = 1) { ctx.globalAlpha = alpha; glow(x, y, r * 3, '#ffdd86', .38 * alpha); ctx.globalAlpha = alpha; ctx.fillStyle = '#fff1b9'; ctx.beginPath(); for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
function drawBauble(p, v, alpha, time) {
  const radius = p.s * S * v.k;
  const intensity = alpha * (.85 + .15 * Math.sin(time * 1.2 + p.phase));
  glow(v.x, v.y, radius * 4.2, p.c, intensity * .22);
  ctx.globalAlpha = intensity;
  if (p.kind === 'bow') {
    const wing = radius * 1.25;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 48; i++) {
        const a = i / 48 * TAU;
        const px = v.x + side * wing * (.45 + .45 * Math.cos(a));
        const py = v.y + Math.sin(a) * wing * .58;
        dot(px, py, Math.max(.4, radius * .17), p.c, intensity);
      }
    }
    dot(v.x, v.y, radius * .28, '#fff8ed', intensity);
  } else if (p.kind === 'star') {
    ctx.fillStyle = p.c;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2;
      const r = i % 2 ? radius * .4 : radius * 1.4;
      ctx.lineTo(v.x + Math.cos(a) * r, v.y + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  } else {
    const shade = ctx.createRadialGradient(v.x - radius * .35, v.y - radius * .38, radius * .05, v.x, v.y, radius);
    shade.addColorStop(0, '#fffef5'); shade.addColorStop(.25, p.c); shade.addColorStop(1, '#53645c');
    ctx.fillStyle = shade;
    ctx.beginPath(); ctx.arc(v.x, v.y, radius, 0, TAU); ctx.fill();
    dot(v.x - radius * .3, v.y - radius * .32, radius * .20, '#ffffff', intensity * .9);
  }
  dot(v.x, v.y - radius - 1, Math.max(.45, radius * .18), '#dfcc94', intensity);
}
// Cánh trên nhọn, cánh dưới tròn, thân và râu đều ghép từ chấm sáng.
function butterfly(b, t, dt, alpha) {
  const time = reduced ? 0 : t;
  if (!reduced && !paused) {
    b.heading += Math.sin(time * b.freq + b.phase) * dt * 1.1 + (Math.random() - .5) * dt * .6;
    const vx = Math.cos(b.heading) * b.speed;
    const vy = Math.sin(b.heading) * b.speed;
    b.x += (vx * dt) / Math.max(W, 1);
    b.y += (vy * dt) / Math.max(H, 1);
    if (b.x < .06) b.heading = Math.atan2(vy, Math.abs(vx));
    else if (b.x > .94) b.heading = Math.atan2(vy, -Math.abs(vx));
    if (b.y < .10) b.heading = Math.atan2(Math.abs(vy), vx);
    else if (b.y > .82) b.heading = Math.atan2(-Math.abs(vy), vx);
  }
  const x = b.x * W;
  const y = b.y * H + Math.sin(time * 2.2 + b.phase) * 5;
  const size = b.size * S * 1.35;
  const flap = .55 + .45 * (.5 + .5 * Math.sin(time * 3.4 + b.phase));
  const tilt = Math.cos(b.heading) * .25 + Math.sin(time * .8 + b.phase) * .12;
  function point(u, v, r = 0.85, opacity = 1) {
    const px = u * size * flap, py = v * size;
    dot(x + px * Math.cos(tilt) - py * Math.sin(tilt), y + px * Math.sin(tilt) + py * Math.cos(tilt), r, b.c, alpha * opacity);
  }
  function curve(p0, p1, p2, p3, u) {
    const v = 1 - u;
    return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
  }
  const wings = [
    [[.03, -.03], [.15, -.60], [.71, -.67], [.52, -.17]],
    [[.52, -.17], [.43, .03], [.15, .05], [.03, -.03]],
    [[.04, .04], [.56, -.04], [.55, .44], [.29, .36]],
    [[.29, .36], [.15, .34], [.06, .17], [.04, .04]]
  ];
  for (const side of [-1, 1]) {
    for (let pathIndex = 0; pathIndex < wings.length; pathIndex++) {
      const path = wings[pathIndex];
      for (let i = 0; i < 26; i++) {
        const [u, v] = curve(...path, i / 25);
        point(u * side, v, .65 + (i % 7) * .065, .95);
        if (i % 3 === 0) {
          point(u * side * .76, v * .76, .65, .45);
          point(u * side * .48, v * .62, .55, .35);
        }
      }
    }
    // Râu cong ra hai phía.
    for (let i = 0; i < 12; i++) {
      const u = i / 11;
      point(side * (.02 + .12 * u * u), -.13 - .17 * u, .65, .85);
    }
  }
  for (let i = 0; i < 16; i++)point(0, -.14 + i * .02, .85, 1);
  point(0, -.16, 1.3, 1);
}
const trunkParticles = [];
for (let i = 0; i < 650; i++) {
  const y = rand(-.012, .105), a = rand(0, TAU);
  const radius = .012 + .011 * Math.exp(-Math.max(0, y) * 70);

  trunkParticles.push({
    x: radius * Math.cos(a), z: radius * Math.sin(a), y,
    c: ['#78573c', '#9c774c', '#53432e', '#8d6742'][i % 4], s: rand(.35, .8), phase: rand(0, TAU)
  });
}
for (let root = 0; root < 5; root++) {
  const a = root * TAU / 5;
  for (let i = 0; i < 35; i++) {
    const u = i / 35;
    trunkParticles.push({
      x: Math.cos(a) * (.012 + u * .032), z: Math.sin(a) * (.012 + u * .032),
      y: .018 * (1 - u) - .004, c: '#886542', s: .65, phase: root
    });
  }
}
// Quà dùng góc chiếu cố định, độc lập với cây.
const giftParticles = [];
const giftSpecs = [
  { x: -.205, z: .12, w: .050, h: .043, c: '#e6c66c' },
  { x: -.143, z: .16, w: .056, h: .058, c: '#dbabc9' },
  { x: -.084, z: .12, w: .060, h: .068, c: '#a7dcec' },
  { x: .045, z: .16, w: .048, h: .040, c: '#e9c3af' },
  { x: .122, z: .10, w: .083, h: .085, c: '#e8ae8c' },
  { x: .235, z: .11, w: .070, h: .042, c: '#bde3f0' }
];
function addGiftPoint(g, u, y, v, c, size) {
  giftParticles.push({ x: g.x + u, y: y - .005, z: g.z + v, groundX: g.x, groundZ: g.z, c, s: size, phase: rand(0, TAU) });
}
for (const g of giftSpecs) {
  for (let i = 0; i < 220; i++) {
    let u = rand(-g.w / 2, g.w / 2), v = rand(-g.w / 2, g.w / 2), y = rand(0, g.h);
    const face = i % 5;
    if (face === 0) y = g.h;
    if (face === 1) u = -g.w / 2;
    if (face === 2) u = g.w / 2;
    if (face === 3) v = -g.w / 2;
    if (face === 4) v = g.w / 2;
    const ribbon = Math.abs(u) < g.w * .055 || Math.abs(v) < g.w * .055 || Math.abs(y - g.h * .72) < g.h * .035;
    addGiftPoint(g, u, y, v, ribbon ? '#fff0c3' : g.c, rand(.3, .8));
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 50; i++) {
      const a = i / 50 * TAU;
      addGiftPoint(g, side * g.w * .16 * (1 - Math.cos(a)), g.h + g.w * .115 * Math.sin(a) + g.w * .09, Math.sin(a) * g.w * .065, '#ffeac3', rand(.4, .85));
    }
  }
}
// Ảnh kỷ niệm & lời nhắn khi ông già Noel ném xuống và khi ấn xem chi tiết.
const GIFT_MEMORIES = [
  { image: 'image/anh1.jpg', shortText: 'Giáng sinh an lành ✨', caption: 'Khoảnh khắc thật ấm áp của mùa Giáng sinh này ✨' },
  { image: 'image/anh2.jpg', shortText: 'Luôn rạng rỡ nhé 🎄', caption: 'Mong nụ cười của cậu luôn rạng rỡ như ánh đèn Noel 🎄' },
  { image: 'image/anh1.jpg', shortText: 'Ấm áp mùa đông ❄️', caption: 'Gửi bạn một chút dịu dàng giữa những ngày đông lạnh ❄️' },
  { image: 'image/anh2.jpg', shortText: 'Kỷ niệm thật đẹp 🎁', caption: 'Mỗi kỷ niệm bên nhau đều là món quà quý giá nhất 🎁' },
  { image: 'image/anh1.jpg', shortText: 'Bình an & yêu thương ♡', caption: 'Chúc cậu luôn bình an, vui vẻ và thật nhiều yêu thương ♡' },
  { image: 'image/anh2.jpg', shortText: 'Mùa Noel thật vui 🌟', caption: 'Cùng nhau lưu giữ thêm thật nhiều mùa Giáng sinh nữa nhé! 🌟' },
  { image: 'image/anh1.jpg', shortText: 'Ước mơ thành thật ✨', caption: 'Điều ước đêm Noel: mong mọi điều tốt đẹp nhất sẽ đến với cậu ✨' },
   { image: 'image/anh2.jpg', shortText: 'Ước mơ thành thật ✨', caption: 'Điều ước đêm Noel: mong mọi điều tốt đẹp nhất sẽ đến với cậu ✨' },
   { image: 'image/anh1.jpg', shortText: 'Ước mơ thành thật ✨', caption: 'Điều ước đêm Noel: mong mọi điều tốt đẹp nhất sẽ đến với cậu ✨' },
  { image: 'image/anh2.jpg', shortText: 'Merry Christmas! 🎅', caption: 'Giáng sinh an lành, ấm áp và ngập tràn hạnh phúc nhé! 🎅' },
  
];
for (const m of GIFT_MEMORIES) {
  const img = new Image();
  img.src = m.image;
  m.img = img;
}
// Mưa ảnh và chữ rơi trong không gian 3D quay 360° & zoom.
const deliveredGifts = [];
let deliveryActive = false, dropClock = 0, deliveryDrops = 0;
function startTreeDisperse() {
  document.querySelector('#wish').hidden = true;
  if (treeState === 'gone') {
    startSantaDelivery();
    return;
  }
  if (treeState === 'dispersing') return;
  treeState = 'dispersing';
  disperseProgress = reduced ? 1 : 0;
  burst = performance.now();
  if (reduced) {
    treeState = 'gone';
    startSantaDelivery();
  }
}
function spawnFallingItem(startY = -1.18) {
  const kind = deliveryDrops % 2 === 0 ? 'photo' : 'text';
  const mem = GIFT_MEMORIES[Math.floor(deliveryDrops / 2) % GIFT_MEMORIES.length];
  deliveryDrops++;
  const target = kind === 'photo' ? rand(82, 106) : rand(150, 185);
  deliveredGifts.push({
    kind,
    wx: rand(-.95, .95),
    wy: startY,
    wz: rand(-.95, .95),
    vx: rand(-.035, .035),
    vy: rand(.22, .38),
    size: target,
    targetSize: target,
    rotation: rand(-.12, .12),
    swayPhase: rand(0, TAU),
    screenX: 0, screenY: 0, screenScale: 1,
    img: mem.img, image: mem.image, shortText: mem.shortText, caption: mem.caption
  });
}
function startSantaDelivery() {
  document.querySelector('#wish').hidden = true;
  deliveredGifts.length = 0;
  dropClock = 0; deliveryDrops = 0; deliveryActive = true;
  if (reduced) {
    for (let i = 0; i < 10; i++) spawnFallingItem(-.75 + (i % 5) * .35);
  } else {
    for (let i = 0; i < 10; i++) spawnFallingItem(-1.15 + i * .12);
  }
}
function stopSantaDelivery() {
  deliveryActive = false;
  deliveredGifts.length = 0;
}
function project3D(wx, wy, wz) {
  const cosY = Math.cos(camYaw), sinY = Math.sin(camYaw);
  const rx = wx * cosY - wz * sinY;
  const rz = wx * sinY + wz * cosY;
  const cosP = Math.cos(camPitch), sinP = Math.sin(camPitch);
  const ry = wy * cosP - rz * sinP;
  const z2 = wy * sinP + rz * cosP;
  const fov = 2.6;
  if (z2 > fov - .35) return null;
  const k = (fov / (fov - z2)) * camZoom;
  const unit = Math.min(W, H) * .52;
  return {
    x: cx + rx * unit * k,
    y: H * .5 + ry * H * .52 * k,
    z: z2,
    k
  };
}
function roundRectPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function drawDroppedGift(g, sx, sy, k) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(g.rotation);
  const depthAlpha = Math.max(.35, Math.min(1, .85 + k * .22));
  ctx.globalAlpha = depthAlpha;

  if (g.kind === 'photo') {
    const w = g.size * k;
    const h = w * 1.38;
    const r = Math.max(4, w * .07);

    // Bóng đổ mềm phía sau ảnh
    ctx.fillStyle = 'rgba(4, 10, 22, 0.35)';
    roundRectPath(-w / 2 + 3, -h / 2 + 5, w, h, r);
    ctx.fill();

    ctx.save();
    roundRectPath(-w / 2, -h / 2, w, h, r);
    ctx.clip();
    if (g.img && g.img.complete && g.img.naturalWidth > 0) {
      const iw = g.img.naturalWidth, ih = g.img.naturalHeight;
      const scaleCover = Math.max(w / iw, h / ih);
      const dw = iw * scaleCover, dh = ih * scaleCover;
      ctx.drawImage(g.img, -dw / 2, -dh / 2, dw, dh);
    } else {
      ctx.fillStyle = '#e7dcc3';
      ctx.fillRect(-w / 2, -h / 2, w, h);
    }
    ctx.restore();
  } else {
    // 1 dòng text ngắn không khung nền
    const fontSize = Math.max(9, Math.round(g.size * .115 * k));
    ctx.font = `italic 500 ${fontSize}px 'Palatino Linotype', 'Book Antiqua', Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(5, 11, 23, 0.72)';
    ctx.fillText(g.shortText, 1.5, 1.5);
    ctx.fillStyle = '#fff5df';
    ctx.fillText(g.shortText, 0, 0);
  }

  ctx.restore();
}
function drawSantaDelivery(dt, time) {
  if (!deliveryActive && !deliveredGifts.length) return;
  const step = paused ? 0 : dt;
  if (deliveryActive && !reduced) {
    dropClock += step;
    while (dropClock >= .22) {
      dropClock -= .22;
      spawnFallingItem(-1.18);
    }
  }
  const projected = [];
  for (let i = deliveredGifts.length - 1; i >= 0; i--) {
    const g = deliveredGifts[i];
    if (!reduced) {
      g.wx += (g.vx + Math.sin(time * 1.7 + g.swayPhase) * .04) * step;
      g.wy += g.vy * step;
      g.rotation = Math.sin(time * 1.8 + g.swayPhase) * .13;
    }
    if (g.wy > 1.38) {
      deliveredGifts.splice(i, 1);
      continue;
    }
    const v = project3D(g.wx, g.wy, g.wz);
    if (!v) continue;
    g.screenX = v.x;
    g.screenY = v.y;
    g.screenScale = v.k;
    projected.push({ g, v });
  }
  projected.sort((a, b) => a.v.z - b.v.z);
  for (let i = 0; i < projected.length; i++) {
    const { g, v } = projected[i];
    drawDroppedGift(g, v.x, v.y, v.k);
  }
}
function frame(now) {
  if (start === null) start = now; let t = (now - start) / 1000, dt = Math.min((now - (last || now)) / 1000, .04); last = now;
  let progress = (reduced || location.hash === '#preview') ? 1 : Math.min(1, t / CONFIG.revealDuration);
  if (progress === 1 && !treeReady) {
    treeReady = true;
    document.querySelector('#wish').disabled = false;
    document.querySelector('#wish').setAttribute('aria-label', 'Mở thư Giáng sinh');

  }
  if (!paused && progress === 1 && treeState !== 'gone') angle += dt * CONFIG.rotationSpeed;
  if (treeState === 'dispersing') {
    disperseProgress = Math.min(1, disperseProgress + dt / 1.4);
    if (disperseProgress >= 1) {
      treeState = 'gone';
      startSantaDelivery();
    }
  }
  ctx.globalAlpha = 1; let bg = ctx.createRadialGradient(cx, H * .49, 0, cx, H * .49, Math.max(W, H) * .62); bg.addColorStop(0, '#15393c'); bg.addColorStop(.55, '#101e30'); bg.addColorStop(1, '#050b17'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  for (const p of stars) dot(p.x * W, p.y * H, p.r, '#d5e5ff', .2 + .45 * (.5 + .5 * Math.sin(t + p.p)));
  const treeFade = treeState === 'dispersing' ? Math.max(0, 1 - disperseProgress) : treeState === 'gone' ? 0 : 1;
  const disperseSpread = treeState === 'dispersing' ? Math.pow(disperseProgress, 1.35) * S * 1.15 : 0;
  if (treeFade > 0) {
    glow(cx, base - S * .42, S * .62, '#33ad9a', .085 * progress * treeFade);
    const list = [];
    for (const p of trunkParticles) list.push({ p, v: project(p), a: Math.min(1, progress * 5) }); for (const p of tree) { let a = Math.min(1, Math.max(0, (progress * 1.09 - p.y) * 12)); if (a > 0) list.push({ p, v: project(p), a }); } for (const p of ornaments) { if (progress > p.y) list.push({ p, v: project(p), a: 1, orn: true }); }
    if (progress > .75) {
      for (const p of giftParticles) list.push({ p, v: project(p, 0), a: Math.min(1, (progress - .75) * 4) });
    }
    list.sort((a, b) => a.v.z - b.v.z);
    for (const { p, v, a, orn } of list) {
      let px = v.x, py = v.y, pa = a;
      if (disperseSpread > 0) {
        const dx = v.x - cx;
        const dy = v.y - (base - S * .45);
        const len = Math.hypot(dx, dy) || 1;
        const swirl = p.phase * 2.1;
        px += (dx / len) * disperseSpread * (.6 + (p.phase % 1) * .9) + Math.cos(swirl) * disperseSpread * .35;
        py += (dy / len) * disperseSpread * (.55 + (p.phase % 1) * .7) + Math.sin(swirl) * disperseSpread * .25 - disperseSpread * .28;
        pa *= Math.max(0, 1 - disperseProgress * 1.12);
        if (pa <= .01) continue;
      }
      if (orn) {
        drawBauble(p, { ...v, x: px, y: py }, pa, t);
        continue;
      }
      const twinkle = .80 + .20 * Math.sin(t * 1.3 + p.phase);
      const depth = Math.max(.28, .75 + v.z * .65);
      const radius = p.s * Math.max(.65, S / 390) * v.k;
      dot(px, py, radius, p.c, pa * depth * twinkle);
    }
    // Fil lumineux continu : vẽ gộp 2 lớp để giảm lag thay vì shadowBlur từng đoạn.
    const lampSteps = 340;
    const wireSegments = [];
    const lampBulbs = [];
    for (let i = 0; i < lampSteps; i++) {
      const height = .025 + i / lampSteps * .94;
      const nextHeight = .025 + (i + 1) / lampSteps * .94;
      if (.065 + height * .935 > progress * 1.09) continue;
      const azimuth = height * TAU * 4.5;
      const nextAzimuth = nextHeight * TAU * 4.5;
      const radius = branchRadius(height, azimuth) * 1.035;
      const nextRadius = branchRadius(nextHeight, nextAzimuth) * 1.035;
      const point = project({ x: radius * Math.cos(azimuth), z: radius * Math.sin(azimuth), y: .065 + height * .935 });
      const next = project({ x: nextRadius * Math.cos(nextAzimuth), z: nextRadius * Math.sin(nextAzimuth), y: .065 + nextHeight * .935 });
      if (point.z < -.005) continue;
      wireSegments.push(point.x, point.y, next.x, next.y);
      if (i % 4 === 0) lampBulbs.push(point.x, point.y);
    }
    if (wireSegments.length) {
      const wireFade = treeState === 'dispersing' ? Math.max(0, 1 - disperseProgress * 5) : treeFade;
      if (wireFade > .01) {
        ctx.beginPath();
        for (let i = 0; i < wireSegments.length; i += 4) {
          ctx.moveTo(wireSegments[i], wireSegments[i + 1]);
          ctx.lineTo(wireSegments[i + 2], wireSegments[i + 3]);
        }
        ctx.globalAlpha = .22 * wireFade;
        ctx.strokeStyle = '#ffc759'; ctx.lineWidth = Math.max(2.4, S * .0065);
        ctx.stroke();
        ctx.globalAlpha = .82 * wireFade;
        ctx.strokeStyle = '#ffe6a0'; ctx.lineWidth = Math.max(.8, S * .0021);
        ctx.stroke();
      }
      for (let i = 0; i < lampBulbs.length; i += 2) {
        let bx = lampBulbs[i], by = lampBulbs[i + 1];
        if (disperseSpread > 0) {
          const dx = bx - cx, dy = by - (base - S * .45);
          const len = Math.hypot(dx, dy) || 1;
          const swirl = i * .7;
          bx += (dx / len) * disperseSpread * (.65 + (i % 5) * .18) + Math.cos(swirl) * disperseSpread * .3;
          by += (dy / len) * disperseSpread * (.55 + (i % 4) * .16) + Math.sin(swirl) * disperseSpread * .25 - disperseSpread * .28;
        }
        glow(bx, by, S * .010, '#ffd16d', .38 * treeFade);
        dot(bx, by, Math.max(1, S * .0025), '#fff5ce', .98 * treeFade);
      }
    }
    if (progress > .9) {
      const sx = cx, sy = base - S - 10;
      if (disperseSpread > 0) {
        const starFade = Math.max(0, 1 - disperseProgress * 4);
        if (starFade > .01) star(sx, sy, S * .041, t, starFade);
        for (let i = 0; i < 28; i++) {
          const a = i * 2.39996 + .4;
          const dist = disperseSpread * (.35 + (i % 7) * .11);
          const px = sx + Math.cos(a) * dist;
          const py = sy + Math.sin(a) * dist * .85 - disperseSpread * .25;
          dot(px, py, 1.4 + (i % 3) * .7, i % 2 ? '#fff1b9' : '#ffd16d', treeFade);
        }
      } else {
        star(sx, sy, S * .041, t, 1);
      }
    }
    if (progress > .9) { for (const b of butterflies) butterfly(b, t, dt, Math.min(1, (progress - .9) * 10) * treeFade); }
  }
  ctx.globalAlpha = 1;
  const snowGradient = ctx.createLinearGradient(0, base, 0, H);
  snowGradient.addColorStop(0, '#ffffff');
  snowGradient.addColorStop(1, '#bfd3eb');
  ctx.fillStyle = snowGradient;
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W + 5; x += 5) {
    const drift = snowY(x) - S * .002;
    ctx.lineTo(x, drift);
  }
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (const p of snow) { if (!reduced) { p.y += dt * p.v; if (p.y > 1) { p.y = 0; p.x = Math.random(); } } dot(p.x * W + Math.sin(t * .65 + p.p) * 12, p.y * H, p.r, '#e5f1ff', .45 + .4 * Math.sin(p.p + t * .3) ** 2); }
  if (burst > 0) { const age = (performance.now() - burst) / 1000; if (age < .85) { for (let i = 0; i < 100; i++) { let a = i * 2.39996, r = age * S * (.35 + (i % 11) / 12); dot(cx + Math.cos(a) * r, base - S * .48 + Math.sin(a) * r, 1.5 + (i % 3), colors[i % 4], 1 - age / .85); } } else burst = 0; }
  drawSantaDelivery(dt, t);
  ctx.globalAlpha = 1; requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const modal = document.querySelector('#message');
const greeting = document.querySelector('#greeting'), signature = document.querySelector('.signature');
let previousFocus;
function openWish() {
  if (!treeReady || !modal.hidden) return;
  previousFocus = document.activeElement;
  greeting.textContent = CONFIG.greeting;
  signature.hidden = false;
  modal.hidden = false;
  document.querySelector('#close').focus();
}
function closeWish() {
  modal.hidden = true;
  (previousFocus === canvas ? document.querySelector('#wish') : previousFocus || document.querySelector('#wish')).focus();
}
document.querySelector('#wish').onclick = openWish;
document.querySelector('#close').onclick = closeWish;
document.querySelector('#openGift').onclick = () => {
  closeWish();
  startTreeDisperse();
  document.querySelector('#wish').focus();
};


const giftModal = document.querySelector('#giftModal');
const giftImage = document.querySelector('#giftImage');
function openGiftMemory(g) {
  previousFocus = document.activeElement;
  giftImage.src = g.image;
  giftModal.hidden = false;
}
function closeGiftMemory() {
  giftModal.hidden = true;
  const wishBtn = document.querySelector('#wish');
  if (!wishBtn.hidden && previousFocus !== canvas) wishBtn.focus();
}
giftModal.addEventListener('click', closeGiftMemory);
function findHitGift(x, y) {
  for (let i = deliveredGifts.length - 1; i >= 0; i--) {
    const g = deliveredGifts[i];
    const k = g.screenScale || 1;
    const hitW = Math.max(28, g.size * .55 * k);
    const hitH = Math.max(34, g.size * .72 * k);
    if (Math.abs(x - g.screenX) <= hitW && Math.abs(y - g.screenY) <= hitH) return g;
  }
  return null;
}

modal.addEventListener('click', e => { if (e.target === modal) closeWish(); });
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!giftModal.hidden) closeGiftMemory();
    else if (!modal.hidden) closeWish();
    else stopSantaDelivery();
  }
  if (e.key === 'Tab' && !modal.hidden) {
    const first = document.querySelector('#close'), last = document.querySelector('#openGift');
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
let down = null, pinchDist = 0;
const activePointers = new Map();
canvas.addEventListener('pointerdown', e => {
  if (!treeReady) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    down = null;
  } else {
    down = { x: e.clientX, y: e.clientY, a: angle, yaw: camYaw, pitch: camPitch };
  }
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (activePointers.has(e.pointerId)) activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (treeState === 'gone' && pinchDist > 0) camZoom = Math.max(.45, Math.min(2.6, camZoom * (dist / pinchDist)));
    pinchDist = dist;
    return;
  }
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
    if (treeState === 'gone') {
      camYaw = down.yaw + (e.clientX - down.x) * .007;
      camPitch = Math.max(-.55, Math.min(.55, down.pitch + (e.clientY - down.y) * .005));
    } else {
      angle = down.a + (e.clientX - down.x) * .012;
    }
  } else if (!down) {
    canvas.style.cursor = findHitGift(e.clientX, e.clientY) ? 'pointer' : '';
  }
});
canvas.addEventListener('pointerup', e => {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) pinchDist = 0;
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) {
    const hitGift = findHitGift(e.clientX, e.clientY);
    if (hitGift) openGiftMemory(hitGift);
    else if (treeState === 'normal' && Math.abs(e.clientX - cx) < S * .5 && e.clientY > base - S * 1.1 && e.clientY < base) openWish();
  }
  down = null;
});
canvas.addEventListener('wheel', e => {
  if (treeState !== 'gone') return;
  e.preventDefault();
  camZoom = Math.max(.45, Math.min(2.6, camZoom * (e.deltaY > 0 ? .92 : 1.08)));
}, { passive: false });
const bgm = document.querySelector('#bgm');
let bgmStarted = false;
function startMusic() {
  if (bgmStarted || !bgm) return;
  bgm.play().then(() => {
    bgmStarted = true;
    removeEventListener('pointerdown', startMusic);
    removeEventListener('click', startMusic);
  }).catch(() => {});
}
addEventListener('pointerdown', startMusic);
addEventListener('click', startMusic);

canvas.addEventListener('pointercancel', e => { activePointers.delete(e.pointerId); if (activePointers.size < 2) pinchDist = 0; down = null; });

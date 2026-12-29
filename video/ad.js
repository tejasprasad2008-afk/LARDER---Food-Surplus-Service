import { dragCats, SIZE } from './drag.js';
import { createFx } from './fx.js';

const W = 1080;
const H = 1920;
const INK = '#24120c';
const CREAM = '#fff4e2';
const PINK = '#ff2f92';
const GOLD = '#ffc93c';
const GREEN = '#14532d';

const tl = await (await fetch('timeline.json')).json();
const beat = Object.fromEntries(tl.beats.map((b) => [b.id, b]));
const cats = await dragCats();
const load = async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};
const names = [
  'osmania',
  'biryani',
  'gallery-1',
  'gallery-2',
  'gallery-3',
  'gallery-4',
  'gallery-5',
  'gallery-6',
];
const food = Object.fromEntries(
  await Promise.all(names.map(async (n) => [n, await load(`/client/public/images/${n}.jpg`)]))
);

const layer = new OffscreenCanvas(W, H);
const g = layer.getContext('2d');
const fx = createFx(document.getElementById('out'), layer);

// ---- motion helpers ----
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t, start, dur) => clamp((t - start) / dur);
const out = (x) => 1 - (1 - x) ** 4;
const back = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
const lerp = (a, b, x) => a + (b - a) * x;
const spring = (x, f = 14, d = 7) => (x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(f * x));
const rnd = (n) => {
  const s = Math.sin(n * 91.7) * 43758.5453;
  return s - Math.floor(s);
};

// ---- drawing helpers ----
function at(x, y, { s = 1, r = 0, sx = 1, sy = 1, a = 1 } = {}, draw) {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(s * sx, s * sy);
  g.globalAlpha *= a;
  draw();
  g.restore();
}
function box(x, y, w, h, r, fill, stroke = INK, lw = 9, shadow = true) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (shadow) {
    g.fillStyle = 'rgba(30,8,4,.3)';
    g.save();
    g.translate(12, 16);
    g.fill();
    g.restore();
  }
  g.fillStyle = fill;
  g.fill();
  if (lw) {
    g.lineWidth = lw;
    g.strokeStyle = stroke;
    g.stroke();
  }
}
function text(
  str,
  x,
  y,
  size,
  { fill = CREAM, stroke = INK, lw = size * 0.16, font = 'Impact', max = 980 } = {}
) {
  g.font = `${size}px ${font === 'Impact' ? 'Impact, "Arial Black"' : '"Arial Rounded MT Bold", "Arial Black"'}, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const k = Math.min(1, max / g.measureText(str).width);
  at(x, y, { s: k }, () => {
    if (lw) {
      g.strokeStyle = stroke;
      g.lineWidth = lw;
      g.strokeText(str, 0, 0);
    }
    g.fillStyle = fill;
    g.fillText(str, 0, 0);
  });
}
/** Cat anchored at its feet. h is the sprite's height on screen. */
function cat(pose, x, y, h, { r = 0, sx = 1, sy = 1, flip = false } = {}) {
  const k = h / (306 / 2);
  const c = cats[pose];
  at(x, y, { r, sx: sx * (flip ? -1 : 1), sy }, () => {
    g.fillStyle = 'rgba(30,8,4,.28)';
    g.beginPath();
    g.ellipse(0, 4, h * 0.34, h * 0.05, 0, 0, 7);
    g.fill();
    g.imageSmoothingEnabled = false;
    g.drawImage(c, (-c.width / 2) * k, -(SIZE.h / 2 - 20) * k + 6, c.width * k, c.height * k);
    g.imageSmoothingEnabled = true;
  });
}
function photo(img, x, y, r, ring = CREAM) {
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = ring;
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = INK;
  g.stroke();
  g.beginPath();
  g.arc(x, y, r - 14, 0, 7);
  g.clip();
  const side = Math.min(img.width, img.height);
  g.drawImage(
    img,
    (img.width - side) / 2,
    (img.height - side) / 2,
    side,
    side,
    x - r,
    y - r,
    r * 2,
    r * 2
  );
  g.restore();
}
function eyes(x, y, r, t, mood = 'worried') {
  for (const d of [-1, 1]) {
    g.fillStyle = '#fff';
    g.strokeStyle = INK;
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(x + d * r * 1.15, y, r, r * 1.2, 0, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = INK;
    g.beginPath();
    g.arc(x + d * r * 1.15 + Math.sin(t * 5 + d) * r * 0.25, y + r * 0.25, r * 0.5, 0, 7);
    g.fill();
    if (mood === 'worried') {
      g.beginPath();
      g.moveTo(x + d * r * 0.3, y - r * 1.9);
      g.lineTo(x + d * r * 2, y - r * 1.35);
      g.stroke();
    }
  }
}
function heart(x, y, s, fill = PINK) {
  at(x, y, { s: s / 100 }, () => {
    g.beginPath();
    g.moveTo(0, 35);
    g.bezierCurveTo(-90, -25, -45, -95, 0, -45);
    g.bezierCurveTo(45, -95, 90, -25, 0, 35);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 9;
    g.strokeStyle = INK;
    g.stroke();
  });
}
function sparkle(x, y, s, fill = CREAM) {
  at(x, y, {}, () => {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 ? s * 0.22 : s;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  });
}

// ---- captions: words pop in roughly as they are spoken ----
function captions(b, t) {
  if (b.id === 'scratch') return;
  const words = b.text.split(' ');
  const total = words.reduce((n, w) => n + w.length + 2, 0);
  g.font = '68px "Arial Rounded MT Bold", sans-serif';
  const lines = [[]];
  let width = 0;
  let spoken = 0;
  for (const w of words) {
    const ww = g.measureText(`${w} `).width;
    if (width + ww > 880 && lines.at(-1).length) {
      lines.push([]);
      width = 0;
    }
    lines.at(-1).push({ w, ww, at: (spoken / total) * b.voice });
    spoken += w.length + 2;
    width += ww;
  }
  const top = 1615 - ((lines.length - 1) * 92) / 2;
  lines.forEach((line, i) => {
    const full = line.reduce((n, o) => n + o.ww, 0);
    let x = W / 2 - full / 2;
    for (const o of line) {
      const p = ramp(t, o.at, 0.16);
      if (p > 0) {
        const hot = o.w === b.hot;
        at(x + o.ww / 2, top + i * 92, { s: lerp(0.5, 1, back(p)), r: hot ? -0.04 : 0 }, () => {
          if (hot) box(-o.ww / 2 - 4, -48, o.ww - 4, 92, 16, PINK, INK, 7);
          text(o.w, 0, 2, 68, { font: 'round', lw: hot ? 0 : 15 });
        });
      }
      x += o.ww;
    }
  });
}

// ---- scenes: each draws with t = seconds since its beat started ----
const scenes = {
  hook(t) {
    const drop = out(ramp(t, -0.2, 0.42));
    const land = t - 0.22;
    const squash = land > 0 ? Math.exp(-7 * land) * Math.cos(20 * land) * 0.18 : 0;
    const y = lerp(380, 1400, drop);
    cat(t % 0.5 < 0.25 ? 2 : 3, 470, y - 20, 850, { sx: 1 + squash, sy: 1 - squash });
    photo(
      food['gallery-1'],
      885,
      lerp(2200, 1310, back(ramp(t, 0.25, 0.45))) + Math.sin(t * 4) * 14,
      150
    );
    const s = lerp(1.42, 1, out(ramp(t, 0, 0.22)));
    at(540, 330, { s, r: -0.07 + Math.sin(t * 30) * 0.012 * Math.exp(-3 * t) }, () =>
      text('STOP.', 0, 0, 330, { fill: GOLD })
    );
    if (t > 0.9)
      at(540, 560, { s: back(ramp(t, 0.9, 0.3)), r: 0.03 }, () => {
        box(-390, -68, 780, 136, 26, CREAM);
        text('put the delivery app down', 0, 4, 62, { font: 'round', fill: INK, lw: 0, max: 720 });
      });
    for (let i = 0; i < 9; i++)
      sparkle(
        90 + rnd(i) * 900,
        640 + rnd(i + 20) * 780,
        (16 + rnd(i + 5) * 30) * Math.abs(Math.sin(t * 4 + i)),
        GOLD
      );
  },

  wallet(t, b) {
    const faint = out(ramp(t, b.len - 1.0, 0.35));
    const wob = Math.sin(t * 9) * 0.05 * (1 - faint);
    at(540, 1010 + faint * 170, { r: wob + faint * 1.45, s: back(ramp(t, 0, 0.4)) }, () => {
      box(-300, -220, 600, 440, 70, '#8a4b2a');
      box(-270, -190, 540, 90, 40, '#a9623a', INK, 0, false);
      box(120, -40, 210, 150, 40, '#6d3720');
      g.fillStyle = GOLD;
      g.beginPath();
      g.arc(185, 35, 30, 0, 7);
      g.fill();
      if (faint < 0.5) eyes(-80, -20, 52, t);
      else for (const x of [-140, -20]) text('✕', x, -20, 110, { fill: INK, lw: 0 });
      g.strokeStyle = INK;
      g.lineWidth = 13;
      g.beginPath();
      g.arc(-80, 160, 70, Math.PI * 1.15, Math.PI * 1.85);
      g.stroke();
      g.fillStyle = '#7fd6ff';
      if (faint < 0.5)
        for (const d of [-1, 1]) {
          const p = (t * 1.3 + (d > 0 ? 0.5 : 0)) % 1;
          g.beginPath();
          g.ellipse(-80 + d * 130, 30 + p * 170, 20, 32, 0, 0, 7);
          g.fill();
        }
    });
    at(540, lerp(-180, 330, spring(t - 0.35)), { r: -0.02 }, () => {
      box(-470, -110, 940, 220, 50, 'rgba(255,244,226,.97)');
      box(-430, -66, 132, 132, 34, PINK, INK, 7, false);
      text('₹', -364, 4, 90, { lw: 0 });
      g.textAlign = 'left';
      g.fillStyle = INK;
      g.font = '44px "Arial Rounded MT Bold"';
      g.fillText('Your Wallet · now', -260, -30);
      g.font = '50px "Arial Rounded MT Bold"';
      g.fillText("bestie i'm NOT okay 😭", -260, 40);
    });
    cat(5, 190, 1400, 400);
    // A coin with tiny wings leaves the chat.
    const p = ramp(t, 1.0, 1.6);
    if (p > 0 && p < 1)
      at(760 + p * 200, 850 - p * 560, { r: Math.sin(t * 20) * 0.3 }, () => {
        for (const d of [-1, 1])
          at(d * 62, -10, { r: d * (0.3 + Math.sin(t * 34) * 0.5) }, () =>
            box(-30, -16, 60, 32, 16, '#fff', INK, 5, false)
          );
        g.fillStyle = GOLD;
        g.beginPath();
        g.arc(0, 0, 48, 0, 7);
        g.fill();
        g.stroke();
        text('₹', 0, 4, 58, { fill: INK, lw: 0 });
      });
  },

  shutter(t, b) {
    // Shop window with three nervous snacks and a shutter coming down on them.
    box(70, 500, 940, 860, 40, '#f3d9b1');
    const picks = [
      ['gallery-2', 250, 820],
      ['gallery-4', 540, 1010],
      ['gallery-6', 830, 820],
    ];
    picks.forEach(([name, x, y], i) => {
      const p = back(ramp(t, 0.15 + i * 0.18, 0.4));
      const shiver = Math.sin(t * 38 + i * 2) * 7 * ramp(t, 2.0, 1.2);
      at(x + shiver, y + Math.sin(t * 3 + i) * 12, { s: p }, () => {
        photo(food[name], 0, 0, 150);
        eyes(0, -135, 33, t + i);
      });
    });
    box(90, 1180, 900, 70, 20, '#9a5b32');
    const drop = ramp(t, 1.4, b.len - 1.7);
    const bottom = 500 + drop * 560;
    g.save();
    g.beginPath();
    g.rect(70, 500, 940, bottom - 500);
    g.clip();
    for (let y = bottom - 900; y < bottom; y += 74)
      box(76, y, 928, 66, 14, '#8f98a8', '#4a5264', 6, false);
    g.restore();
    box(60, bottom - 26, 960, 52, 20, '#5b6478');
    box(40, 440, 1000, 100, 30, '#75272f');
    text('CLOSING TIME BAKERY', 540, 494, 62, { max: 900 });
    at(850, 300, { r: Math.sin(t * 6) * 0.05 }, () => {
      box(-150, -74, 300, 148, 30, '#111', INK, 9);
      text(t < b.len / 2 ? '9:58' : '9:59', 0, 6, 100, { fill: '#ff5d6c', lw: 0 });
    });
    cat(0, 180, 1420, 380);
    if (t > b.len - 1.4)
      at(380, 290, { s: back(ramp(t, b.len - 1.4, 0.3)), r: -0.1 }, () =>
        text('👻 ghosted', 0, 0, 92, { font: 'round' })
      );
  },

  scratch(t) {
    const p = out(ramp(t, 0, 0.25));
    cat(0, 540 + Math.sin(t * 50) * 5 * (1 - p), 1960, lerp(900, 1850, p));
    at(540, 300, { s: back(ramp(t, 0.08, 0.2)), r: -0.06 }, () =>
      text('BESTIE.', 0, 0, 270, { fill: GOLD })
    );
    if (t > 0.62)
      at(540, 1640, { s: lerp(2.5, 1, out(ramp(t, 0.62, 0.18))), r: 0.05 }, () =>
        text('NO.', 0, 0, 330, { fill: PINK })
      );
  },

  app(t) {
    at(540, 250, { s: back(ramp(t, 0.1, 0.4)) }, () => {
      box(-260, -90, 520, 180, 46, GREEN);
      text('Larder', 0, 6, 130, { font: 'round', lw: 0 });
    });
    const cards = [
      ['biryani', 'Biryani Box', 'still warm', -1, 1.0],
      ['gallery-3', 'Mystery Curry', 'swipe later', -1, 1.75],
      ['gallery-1', 'Sourdough, 2.4 km', 'emotionally available', 1, 2.7],
    ];
    for (let i = cards.length - 1; i >= 0; i--) {
      const [name, title, sub, dir, go] = cards[i];
      const match = i === 2;
      const p = out(ramp(t, go, 0.45));
      const enter = back(ramp(t, 0.25 + (2 - i) * 0.08, 0.45));
      const x = 540 + (match ? 0 : dir * p * 1100);
      at(
        x,
        850 + i * 14 - (match ? p * 20 : 0),
        {
          r: match ? Math.sin(p * 9) * 0.05 * (1 - p) : dir * p * 0.5,
          s: enter * (match ? 1 + p * 0.06 : 1),
        },
        () => {
          box(-330, -430, 660, 830, 50, CREAM);
          g.save();
          g.beginPath();
          g.roundRect(-300, -400, 600, 560, 30);
          g.clip();
          const img = food[name];
          const side = Math.min(img.width, img.height);
          g.drawImage(
            img,
            (img.width - side) / 2,
            (img.height - side) / 2,
            side,
            side,
            -300,
            -420,
            600,
            600
          );
          g.restore();
          text(title, 0, 235, 68, { font: 'round', fill: INK, lw: 0, max: 590 });
          text(sub, 0, 320, 46, { font: 'round', fill: '#9a5b32', lw: 0 });
          if (!match && p > 0.02)
            at(0, -150, { r: -0.25 }, () => text('LATER', 0, 0, 150, { fill: '#8f98a8' }));
        }
      );
    }
    const m = ramp(t, 3.0, 0.3);
    if (m > 0) {
      at(540, 640, { s: lerp(2.6, 1, out(m)), r: -0.14 }, () =>
        text("IT'S A MATCH", 0, 0, 160, { fill: PINK })
      );
      for (let i = 0; i < 16; i++) {
        const q = (t - 3 - rnd(i) * 0.5) * 0.75;
        if (q > 0 && q < 1)
          heart(
            80 + rnd(i + 3) * 920 + Math.sin(q * 9 + i) * 40,
            1350 - q * 1100,
            50 + rnd(i + 7) * 70
          );
      }
    }
    cat(
      t > 2.7 ? (t % 0.4 < 0.2 ? 7 : 4) : t % 1.2 < 1 ? 0 : 1,
      150,
      1430 - Math.abs(Math.sin(t * 7)) * (t > 3 ? 40 : 0),
      350
    );
  },

  price(t) {
    const chop = 1.25;
    const split = out(ramp(t, chop, 0.4));
    const tag = (label, colour, ink) => {
      box(-330, -190, 660, 380, 60, colour);
      g.fillStyle = INK;
      g.beginPath();
      g.arc(-260, 0, 30, 0, 7);
      g.fill();
      text(label, 40, 14, 250, { fill: ink, lw: 0, max: 500 });
    };
    photo(food['gallery-1'], 540, 420, 250);
    if (split < 1)
      for (const side of [-1, 1]) {
        at(
          540 + side * split * 500,
          930 + split * split * 700,
          { r: side * split * 0.9, s: back(ramp(t, 0.1, 0.35)) },
          () => {
            g.beginPath();
            g.rect(side < 0 ? -500 : 0, -300, 500, 600);
            g.clip();
            tag('₹260', '#e8ded0', '#7a6a5c');
          }
        );
      }
    if (t > chop) {
      at(540, 930, { s: spring(t - chop - 0.08, 16, 6), r: -0.05 + Math.sin(t * 5) * 0.02 }, () =>
        tag('₹135', GOLD, INK)
      );
      for (let i = 0; i < 26; i++) {
        const q = t - chop - rnd(i) * 0.15;
        if (q <= 0) continue;
        const a = rnd(i + 2) * 6.283;
        const v = 420 + rnd(i + 9) * 620;
        at(
          540 + Math.cos(a) * v * q,
          930 + Math.sin(a) * v * q + 900 * q * q,
          { r: q * 8 + i },
          () => {
            g.fillStyle = [GOLD, PINK, CREAM, '#7fd6ff'][i % 4];
            g.fillRect(-16, -28, 32, 56);
          }
        );
      }
    }
    // The cat flies in and chops the tag.
    const fly = ramp(t, chop - 0.5, 0.5);
    const leave = out(ramp(t, chop + 0.2, 0.5));
    cat(4, lerp(-260, 540, out(fly)) - leave * 310, lerp(500, 1080, fly * fly) + leave * 390, 440, {
      r: lerp(-0.8, 0.25, fly) * (1 - leave),
    });
    if (t > chop && t < chop + 0.35)
      at(540, 930, { r: -1.2, a: 1 - ramp(t, chop, 0.35) }, () =>
        box(-600, -14, 1200, 28, 14, '#fff', '#fff', 0, false)
      );
    if (t > 2.2)
      at(740, 1230, { s: back(ramp(t, 2.2, 0.3)), r: 0.1 }, () =>
        text('math = mathing', 0, 0, 76, { font: 'round' })
      );
    text('example deal', 900, 1350, 40, { font: 'round', lw: 9 });
  },

  steps(t) {
    const steps = [
      ['1  RESERVE', PINK, 0.1],
      ['2  GET CODE', GOLD, 0.95],
      ['3  PICK UP', '#7fe0a0', 1.8],
    ];
    steps.forEach(([label, colour, when], i) => {
      const p = ramp(t, when, 0.28);
      if (p <= 0) return;
      at(540, 260 + i * 190, { s: lerp(2.4, 1, out(p)), r: (i - 1) * 0.04, a: p }, () => {
        box(-390, -80, 780, 160, 30, colour);
        text(label, 0, 8, 100, { fill: INK, lw: 0 });
      });
    });
    at(
      620,
      lerp(2300, 1120, out(ramp(t, 0.55, 0.5))),
      { r: -0.05 + Math.sin(t * 3) * 0.015 },
      () => {
        box(-250, -340, 500, 690, 70, '#16100d');
        box(-222, -310, 444, 630, 46, CREAM, INK, 0, false);
        text('your pickup code', 0, -255, 38, { font: 'round', fill: INK, lw: 0 });
        text('LARDER', 0, -180, 110, { fill: GREEN, lw: 0, max: 400 });
        // Decorative pattern, deliberately not a scannable code.
        for (let y = 0; y < 13; y++)
          for (let x = 0; x < 13; x++)
            if (rnd(x * 31 + y * 7) > 0.5 && t > 1.0 + (x + y) * 0.02) {
              g.fillStyle = INK;
              g.fillRect(-156 + x * 24, -105 + y * 24, 22, 22);
            }
        const done = ramp(t, 2.3, 0.25);
        if (done > 0)
          at(0, 265, { s: back(done) }, () => {
            box(-150, -42, 300, 84, 42, GREEN, INK, 6, false);
            text('got it ✓', 0, 3, 52, { font: 'round', lw: 0 });
          });
      }
    );
    const run = ramp(t, 1.8, 1.6);
    cat(
      run > 0 && run < 1 ? (t % 0.3 < 0.15 ? 2 : 3) : 0,
      lerp(170, 200, run),
      1420 - Math.abs(Math.sin(t * 12)) * (run > 0 && run < 1 ? 45 : 0),
      440
    );
  },

  pay(t) {
    at(540, 340, { s: back(ramp(t, 0.1, 0.35)), r: Math.sin(t * 4) * 0.03 }, () => {
      box(-430, -150, 860, 300, 50, GREEN);
      text('PAY AT THE', 0, -55, 100, { lw: 0 });
      text('COUNTER', 0, 70, 150, { fill: GOLD, lw: 0 });
    });
    cat(t < 1.1 ? 0 : 1, 330, 1160, 640, { r: Math.sin(t * 3) * 0.02 });
    box(-40, 1130, 1160, 90, 20, '#c98a4b');
    box(0, 1220, 1080, 250, 10, '#8a4b2a');
    const slide = out(ramp(t, 0.5, 0.8));
    at(lerp(330, 830, slide), 1090, { sx: Math.abs(Math.cos(slide * 9.42)) * 0.8 + 0.2 }, () => {
      g.fillStyle = GOLD;
      g.strokeStyle = INK;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(0, 0, 80, 0, 7);
      g.fill();
      g.stroke();
      text('₹', 0, 6, 96, { fill: INK, lw: 0 });
    });
    if (slide > 0.9) sparkle(910, 1000, 60 * Math.abs(Math.sin(t * 8)), GOLD);
    if (t > 1.3)
      at(760, 700, { s: back(ramp(t, 1.3, 0.3)), r: 0.09 }, () => {
        box(-240, -110, 480, 220, 40, CREAM);
        text('no card', 0, -40, 72, { font: 'round', fill: INK, lw: 0 });
        text('drama 💅', 0, 50, 72, { font: 'round', fill: PINK, lw: 0 });
      });
  },

  end(t) {
    for (let i = 0; i < 26; i++) {
      const y = ((rnd(i) * 2400 + t * (260 + rnd(i + 4) * 260)) % 2300) - 200;
      at(rnd(i + 8) * 1080, y, { r: t * (rnd(i + 2) - 0.5) * 5, s: 0.5 + rnd(i + 6) * 0.6 }, () => {
        g.fillStyle = '#e0a458';
        g.strokeStyle = INK;
        g.lineWidth = 7;
        g.beginPath();
        g.arc(0, 0, 52, 0, 7);
        g.fill();
        g.stroke();
        g.fillStyle = '#a96b2c';
        for (let k = 0; k < 5; k++)
          g.fillRect(Math.cos(k * 1.3) * 26 - 4, Math.sin(k * 1.3) * 26 - 4, 9, 9);
      });
    }
    at(540, 260, { s: spring(t - 0.15, 13, 6) }, () => {
      box(-400, -150, 800, 300, 60, CREAM);
      text('Larder', 0, -22, 200, { font: 'round', fill: GREEN, lw: 0, max: 700 });
      text('HYDERABAD', 0, 100, 56, { fill: INK, lw: 0 });
    });
    const hop = Math.abs(Math.sin(t * 5)) * 45;
    cat(t % 0.8 < 0.4 ? 6 : 7, 540, 1250 - hop, 700, { r: Math.sin(t * 5) * 0.06 });
    if (t > 1.6)
      at(540, 1360, { s: back(ramp(t, 1.6, 0.35)) * (1 + Math.sin(t * 7) * 0.035) }, () => {
        box(-430, -85, 860, 170, 40, PINK);
        text('Rescue dinner tonight', 0, 5, 74, { font: 'round', max: 780 });
      });
  },
};

// Background palette and pattern per scene.
const looks = {
  hook: [0, '#75272f', '#a93545'],
  wallet: [1, '#2a1240', '#5a2a86'],
  shutter: [3, '#0d1230', '#cfe0ff'],
  scratch: [0, '#1a1012', '#4a2630'],
  app: [1, '#ffd9e8', '#ff9ec4'],
  price: [2, '#3fb8c9', '#2a93ab'],
  steps: [4, '#14532d', '#1f7a43'],
  pay: [4, '#efdfcd', '#e2c6a4'],
  end: [0, '#ff8a3d', '#ffb02e'],
};
const hits = () => [
  [beat.hook.start + 0.22, 1],
  [beat.wallet.start + beat.wallet.len - 0.65, 0.5],
  [beat.scratch.start, 0.8],
  [beat.scratch.start + 0.62, 0.9],
  [beat.app.start + 3.0, 0.6],
  [beat.price.start + 1.25, 1],
  [beat.steps.start + 0.1, 0.35],
  [beat.steps.start + 0.95, 0.35],
  [beat.steps.start + 1.8, 0.35],
  [beat.end.start + 0.15, 0.6],
];
const HITS = hits();

function render(T) {
  const i = Math.max(
    0,
    tl.beats.findLastIndex((b) => T >= b.start)
  );
  const b = tl.beats[i];
  const t = T - b.start;
  g.clearRect(0, 0, W, H);
  // Slow push-in keeps every shot alive.
  at(540, 960, { s: 1 + 0.035 * (t / b.len) }, () => {
    g.translate(-540, -960);
    scenes[b.id](t, b);
  });
  captions(b, t);

  let punch = 0;
  for (const [when, power] of HITS)
    if (T >= when) punch = Math.max(punch, power * Math.exp(-9 * (T - when)));
  // The wipe is centred on each cut; the record-scratch cut glitches instead.
  let wipe = 0;
  let wipeCol = PINK;
  tl.beats.slice(1).forEach((n, k) => {
    if (n.id === 'scratch') return;
    const p = (T - (n.start - 0.22)) / 0.44;
    if (p > 0 && p < 1) {
      wipe = p;
      wipeCol = [PINK, GOLD, '#7fd6ff'][k % 3];
    }
  });
  const scratch = b.id === 'scratch' ? Math.exp(-3.2 * t) : 0;
  const [pattern, colA, colB] = looks[b.id];
  fx({
    t: T,
    pattern,
    colA,
    colB,
    wipeCol,
    wipe,
    glitch: scratch,
    flash: punch > 0.7 ? (punch - 0.7) * 0.9 : 0,
    zoom: 1 + punch * 0.05 + 0.006,
    ab: punch * 0.008 + scratch * 0.012,
    shake: [Math.sin(T * 93) * punch * 0.014, Math.cos(T * 77) * punch * 0.01],
  });
}

window.SIM = { ready: true, duration: tl.duration, fps: tl.fps, hits: HITS, render };
render(Number(new URLSearchParams(location.search).get('t') || 0));

// Puts the Larder mascot in drag. Overlay art is drawn for pose 1; every other pose gets the
// same art moved, turned and scaled onto its own eyes, then the whole thing is re-pixelated.
const O = '#4a2412';
const PAD = { x: 120, y: 70 };
export const SIZE = { w: 247 + PAD.x * 2, h: 306 + PAD.y * 2 };

// eyes: [left, right] centres. feet: where the heels go. mouth/open: skip lips when covered.
const POSES = [
  {
    eyes: [
      [70, 154],
      [122, 160],
    ],
    feet: [
      [72, 284],
      [146, 284],
    ],
  },
  {
    eyes: [
      [74, 149],
      [130, 156],
    ],
    feet: [
      [74, 284],
      [146, 284],
    ],
    shut: true,
  },
  {
    eyes: [
      [131, 132],
      [183, 127],
    ],
    feet: [
      [52, 262],
      [170, 282],
    ],
    lipDrop: 3,
  },
  {
    eyes: [
      [130, 125],
      [178, 116],
    ],
    feet: [
      [84, 270],
      [170, 283],
    ],
  },
  {
    eyes: [
      [68, 139],
      [120, 146],
    ],
    feet: [
      [106, 286],
      [168, 286],
    ],
    shut: true,
  },
  {
    eyes: [
      [123, 146],
      [175, 145],
    ],
    feet: [
      [74, 282],
      [126, 286],
    ],
  },
  {
    eyes: [
      [106, 124],
      [176, 123],
    ],
    feet: [
      [62, 284],
      [148, 288],
    ],
    shut: true,
    noLips: true,
  },
  {
    eyes: [
      [111, 115],
      [166, 105],
    ],
    feet: [
      [104, 283],
      [164, 287],
    ],
    shut: true,
  },
];

const hairBack = `
<g transform="translate(-10 4)">
<g stroke="${O}" stroke-width="5" fill="#ffd75e"><path d="M124 62 C52 58 14 108 20 168 C24 196 -8 206 2 236 C10 262 44 266 70 250 C92 236 76 214 70 196 L180 196 C172 214 158 238 180 252 C208 268 244 260 248 234 C254 206 222 196 228 168 C236 108 196 58 124 62 Z"/></g>
<g fill="none" stroke="#e9ae2f" stroke-width="6" stroke-linecap="round"><path d="M40 140 C28 180 52 190 24 224 M52 176 C46 204 66 214 50 244 M208 140 C222 180 196 190 224 224 M198 176 C204 204 184 214 202 246"/></g></g>`;

const hairFront = `
<g transform="translate(-18 22)">
<g stroke="${O}" stroke-width="4" fill="#ffd75e"><path d="M60 128 C56 90 92 74 128 80 C112 106 88 118 60 128 Z"/><path d="M112 80 C160 72 200 92 196 134 C172 118 136 112 112 80 Z"/></g>
<g fill="none" stroke="#fff0ab" stroke-width="5" stroke-linecap="round"><path d="M74 106 C88 92 102 88 114 87 M134 90 C154 90 172 100 182 112"/></g></g>`;

const eye = (x, y, flip, shut) => `
<g transform="translate(${x} ${y}) scale(${flip} 1)">
<path d="M-17 ${shut ? -2 : -8} C-10 -24 12 -24 20 -10 C8 -16 -6 -15 -17 ${shut ? -2 : -8} Z" fill="#b14fd8"/>
<path d="M14 -8 L27 -19 M10 -12 L19 -26 M16 -3 L30 -7" stroke="#1d0d08" stroke-width="3.5" stroke-linecap="round"/></g>`;

const face = (pose) => `
${eye(72, 155, -1, pose.shut)}${eye(122, 159, 1, pose.shut)}
<ellipse cx="52" cy="176" rx="13" ry="8" fill="#ff5d8f" opacity=".6"/><ellipse cx="142" cy="183" rx="13" ry="8" fill="#ff5d8f" opacity=".6"/>
${
  pose.noLips
    ? ''
    : `<g transform="translate(-27 ${-2 + (pose.lipDrop || 0)})"><path d="M110 180 C114 175 118 176 121 179 C124 176 129 175 133 180 C128 190 115 190 110 180 Z" fill="#e2123f" stroke="#7a0620" stroke-width="2"/></g>`
}
<circle cx="116" cy="187" r="4.5" fill="#2a1208"/>`;

const heel = ([x, y], flip) => `
<g transform="translate(${x} ${y}) scale(${flip} 1)" stroke="#7a0a44" stroke-width="3.5" stroke-linejoin="round">
<path d="M-20 -2 C-6 8 10 6 20 -4 C30 2 42 14 46 24 C34 30 14 27 4 20 C-4 16 -12 14 -16 16 Z" fill="#ff2f92"/>
<path d="M-18 4 L-13 36 L-7 36 L-6 15 Z" fill="#ff2f92"/>
<path d="M8 10 C16 14 26 17 36 20" fill="none" stroke="#ff9ac8" stroke-width="3"/>
${[0, 1, 2].map((i) => `<path d="M${-12 + i * 11} -8 q5 -4 9 0 l-1 11 q-4 6 -7 0 Z" fill="#e2123f" stroke="#7a0620" stroke-width="2"/>`).join('')}</g>`;

const load = async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

const svg = (inner) =>
  load(
    `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE.w}" height="${SIZE.h}" viewBox="${-PAD.x} ${-PAD.y} ${SIZE.w} ${SIZE.h}">${inner}</svg>`
    )}`
  );

export async function dragCats() {
  const [base] = POSES;
  const mid = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const span = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const angle = ([a, b]) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  return Promise.all(
    POSES.map(async (pose, i) => {
      const m = mid(pose.eyes);
      const b = mid(base.eyes);
      const k = span(pose.eyes) / span(base.eyes);
      const turn = ((angle(pose.eyes) - angle(base.eyes)) * 180) / Math.PI;
      const fit = `translate(${m[0]} ${m[1]}) rotate(${turn}) scale(${k}) translate(${-b[0]} ${-b[1]})`;
      const [sprite, back, front] = await Promise.all([
        load(`/client/public/mascot/cat-${i + 1}.png`),
        svg(`<g transform="${fit}">${hairBack}</g>`),
        svg(
          `<g transform="${fit}">${hairFront}${face(pose)}</g>${heel(pose.feet[0], -1)}${heel(pose.feet[1], 1)}`
        ),
      ]);
      const c = new OffscreenCanvas(SIZE.w / 2, SIZE.h / 2);
      const g = c.getContext('2d');
      g.drawImage(back, 0, 0, c.width, c.height);
      g.drawImage(sprite, PAD.x / 2, PAD.y / 2, 247 / 2, 306 / 2);
      g.drawImage(front, 0, 0, c.width, c.height);
      return c;
    })
  );
}

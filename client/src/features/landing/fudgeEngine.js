/**
 * Scroll-driven timeline and green-screen video scrubber for the fudge hero.
 * Scroll position -> "reel frame" (7..141) -> section offsets, text reveals and video frame.
 */

const VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261220_190106_71a79d2e-759d-47fb-8a04-43e10ca204bb.mp4';
const POSTER_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261220_164135_2869e5a5-f9b7-447d-a575-09a498f0ba5a.png&w=1920&q=85';

const UNITS = 127;

// prettier-ignore
const WARP = [[0,7],[3,12],[11,14],[22,24],[24,26],[30,36],[42,41],[54,56],[58,61],[59,62],[71,95],[74,100],[83,107],[95,110],[108,126],[114,135],[127,141]];
// prettier-ignore
const VMAP = [[7,1],[12,8],[14,20],[24,31],[26,32],[36,38],[41,51],[56,63],[61,66],[62,67],[95,75],[100,77],[107,85],[110,97],[126,110],[135,115],[141,129]];
// Clip frames that duplicate the one before them; showing them reads as a stutter.
const SEAMS = new Set([12, 37, 50, 74, 99, 112]);
const REAL = Array.from({ length: 130 }, (_, i) => i).filter((i) => !SEAMS.has(i));

// prettier-ignore
const EDGES = [
  [[26,1006],[29,982],[30,833],[31,771],[32,638],[33,568],[34,506],[35,400],[36,352],[37,308],[38,229],[39,195],[40,166],[41,113],[42,92],[43,75]],
  [[63,1006],[64,910],[65,780],[66,701],[67,614],[68,443],[69,373],[70,311],[71,214],[72,173],[73,142],[74,94],[75,72],[76,58]],
  [[94,1006],[95,939],[96,889],[97,819],[98,631],[99,530],[100,438],[101,291],[102,234],[103,181],[104,101],[105,67],[106,53],[107,51]],
].map((pairs) => {
  const end = pairs[pairs.length - 1][1];
  return pairs.map(([f, y]) => [f, Math.max(0, ((y - end) / (1006 - end)) * 900)]);
});

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

function linear(table, x) {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i += 1) {
    const [x1, y1] = table[i];
    if (x <= x1) {
      const [x0, y0] = table[i - 1];
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return table[table.length - 1][1];
}

/** Monotone cubic (Fritsch–Carlson) interpolation through `points`. */
function monotone(points) {
  const n = points.length;
  const d = [];
  for (let i = 0; i < n - 1; i += 1) {
    d.push((points[i + 1][1] - points[i][1]) / (points[i + 1][0] - points[i][0]));
  }
  const m = points.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  });
  for (let i = 0; i < n - 1; i += 1) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (x > points[i + 1][0]) i += 1;
    const h = points[i + 1][0] - points[i][0];
    const t = (x - points[i][0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * points[i][1] +
      (t3 - 2 * t2 + t) * h * m[i] +
      (-2 * t3 + 3 * t2) * points[i + 1][1] +
      (t3 - t2) * h * m[i + 1]
    );
  };
}

const clipFrame = monotone(VMAP);

function frameFor(reel) {
  const r = clipFrame(reel);
  let j = 0;
  while (j < REAL.length - 1 && REAL[j + 1] <= r) j += 1;
  const next = REAL[Math.min(j + 1, REAL.length - 1)];
  const v = next === REAL[j] ? j : j + (r - REAL[j]) / (next - REAL[j]);
  return REAL[clamp(Math.round(v), 0, REAL.length - 1)];
}

const VERTEX = `attribute vec2 p; varying vec2 uv;
void main() { uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

const FRAGMENT = `precision mediump float; varying vec2 uv; uniform sampler2D tex;
void main() {
  vec4 c = texture2D(tex, uv);
  float m = max(c.r, c.b);
  float a = 1. - smoothstep(.06, .32, c.g - m);
  a *= 1. - smoothstep(0., .05, c.g - c.r) * smoothstep(-.06, 0., c.b - c.r);
  float g = min(c.g, min(m * .96, (c.r + c.b) / 2. + .05));
  gl_FragColor = vec4(vec3(c.r, g, c.b) * a, a);
}`;

/** Draws the keyed video into `canvas`; seeks live and caches JPEG frames for smooth scrubbing. */
function createVideoLayer(canvas, wake) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true });
  if (!gl) return { setRect() {}, draw() {}, destroy() {} };

  const program = gl.createProgram();
  [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) =>
    gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  let dead = false;
  let rect = [0, 0, 1, 1];
  let uploaded = null;
  let wanted = 0;
  const blobs = new Map();
  const bitmaps = new Map();
  const pending = new Set();

  const poster = new Image();
  poster.crossOrigin = 'anonymous';
  poster.onload = () => wake();
  poster.src = POSTER_URL;

  const makeVideo = () => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.src = VIDEO_URL;
    return video;
  };
  const live = makeVideo();
  live.addEventListener('loadeddata', wake);
  live.addEventListener('seeked', wake);

  const cacher = makeVideo();
  const scratch = document.createElement('canvas');
  scratch.width = 1280;
  scratch.height = 720;
  const ctx = scratch.getContext('2d');
  const queue = [...REAL];

  const cacheNext = () => {
    if (dead || !queue.length) return;
    queue.sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted));
    cacher.currentTime = (queue[0] + 0.5) / 25;
  };
  cacher.addEventListener('loadeddata', cacheNext);
  cacher.addEventListener('seeked', () => {
    const index = queue.shift();
    ctx.drawImage(cacher, 0, 0, 1280, 720);
    scratch.toBlob(
      (blob) => {
        if (blob) blobs.set(index, blob);
        wake();
        cacheNext();
      },
      'image/jpeg',
      0.9
    );
  });

  const decodeAround = (frame) => {
    for (let i = frame - 12; i <= frame + 12; i += 1) {
      if (!blobs.has(i) || bitmaps.has(i) || pending.has(i)) continue;
      pending.add(i);
      createImageBitmap(blobs.get(i)).then((bitmap) => {
        pending.delete(i);
        if (dead) {
          bitmap.close();
          return;
        }
        bitmaps.set(i, bitmap);
        wake();
      });
    }
    if (bitmaps.size <= 48) return;
    [...bitmaps.keys()]
      .sort((a, b) => Math.abs(b - frame) - Math.abs(a - frame))
      .slice(0, bitmaps.size - 48)
      .forEach((i) => {
        bitmaps.get(i).close();
        bitmaps.delete(i);
      });
  };

  return {
    setRect(next) {
      rect = next;
      uploaded = null;
    },
    draw(frame) {
      wanted = frame;
      decodeAround(frame);
      let source = bitmaps.get(frame);
      if (!source && live.readyState >= 2) {
        const time = (frame + 0.5) / 25;
        if (!live.seeking && Math.abs(live.currentTime - time) > 0.02) live.currentTime = time;
        if (!live.seeking) source = live;
      }
      if (!source && !uploaded && poster.complete && poster.naturalWidth) source = poster;
      if (!source) return;
      const key = source === live ? `live-${live.currentTime}` : source;
      if (key === uploaded) return;
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      } catch {
        return;
      }
      uploaded = key;
      gl.viewport(...rect);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() {
      dead = true;
      queue.length = 0;
      bitmaps.forEach((b) => b.close());
      [live, cacher].forEach((v) => {
        v.removeAttribute('src');
        v.load();
      });
    },
  };
}

/**
 * Wires the timeline to the rendered markup.
 * @param {HTMLElement} track - tall element whose scroll position drives the story
 * @returns {() => void} cleanup
 */
export function createFudgeStory(track) {
  const stage = track.querySelector('.fs-stage');
  const canvas = track.querySelector('canvas');
  const all = (selector) => [...track.querySelectorAll(selector)];
  const layers = [1, 2, 3, 4].map((n) => all(`[data-layer="${n}"]`));
  const fades = all('.fs-fade');
  const letters = all('[data-letter]');
  const tags = all('[data-t]');
  const dashBar = track.querySelector('.fs-dashes');
  const dashes = all('.fs-dashes i');
  const lineFor = (tag) => track.querySelector(`[data-line="${tag.dataset.id}"]`);
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  let W = 0;
  let H = 0;
  let raf = 0;
  let dead = false;
  let playhead = null;
  let velocity = 0;
  let last = 0;
  let painted = null;

  const wake = () => {
    if (!raf && !dead) raf = window.requestAnimationFrame(tick);
  };
  const video = createVideoLayer(canvas, wake);

  // How far the sticky stage has travelled inside its track.
  const target = () => clamp(stage.offsetTop / (20 * (H / 900) || 1), 0, UNITS);

  function layout() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    if (dead || !W || !H) return;
    const mobile = W < 820 || W / H < 1.45;
    stage.classList.toggle('m', mobile);
    let vw;
    let vh;
    let vy = 0;
    if (mobile) {
      vw = Math.min(W * 1.9, (H * 0.62 * 16) / 9);
      vh = (vw * 9) / 16;
    } else {
      const cover = Math.max(W / 1920, H / 1080);
      vw = 1920 * cover;
      vh = 1080 * cover;
      vy = (H - vh) / 2;
    }
    const vx = (W - vw) / 2;
    const vs = vw / 1920;
    const u = Math.min(W / 1440, H / 900);
    const s = Math.min(W / 390, H / 844, 1.7);
    const y0 = Math.max(vh * 0.86 + 12, H * 0.5);
    const block = (height) => y0 + Math.max(0, H - 60 - y0 - height * s) * 0.55 + 20 * s;
    Object.entries({
      '--u': u,
      '--s': s,
      '--kt': Math.min(1.2 * vs, (W / 1440) * 1.04),
      '--y0': y0,
      '--t3': block(168),
      '--t4': block(108),
      '--gs': Math.min(W / 6, H * 0.2),
    }).forEach(([k, v]) => stage.style.setProperty(k, `${v}px`));
    track.style.height = `${H + UNITS * 20 * (H / 900)}px`;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    video.setRect([vx * dpr, (H - vy - vh) * dpr, vw * dpr, vh * dpr]);

    // Leader lines run from each tag to a dot locked to the video.
    tags.forEach((tag) => {
      const group = lineFor(tag);
      if (!group) return;
      const [dx, dy] = (mobile ? tag.dataset.mdot : tag.dataset.dot).split(',').map(Number);
      const x2 = vx + (dx + 80) * 1.2 * vs;
      const y2 = vy + dy * 1.2 * vs;
      const side = x2 > tag.offsetLeft ? 1 : -1;
      const x1 = mobile ? tag.offsetLeft : tag.offsetLeft + (side * tag.offsetWidth) / 2;
      const y1 = mobile ? tag.offsetTop - tag.offsetHeight / 2 : tag.offsetTop;
      const line = group.querySelector('line');
      const dot = group.querySelector('circle');
      Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => line.setAttribute(k, v));
      line.dataset.length = Math.hypot(x2 - x1, y2 - y1);
      dot.setAttribute('cx', x2);
      dot.setAttribute('cy', y2);
      dot.setAttribute('r', Math.max(2.5, 3.6 * u));
    });
    painted = null;
    wake();
  }

  function paint(f) {
    const k = H / 900;
    const [e2, e3, e4] = EDGES.map((edge) => linear(edge, f));
    const offsets = [e2 - 900, e2 + e3 - 900, e3 + e4 - 900, e4];
    layers.forEach((elements, i) =>
      elements.forEach((el) => {
        el.style.transform = `translate3d(0, ${offsets[i] * k}px, 0)`;
      })
    );
    fades.forEach((el) => {
      el.style.opacity = clamp((f - 40) / 4);
    });
    letters.forEach((el) => {
      const p = clamp((f - (40 + Number(el.dataset.letter))) / 3);
      el.style.opacity = p;
      el.style.filter = p < 1 ? `blur(${(1 - p) * 8}px)` : 'none';
    });
    tags.forEach((tag) => {
      const t = Number(tag.dataset.t);
      const p = clamp((f - t) / 4);
      tag.style.opacity = p;
      tag.style.filter = p < 1 ? `blur(${(1 - p) * 10}px)` : 'none';
      tag.style.visibility = p > 0 ? 'visible' : 'hidden';
      const group = lineFor(tag);
      if (!group) return;
      const q = clamp((f - t - 3) / 4);
      const line = group.querySelector('line');
      const length = Number(line.dataset.length || 0);
      line.style.strokeDasharray = length;
      line.style.strokeDashoffset = (1 - q) * length;
      line.style.visibility = q > 0 ? 'visible' : 'hidden';
      group.querySelector('circle').style.visibility = q >= 1 ? 'visible' : 'hidden';
    });
    let active = 3;
    if (f < 36) active = 0;
    else if (f < 70) active = 1;
    else if (f < 101) active = 2;
    dashes.forEach((dash, i) => dash.classList.toggle('on', i === active));
    dashBar.classList.toggle('light', e3 < (H - 40) / k);
  }

  function tick(now) {
    raf = 0;
    if (!H) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const goal = target();
    if (playhead === null || reduced) {
      playhead = goal;
      velocity = 0;
    } else {
      const d = goal - playhead;
      velocity = clamp(velocity + (49 * d - 14 * velocity) * dt, -48, 48);
      playhead += velocity * dt;
      if (Math.abs(d) < 0.02 && Math.abs(velocity) < 0.5) {
        playhead = goal;
        velocity = 0;
      }
    }
    const reel = linear(WARP, playhead);
    if (reel !== painted) {
      painted = reel;
      paint(reel);
    }
    video.draw(frameFor(reel));
    if (playhead !== goal) wake();
  }

  const ready = () => stage.classList.add('ready');
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', layout);
  layout();
  document.fonts?.ready.then(() => {
    layout();
    ready();
  });
  const failsafe = window.setTimeout(ready, 1500);

  return () => {
    dead = true;
    window.removeEventListener('scroll', wake);
    window.removeEventListener('resize', layout);
    window.clearTimeout(failsafe);
    window.cancelAnimationFrame(raf);
    video.destroy();
  };
}

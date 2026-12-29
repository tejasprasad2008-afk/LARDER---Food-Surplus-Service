// WebGL pass: animated background per scene, then the drawn layer with shake, zoom punch,
// colour fringing, glitch, liquid wipe, grain and vignette.
const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const FRAG = `
precision highp float;
varying vec2 uv;
uniform sampler2D fg;
uniform float t, pattern, zoom, ab, glitch, wipe, flash;
uniform vec2 shake;
uniform vec3 colA, colB, wipeCol;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
vec3 background(vec2 u){
  vec2 p = (u - .5) * vec2(1., 1920./1080.);
  float m = 0.;
  if (pattern < .5) {            // sunburst
    float a = atan(p.y, p.x), r = length(p);
    m = smoothstep(-.1,.1, sin(a*14. + t*1.1 + r*2.)) * .8 * smoothstep(.05,.5,r);
  } else if (pattern < 1.5) {    // liquid
    vec2 q = p*2.6; q += vec2(noise(q+t*.35), noise(q.yx-t*.3))*1.7;
    m = smoothstep(.38,.66, noise(q + t*.2));
  } else if (pattern < 2.5) {    // halftone
    vec2 g = fract((p + vec2(t*.025, t*.04)) * 16.) - .5;
    float s = .16 + .2*(.5+.5*sin(p.y*5. - t*3.));
    m = 1. - smoothstep(s, s+.04, length(g));
  } else if (pattern < 3.5) {    // night
    vec2 c = floor(p*34.); float h = hash(c);
    float tw = .5+.5*sin(t*3. + h*40.);
    m = step(.975,h) * tw * (1.-smoothstep(.1,.3,length(fract(p*34.)-.5))) + .25*noise(p*3.+t*.1);
  } else {                       // checker floor
    vec2 g = (p + vec2(t*.03)) * 7.; g = mat2(.966,-.259,.259,.966)*g;
    m = mod(floor(g.x)+floor(g.y), 2.) * .55;
  }
  return mix(colA, colB, m);
}
void main(){
  vec2 u = (uv - .5) / zoom + .5 + shake;
  if (glitch > 0.) {
    float band = floor(u.y*38.);
    float n = hash(vec2(band, floor(t*18.)));
    u.x += (n-.5) * .16 * glitch * step(.55, n);
  }
  vec2 off = vec2(ab, 0.);
  vec4 c = texture2D(fg, u);
  vec4 r = texture2D(fg, u + off), b = texture2D(fg, u - off);
  vec3 bg = background(u);
  vec3 col = mix(bg, vec3(r.r, c.g, b.b), c.a);
  col.r += (r.a - c.a) * r.r * .6; col.b += (b.a - c.a) * b.b * .6;
  if (glitch > 0.) col = mix(col, vec3(dot(col, vec3(.3,.59,.11))) * vec3(1.1,.95,1.2), .65*glitch) - .07*glitch*step(.5, fract(uv.y*240.));
  // Liquid wipe: a wavy band travels top to bottom and hides the cut at its midpoint.
  if (wipe > 0. && wipe < 1.) {
    float y = 1. - uv.y;
    float wave = .05*sin(uv.x*9. + wipe*9.) + .03*sin(uv.x*23. - wipe*14.);
    float lead = wipe*2.6 - .1 + wave, tail = lead - 1.35;
    if (y < lead && y > tail) col = mix(wipeCol, vec3(1.), smoothstep(.04,0., min(lead-y, y-tail))*.7);
  }
  col += flash;
  col *= 1. - .28*pow(length((uv-.5)*vec2(1.,1.15)), 2.2);
  col += (hash(uv*vec2(1080.,1920.) + fract(t*7.13)) - .5) * .018;
  gl_FragColor = vec4(col, 1.);
}`;

export function createFx(canvas, layer) {
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false });
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  const at = (n) => gl.getUniformLocation(program, n);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return (u) => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer);
    for (const k of ['t', 'pattern', 'zoom', 'ab', 'glitch', 'wipe', 'flash'])
      gl.uniform1f(at(k), u[k]);
    gl.uniform2f(at('shake'), ...u.shake);
    for (const k of ['colA', 'colB', 'wipeCol']) gl.uniform3f(at(k), ...hex(u[k]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

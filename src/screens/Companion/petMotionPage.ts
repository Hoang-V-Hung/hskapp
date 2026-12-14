import type { PetPose } from './petContact';

// The art is always the original sprite. Give its neck, ears, shoulders and
// tail separate pivots. The supporting feet (or the lower shell) stay planted.
const vertex = `
precision mediump float;
attribute vec2 uv;
varying vec2 tex;
uniform vec4 head;
uniform vec2 tail;
uniform vec2 nose;
uniform float floorY;
uniform float bird, fox, baby, dragon;
uniform vec4 neck; // roll, yaw, nod, lean
uniform vec4 body; // load, airborne height, chest lift, snout twitch
uniform vec4 tips; // left and right ear, tail swing, wing elevation

vec2 turn(vec2 p,float angle){
 float s=sin(angle), c=cos(angle);
 return vec2(p.x*c-p.y*s,p.x*s+p.y*c);
}
void main(){
 tex=uv;
 vec2 p=uv;
 vec2 q=(uv-head.xy)/head.zw;
 float ground=1.-smoothstep(floorY-.21,floorY-.036,uv.y);
 float shoulder=head.y+head.w*.96;
 float skull=1.-smoothstep(.76,1.52,length(vec2(q.x,max(q.y,0.))));
 float headWeight=skull*(1.-smoothstep(shoulder-.07,shoulder+.105,uv.y));
 float fore=1.-smoothstep(.38,.96,length(q));
 float crown=1.-smoothstep(-1.05,-.46,q.y);
 float side=sign(q.x);
 vec2 hinge=head.xy+vec2(0.,head.w*.89);
 vec2 ear=head.xy+vec2(side*head.z*.63,-head.w*.47);
 float earBend=mix(tips.x,tips.y,step(0.,q.x));
 float frill=(1.-smoothstep(.8,1.55,abs(q.x)))*crown;
 p+=frill*(turn(p-ear,earBend*(1.-baby*.63))-(p-ear));
 // The face turns around a rounded surface. Its muzzle projects farther
 // forward than its cheeks. Both eyes move with the skull.
 vec2 h=p-hinge;
 float depth=head.z*(.17+.57*fore+.22*exp(-dot(uv-nose,uv-nose)*155.));
 h.x=h.x*cos(neck.y)+depth*sin(neck.y);
 h.y=h.y*cos(neck.z)+depth*sin(neck.z);
 vec2 moved=hinge+turn(h,neck.x)+vec2(neck.w,-body.z*.55);
 p=mix(p,moved,headWeight);
 vec2 snout=(uv-nose)/vec2(.09,.065);
 p.y+=body.w*exp(-dot(snout,snout));
 // Movement travels to the tip instead of sliding the roots over the body.
 vec2 branch=uv-tail;
 float fan=smoothstep(tail.x-.026,tail.x+.159,uv.x)*(1.-headWeight);
 float reach=smoothstep(.03,.40,length(branch));
 float wag=tips.z*fan*reach*(1.-.53*fox);
 p+=turn(branch,wag)-branch;
 p.y+=.052*dragon*fan*tips.z*sin(reach*4.5+tips.z*7.);
 vec2 wing=uv-vec2(head.x+.028,shoulder+.025);
 float flight=bird*smoothstep(.055,.246,abs(wing.x))*(1.-smoothstep(.61,.79,uv.y))*(1.-headWeight);
 p+=flight*(turn(wing,-sign(wing.x)*tips.w)-wing);
 float torso=ground*(1.-headWeight);
 float weight=mix(ground,1.-smoothstep(.53,.72,uv.y),baby);
 p.y+=body.x*weight-body.y-body.z*torso;
 p.x+=torso*(neck.w*.36+(uv.x-.48)*body.x*.75);
 // A newborn rocks gently on the base of the shell when startled.
 vec2 base=vec2(.50,floorY);
 p+=baby*(turn(uv-base,neck.x*.21)-(uv-base));
 gl_Position=vec4(2.*p.x-1.,1.-2.*p.y,0.,1.);
}
`;

const fragment = `
precision mediump float;
varying vec2 tex;
uniform sampler2D awake,blink;
uniform vec4 head;
uniform float lids;
void main(){
 vec4 color=texture2D(awake,tex);
 vec2 eye=(tex-head.xy)/head.zw;
 float mask=1.-smoothstep(.63,.97,length(vec2(eye.x,eye.y*1.34)));
 gl_FragColor=mix(color,texture2D(blink,tex),lids*mask);
}
`;

export function petMotionPage(pose: PetPose, encoded: string) {
  // Only a base64 prefix of the matching WebP enters this page. It has no
  // network access, account data, backend URLs or externally supplied scripts.
  if (!/^[\d+/A-Za-z]+={0,2}$/.test(encoded)) return;
  return {
    html: String.raw`<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<style>*{margin:0;overflow:hidden;background:transparent}canvas{width:100vw;height:100vw;display:block}</style></head>
<body><canvas></canvas><script>
'use strict';
const pose = ${JSON.stringify(pose)};
const send = (message) => window.ReactNativeWebView.postMessage(message);
window.onerror = () => send('failed');
const canvas = document.querySelector('canvas');
canvas.addEventListener('webglcontextlost', () => send('failed'));
const gl = canvas.getContext('webgl', {
  alpha: true,
  depth: false,
  antialias: false,
  powerPreference: 'low-power',
});
if (!gl) throw Error('WebGL');
const size = Math.min(580, Math.max(192, Math.round(innerWidth * devicePixelRatio)));
canvas.width = canvas.height = size;
gl.viewport(0, 0, size, size);
const program = gl.createProgram();
function attach(kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program, shader);
  gl.deleteShader(shader);
}
attach(gl.VERTEX_SHADER, ${JSON.stringify(vertex)});
attach(gl.FRAGMENT_SHADER, ${JSON.stringify(fragment)});
gl.linkProgram(program);
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);
const at = (name) => gl.getUniformLocation(program, name);
const grid = 72,
  points = [],
  triangles = [];
for (let y = 0; y <= grid; y++) {
  for (let x = 0; x <= grid; x++) {
    points.push(x / grid, y / grid);
    if (x < grid && y < grid) {
      const a = y * (grid + 1) + x,
        b = a + grid + 1;
      triangles.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
}
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
const uv = gl.getAttribLocation(program, 'uv');
gl.enableVertexAttribArray(uv);
gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 0, 0);
gl.uniform4fv(at('head'), pose.head);
gl.uniform2fv(at('tail'), pose.tail);
gl.uniform2fv(at('nose'), pose.nose);
gl.uniform1f(at('floorY'), pose.ground);
for (const name of ['bird', 'fox', 'dragon']) gl.uniform1f(at(name), Number(pose[name]));
gl.uniform1f(at('baby'), Number(pose.newborn));
const neck = at('neck'),
  body = at('body'),
  tips = at('tips'),
  lids = at('lids');

// The bundled idle loops use lossless alpha plus VP8 colour. Frames 0 and
// 11 are independently decodable. The blink texture is used only at the eyes.
async function prepare() {
  const bytes = Uint8Array.from(atob('${encoded}'), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const tag = (offset) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  const u24 = (index) => view.getUint32(index, true) & 0xffffff;
  if (
    tag(0) !== 'RIFF' ||
    tag(8) !== 'WEBP' ||
    tag(12) !== 'VP8X' ||
    u24(24) !== 383 ||
    u24(27) !== 383
  )
    throw Error('Unexpected canvas');
  let cursor = 12,
    index = 0;
  while (index <= 11) {
    const length = view.getUint32(cursor + 4, true);
    const end = cursor + 8 + length;
    if (end > bytes.length) throw Error('Truncated frame');
    if (tag(cursor) === 'ANMF') {
      if (index === 0 || index === 11) {
        if (!(bytes[cursor + 23] & 2) || tag(cursor + 24) !== 'ALPH')
          throw Error('Unsupported frame');
        const header = bytes.slice(0, 30);
        const payload = bytes.subarray(cursor + 24, end);
        new DataView(header.buffer).setUint32(4, payload.length + 22, true);
        header[20] = 16;
        header.set(bytes.subarray(cursor + 14, cursor + 20), 24);
        const blob = new Blob([header, payload], { type: 'image/webp' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        try {
          img.src = url;
          await img.decode();
        } finally {
          URL.revokeObjectURL(url);
        }
        const layer = document.createElement('canvas');
        layer.width = layer.height = 384;
        layer.getContext('2d').drawImage(img, u24(cursor + 8) * 2, u24(cursor + 11) * 2);
        const slot = index === 0 ? 0 : 1;
        gl.activeTexture(gl.TEXTURE0 + slot);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
          gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
          gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer);
        gl.uniform1i(at(slot ? 'blink' : 'awake'), slot);
      }
      index++;
    }
    cursor = end + (length & 1);
  }
}

const { sin, cos, abs, exp, min, max, PI } = Math;
const clamp = (x, low = -1, high = 1) => min(high, max(low, x));
const joints = {};
// Damped joints keep their velocity when the finger reverses direction.
function spring(name, target, frequency, drag, dt) {
  const j = joints[name] || (joints[name] = { value: 0, v: 0 });
  const step = dt / 4;
  for (let i = 0; i < 4; i++) {
    j.v += ((target - j.value) * frequency * frequency - 2 * drag * frequency * j.v) * step;
    j.value += j.v * step;
  }
  return j.value;
}
let down = false,
  active = false,
  touch,
  zone,
  started,
  ended,
  lastFrame,
  lastMove,
  frame;
let travel = 0,
  speed = 0,
  lastTap = -5000,
  taps = 0,
  hand = 1;
const pulse = (time, duration) =>
  time <= 0 || time >= duration ? 0 : sin((PI * time) / duration);
function contact({ kind, point, zone: hit }) {
  const now = performance.now();
  if (kind === 'down') {
    down = true;
    zone = hit;
    travel = speed = 0;
    started = lastMove = now;
    taps = now - lastTap < 590 ? (taps + 1) % 3 : 0;
    lastTap = now;
    hand = point.x < pose.head[0] ? -1 : 1;
  } else if (!down) return;
  if (kind === 'move') {
    const dist = Math.hypot(point.x - touch.x, point.y - touch.y);
    travel += dist;
    speed = 0.58 * speed + 0.42 * min(3, (dist * 1000) / max(14, now - lastMove));
    lastMove = now;
  }
  touch = point;
  if (kind === 'up' || kind === 'cancel') {
    down = false;
    ended = now;
    if (kind === 'cancel') ended -= 1250;
  }
  if (!frame) frame = requestAnimationFrame(draw);
}

function draw(now) {
  frame = 0;
  if (document.hidden) return;
  const t = max(0, (now - started) / 1000);
  if (down && t > 12) {
    down = false;
    ended = now;
  }
  const since = down ? 0 : max(0, (now - ended) / 1000);
  const dt = clamp((now - (lastFrame || now - 17)) * 0.001, 0.001, 0.033);
  lastFrame = now;
  const petting = travel > 0.045 || t - since > 0.34;
  const tail = zone === 'tail' || zone === 'wing';
  const nose = zone === 'nose';
  const belly = zone === 'belly';
  const tickled = (belly || tail) && !petting;
  const affection = petting && !belly && !tail;
  const slow = sin(6.4 * t);
  const effort = speed * exp(-max(0, now - lastMove) / 180);
  const { head } = pose;
  const x = clamp((touch.x - head[0]) / head[2]);
  const y = clamp((touch.y - head[1]) / head[3]);
  const trace = clamp(x + 0.18 * slow);
  const stay = down ? 1 : exp(-since * (petting ? 3.6 : 7));
  const settle = down ? 1 : exp(-since * 2.55);
  const flinch = pulse(t, 0.2);
  const answer = pulse(since, 0.63);
  const sniff = nose ? sin(37 * t) * exp(-t * 4) : 0;
  const tickle = belly ? sin(21 * t) * settle : 0;
  const turn = (tail ? hand : trace) * stay;
  const rub = affection ? slow * settle : 0;
  const tilt =
    turn * 0.165 +
    rub * 0.07 +
    tickle * 0.058 +
    hand * (tail ? -0.13 : nose ? 0.096 : 0.067) * flinch;
  const nuzzle = affection ? 0.043 * trace * stay : 0.022 * turn;
  const perk = answer * (petting ? 0.036 : 0.064) * (1 + taps * 0.14);
  const nod = zone === 'crown' ? 0.24 : nose ? -0.16 : belly ? -0.23 : 0.055;
  const roll = spring('roll', tilt - hand * perk, 21, 0.69, dt);
  const yaw = spring('yaw', 0.19 * turn + tickle * 0.038 - hand * answer * 0.097, 18, 0.76, dt);
  const pitch = spring(
    'pitch',
    nod * stay + y * 0.13 * stay - 0.16 * answer + 0.14 * flinch + 0.05 * rub,
    23,
    0.68,
    dt,
  );
  const lean = spring('lean', nuzzle + 0.016 * rub, 23, 0.75, dt);
  const load = spring(
    'load',
    (0.032 + 0.013 * y) * stay + 0.025 * flinch + 0.009 * tickle,
    29,
    0.71,
    dt,
  );
  const lift = spring(
    'lift',
    (0.012 * cos(7 * t) + 0.014 * abs(rub)) * settle + perk,
    19,
    0.72,
    dt,
  );
  const bounce = tickled || taps === 2;
  const hop = spring(
    'hop',
    bounce ? pulse(since - 0.045, 0.34) * (pose.newborn ? 0.041 : 0.078) : 0,
    34,
    0.81,
    dt,
  );
  const flick = sin(t * 34) * exp(-t * 4) + 0.35 * effort * sin(t * 26);
  const wag = (0.12 + 0.046 * effort + (tail ? 0.17 : 0)) * (pose.fox ? 1.52 : 1);
  const swish = spring(
    'tail',
    wag * sin(t * (tail ? 14 : 9.3) + 0.49) * settle + turn * 0.075,
    15,
    0.49,
    dt,
  );
  const flap = spring(
    'wing',
    ((zone === 'wing' ? 0.34 : 0.17) * sin(t * 18) + 0.14) * settle,
    27,
    0.59,
    dt,
  );
  const relax = affection ? min(1, t * 5) * clamp(1.52 - since * 2.65, 0, 1) : 0;
  const blink = max(pulse(t - 0.04, 0.24), relax, nose ? pulse(t - 0.32, 0.22) : 0);
  const close = spring('lids', blink, 42, 0.81, dt);
  const earA = spring('earA', 0.18 * stay + 0.28 * flick * (hand < 0 ? 1 : 0.35), 32, 0.58, dt);
  const earB = spring('earB', -0.18 * stay - 0.28 * flick * (hand > 0 ? 1 : 0.35), 30, 0.6, dt);
  gl.uniform4f(neck, roll, yaw, pitch, lean);
  gl.uniform4f(body, load, hop, lift, 0.015 * sniff);
  gl.uniform4f(tips, earA, earB, swish, flap);
  gl.uniform1f(lids, clamp((close - 0.33) * 2.8, 0, 1));
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
  if (!active) {
    active = true;
    send('moving');
  }
  if (down || since < 1.48) frame = requestAnimationFrame(draw);
  else {
    active = false;
    lastFrame = 0;
    send('rest');
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
    active = down = false;
    send('rest');
  }
});
prepare()
  .then(() => {
    window.contact = contact;
    send('ready');
  })
  .catch(() => send('failed'));
</script></body></html>`,
  };
}

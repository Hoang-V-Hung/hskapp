/* eslint-disable no-magic-numbers -- Landmarks are normalized to the original 384px animation canvas. */
export type Contact = {
  kind: 'cancel' | 'down' | 'move' | 'up';
  point: PetPoint;
  zone: PetZone;
};
export type PetPoint = { x: number; y: number };
export type PetZone = 'belly' | 'cheek' | 'crown' | 'nose' | 'tail' | 'wing';

// Centre of the eyes, horizontal and vertical head radii, nose, tail root,
// ground line and original WebP byte length. The shapes change at each stage.
type Anatomy = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
const poses: Partial<Record<string, Anatomy>> = {
  'bach-ho-baby-idle': [
    0.455, 0.443, 0.222, 0.181, 0.48, 0.494, 0.598, 0.662, 0.879, 523_736,
  ],
  'bach-ho-common-idle': [
    0.456, 0.319, 0.248, 0.202, 0.462, 0.373, 0.615, 0.738, 0.889, 864_510,
  ],
  'bach-ho-rare-idle': [
    0.377, 0.335, 0.264, 0.212, 0.384, 0.384, 0.565, 0.755, 0.889, 938_104,
  ],
  'bach-ho-shiny-idle': [
    0.424, 0.29, 0.253, 0.201, 0.426, 0.342, 0.594, 0.733, 0.889, 1_257_932,
  ],
  'chu-tuoc-baby-idle': [
    0.433, 0.464, 0.195, 0.17, 0.42, 0.504, 0.605, 0.7, 0.884, 561_224,
  ],
  'chu-tuoc-common-idle': [
    0.411, 0.391, 0.198, 0.158, 0.403, 0.434, 0.512, 0.679, 0.865, 1_044_242,
  ],
  'chu-tuoc-rare-idle': [
    0.34, 0.382, 0.202, 0.162, 0.33, 0.43, 0.542, 0.673, 0.883, 1_300_140,
  ],
  'chu-tuoc-shiny-idle': [
    0.382, 0.426, 0.184, 0.153, 0.375, 0.461, 0.575, 0.703, 0.882, 1_371_400,
  ],
  'cuu-vi-ho-baby-idle': [
    0.448, 0.493, 0.183, 0.164, 0.478, 0.54, 0.562, 0.722, 0.887, 564_742,
  ],
  'cuu-vi-ho-common-idle': [
    0.383, 0.415, 0.203, 0.172, 0.411, 0.453, 0.464, 0.704, 0.883, 764_232,
  ],
  'cuu-vi-ho-rare-idle': [
    0.352, 0.427, 0.202, 0.174, 0.374, 0.463, 0.455, 0.719, 0.889, 941_968,
  ],
  'cuu-vi-ho-shiny-idle': [
    0.38, 0.426, 0.201, 0.181, 0.416, 0.459, 0.461, 0.724, 0.885, 1_131_590,
  ],
  'thanh-long-baby-idle': [
    0.481, 0.561, 0.215, 0.155, 0.525, 0.607, 0.606, 0.722, 0.885, 580_126,
  ],
  'thanh-long-common-idle': [
    0.452, 0.454, 0.233, 0.164, 0.471, 0.51, 0.645, 0.701, 0.87, 1_052_926,
  ],
  'thanh-long-rare-idle': [
    0.417, 0.397, 0.247, 0.181, 0.451, 0.45, 0.617, 0.724, 0.899, 1_109_484,
  ],
  'thanh-long-shiny-idle': [
    0.454, 0.401, 0.235, 0.172, 0.476, 0.445, 0.675, 0.705, 0.889, 1_416_844,
  ],
};

export type PetPose = ReturnType<typeof petPose>;
export function contactZone({ x, y }: PetPoint, pose: PetPose): PetZone {
  const [cx, cy, rx, ry] = pose.head;
  const [nx, ny] = pose.nose;
  if (Math.hypot((x - nx) / 0.073, (y - ny) / 0.06) < 1) return 'nose';
  const inFace = Math.hypot((x - cx) / rx, (y - cy) / ry) < 1.12;
  if (y < cy - ry * 0.22 && Math.abs(x - cx) < rx * 1.26) return 'crown';
  if (inFace) return 'cheek';
  if (pose.bird && y < 0.76 && (x > cx + rx * 0.85 || x < cx - rx * 0.75))
    return 'wing';
  if (x > pose.tail[0] + 0.04 && x > cx + rx * 0.82) return 'tail';
  return 'belly';
}

export function localPoint(side: number, x?: number, y?: number): PetPoint {
  const axis = (v?: number) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.min(1, Math.max(0, v / side))
      : 0.5;
  return { x: axis(x), y: axis(y) };
}

export function petPose(key: string) {
  const [x, y, rx, ry, noseX, noseY, tailX, tailY, ground, bytes] = poses[
    key
  ] ?? [0.5, 0.38, 0.26, 0.22, 0.5, 0.45, 0.64, 0.67, 0.86, 0];
  return {
    bird: key.startsWith('chu-tuoc-'),
    bytes,
    dragon: key.startsWith('thanh-long-'),
    fox: key.startsWith('cuu-vi-ho-'),
    ground,
    head: [x, y, rx, ry],
    newborn: key.endsWith('-baby-idle'),
    nose: [noseX, noseY],
    tail: [tailX, tailY],
  };
}

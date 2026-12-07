import * as THREE from 'three';
import { BodyId } from '../data/bodies';

const TAU = Math.PI * 2;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hs = (x: number, y: number, s: number) => {
  let n =
    (Math.imul(x, 374761393) +
      Math.imul(y, 668265263) +
      Math.imul(s, 1274126177)) |
    0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

const md = (a: number, n: number) => ((a % n) + n) % n;

function noise(u: number, v: number, fx: number, fy: number, s: number): number {
  const x = u * fx;
  const y = v * fy;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  let tx = x - x0;
  let ty = y - y0;
  tx = tx * tx * (3 - 2 * tx);
  ty = ty * ty * (3 - 2 * ty);
  const xa = md(x0, fx);
  const xb = md(x0 + 1, fx);
  const ya = md(y0, fy);
  const yb = md(y0 + 1, fy);
  return mix(
    mix(hs(xa, ya, s), hs(xb, ya, s), tx),
    mix(hs(xa, yb, s), hs(xb, yb, s), tx),
    ty,
  );
}

function fbm(u: number, v: number, f: number, oct: number, s: number): number {
  let a = 0.5;
  let sum = 0;
  let n = 0;
  let k = 1;
  for (let i = 0; i < oct; i++) {
    sum += a * noise(u, v, f * 2 * k, f * k, s + i);
    n += a;
    a *= 0.5;
    k *= 2;
  }
  return sum / n;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function paint(
  fn: (u: number, v: number, out: [number, number, number, number]) => void,
  w = 512,
  h = 256,
): HTMLCanvasElement {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const im = ctx.createImageData(w, h);
  const d = im.data;
  const o: [number, number, number, number] = [0, 0, 0, 255];

  for (let j = 0; j < h; j++) {
    const v = j / h;
    for (let i = 0; i < w; i++) {
      o[3] = 255;
      fn(i / w, v, o);
      const p = (j * w + i) * 4;
      d[p] = o[0];
      d[p + 1] = o[1];
      d[p + 2] = o[2];
      d[p + 3] = o[3];
    }
  }
  ctx.putImageData(im, 0, 0);
  return c;
}

function addCraters(
  c: HTMLCanvasElement,
  n: number,
  seed: number,
  maxR: number,
  k: number,
) {
  const ctx = c.getContext('2d')!;
  const r = mulberry(seed);
  const W = c.width;
  const H = c.height;

  for (let i = 0; i < n; i++) {
    const R = 3 + Math.pow(r(), 3) * maxR;
    const px = r() * W;
    const py = H * 0.06 + r() * H * 0.88;
    for (const dx of [-W, 0, W]) {
      const cx = px + dx;
      if (cx + R < 0 || cx - R > W) continue;
      const g = ctx.createRadialGradient(cx, py, R * 0.2, cx, py, R);
      g.addColorStop(0, `rgba(0,0,0,${0.35 * k})`);
      g.addColorStop(0.75, `rgba(0,0,0,${0.12 * k})`);
      g.addColorStop(0.88, `rgba(255,255,255,${0.22 * k})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, py, R, 0, TAU);
      ctx.fill();
    }
  }
}

export interface PlanetTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
}

function toTexture(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

const textureCache = new Map<BodyId, PlanetTextureSet>();

export function getPlanetTextures(id: BodyId): PlanetTextureSet {
  const cached = textureCache.get(id);
  if (cached) return cached;

  let albedoCanvas: HTMLCanvasElement;
  let bumpCanvas: HTMLCanvasElement;
  let roughCanvas: HTMLCanvasElement;
  let cloudCanvas: HTMLCanvasElement | undefined;

  if (id === 'miller') {
    albedoCanvas = paint((u, v, o) => {
      const swell = fbm(u, v, 8, 5, 101);
      const waveRidge = sstep(
        0.62,
        0.78,
        Math.abs(Math.sin((u * 14 + swell * 1.4) * Math.PI)),
      );
      const deep = [12, 34, 68];
      const mid = [28, 76, 124];
      const foam = [195, 224, 246];
      for (let i = 0; i < 3; i++) {
        let c = mix(deep[i], mid[i], sstep(0.25, 0.75, swell));
        c = mix(c, foam[i], waveRidge * 0.72);
        o[i] = c;
      }
    });

    bumpCanvas = paint((u, v, o) => {
      const swell = fbm(u, v, 8, 5, 101);
      const wave = sstep(
        0.55,
        0.82,
        Math.abs(Math.sin((u * 14 + swell * 1.4) * Math.PI)),
      );
      const val = Math.round((swell * 0.4 + wave * 0.6) * 255);
      o[0] = o[1] = o[2] = val;
    });

    roughCanvas = paint((u, v, o) => {
      const swell = fbm(u, v, 8, 4, 101);
      const foam = sstep(
        0.65,
        0.8,
        Math.abs(Math.sin((u * 14 + swell * 1.4) * Math.PI)),
      );
      // Specular water = low roughness (45), frothy wave crests = higher roughness (190)
      const val = Math.round(mix(42, 195, foam));
      o[0] = o[1] = o[2] = val;
    });

    cloudCanvas = paint((u, v, o) => {
      o[0] = 215;
      o[1] = 230;
      o[2] = 245;
      o[3] = sstep(0.52, 0.76, fbm(u, v, 5, 5, 109)) * 185;
    });
  } else if (id === 'mann') {
    albedoCanvas = paint((u, v, o) => {
      const ridge = fbm(u, v, 6, 6, 202);
      const crevasse = sstep(0.32, 0.56, fbm(u, v, 14, 4, 205));
      const shadowIce = [126, 148, 174];
      const brightIce = [234, 242, 250];
      for (let i = 0; i < 3; i++) {
        o[i] = mix(shadowIce[i], brightIce[i], ridge * 0.7 + crevasse * 0.3);
      }
    });

    bumpCanvas = paint((u, v, o) => {
      const ridge = fbm(u, v, 6, 6, 202);
      const crevasse = fbm(u, v, 16, 4, 205);
      const val = Math.round(clamp(ridge * 0.65 + crevasse * 0.35, 0, 1) * 255);
      o[0] = o[1] = o[2] = val;
    });

    roughCanvas = paint((u, v, o) => {
      const glint = fbm(u, v, 10, 4, 202);
      const val = Math.round(mix(90, 215, glint));
      o[0] = o[1] = o[2] = val;
    });

    cloudCanvas = paint((u, v, o) => {
      o[0] = 236;
      o[1] = 242;
      o[2] = 248;
      o[3] = sstep(0.42, 0.68, fbm(u, v, 4, 5, 211)) * 230;
    });
  } else if (id === 'edmunds') {
    albedoCanvas = paint((u, v, o) => {
      const h = fbm(u, v, 4, 6, 303);
      const dunes = fbm(u, v, 12, 4, 307);
      const canyon = [132, 82, 48];
      const desert = [212, 162, 104];
      const highland = [236, 204, 158];
      for (let i = 0; i < 3; i++) {
        let col = mix(canyon[i], desert[i], sstep(0.25, 0.62, h));
        col = mix(col, highland[i], sstep(0.62, 0.85, h * 0.6 + dunes * 0.4));
        o[i] = col;
      }
    });
    addCraters(albedoCanvas, 45, 313, 22, 0.55);

    bumpCanvas = paint((u, v, o) => {
      const h = fbm(u, v, 4, 6, 303);
      const dunes = fbm(u, v, 14, 4, 307);
      const val = Math.round(clamp(h * 0.6 + dunes * 0.4, 0, 1) * 255);
      o[0] = o[1] = o[2] = val;
    });
    addCraters(bumpCanvas, 45, 313, 22, 0.85);

    roughCanvas = paint((u, v, o) => {
      const h = fbm(u, v, 6, 4, 303);
      const val = Math.round(mix(165, 240, h));
      o[0] = o[1] = o[2] = val;
    });

    cloudCanvas = paint((u, v, o) => {
      o[0] = 252;
      o[1] = 244;
      o[2] = 232;
      o[3] = sstep(0.58, 0.8, fbm(u, v, 4, 4, 319)) * 165;
    });
  } else {
    // Pantagruel neutron star
    albedoCanvas = paint((u, v, o) => {
      const n = fbm(u, v, 6, 5, 404);
      const m = fbm(u, v, 16, 3, 409);
      const t = sstep(0.28, 0.76, n * 0.65 + m * 0.35);
      o[0] = mix(175, 255, t);
      o[1] = mix(205, 245, t);
      o[2] = 255;
    }, 512, 256);

    bumpCanvas = paint((u, v, o) => {
      o[0] = o[1] = o[2] = 128;
    }, 128, 64);

    roughCanvas = paint((u, v, o) => {
      o[0] = o[1] = o[2] = 200;
    }, 128, 64);
  }

  const result: PlanetTextureSet = {
    map: toTexture(albedoCanvas, true),
    bumpMap: toTexture(bumpCanvas, false),
    roughnessMap: toTexture(roughCanvas, false),
    cloudMap: cloudCanvas ? toTexture(cloudCanvas, true) : undefined,
  };

  textureCache.set(id, result);
  return result;
}
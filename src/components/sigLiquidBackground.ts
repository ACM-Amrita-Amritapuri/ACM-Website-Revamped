import * as THREE from "three";

const MAX_RIPPLES = 6;

const LIQUID_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const LIQUID_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;

  uniform sampler2D uTexture;
  uniform float uTexAspect;
  uniform float uTexReady;
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uMouseUv;
  uniform vec2 uMouseVel;
  uniform float uHover;
  uniform float uDisturb;
  uniform float uHasRipples;
  uniform float uReducedMotion;
  uniform vec4 uRipples[${MAX_RIPPLES}];

  varying vec2 vUv;

  const mat2 OCTAVE_ROT = mat2(0.80, -0.60, 0.60, 0.80);

  vec2 rotate2d(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm2(vec2 p) {
    float v = 0.60 * noise(p);
    p = OCTAVE_ROT * p * 2.06 + vec2(13.1, 7.7);
    v += 0.40 * noise(p);
    return v;
  }

  void main() {
    if (uTexReady < 0.5) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float aspect = max(uResolution.x, 1.0) / max(uResolution.y, 1.0);
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 2.25;
    vec2 mPos = (uMouseUv - 0.5) * vec2(aspect, 1.0) * 2.25;
    float distCenter = length(p);
    vec2 radialDir = distCenter > 0.0001 ? p / distCenter : vec2(0.0);

    // 1. Scroll-driven Ball -> Burst -> Full Liquid Marble evolution (reversible)
    float s = clamp(uScroll, 0.0, 1.0);
    float burst = smoothstep(0.04, 0.88, s);
    float postBurst = smoothstep(0.55, 1.0, s);

    float flowAngle = s * 0.95 - 0.18;
    vec2 scrollDrift = vec2(
      sin(s * 3.14159265) * 0.34 + postBurst * 0.42,
      cos(s * 2.65) * 0.28 - postBurst * 0.30
    );

    // 2. Local mouse-driven deformation & water ripples
    vec2 mouseDisp = vec2(0.0);
    vec2 rippleGrad = vec2(0.0);

    if (uReducedMotion < 0.5 && (uHover > 0.005 || uDisturb > 0.002 || uHasRipples > 0.5)) {
      vec2 mDiff = p - mPos;
      float mDist = length(mDiff);
      vec2 mDir = mDist > 0.0001 ? mDiff / mDist : vec2(0.0);

      float localMask = exp(-mDist * mDist * 1.55);
      vec2 tangent = vec2(-mDir.y, mDir.x);

      mouseDisp += -uMouseVel * localMask * 2.8;
      mouseDisp += tangent * localMask * uDisturb * 0.24;
      mouseDisp += mDir * sin(mDist * 7.5 - uTime * 3.6) * localMask * (0.025 * uHover + 0.05 * uDisturb);
      rippleGrad += mDir * cos(mDist * 7.5 - uTime * 3.6) * localMask * (0.20 * uHover + 0.35 * uDisturb);

      if (uHasRipples > 0.5) {
        for (int i = 0; i < ${MAX_RIPPLES}; i++) {
          vec4 rp = uRipples[i];
          if (rp.w > 0.001) {
            float age = uTime - rp.z;
            if (age > 0.0 && age < 2.2) {
              vec2 rPos = (rp.xy - 0.5) * vec2(aspect, 1.0) * 2.25;
              vec2 diff = p - rPos;
              float d = length(diff);
              vec2 dir = d > 0.0001 ? diff / d : vec2(0.0);

              float radius = age * 0.85;
              float distFromWave = d - radius;
              float ringEnv = exp(-distFromWave * distFromWave * 22.0) * exp(-age * 1.45);
              float wave = sin(distFromWave * 16.0) * ringEnv * rp.w;
              float slope = cos(distFromWave * 16.0) * ringEnv * rp.w;

              mouseDisp += dir * wave * 0.055;
              rippleGrad += dir * slope * 0.65;
            }
          }
        }
      }
    }

    // 3. Fluid UV warping over the authentic acrylic-marbling reference texture
    float ballScale = mix(1.45, 0.68, burst);
    vec2 outflow = -radialDir * (burst * 0.55 + postBurst * 0.18);
    vec2 pBase = rotate2d(p * ballScale, flowAngle + distCenter * 0.18 * burst) + outflow + scrollDrift + mouseDisp;

    // Gentle organic fluid-acrylic flow warp (keeps fine-grained details intact, breaks up any seam)
    float warpPhase = s * 2.2;
    vec2 fluidWarp = vec2(
      fbm2(pBase * 1.15 + vec2(warpPhase, -warpPhase * 0.6)) - 0.5,
      fbm2(pBase * 1.15 + vec2(4.7 - warpPhase * 0.5, 2.3 + warpPhase)) - 0.5
    ) * 0.34;

    vec2 texCoord = (pBase + fluidWarp) * vec2(1.0 / max(0.25, uTexAspect), 1.0) * 0.42 + vec2(0.5, 0.5);
    vec3 col = texture2D(uTexture, texCoord).rgb;

    // Subtle non-metallic ripple shading when water ripples move
    float rippleEnergy = clamp(length(rippleGrad), 0.0, 1.0);
    col *= 1.0 + (rippleGrad.x * 0.04 + rippleGrad.y * 0.06) * rippleEnergy;

    // 4. Ball containment -> radial burst mask
    float burstField = fbm2(p * 1.6 + vec2(s * 1.8, -s * 1.2));
    float burstTurbulence = (burstField - 0.5) * (0.16 + 0.92 * burst);
    float radius = mix(0.44, 3.65, pow(burst, 1.15));
    float edgeSoftness = mix(0.18, 0.72, burst);
    float containMask = 1.0 - smoothstep(radius * 0.52, radius + edgeSoftness, distCenter - burstTurbulence);

    // Subtle soft glow rim around the initial ball before it bursts
    float ballRim = exp(-pow((distCenter - 0.44) * 5.2, 2.0)) * (1.0 - burst) * 0.16;
    col += vec3(0.84, 0.52, 0.68) * ballRim;

    // Keep the center behind the 2x2 SIG cards calm & readable once burst outward,
    // and progressively drain saturation & brightness like a black hole sucking the color out as scroll progresses.
    float drain = smoothstep(0.18, 0.96, s);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(luma * 0.62), drain * 0.80);

    float voidPull = 1.0 - (1.0 - smoothstep(0.0, 1.15, distCenter)) * drain * 0.68;
    float centerReadability = mix(
      0.95,
      mix(0.36, 0.86, smoothstep(0.16, 1.08, length(p * vec2(0.54, 0.70)))),
      burst
    );
    float edgeVignette = 1.0 - smoothstep(1.38, 2.6, length(p * vec2(0.75, 1.0)));

    col *= centerReadability * voidPull * mix(1.0, 0.44, drain) * (0.76 + 0.24 * edgeVignette);
    float translucency = mix(0.78, 0.34, drain);
    float alpha = clamp(containMask + ballRim, 0.0, 1.0) * translucency;

    gl_FragColor = vec4(col, alpha);
  }
`;

export interface SigLiquidBackgroundController {
  resize: (width: number, height: number) => void;
  update: (params: { timeSec: number; scrollProgress: number; reducedMotion: boolean }) => boolean;
  handlePointerMove: (uvX: number, uvY: number) => void;
  handlePointerLeave: () => void;
  dispose: () => void;
}

/**
 * Mounts the scroll-driven (ball-to-burst fluid acrylic marbling) and
 * mouse-interactive WebGL background behind the SIG ribbon stage.
 */
export function createSigLiquidBackground(
  canvas: HTMLCanvasElement,
  imageUrl = "/sigs/sigs-acrylic-marble.webp",
  onTextureLoad?: () => void,
): SigLiquidBackgroundController | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  } catch {
    return null;
  }

  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0.5, 0.5, -10, 0));
  let rippleCursor = 0;
  let lastSpawnUv = { x: 0.5, y: 0.5 };
  let lastSpawnTime = -1;
  let latestTimeSec = 0;

  let targetHover = 0;
  let hover = 0;
  let disturb = 0;
  const targetMouseUv = new THREE.Vector2(0.5, 0.5);
  const smoothMouseUv = new THREE.Vector2(0.5, 0.5);
  const mouseVel = new THREE.Vector2(0, 0);

  let dirty = true;
  let lastScroll = -1;
  let disposed = false;

  const uniforms = {
    uTexture: { value: null as THREE.Texture | null },
    uTexAspect: { value: 221 / 399 },
    uTexReady: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uMouseUv: { value: new THREE.Vector2(0.5, 0.5) },
    uMouseVel: { value: new THREE.Vector2(0, 0) },
    uHover: { value: 0 },
    uDisturb: { value: 0 },
    uHasRipples: { value: 0 },
    uReducedMotion: { value: 0 },
    uRipples: { value: ripples },
  };

  const texture = new THREE.TextureLoader().load(imageUrl, (loadedTex) => {
    if (disposed) return;
    const img = (loadedTex ?? texture)?.image as { width?: number; height?: number } | undefined;
    if (img?.width && img?.height) {
      uniforms.uTexAspect.value = img.width / img.height;
    }
    uniforms.uTexReady.value = 1;
    dirty = true;
    onTextureLoad?.();
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.MirroredRepeatWrapping;
  texture.wrapT = THREE.MirroredRepeatWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  uniforms.uTexture.value = texture;

  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    vertexShader: LIQUID_VERTEX_SHADER,
    fragmentShader: LIQUID_FRAGMENT_SHADER,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const spawnRipple = (uvX: number, uvY: number, strength: number) => {
    const slot = ripples[rippleCursor];
    if (slot) {
      slot.set(uvX, uvY, latestTimeSec, strength);
    }
    rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
    dirty = true;
  };

  return {
    resize(width: number, height: number) {
      const safeW = Math.max(1, width);
      const safeH = Math.max(1, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
      renderer.setSize(safeW, safeH, false);
      uniforms.uResolution.value.set(safeW, safeH);
      dirty = true;
    },

    handlePointerMove(uvX: number, uvY: number) {
      const clampedX = Math.min(1, Math.max(0, uvX));
      const clampedY = Math.min(1, Math.max(0, uvY));

      if (targetHover === 0) {
        smoothMouseUv.set(clampedX, clampedY);
        spawnRipple(clampedX, clampedY, 0.8);
        lastSpawnUv = { x: clampedX, y: clampedY };
        lastSpawnTime = latestTimeSec;
      }

      targetHover = 1;
      targetMouseUv.set(clampedX, clampedY);

      const dist = Math.hypot(clampedX - lastSpawnUv.x, clampedY - lastSpawnUv.y);
      const dt = latestTimeSec - lastSpawnTime;
      if (dist > 0.025 || (dist > 0.006 && dt > 0.14)) {
        const strength = Math.min(1.2, 0.5 + dist * 6.0);
        spawnRipple(clampedX, clampedY, strength);
        lastSpawnUv = { x: clampedX, y: clampedY };
        lastSpawnTime = latestTimeSec;
      }
      disturb = Math.min(1.0, disturb + Math.min(0.45, dist * 4.5));
      dirty = true;
    },

    handlePointerLeave() {
      targetHover = 0;
      dirty = true;
    },

    update({ timeSec, scrollProgress, reducedMotion }) {
      latestTimeSec = timeSec;

      const prevX = smoothMouseUv.x;
      const prevY = smoothMouseUv.y;
      smoothMouseUv.x += (targetMouseUv.x - smoothMouseUv.x) * 0.14;
      smoothMouseUv.y += (targetMouseUv.y - smoothMouseUv.y) * 0.14;

      const vx = smoothMouseUv.x - prevX;
      const vy = smoothMouseUv.y - prevY;
      mouseVel.x += (vx - mouseVel.x) * 0.22;
      mouseVel.y += (vy - mouseVel.y) * 0.22;

      disturb *= 0.94;
      if (disturb < 0.002) disturb = 0;

      hover += (targetHover - hover) * 0.08;
      if (targetHover === 0 && hover < 0.004) hover = 0;

      let hasActiveRipples = false;
      for (let i = 0; i < MAX_RIPPLES; i++) {
        const rp = ripples[i];
        if (rp && rp.w > 0.001 && timeSec - rp.z < 2.2) {
          hasActiveRipples = true;
          break;
        }
      }

      const scrollMoved = Math.abs(scrollProgress - lastScroll) > 0.0002;
      const mouseActive =
        !reducedMotion &&
        (hover > 0.004 ||
          disturb > 0.002 ||
          hasActiveRipples ||
          Math.abs(vx) > 0.0001 ||
          Math.abs(vy) > 0.0001);

      if (!dirty && !scrollMoved && !mouseActive) {
        return false;
      }

      uniforms.uTime.value = timeSec;
      uniforms.uScroll.value = scrollProgress;
      uniforms.uMouseUv.value.copy(smoothMouseUv);
      uniforms.uMouseVel.value.copy(mouseVel);
      uniforms.uHover.value = hover;
      uniforms.uDisturb.value = disturb;
      uniforms.uHasRipples.value = hasActiveRipples ? 1 : 0;
      uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;

      renderer.render(scene, camera);
      dirty = false;
      lastScroll = scrollProgress;
      return mouseActive;
    },

    dispose() {
      disposed = true;
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
    },
  };
}

export const AURORA_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const AURORA_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uRibs;
  uniform float uPortrait;
  uniform float uIntro;
  uniform float uFocusX;
  uniform float uFocusStrength;
  uniform vec3 uFocusColor;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Flowing multi-ribbon boreal aurora field behind the fluted optical grating
  vec3 borealField(vec2 uv, float t, vec2 m, float portrait) {
    float baseShift = mix(0.0, 0.045, portrait);

    float w1 = (0.45 + baseShift)
             + 0.088 * sin(uv.x * 3.25 + t * 0.28 - m.x * 0.36)
             + 0.042 * cos(uv.x * 6.40 - t * 0.19);

    float w2 = (0.58 + baseShift)
             + 0.072 * cos(uv.x * 2.55 - t * 0.23 + m.x * 0.28)
             + 0.034 * sin(uv.x * 5.20 + t * 0.15);

    float d1 = uv.y - w1;
    float d2 = uv.y - w2;

    // Crisp lower magnetic curtain edge with feathery upward decay
    float b1 = smoothstep(-0.055, 0.045, d1) * exp(-max(d1, 0.0) * mix(4.0, 3.3, portrait));
    float b2 = smoothstep(-0.065, 0.055, d2) * exp(-max(d2, 0.0) * mix(3.5, 2.9, portrait));

    // Restrained Nordic palette: glacier-teal, warm pearl, slate-indigo, dusty plum
    vec3 teal      = vec3(0.37, 0.65, 0.61);
    vec3 warmPearl = vec3(0.67, 0.57, 0.49);
    vec3 duskBlue  = vec3(0.29, 0.40, 0.64);
    vec3 violet    = vec3(0.47, 0.34, 0.54);

    vec3 c1 = mix(mix(teal, warmPearl, smoothstep(0.10, 0.90, uv.x)), duskBlue, smoothstep(0.0, 0.26, d1));
    vec3 c2 = mix(duskBlue, violet, smoothstep(0.0, 0.28, d2));

    // Optical color-temperature resonance tied to focused portal channel
    float focusEnv = exp(-abs(uv.x - uFocusX) * mix(3.6, 2.4, portrait)) * uFocusStrength;
    c1 = mix(c1, uFocusColor, focusEnv * 0.66);

    float xEnv = smoothstep(0.0, 0.22, uv.x) * smoothstep(1.0, 0.78, uv.x);
    vec3 res = (c1 * b1 * 0.58 + c2 * b2 * 0.45) * (0.48 + 0.52 * xEnv);

    // Subtle luminous vertical shaft descending through the grating toward the focused portal
    float shaftWidth = mix(6.2, 4.2, portrait);
    float colShaft = exp(-abs(uv.x - uFocusX) * shaftWidth)
                   * smoothstep(0.16, 0.48, uv.y)
                   * exp(-max(uv.y - 0.50, 0.0) * 3.0);
    res += uFocusColor * colShaft * uFocusStrength * 0.30;

    return res;
  }

  void main() {
    // Optical lens zoom-settle during the 1.5s intro (1.12x -> 1.0x)
    float introZoom = mix(1.12, 1.0, uIntro);
    vec2 uv = (vUv - vec2(0.5, 0.48)) / introZoom + vec2(0.5, 0.48);

    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (uv - vec2(0.5, 0.5)) * vec2(aspect, 1.0);
    vec3 baseDark = vec3(0.0235, 0.0275, 0.0392); // #06070A

    // Calm deep polar night zenith gradient
    vec3 col = mix(vec3(0.030, 0.038, 0.056), vec3(0.015, 0.019, 0.031), smoothstep(0.24, 0.96, uv.y));

    // Architectural vertical fluted optical grating (adaptive rib count for crispness on mobile & 4K)
    float flute = fract(uv.x * uRibs + uMouse.x * 0.22);
    float curve = sin((flute - 0.5) * 3.14159265);

    // Optical defocus -> crisp focus: chromatic dispersion starts wider at t=0 and snaps into clarity
    float introSpread = mix(2.8, 1.0, uIntro);
    float dispScale = (0.85 * introSpread) / max(uRibs, 20.0);
    vec3 refr;
    refr.r = borealField(vec2(uv.x + curve * dispScale * 1.15, uv.y), uTime, uMouse, uPortrait).r;
    refr.g = borealField(vec2(uv.x + curve * dispScale * 0.85, uv.y), uTime, uMouse, uPortrait).g;
    refr.b = borealField(vec2(uv.x + curve * dispScale * 0.55, uv.y), uTime, uMouse, uPortrait).b;

    // Gentle exposure rise from deep dusk darkness into settled luminosity
    float introExposure = mix(0.22, 1.0, smoothstep(0.0, 0.92, uIntro));
    refr *= introExposure;

    float localFocus = exp(-abs(uv.x - uFocusX) * mix(5.8, 3.8, uPortrait)) * uFocusStrength;
    float luma = dot(refr, vec3(0.299, 0.587, 0.114));

    // Specular cylindrical glass bevel glint + gentle rib shading (fades in smoothly as focus locks)
    float ribGlint = pow(max(1.0 - abs(flute - 0.22) * 5.2, 0.0), 3.0);
    float ribShadow = mix(1.0, 0.87 + 0.13 * cos((flute - 0.5) * 6.2831853), uIntro);

    col += refr * ribShadow;
    col += vec3(0.86, 0.93, 0.96) * ribGlint * (luma * 0.30 + localFocus * 0.10) * uIntro;

    // Natural curved optical horizon arc — the sole horizontal boundary of the page
    float horizonBase = mix(0.295, 0.335, uPortrait);
    float curveCoeff  = mix(0.025, 0.055, uPortrait);
    float horizonY = horizonBase - curveCoeff * (p.x * p.x) + uMouse.y * 0.008;

    float horizonSharp = mix(26.0, mix(78.0, 62.0, uPortrait), uIntro);
    float hLine = exp(-abs(uv.y - horizonY) * horizonSharp);
    float hGlow = exp(-abs(uv.y - horizonY) * 18.0);
    vec3 horizonTint = mix(vec3(0.66, 0.78, 0.84), uFocusColor, localFocus * 0.72);
    col += horizonTint * (hLine * 0.20 + hGlow * 0.075) * introExposure;

    // Seamless grounding into obsidian dark shelf beneath the horizon arc
    col = mix(baseDark, col, smoothstep(horizonY - 0.095, horizonY + 0.045, uv.y));

    // Subtle analog film grain to eliminate digital banding
    float grain = hash(gl_FragCoord.xy + fract(uTime * 0.1));
    col += (grain - 0.5) * 0.015;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uIntro;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Gentle astronomical twinkle
    float twinkle = 0.74 + 0.26 * sin(uTime * (0.65 + fract(aPhase) * 1.1) + aPhase * 6.28318);
    // Fade smoothly near bottom horizon so stars stay strictly in the celestial vault
    float ndcY = gl_Position.y / max(gl_Position.w, 0.0001);
    float horizonFade = smoothstep(-0.18, 0.32, ndcY);

    vAlpha = twinkle * horizonFade * smoothstep(0.05, 0.95, uIntro);
    gl_PointSize = aSize * uPixelRatio * (5.2 / max(-mvPosition.z, 1.0));
  }
`;

export const STAR_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;

    // Crisp pinpoint core with ultra-soft subtle halo
    float core = smoothstep(0.26, 0.02, d);
    float halo = exp(-d * 7.5) * 0.35;
    float alpha = (core + halo) * vAlpha * 0.85;

    gl_FragColor = vec4(vColor, alpha);
  }
`;

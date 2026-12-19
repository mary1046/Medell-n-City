import * as THREE from 'three';

function seededRand(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return { c, ctx };
}

function setupTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  wrap: THREE.Wrapping = THREE.RepeatWrapping
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  asphaltNS: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture; rough: THREE.CanvasTexture };
  asphaltEW: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture; rough: THREE.CanvasTexture };
  asphaltPlain: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture };
  sidewalk: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture };
  curb: THREE.CanvasTexture;
  zebra: THREE.CanvasTexture;
  brickFacade: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture; emissive: THREE.CanvasTexture };
  midFacade: { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture };
  glassFacade: { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture };
  storefronts: THREE.CanvasTexture[];
  grass: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  teakWood: THREE.CanvasTexture;
  concretePlaza: THREE.CanvasTexture;
  billboards: THREE.CanvasTexture[];
  stopSign: THREE.CanvasTexture;
  speedSign: THREE.CanvasTexture;
  streetSign: (text: string) => THREE.CanvasTexture;
  plate: (text: string, isPublic?: boolean) => THREE.CanvasTexture;
  radialShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createTextureBundle(maxAnisotropy: number): TextureBundle {
  const all: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // --- Asphalt Builder (Colombian double-yellow center + worn lane stripes + aggregate) ---
  const buildAsphalt = (withLines: boolean, repeatY: number) => {
    const rnd = seededRand(withLines ? 101 : 202);
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const { c: rc, ctx: rctx } = makeCanvas(512, 512);

    ctx.fillStyle = '#2d323b';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = '#d4d4d4';
    rctx.fillRect(0, 0, 512, 512);

    // Subtle aggregate grain
    for (let i = 0; i < 24000; i++) {
      const x = rnd() * 512;
      const y = rnd() * 512;
      const v = 30 + Math.floor(rnd() * 38);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      const s = rnd() > 0.85 ? 3 : 2;
      ctx.fillRect(x, y, s, s);

      const bv = 85 + Math.floor(rnd() * 90);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 2, 2);
    }

    // Dark tire wear grooves
    if (withLines) {
      [92, 162, 350, 420].forEach((tx) => {
        const g = ctx.createLinearGradient(tx - 24, 0, tx + 24, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, 'rgba(10,12,16,0.34)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(tx - 24, 0, 48, 512);

        // Slightly smoother (shinier) tire polish in roughness map
        const rg = rctx.createLinearGradient(tx - 22, 0, tx + 22, 0);
        rg.addColorStop(0, 'rgba(0,0,0,0)');
        rg.addColorStop(0.5, 'rgba(90,90,90,0.45)');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        rctx.fillStyle = rg;
        rctx.fillRect(tx - 22, 0, 44, 512);
      });
    }

    // Asphalt patches & subtle damp spots
    for (let i = 0; i < 12; i++) {
      const px = rnd() * 440;
      const py = rnd() * 440;
      const pw = 32 + rnd() * 72;
      const ph = 24 + rnd() * 64;
      ctx.fillStyle = `rgba(22,26,32,${0.25 + rnd() * 0.25})`;
      ctx.fillRect(px, py, pw, ph);
      rctx.fillStyle = `rgba(110,110,110,${0.22 + rnd() * 0.25})`;
      rctx.fillRect(px, py, pw, ph);
    }

    // Micro tar cracks
    ctx.strokeStyle = 'rgba(12,14,18,0.68)';
    ctx.lineWidth = 1.6;
    bctx.strokeStyle = 'rgba(30,30,30,0.8)';
    bctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      let x = rnd() * 512;
      let y = rnd() * 512;
      ctx.beginPath();
      bctx.beginPath();
      ctx.moveTo(x, y);
      bctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (rnd() - 0.5) * 36;
        y += rnd() * 28;
        ctx.lineTo(x, y);
        bctx.lineTo(x, y);
      }
      ctx.stroke();
      bctx.stroke();
    }

    if (withLines) {
      // Shoulder gutter grime
      ctx.fillStyle = 'rgba(15,18,22,0.5)';
      ctx.fillRect(0, 0, 18, 512);
      ctx.fillRect(494, 0, 18, 512);

      // Crisp white edge lines
      ctx.fillStyle = 'rgba(241,245,249,0.92)';
      ctx.fillRect(20, 0, 9, 512);
      ctx.fillRect(483, 0, 9, 512);

      // Dashed white lane dividers
      ctx.fillStyle = 'rgba(241,245,249,0.82)';
      for (let y = 12; y < 512; y += 64) {
        ctx.fillRect(130, y, 6, 34);
        ctx.fillRect(376, y, 6, 34);
      }

      // Authentic Colombian double yellow center line
      ctx.fillStyle = '#eab308';
      ctx.fillRect(244, 0, 8, 512);
      ctx.fillRect(260, 0, 8, 512);

      // Subtle wear speckles across paint
      ctx.fillStyle = 'rgba(45,50,59,0.28)';
      for (let i = 0; i < 420; i++) {
        ctx.fillRect(240 + rnd() * 34, rnd() * 512, 2, 2);
      }
    }

    return {
      map: track(setupTex(c, true, maxAnisotropy, 1, repeatY)),
      bump: track(setupTex(bc, false, maxAnisotropy, 1, repeatY)),
      rough: track(setupTex(rc, false, maxAnisotropy, 1, repeatY)),
    };
  };

  const asphaltNS = buildAsphalt(true, 300);
  const asphaltEW = buildAsphalt(true, 150);
  const plain = buildAsphalt(false, 2);
  const asphaltPlain = { map: plain.map, bump: plain.bump };

  // --- Sidewalk Concrete Paving Slabs ---
  const buildSidewalk = () => {
    const rnd = seededRand(303);
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);

    ctx.fillStyle = '#b4b8bf';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#b0b0b0';
    bctx.fillRect(0, 0, 512, 512);

    // Individual concrete tiles with slight tone variation
    const tiles = 4;
    const ts = 512 / tiles;
    for (let gx = 0; gx < tiles; gx++) {
      for (let gy = 0; gy < tiles; gy++) {
        const tone = 166 + Math.floor(rnd() * 26);
        ctx.fillStyle = `rgb(${tone},${tone + 1},${tone - 1})`;
        ctx.fillRect(gx * ts + 4, gy * ts + 4, ts - 8, ts - 8);
        bctx.fillStyle = '#cccccc';
        bctx.fillRect(gx * ts + 4, gy * ts + 4, ts - 8, ts - 8);
      }
    }
    // Fine speckle noise
    for (let i = 0; i < 8000; i++) {
      const v = 135 + Math.floor(rnd() * 75);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 2, 2);
    }
    // Expansion joints
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 4;
    bctx.strokeStyle = '#252525';
    bctx.lineWidth = 5;
    for (let i = 0; i <= tiles; i++) {
      ctx.beginPath();
      ctx.moveTo(i * ts, 0);
      ctx.lineTo(i * ts, 512);
      ctx.moveTo(0, i * ts);
      ctx.lineTo(512, i * ts);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(i * ts, 0);
      bctx.lineTo(i * ts, 512);
      bctx.moveTo(0, i * ts);
      bctx.lineTo(512, i * ts);
      bctx.stroke();
    }

    return {
      map: track(setupTex(c, true, maxAnisotropy, 1, 20)),
      bump: track(setupTex(bc, false, maxAnisotropy, 1, 20)),
    };
  };
  const sidewalk = buildSidewalk();

  // --- Yellow & Dark Painted Colombian Curb ---
  const curbCanvas = makeCanvas(256, 64);
  for (let i = 0; i < 4; i++) {
    curbCanvas.ctx.fillStyle = i % 2 === 0 ? '#eab308' : '#333942';
    curbCanvas.ctx.fillRect(i * 64, 0, 64, 64);
  }
  curbCanvas.ctx.fillStyle = 'rgba(0,0,0,0.22)';
  curbCanvas.ctx.fillRect(0, 42, 256, 22);
  const curb = track(setupTex(curbCanvas.c, true, maxAnisotropy, 8, 1));

  // --- Zebra Crossing ---
  const zc = makeCanvas(256, 64);
  zc.ctx.fillStyle = '#2d323b';
  zc.ctx.fillRect(0, 0, 256, 64);
  zc.ctx.fillStyle = '#eef2f7';
  for (let i = 0; i < 8; i++) {
    zc.ctx.fillRect(i * 32 + 5, 4, 18, 56);
  }
  // Tire scuff across stripes
  zc.ctx.fillStyle = 'rgba(30,34,42,0.26)';
  zc.ctx.fillRect(55, 0, 24, 64);
  zc.ctx.fillRect(175, 0, 24, 64);
  const zebra = track(setupTex(zc.c, true, maxAnisotropy, 1, 1, THREE.ClampToEdgeWrapping));

  // --- Iconic Medellín Terracotta Brick Facade (Ladrillo Paisa) ---
  const buildBrickFacade = () => {
    const rnd = seededRand(404);
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const { c: ec, ctx: ectx } = makeCanvas(512, 512);

    ctx.fillStyle = '#9a4326';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#909090';
    bctx.fillRect(0, 0, 512, 512);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 512, 512);

    // Brick courses
    for (let y = 0; y < 512; y += 8) {
      const offset = (y / 8) % 2 === 0 ? 0 : 12;
      for (let x = -12; x < 524; x += 24) {
        const rr = 148 + Math.floor(rnd() * 32);
        const gg = 62 + Math.floor(rnd() * 20);
        const bb = 36 + Math.floor(rnd() * 14);
        ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        ctx.fillRect(x + offset, y, 22, 6.5);
        bctx.fillStyle = '#cccccc';
        bctx.fillRect(x + offset, y, 22, 6.5);
      }
    }

    // Concrete floor slabs & Medellín residential balconies
    const rows = 8;
    const cols = 4;
    const rh = 512 / rows;
    const cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      // Subtle floor slab shadow & ledge
      ctx.fillStyle = '#c5beb4';
      ctx.fillRect(0, y, 512, 8);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y + 8, 512, 4);
      bctx.fillStyle = '#f0f0f0';
      bctx.fillRect(0, y, 512, 8);
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const lit = rnd() > 0.84;
        const winGrad = ctx.createLinearGradient(0, y + 14, 0, y + rh - 10);
        winGrad.addColorStop(0, '#1e3044');
        winGrad.addColorStop(0.55, '#2b4159');
        winGrad.addColorStop(1, '#121d2b');
        ctx.fillStyle = winGrad;
        ctx.fillRect(x + 14, y + 14, cw - 28, rh - 22);
        // Subtle curtain / interior depth
        if (rnd() > 0.45) {
          ctx.fillStyle = 'rgba(210,205,195,0.16)';
          ctx.fillRect(x + 16, y + 16, (cw - 32) * 0.42, rh - 26);
        }
        // Only put warm emissive in emissiveMap (for night!) so daylight stays realistic
        if (lit) {
          ectx.fillStyle = rnd() > 0.5 ? '#d97706' : '#f5c76b';
          ectx.fillRect(x + 16, y + 16, cw - 32, rh - 26);
        }
        // Recessed diagonal sky reflection
        ctx.fillStyle = 'rgba(186,216,242,0.18)';
        ctx.beginPath();
        ctx.moveTo(x + 14, y + 14);
        ctx.lineTo(x + 54, y + 14);
        ctx.lineTo(x + 28, y + rh - 8);
        ctx.lineTo(x + 14, y + rh - 8);
        ctx.closePath();
        ctx.fill();
        // Dark aluminum mullion + balcony glass railing
        ctx.strokeStyle = '#3f4752';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 14, y + 14, cw - 28, rh - 22);
        ctx.beginPath();
        ctx.moveTo(x + cw / 2, y + 14);
        ctx.lineTo(x + cw / 2, y + rh - 8);
        ctx.stroke();
        ctx.fillStyle = '#aba398';
        ctx.fillRect(x + 10, y + rh - 18, cw - 20, 10);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(x + 10, y + rh - 8, cw - 20, 4);
        bctx.fillStyle = '#303030';
        bctx.fillRect(x + 14, y + 14, cw - 28, rh - 22);
      }
    }

    // Subtle ground-level ambient occlusion dirt gradient
    const ao = ctx.createLinearGradient(0, 420, 0, 512);
    ao.addColorStop(0, 'rgba(0,0,0,0)');
    ao.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = ao;
    ctx.fillRect(0, 420, 512, 92);

    return {
      map: track(setupTex(c, true, maxAnisotropy)),
      bump: track(setupTex(bc, false, maxAnisotropy)),
      emissive: track(setupTex(ec, true, maxAnisotropy)),
    };
  };
  const brickFacade = buildBrickFacade();

  // --- Mid-rise Stucco Facade (Muted warm architectural concrete) ---
  const buildMidFacade = () => {
    const rnd = seededRand(505);
    const { c, ctx } = makeCanvas(512, 512);
    const { c: ec, ctx: ectx } = makeCanvas(512, 512);

    ctx.fillStyle = '#d7d1c8';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const tone = 198 + Math.floor(rnd() * 28);
      ctx.fillStyle = `rgba(${tone},${tone - 4},${tone - 10},0.35)`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 3, 3);
    }
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const cols = 6;
    const rh = 512 / rows;
    const cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, y, 512, 5);
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const lit = rnd() > 0.85;
        const wg = ctx.createLinearGradient(0, y + 14, 0, y + rh - 8);
        wg.addColorStop(0, '#1f3347');
        wg.addColorStop(0.5, '#344c63');
        wg.addColorStop(1, '#182430');
        ctx.fillStyle = wg;
        ctx.fillRect(x + 10, y + 14, cw - 20, rh - 22);
        if (lit) {
          ectx.fillStyle = '#eab308';
          ectx.fillRect(x + 12, y + 16, cw - 24, rh - 26);
        }
        // Subtle diagonal sheen
        ctx.fillStyle = 'rgba(200,226,245,0.22)';
        ctx.fillRect(x + 12, y + 16, cw - 24, 10);
        // Sill & shadow
        ctx.fillStyle = '#b4aca0';
        ctx.fillRect(x + 8, y + rh - 10, cw - 16, 4);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 10, y + 14, cw - 20, rh - 22);
      }
    }
    return {
      map: track(setupTex(c, true, maxAnisotropy)),
      emissive: track(setupTex(ec, true, maxAnisotropy)),
    };
  };
  const midFacade = buildMidFacade();

  // --- El Poblado Glass Curtain Tower (Realistic steel/blue skyscraper) ---
  const buildGlassFacade = () => {
    const rnd = seededRand(606);
    const { c, ctx } = makeCanvas(512, 512);
    const { c: ec, ctx: ectx } = makeCanvas(512, 512);

    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#173652');
    bg.addColorStop(0.35, '#2b597e');
    bg.addColorStop(0.68, '#1b3e5e');
    bg.addColorStop(1, '#0e2236');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 512, 512);

    const rows = 16;
    const cols = 10;
    const rh = 512 / rows;
    const cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, r * rh, 512, 4);
      for (let col = 0; col < cols; col++) {
        const lit = rnd() > 0.82;
        const x = col * cw;
        const y = r * rh;
        // Subtle blue-slate curtain wall variation (no garish yellow checkerboards in daylight!)
        const tint = rnd();
        ctx.fillStyle =
          tint > 0.72 ? '#3b6a91' : tint > 0.4 ? '#285073' : tint > 0.16 ? '#1f415e' : '#163148';
        ctx.fillRect(x + 3, y + 5, cw - 6, rh - 7);
        // Subtle interior ceiling band
        ctx.fillStyle = 'rgba(220,238,255,0.12)';
        ctx.fillRect(x + 4, y + 6, cw - 8, 5);
        if (lit) {
          ectx.fillStyle = rnd() > 0.45 ? '#60a5fa' : '#f5c76b';
          ectx.fillRect(x + 4, y + 6, cw - 8, rh - 9);
        }
      }
    }
    // Broad diagonal sky reflection streak across entire tower face
    const sheen = ctx.createLinearGradient(0, 0, 512, 512);
    sheen.addColorStop(0.2, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.45, 'rgba(210,235,255,0.14)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 512, 512);

    return {
      map: track(setupTex(c, true, maxAnisotropy)),
      emissive: track(setupTex(ec, true, maxAnisotropy)),
    };
  };
  const glassFacade = buildGlassFacade();

  // --- Vibrant Colombian Ground-Floor Storefronts ---
  const storefrontConfigs = [
    { name: 'PANADERÍA PAISA', bg: '#7f1d1d', awning: '#dc2626', accent: '#fef08a' },
    { name: 'TIENDA DE BARRIO', bg: '#14532d', awning: '#16a34a', accent: '#ffffff' },
    { name: 'CAFÉ DE ANTIOQUIA', bg: '#451a03', awning: '#b45309', accent: '#fde68a' },
    { name: 'FARMACIA CENTRAL', bg: '#1e3a8a', awning: '#2563eb', accent: '#e0f2fe' },
    { name: 'AREPERA LA 10', bg: '#713f12', awning: '#eab308', accent: '#111827' },
    { name: 'TALLER & MOTOS', bg: '#1f2937', awning: '#f97316', accent: '#f8fafc' },
  ];
  const storefronts = storefrontConfigs.map((cfg) => {
    const { c, ctx } = makeCanvas(512, 160);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, 512, 160);

    // Signboard
    ctx.fillStyle = cfg.bg;
    ctx.fillRect(0, 0, 512, 54);
    ctx.fillStyle = cfg.accent;
    ctx.font = 'bold 34px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.name, 256, 28);

    // Striped awning
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? cfg.awning : '#f8fafc';
      ctx.fillRect(x, 54, 32, 22);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 74, 512, 10);

    // Rolled metal shutter + glowing window
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(28, 86, 200, 68);
    ctx.fillStyle = 'rgba(253,230,138,0.28)';
    ctx.fillRect(36, 94, 184, 52);

    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(260, 86, 224, 68);
    ctx.fillStyle = '#6b7280';
    for (let y = 92; y < 152; y += 8) {
      ctx.fillRect(260, y, 224, 2);
    }

    return track(setupTex(c, true, maxAnisotropy, 1, 1, THREE.ClampToEdgeWrapping));
  });

  // --- Valley Grass ---
  const grassCanvas = makeCanvas(512, 512);
  const grnd = seededRand(707);
  grassCanvas.ctx.fillStyle = '#3f6f35';
  grassCanvas.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const g = 88 + Math.floor(grnd() * 58);
    grassCanvas.ctx.fillStyle = `rgb(${40 + Math.floor(grnd() * 34)},${g},${32 + Math.floor(grnd() * 26)})`;
    grassCanvas.ctx.fillRect(grnd() * 512, grnd() * 512, 3, 3);
  }
  const grass = track(setupTex(grassCanvas.c, true, maxAnisotropy, 450, 450));

  // --- Río Medellín Water ---
  const waterCanvas = makeCanvas(512, 512);
  const wg = waterCanvas.ctx.createLinearGradient(0, 0, 512, 0);
  wg.addColorStop(0, '#0f3642');
  wg.addColorStop(0.5, '#1b6478');
  wg.addColorStop(1, '#0f3642');
  waterCanvas.ctx.fillStyle = wg;
  waterCanvas.ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 200; i++) {
    waterCanvas.ctx.fillStyle =
      i % 2 === 0 ? 'rgba(186,230,253,0.2)' : 'rgba(12,74,90,0.32)';
    waterCanvas.ctx.fillRect(
      grnd() * 512,
      grnd() * 512,
      4 + grnd() * 14,
      28 + grnd() * 64
    );
  }
  const water = track(setupTex(waterCanvas.c, true, maxAnisotropy, 1, 260));

  // --- Colombian Billboards ---
  const billboardData = [
    { bg: '#eab308', fg: '#111827', top: 'BIENVENIDO A', main: 'MEDELLÍN', sub: 'ETERNA PRIMAVERA' },
    { bg: '#15803d', fg: '#f8fafc', top: 'VIVE LA', main: 'FERIA FLORES', sub: 'ANTIOQUIA VIBRA' },
    { bg: '#1d4ed8', fg: '#fde047', top: 'CAFÉ DE', main: 'COLOMBIA', sub: '100% MONTAÑA PAISA' },
    { bg: '#b91c1c', fg: '#f8fafc', top: 'CULTURA', main: 'METRO MDE', sub: 'MOVILIDAD QUE NOS UNE' },
  ];
  const billboards = billboardData.map((b) => {
    const { c, ctx } = makeCanvas(512, 220);
    ctx.fillStyle = b.bg;
    ctx.fillRect(0, 0, 512, 220);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 210);
    ctx.fillStyle = b.fg;
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText(b.top, 256, 56);
    ctx.font = 'italic 800 76px "Barlow Condensed", sans-serif';
    ctx.fillText(b.main, 256, 130);
    ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(b.sub, 256, 178);
    return track(setupTex(c, true, maxAnisotropy, 1, 1, THREE.ClampToEdgeWrapping));
  });

  // --- PARE Stop Sign ---
  const sc = makeCanvas(256, 256);
  sc.ctx.clearRect(0, 0, 256, 256);
  const drawOct = (r: number, color: string) => {
    sc.ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = 128 + Math.cos(a) * r;
      const py = 128 + Math.sin(a) * r;
      if (i === 0) sc.ctx.moveTo(px, py);
      else sc.ctx.lineTo(px, py);
    }
    sc.ctx.closePath();
    sc.ctx.fillStyle = color;
    sc.ctx.fill();
  };
  drawOct(120, '#ffffff');
  drawOct(108, '#dc2626');
  sc.ctx.fillStyle = '#ffffff';
  sc.ctx.font = 'bold 76px "Barlow Condensed", sans-serif';
  sc.ctx.textAlign = 'center';
  sc.ctx.textBaseline = 'middle';
  sc.ctx.fillText('PARE', 128, 134);
  const stopSign = track(setupTex(sc.c, true, maxAnisotropy, 1, 1, THREE.ClampToEdgeWrapping));

  // --- Speed Limit 50 Sign ---
  const spc = makeCanvas(256, 256);
  spc.ctx.fillStyle = '#f8fafc';
  spc.ctx.beginPath();
  spc.ctx.arc(128, 128, 118, 0, Math.PI * 2);
  spc.ctx.fill();
  spc.ctx.strokeStyle = '#dc2626';
  spc.ctx.lineWidth = 24;
  spc.ctx.beginPath();
  spc.ctx.arc(128, 128, 100, 0, Math.PI * 2);
  spc.ctx.stroke();
  spc.ctx.fillStyle = '#0f172a';
  spc.ctx.font = 'bold 104px "Barlow Condensed", sans-serif';
  spc.ctx.textAlign = 'center';
  spc.ctx.textBaseline = 'middle';
  spc.ctx.fillText('50', 128, 134);
  const speedSign = track(setupTex(spc.c, true, maxAnisotropy, 1, 1, THREE.ClampToEdgeWrapping));

  // --- Street Sign Cache ---
  const streetCache = new Map<string, THREE.CanvasTexture>();
  const streetSign = (text: string) => {
    const existing = streetCache.get(text);
    if (existing) return existing;
    const { c, ctx } = makeCanvas(256, 64);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 34);
    const t = track(setupTex(c, true, maxAnisotropy, 1, 1, THREE.ClampToEdgeWrapping));
    streetCache.set(text, t);
    return t;
  };

  // --- Colombian License Plates (Yellow Private / White Public) ---
  const plateCache = new Map<string, THREE.CanvasTexture>();
  const plate = (text: string, isPublic = false) => {
    const key = `${text}_${isPublic}`;
    const existing = plateCache.get(key);
    if (existing) return existing;
    const { c, ctx } = makeCanvas(256, 128);
    ctx.fillStyle = isPublic ? '#f8fafc' : '#facc15';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 62px "Barlow Condensed", sans-serif';
    ctx.fillText(text, 128, 72);
    ctx.font = 'bold 18px "Chakra Petch", sans-serif';
    ctx.fillText('MEDELLÍN · COLOMBIA', 128, 108);
    const t = track(setupTex(c, true, maxAnisotropy, 1, 1, THREE.ClampToEdgeWrapping));
    plateCache.set(key, t);
    return t;
  };

  // --- Soft Radial Contact Shadow ---
  const rs = makeCanvas(128, 128);
  const rg = rs.ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  rg.addColorStop(0, 'rgba(0,0,0,0.68)');
  rg.addColorStop(0.65, 'rgba(0,0,0,0.28)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  rs.ctx.fillStyle = rg;
  rs.ctx.fillRect(0, 0, 128, 128);
  const radialShadow = track(setupTex(rs.c, true, maxAnisotropy, 1, 1, THREE.ClampToEdgeWrapping));

  // --- Teakwood Deck Planking (Realistic Yacht/Boat Deck) ---
  const tw = makeCanvas(256, 256);
  tw.ctx.fillStyle = '#8d5b34';
  tw.ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 24) {
    const shade = 128 + Math.floor(grnd() * 28);
    tw.ctx.fillStyle = `rgb(${shade},${Math.floor(shade * 0.65)},${Math.floor(shade * 0.36)})`;
    tw.ctx.fillRect(x + 2, 0, 20, 256);
    tw.ctx.fillStyle = '#2d1c10';
    tw.ctx.fillRect(x, 0, 2, 256);
  }
  const teakWood = track(setupTex(tw.c, true, maxAnisotropy, 1, 2));

  // --- Urban Concrete Plaza Tiles (Replaces bare green lawns between city buildings) ---
  const cp = makeCanvas(256, 256);
  cp.ctx.fillStyle = '#8e9399';
  cp.ctx.fillRect(0, 0, 256, 256);
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const t = 132 + Math.floor(grnd() * 26);
      cp.ctx.fillStyle = `rgb(${t},${t + 1},${t})`;
      cp.ctx.fillRect(gx * 64 + 3, gy * 64 + 3, 58, 58);
    }
  }
  for (let i = 0; i < 4000; i++) {
    const v = 100 + Math.floor(grnd() * 65);
    cp.ctx.fillStyle = `rgba(${v},${v},${v},0.25)`;
    cp.ctx.fillRect(grnd() * 256, grnd() * 256, 2, 2);
  }
  const concretePlaza = track(setupTex(cp.c, true, maxAnisotropy, 4, 4));

  return {
    asphaltNS,
    asphaltEW,
    asphaltPlain,
    sidewalk,
    curb,
    zebra,
    brickFacade,
    midFacade,
    glassFacade,
    storefronts,
    grass,
    water,
    teakWood,
    concretePlaza,
    billboards,
    stopSign,
    speedSign,
    streetSign,
    plate,
    radialShadow,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}

// ============================================================
// PROCEDURAL HUMAN PBR TEXTURES (FACE, SKIN, HAIR, CLOTHES, SHOES)
// ============================================================

export interface HumanAppearance {
  skinHex: string;
  hairHex: string;
  eyeHex: string;
  beard: boolean;
  shirtStyle: 'jersey_col' | 'jersey_verde' | 'polo_dark' | 'hoodie' | 'jacket_denim' | 'guayabera' | 'police_co';
  shirtHex: string;
  shirtAccent: string;
  pantsHex: string;
  shoeHex: string;
  shoeAccent: string;
  capHex?: string;
}

const humanTexCache = new Map<string, THREE.CanvasTexture>();

function getOrCreate(key: string, builder: () => HTMLCanvasElement, isColor = true) {
  const cached = humanTexCache.get(key);
  if (cached) return cached;
  const canvas = builder();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  humanTexCache.set(key, tex);
  return tex;
}

export function createFaceTexture(app: HumanAppearance): THREE.CanvasTexture {
  const key = `face_${app.skinHex}_${app.hairHex}_${app.eyeHex}_${app.beard}`;
  return getOrCreate(key, () => {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRand(app.skinHex.charCodeAt(1) * 99 + (app.beard ? 7 : 3));

    // Base skin
    ctx.fillStyle = app.skinHex;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle pore texture & skin tone variation
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(60,30,15,0.045)';
      ctx.fillRect(rnd() * 512, rnd() * 512, 2, 2);
    }

    // Sphere UV mapping: center of face sits at u=0.5 (x=256), v=0.5 (y=256)
    const cx = 256;
    const cy = 262;

    // Warm cheek blush & brow shading
    const cheekG = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    cheekG(cx - 46, cy + 16, 42, 'rgba(185,78,62,0.18)');
    cheekG(cx + 46, cy + 16, 42, 'rgba(185,78,62,0.18)');
    cheekG(cx, cy - 52, 62, 'rgba(255,235,215,0.14)'); // Forehead highlight
    cheekG(cx, cy - 10, 26, 'rgba(120,65,35,0.14)'); // Eye socket depth
    cheekG(cx - 32, cy - 16, 28, 'rgba(70,35,20,0.2)');
    cheekG(cx + 32, cy - 16, 28, 'rgba(70,35,20,0.2)');

    // Hairline shadow across top of head
    const topG = ctx.createLinearGradient(0, 0, 0, 175);
    topG.addColorStop(0, app.hairHex);
    topG.addColorStop(0.75, app.hairHex);
    topG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, 512, 175);

    // Sideburn fade
    ctx.fillStyle = 'rgba(20,16,14,0.35)';
    ctx.fillRect(cx - 108, 130, 18, 130);
    ctx.fillRect(cx + 90, 130, 18, 130);

    // Eyebrows
    const drawBrow = (side: number) => {
      ctx.save();
      ctx.translate(cx + side * 32, cy - 38);
      ctx.rotate(side * 0.08);
      ctx.fillStyle = app.hairHex;
      ctx.beginPath();
      ctx.moveTo(-22, 4);
      ctx.quadraticCurveTo(0, -8, 22, 3);
      ctx.quadraticCurveTo(0, 2, -22, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawBrow(-1);
    drawBrow(1);

    // Realistic Eyes (sclera, iris, pupil, eyelid, glint)
    const drawEye = (side: number) => {
      const ex = cx + side * 31;
      const ey = cy - 16;

      // Upper lid crease shadow
      ctx.strokeStyle = 'rgba(40,20,10,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, ey - 2, 17, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Sclera
      ctx.fillStyle = '#f4f1ec';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Iris
      ctx.fillStyle = app.eyeHex;
      ctx.beginPath();
      ctx.arc(ex, ey, 7.2, 0, Math.PI * 2);
      ctx.fill();

      // Pupil
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Specular highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 2.4, ey - 2.4, 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Upper lash line
      ctx.strokeStyle = '#18100d';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 17, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    };
    drawEye(-1);
    drawEye(1);

    // Nose bridge highlight & nostrils
    ctx.strokeStyle = 'rgba(255,240,220,0.28)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 14);
    ctx.lineTo(cx, cy + 16);
    ctx.stroke();

    cheekG(cx, cy + 20, 16, 'rgba(90,45,25,0.26)');
    ctx.fillStyle = 'rgba(45,20,12,0.7)';
    ctx.beginPath();
    ctx.ellipse(cx - 8, cy + 22, 4.5, 2.6, 0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + 8, cy + 22, 4.5, 2.6, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Optional stubble / beard
    if (app.beard) {
      for (let i = 0; i < 2400; i++) {
        const bx = cx + (rnd() - 0.5) * 140;
        const by = cy + 32 + rnd() * 75;
        if (Math.hypot((bx - cx) / 72, (by - (cy + 58)) / 50) < 1) {
          ctx.fillStyle = 'rgba(18,14,12,0.36)';
          ctx.fillRect(bx, by, 2, 2.5);
        }
      }
      // Mustache band
      ctx.fillStyle = 'rgba(18,14,12,0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 34, 24, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lips
    ctx.fillStyle = 'rgba(148,68,62,0.82)';
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 46);
    ctx.quadraticCurveTo(cx - 6, cy + 38, cx, cy + 42);
    ctx.quadraticCurveTo(cx + 6, cy + 38, cx + 22, cy + 46);
    ctx.quadraticCurveTo(cx, cy + 48, cx - 22, cy + 46);
    ctx.fill();

    ctx.fillStyle = 'rgba(168,84,76,0.78)';
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 47);
    ctx.quadraticCurveTo(cx, cy + 61, cx + 20, cy + 47);
    ctx.quadraticCurveTo(cx, cy + 49, cx - 20, cy + 47);
    ctx.fill();

    // Mouth line
    ctx.strokeStyle = 'rgba(65,24,20,0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 21, cy + 47);
    ctx.quadraticCurveTo(cx, cy + 49, cx + 21, cy + 47);
    ctx.stroke();

    // Jaw / neck shadow
    const jawG = ctx.createLinearGradient(0, cy + 68, 0, 460);
    jawG.addColorStop(0, 'rgba(0,0,0,0)');
    jawG.addColorStop(0.5, 'rgba(40,20,10,0.22)');
    jawG.addColorStop(1, 'rgba(20,10,5,0.35)');
    ctx.fillStyle = jawG;
    ctx.fillRect(0, cy + 68, 512, 160);

    return c;
  });
}

export function createSkinTexture(skinHex: string): THREE.CanvasTexture {
  return getOrCreate(`skin_${skinHex}`, () => {
    const { c, ctx } = makeCanvas(256, 256);
    const rnd = seededRand(skinHex.charCodeAt(2) * 31);
    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(50,25,10,0.05)';
      ctx.fillRect(rnd() * 256, rnd() * 256, 2, 2);
    }
    return c;
  });
}

export function createHairTexture(hairHex: string): THREE.CanvasTexture {
  return getOrCreate(`hair_${hairHex}`, () => {
    const { c, ctx } = makeCanvas(256, 256);
    const rnd = seededRand(hairHex.charCodeAt(1) * 53);
    ctx.fillStyle = hairHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const x = rnd() * 256;
      const y = rnd() * 256;
      ctx.strokeStyle = rnd() > 0.45 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 6, y + 18 + rnd() * 22);
      ctx.stroke();
    }
    return c;
  });
}

export function createShirtTexture(app: HumanAppearance): THREE.CanvasTexture {
  const key = `shirt_${app.shirtStyle}_${app.shirtHex}_${app.shirtAccent}`;
  return getOrCreate(key, () => {
    const { c, ctx } = makeCanvas(512, 512);
    const rnd = seededRand(key.length * 137);
    ctx.fillStyle = app.shirtHex;
    ctx.fillRect(0, 0, 512, 512);

    // Woven fabric grain
    for (let y = 0; y < 512; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
      ctx.fillRect(0, y, 512, 1.5);
    }

    if (app.shirtStyle === 'jersey_col') {
      // Iconic Colombian yellow with navy & crimson chest band
      ctx.fillStyle = '#0f2c59';
      ctx.fillRect(0, 140, 512, 46);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 186, 512, 22);
      ctx.fillStyle = '#0f2c59';
      ctx.fillRect(0, 0, 512, 28);
      // Chest crest emblem
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(312, 108, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f2c59';
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (app.shirtStyle === 'jersey_verde') {
      // Classic Medellín green & white vertical stripes
      ctx.fillStyle = '#f8fafc';
      for (let x = 0; x < 512; x += 64) {
        ctx.fillRect(x, 0, 30, 512);
      }
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 512, 22);
    } else if (app.shirtStyle === 'hoodie') {
      // Streetwear hoodie seams & kangaroo pocket
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(156, 300, 200, 110);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 3;
      ctx.strokeRect(158, 302, 196, 106);
      // Drawstrings
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(234, 18);
      ctx.lineTo(230, 140);
      ctx.moveTo(278, 18);
      ctx.lineTo(282, 134);
      ctx.stroke();
      // Subtle chest graphic
      ctx.fillStyle = app.shirtAccent;
      ctx.font = 'bold 42px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MDE · 94', 256, 200);
    } else if (app.shirtStyle === 'jacket_denim') {
      // Dark jacket open over crisp white tee + zipper
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(216, 0, 80, 512);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(212, 0);
      ctx.lineTo(212, 512);
      ctx.moveTo(300, 0);
      ctx.lineTo(300, 512);
      ctx.stroke();
      // Zip teeth
      ctx.fillStyle = '#cbd5e1';
      for (let y = 10; y < 500; y += 12) {
        ctx.fillRect(212, y, 5, 6);
        ctx.fillRect(295, y, 5, 6);
      }
      // Flap pockets
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(108, 148, 72, 24);
      ctx.fillRect(332, 148, 72, 24);
    } else if (app.shirtStyle === 'polo_dark') {
      // Button placket + collar shadow
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(242, 0, 28, 140);
      ctx.fillStyle = '#e2e8f0';
      [48, 86, 120].forEach((by) => {
        ctx.beginPath();
        ctx.arc(256, by, 5, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = app.shirtAccent;
      ctx.fillRect(298, 124, 24, 16);
    } else if (app.shirtStyle === 'guayabera') {
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      [180, 198, 314, 332].forEach((px) => ctx.fillRect(px, 0, 6, 512));
      ctx.fillStyle = '#475569';
      for (let y = 40; y < 480; y += 56) {
        ctx.beginPath();
        ctx.arc(256, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (app.shirtStyle === 'police_co') {
      // Authentic Policía Nacional de Colombia uniform (olive green + lime reflective stripes + badge)
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(0, 260, 512, 34);
      ctx.fillRect(0, 312, 512, 18);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(0, 272, 512, 10);
      // Button placket
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(246, 0, 20, 260);
      ctx.fillStyle = '#111827';
      [56, 110, 164, 218].forEach((by) => {
        ctx.beginPath();
        ctx.arc(256, by, 5, 0, Math.PI * 2);
        ctx.fill();
      });
      // Golden chest badge & name tape
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(318, 128, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 26px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('POLICÍA', 256, 224);
      // Chest pocket flaps
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(142, 116, 70, 20);
      ctx.fillRect(300, 152, 66, 18);
    }

    // Subtle fabric fold shadows
    for (let i = 0; i < 6; i++) {
      const fx = 60 + rnd() * 390;
      const g = ctx.createLinearGradient(fx - 26, 0, fx + 26, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(0,0,0,0.14)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(fx - 26, 260, 52, 252);
    }

    // Hem bottom seam
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 486, 512, 26);

    return c;
  });
}

export function createJeansTexture(pantsHex: string): THREE.CanvasTexture {
  return getOrCreate(`jeans_${pantsHex}`, () => {
    const { c, ctx } = makeCanvas(256, 256);
    const rnd = seededRand(pantsHex.charCodeAt(1) * 77);
    ctx.fillStyle = pantsHex;
    ctx.fillRect(0, 0, 256, 256);

    // Diagonal denim twill weave
    ctx.strokeStyle = 'rgba(255,255,255,0.055)';
    ctx.lineWidth = 1;
    for (let i = -256; i < 512; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
    }
    // Slight washed thigh highlight
    const wg = ctx.createRadialGradient(128, 108, 12, 128, 108, 110);
    wg.addColorStop(0, 'rgba(255,255,255,0.12)');
    wg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, 256, 256);

    // Side seam golden top-stitching
    ctx.strokeStyle = 'rgba(217,172,95,0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(12, 256);
    ctx.moveTo(244, 0);
    ctx.lineTo(244, 256);
    ctx.stroke();
    ctx.setLineDash([]);

    // Whisker creases
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.08 + rnd() * 0.08})`;
      ctx.fillRect(30, 50 + i * 38, 196, 8);
    }

    return c;
  });
}

export function createShoeTexture(shoeHex: string, accentHex: string): THREE.CanvasTexture {
  return getOrCreate(`shoe_${shoeHex}_${accentHex}`, () => {
    const { c, ctx } = makeCanvas(256, 128);
    ctx.fillStyle = shoeHex;
    ctx.fillRect(0, 0, 256, 128);
    // White rubber midsole
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 88, 256, 30);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 116, 256, 12);
    // Side sneaker stripe
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(45, 72);
    ctx.lineTo(165, 36);
    ctx.lineTo(180, 52);
    ctx.lineTo(60, 84);
    ctx.closePath();
    ctx.fill();
    // Laces
    ctx.fillStyle = '#f8fafc';
    for (let y = 18; y < 60; y += 12) {
      ctx.fillRect(98, y, 60, 5);
    }
    return c;
  });
}

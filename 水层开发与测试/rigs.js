  // src/lure-rigs.js
  (function () {
  const NEW_LURE_IDS = Object.freeze([
    "frog",
    "popper",
    "pencil",
    "spoon",
    "spinner",
    "chatter",
    "texas",
    "swimbait"
  ]);
  const ORIGINAL_LURE_IDS = Object.freeze([
    "jig-paddle-tail",
    "jig-curly-tail",
    "minnow",
    "wacky",
    "vib"
  ]);
  const ALL_LURE_IDS = Object.freeze([...ORIGINAL_LURE_IDS, ...NEW_LURE_IDS]);

  const LURE_CONFIG = Object.freeze({
    "jig-paddle-tail": { sink: 62, retrieve: 86, topwater: false, original: true },
    "jig-curly-tail":  { sink: 62, retrieve: 86, topwater: false, original: true },
    minnow:            { sink: 26, retrieve: 86, topwater: false, original: true },
    wacky:             { sink: 17, retrieve: 67, topwater: false, original: true },
    vib:               { sink: 108, retrieve: 119, topwater: false, original: true },
    frog:              { sink: 0,  retrieve: 84, topwater: true,  original: false },
    popper:            { sink: 0,  retrieve: 78, topwater: true,  original: false },
    pencil:            { sink: 0,  retrieve: 88, topwater: true,  original: false },
    spoon:             { sink: 76, retrieve: 92, topwater: false, original: false },
    spinner:           { sink: 68, retrieve: 96, topwater: false, original: false },
    chatter:           { sink: 82, retrieve: 102, topwater: false, original: false },
    texas:             { sink: 92, retrieve: 76, topwater: false, original: false },
    swimbait:          { sink: 40, retrieve: 76, topwater: false, original: false }
  });

  function createSharedAssets(THREE) {
    const {
      MeshStandardMaterial,
      MeshPhysicalMaterial,
      MeshBasicMaterial,
      TorusGeometry,
      SphereGeometry,
      CylinderGeometry,
      ConeGeometry,
      RingGeometry,
      BufferGeometry,
      Float32BufferAttribute,
      CatmullRomCurve3,
      TubeGeometry,
      Vector3,
      MathUtils,
      DoubleSide,
      AdditiveBlending
    } = THREE;

    const mats = {
      darkSteel: new MeshStandardMaterial({ color: "#2d3439", metalness: 0.88, roughness: 0.24 }),
      steel: new MeshStandardMaterial({ color: "#687379", metalness: 0.88, roughness: 0.2 }),
      chrome: new MeshStandardMaterial({ color: "#dce7ec", metalness: 0.94, roughness: 0.14 }),
      brass: new MeshStandardMaterial({ color: "#e5b63e", metalness: 0.92, roughness: 0.18 }),
      copper: new MeshStandardMaterial({ color: "#cf7236", metalness: 0.9, roughness: 0.22 }),
      tungsten: new MeshStandardMaterial({ color: "#3d444b", metalness: 0.82, roughness: 0.34 }),
      pupil: new MeshPhysicalMaterial({ color: "#0b0e0d", roughness: 0.14, clearcoat: 1 }),
      amberIris: new MeshStandardMaterial({ color: "#e8bb34", metalness: 0.32, roughness: 0.22 }),
      silverIris: new MeshStandardMaterial({ color: "#dce8ee", metalness: 0.68, roughness: 0.18 }),
      redIris: new MeshStandardMaterial({ color: "#e63c2e", metalness: 0.36, roughness: 0.22 }),
      rubyGlass: new MeshPhysicalMaterial({
        color: "#e6263c",
        emissive: "#650a14",
        emissiveIntensity: 0.2,
        roughness: 0.12,
        metalness: 0.12,
        clearcoat: 1
      }),
      redTeaser: new MeshPhysicalMaterial({
        color: "#e62c34",
        roughness: 0.32,
        clearcoat: 0.72,
        side: DoubleSide
      }),
      whiteFeather: new MeshPhysicalMaterial({
        color: "#f6f8fa",
        roughness: 0.46,
        sheen: 0.5,
        side: DoubleSide
      }),
      chartreuseFeather: new MeshPhysicalMaterial({
        color: "#ccf035",
        roughness: 0.44,
        sheen: 0.4,
        side: DoubleSide
      }),
      skirtLime: new MeshPhysicalMaterial({
        color: "#a8e62a",
        roughness: 0.42,
        clearcoat: 0.35,
        side: DoubleSide
      }),
      skirtYellow: new MeshPhysicalMaterial({
        color: "#f0d83a",
        roughness: 0.42,
        clearcoat: 0.35,
        side: DoubleSide
      }),
      skirtOlive: new MeshPhysicalMaterial({
        color: "#2b6e32",
        roughness: 0.44,
        clearcoat: 0.3,
        side: DoubleSide
      }),
      skirtDark: new MeshPhysicalMaterial({
        color: "#1b241d",
        roughness: 0.4,
        clearcoat: 0.4,
        side: DoubleSide
      }),
      droplet: new MeshBasicMaterial({
        color: "#eefaff",
        transparent: true,
        opacity: 0.78,
        depthWrite: false
      }),
      glint: new MeshBasicMaterial({
        color: "#fffbe0",
        transparent: true,
        opacity: 0.88,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide
      }),
      spinHalo: new MeshBasicMaterial({
        color: "#ffe99e",
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide
      }),
      finTranslucent: new MeshPhysicalMaterial({
        color: "#c8d9dc",
        roughness: 0.36,
        metalness: 0.15,
        clearcoat: 0.6,
        transparent: true,
        opacity: 0.76,
        side: DoubleSide
      })
    };

    // Shared treble arm geometry (reused across all trebles)
    const armCurve = new CatmullRomCurve3([
      [0, -0.14, 0],
      [0, -0.44, 0],
      [0.10, -0.58, 0],
      [0.27, -0.60, 0],
      [0.39, -0.46, 0],
      [0.37, -0.30, 0],
      [0.26, -0.20, 0]
    ].map((p) => new Vector3(...p)));
    const armSteps = 22;
    const armRadial = 6;
    const trebleArmGeo = new TubeGeometry(armCurve, armSteps, 0.032, armRadial, false);
    const armPos = trebleArmGeo.attributes.position;
    const tmpP = new Vector3();
    for (let i = 0; i <= armSteps; i++) {
      const t = i / armSteps;
      const center = armCurve.getPointAt(t);
      const thick = (1 - 0.92 * MathUtils.smoothstep(t, 0.7, 1)) * (0.85 + 0.15 * Math.sin(t * Math.PI));
      for (let j = 0; j <= armRadial; j++) {
        const idx = i * (armRadial + 1) + j;
        tmpP.fromBufferAttribute(armPos, idx).sub(center).multiplyScalar(thick).add(center);
        armPos.setXYZ(idx, tmpP.x, tmpP.y, tmpP.z);
      }
    }
    trebleArmGeo.computeVertexNormals();

    // Shared silicone skirt strand geometry (curved tapered ribbon, x: 0 -> 1)
    const strandSegs = 10;
    const sPos = [];
    const sIdx = [];
    for (let i = 0; i <= strandSegs; i++) {
      const t = i / strandSegs;
      const x = t * 2.55;
      const y = -0.14 * t * t + 0.06 * Math.sin(t * Math.PI);
      const hw = 0.055 * (1 - 0.62 * t);
      sPos.push(x, y - hw, 0, x, y + hw, 0);
      if (i > 0) {
        const a = 2 * i - 2;
        sIdx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }
    const skirtStrandGeo = new BufferGeometry();
    skirtStrandGeo.setAttribute("position", new Float32BufferAttribute(sPos, 3));
    skirtStrandGeo.setIndex(sIdx);
    skirtStrandGeo.computeVertexNormals();

    // Shared feather plume geometry (tapered leaf blade, x: 0 -> 1.35)
    const fSegs = 8;
    const fPos = [];
    const fIdx = [];
    for (let i = 0; i <= fSegs; i++) {
      const t = i / fSegs;
      const x = t * 1.35;
      const hw = 0.14 * Math.sin(Math.pow(t, 0.72) * Math.PI);
      const bow = 0.06 * Math.sin(t * Math.PI);
      fPos.push(x, -hw, bow, x, hw, bow);
      if (i > 0) {
        const a = 2 * i - 2;
        fIdx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }
    const featherGeo = new BufferGeometry();
    featherGeo.setAttribute("position", new Float32BufferAttribute(fPos, 3));
    featherGeo.setIndex(fIdx);
    featherGeo.computeVertexNormals();

    // 4-point star flash glint geometry
    const glintGeo = new BufferGeometry();
    glintGeo.setAttribute("position", new Float32BufferAttribute([
      0, 0, 0,
      0.85, 0, 0,
      0.16, 0.16, 0,
      0, 0.85, 0,
      -0.16, 0.16, 0,
      -0.85, 0, 0,
      -0.16, -0.16, 0,
      0, -0.85, 0,
      0.16, -0.16, 0
    ], 3));
    glintGeo.setIndex([
      0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5,
      0, 5, 6, 0, 6, 7, 0, 7, 8, 0, 8, 1
    ]);

    const geos = {
      ring: new TorusGeometry(0.11, 0.025, 7, 16),
      smallRing: new TorusGeometry(0.082, 0.02, 7, 14),
      eye: new SphereGeometry(0.15, 14, 10),
      pupil: new SphereGeometry(0.105, 12, 8),
      bead: new SphereGeometry(0.22, 14, 10),
      trebleShank: new CylinderGeometry(0.042, 0.042, 0.48, 7),
      trebleArm: trebleArmGeo,
      trebleBarb: new ConeGeometry(0.022, 0.09, 7),
      skirtStrand: skirtStrandGeo,
      feather: featherGeo,
      ripple: new RingGeometry(0.76, 1.0, 26),
      droplet: new SphereGeometry(0.11, 7, 5),
      glint: glintGeo,
      spinHalo: new RingGeometry(0.42, 1.15, 24),
      hookTip: new ConeGeometry(0.056, 0.22, 8)
    };
    geos.trebleShank.translate(0, -0.24, 0);

    return { mats, geos };
  }

  function addMesh(THREE, parent, geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  function addRing(THREE, shared, parent, x, y, z = 0, small = false, mat = null) {
    return addMesh(THREE, parent, small ? shared.geos.smallRing : shared.geos.ring, mat || shared.mats.chrome, x, y, z);
  }

  function addWire(THREE, parent, coords, radius, mat) {
    const curve = new THREE.CatmullRomCurve3(coords.map((p) => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, Math.max(12, coords.length * 4), radius, 7, false);
    return addMesh(THREE, parent, geo, mat);
  }

  function addTreble(THREE, shared, parent, x, y, size = 1.32, dark = false) {
    addRing(THREE, shared, parent, x, y, 0, true);
    const hook = new THREE.Group();
    hook.position.set(x, y - 0.095, 0);
    hook.scale.setScalar(size);
    parent.add(hook);
    const mat = dark ? shared.mats.darkSteel : shared.mats.steel;
    addMesh(THREE, hook, shared.geos.trebleShank, mat);
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Group();
      arm.rotation.y = i * (2 * Math.PI / 3) + 0.35;
      hook.add(arm);
      addMesh(THREE, arm, shared.geos.trebleArm, mat);
      const barb = addMesh(THREE, arm, shared.geos.trebleBarb, mat, 0.33, -0.275, 0);
      barb.rotation.z = 2.32;
    }
    return hook;
  }

  // Lofted watertight 3D body generator with optional cupped front mouth & belly flattening
  function buildLoftedBody(THREE, stations, rings, segments, colorFn, opts = {}) {
    const { CatmullRomCurve3, Vector3, BufferGeometry, Float32BufferAttribute, Color } = THREE;
    const upper = new CatmullRomCurve3(stations.map(([x, y]) => new Vector3(x, y, 0)));
    const lower = new CatmullRomCurve3(stations.map(([x, _, y]) => new Vector3(x, y, 0)));
    const thick = new CatmullRomCurve3(stations.map(([x, _, __, z]) => new Vector3(x, z, 0)));
    const positions = [];
    const colors = [];
    const indices = [];
    const tone = new Color();
    const bellyFlat = opts.bellyFlat || 0;
    const cupDepth = opts.cupDepth || 0;
    const cupColor = opts.cupColor ? new Color(opts.cupColor) : null;
    const capStart = opts.capStart !== false;
    const capEnd = opts.capEnd !== false;

    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      const p = upper.getPoint(t);
      const q = lower.getPoint(t);
      const w = thick.getPoint(t);
      const bx = p.x;
      const cy = (p.y + q.y) * 0.5;
      const ry = (p.y - q.y) * 0.5;
      const rz = w.y;
      for (let j = 0; j <= segments; j++) {
        const a = (j / segments) * Math.PI * 2;
        const ny = Math.cos(a);
        const nz = Math.sin(a);
        let y = cy + ny * ry;
        if (bellyFlat > 0 && ny < 0) {
          y = cy + ny * ry * (1 - bellyFlat * (-ny));
        }
        const z = nz * rz;
        positions.push(bx, y, z);
        colorFn(tone, t, bx, ny, nz);
        colors.push(tone.r, tone.g, tone.b);
        if (i < rings && j < segments) {
          const n = i * (segments + 1) + j;
          indices.push(n, n + 1, n + segments + 1, n + 1, n + segments + 2, n + segments + 1);
        }
      }
    }

    const rowStride = segments + 1;
    if (cupDepth > 0) {
      // Concave cupped mouth at i = 0 (popper)
      const p0 = upper.getPoint(0);
      const q0 = lower.getPoint(0);
      const w0 = thick.getPoint(0);
      const cy0 = (p0.y + q0.y) * 0.5;
      const ry0 = (p0.y - q0.y) * 0.5;
      const rz0 = w0.y;
      const cupRings = 4;
      let prevRingStart = 0;
      for (let r = 1; r <= cupRings; r++) {
        const u = r / cupRings;
        const radScale = Math.max(0.02, 1 - u);
        const x = p0.x + cupDepth * Math.sin(u * Math.PI * 0.5);
        const currStart = positions.length / 3;
        for (let j = 0; j <= segments; j++) {
          const a = (j / segments) * Math.PI * 2;
          const ny = Math.cos(a);
          const nz = Math.sin(a);
          positions.push(x, cy0 + ny * ry0 * radScale, nz * rz0 * radScale);
          if (cupColor) {
            tone.copy(cupColor).multiplyScalar(0.7 + 0.35 * (1 - u * 0.5));
          } else {
            colorFn(tone, 0, x, ny, nz);
          }
          colors.push(tone.r, tone.g, tone.b);
        }
        for (let j = 0; j < segments; j++) {
          const a = prevRingStart + j;
          const b = prevRingStart + j + 1;
          const c = currStart + j;
          const d = currStart + j + 1;
          indices.push(a, c, b, b, c, d);
        }
        prevRingStart = currStart;
      }
    } else if (capStart) {
      const p0 = upper.getPoint(0);
      const q0 = lower.getPoint(0);
      const centerIdx = positions.length / 3;
      const noseX = p0.x - (opts.noseTip || 0);
      positions.push(noseX, (p0.y + q0.y) * 0.5, 0);
      colorFn(tone, 0, noseX, 0, 0);
      colors.push(tone.r, tone.g, tone.b);
      for (let j = 0; j < segments; j++) {
        indices.push(centerIdx, j + 1, j);
      }
    }

    if (capEnd) {
      const p1 = upper.getPoint(1);
      const q1 = lower.getPoint(1);
      const base = rings * rowStride;
      const centerIdx = positions.length / 3;
      const tailX = p1.x + (opts.tailTip || 0);
      positions.push(tailX, (p1.y + q1.y) * 0.5, 0);
      colorFn(tone, 1, tailX, 0, 0);
      colors.push(tone.r, tone.g, tone.b);
      for (let j = 0; j < segments; j++) {
        indices.push(centerIdx, base + j, base + j + 1);
      }
    }

    const geo = new BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }

  // ==================== 1. FROG (雷蛙) ====================
  function buildFrogRig(THREE, shared) {
    const { Group, Object3D, MeshPhysicalMaterial, SphereGeometry, ConeGeometry, Color, MathUtils, DoubleSide } = THREE;
    const root = new Group();
    const pivot = new Group();
    pivot.rotation.order = "YXZ";
    root.add(pivot);

    const cBack = new Color("#3c8d24");
    const cChart = new Color("#88cc2e");
    const cBelly = new Color("#f3edd0");
    const cSpot = new Color("#1a3c16");
    const stations = [
      [0.0,  0.04, -0.06, 0.08],
      [0.35, 0.32, -0.24, 0.44],
      [1.0,  0.54, -0.38, 0.72],
      [1.9,  0.66, -0.44, 0.90],
      [2.95, 0.68, -0.46, 0.98],
      [3.85, 0.52, -0.40, 0.86],
      [4.55, 0.24, -0.24, 0.52],
      [4.88, 0.04, -0.08, 0.14]
    ];
    const bodyGeo = buildLoftedBody(THREE, stations, 30, 24, (tone, t, bx, ny, nz) => {
      if (ny < -0.15) {
        tone.copy(cChart).lerp(cBelly, MathUtils.smoothstep(-ny, 0.15, 0.75));
      } else {
        tone.copy(cChart).lerp(cBack, MathUtils.smoothstep(ny, -0.1, 0.7));
        const spot = Math.sin(bx * 4.7 + nz * 5.2) * Math.cos(bx * 3.1 - nz * 4.4);
        if (spot > 0.42 && ny > 0.1) tone.lerp(cSpot, 0.78);
      }
      if (t < 0.22 && ny < 0.15) tone.lerp(cBelly, 0.45);
    }, { bellyFlat: 0.34, noseTip: 0.05, tailTip: 0.05 });

    const bodyMat = new MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.76,
      clearcoatRoughness: 0.24,
      side: DoubleSide
    });
    addMesh(THREE, pivot, bodyGeo, bodyMat);

    // Prominent frog eyes perched on brow
    const eyeSocketGeo = new SphereGeometry(0.24, 14, 10);
    const browMat = new MeshPhysicalMaterial({ color: "#4e9e2a", roughness: 0.32, clearcoat: 0.65 });
    for (const side of [-1, 1]) {
      const brow = addMesh(THREE, pivot, eyeSocketGeo, browMat, 0.96, 0.48, side * 0.44);
      brow.scale.set(1.12, 0.92, 0.88);
      const iris = addMesh(THREE, pivot, shared.geos.eye, shared.mats.amberIris, 0.86, 0.54, side * 0.54);
      iris.scale.set(1.05, 1.05, 0.62);
      const pup = addMesh(THREE, pivot, shared.geos.pupil, shared.mats.pupil, 0.82, 0.55, side * 0.60);
      pup.scale.set(0.55, 1.12, 0.5);

      // Double upturned weedless frog hook hugging upper rear flanks
      addWire(THREE, pivot, [
        [0.45, 0.04, 0],
        [1.7, 0.12, side * 0.45],
        [3.5, 0.16, side * 0.64],
        [4.28, 0.34, side * 0.56],
        [4.12, 0.64, side * 0.48],
        [3.66, 0.72, side * 0.42]
      ], 0.052, shared.mats.darkSteel);
      const tip = addMesh(THREE, pivot, shared.geos.hookTip, shared.mats.darkSteel, 3.55, 0.72, side * 0.42);
      tip.rotation.z = Math.PI * 0.52;
    }

    // Articulated twin hind legs & silicone skirt streamers
    const legPivots = [];
    const thighGeo = new SphereGeometry(0.28, 12, 8);
    const strandMats = [shared.mats.skirtLime, shared.mats.skirtYellow, shared.mats.skirtOlive, shared.mats.skirtLime, shared.mats.skirtDark, shared.mats.skirtYellow];
    for (const side of [-1, 1]) {
      const leg = new Group();
      leg.position.set(4.15, -0.04, side * 0.48);
      pivot.add(leg);
      const thigh = addMesh(THREE, leg, thighGeo, browMat, 0.22, -0.02, side * 0.08);
      thigh.scale.set(1.55, 0.68, 0.76);
      const strands = [];
      for (let k = 0; k < 6; k++) {
        const s = addMesh(THREE, leg, shared.geos.skirtStrand, strandMats[k], 0.32, (k - 2.5) * 0.045, side * (0.04 + (k % 3) * 0.04));
        const baseYRot = side * (0.14 + k * 0.045);
        const baseZRot = (k - 2.5) * 0.07;
        s.rotation.set(0, baseYRot, baseZRot);
        s.scale.set(0.95 + (k % 3) * 0.16, 1, 1);
        strands.push({ mesh: s, baseYRot, baseZRot, side, idx: k });
      }
      legPivots.push({ group: leg, side, strands });
    }

    // Front brass line-tie ring
    addRing(THREE, shared, pivot, -0.11, -0.02, 0, false, shared.mats.brass);
    const lineAnchor = new Object3D();
    lineAnchor.position.set(-0.18, -0.02, 0);
    pivot.add(lineAnchor);

    let kick = 0;
    return {
      root,
      pivot,
      lineAnchor,
      reset() {
        kick = 0;
      },
      animate(st) {
        const { dt, phase, wobble, pulling, burst, gesture, hardYaw } = st;
        const mix = (s) => 1 - Math.exp(-dt / s);
        const wantKick = pulling || burst > 0.25 || gesture === "hop" || gesture === "twitch" || gesture === "dash"
          ? Math.min(1, 0.45 + burst * 0.8 + (pulling ? 0.35 : 0))
          : 0;
        kick += (wantKick - kick) * mix(wantKick > kick ? 0.05 : 0.24);
        const shakeAmt = gesture === "shake" ? 0.26 : 0;
        pivot.rotation.y = hardYaw + Math.sin(phase * 1.1) * (0.16 * wobble + shakeAmt * 0.85);
        pivot.rotation.x = Math.sin(phase * 0.8 + 0.5) * (0.18 * wobble + shakeAmt * 0.5);
        pivot.rotation.z = -0.14 * (1 - kick) + kick * 0.18 + Math.sin(phase * 2) * shakeAmt * 0.3;

        // Frog legs snap straight back during kick, spread & drift wide on pause
        for (const leg of legPivots) {
          const spread = (1 - kick) * 0.44 + Math.sin(phase * 0.65 + leg.side) * 0.09;
          leg.group.rotation.y = leg.side * (-spread + kick * 0.24);
          leg.group.rotation.z = -0.16 * (1 - kick) + Math.sin(phase * 1.4 + leg.side) * (0.12 + 0.16 * kick);
          for (const s of leg.strands) {
            const wave = Math.sin(phase * (1.2 + kick * 1.6) - s.idx * 0.55);
            s.mesh.rotation.y = s.baseYRot * (1 - 0.65 * kick) + wave * (0.12 + 0.14 * kick);
            s.mesh.rotation.z = s.baseZRot * (1 - 0.5 * kick) + wave * (0.08 + 0.12 * kick + shakeAmt * 0.4);
          }
        }
      }
    };
  }

  // ==================== 2. POPPER (波爬) ====================
  function buildPopperRig(THREE, shared) {
    const { Group, Object3D, MeshPhysicalMaterial, Color, MathUtils, DoubleSide } = THREE;
    const root = new Group();
    const pivot = new Group();
    pivot.rotation.order = "YXZ";
    root.add(pivot);

    const cBack = new Color("#1768a6");
    const cFlank = new Color("#dce9f0");
    const cBelly = new Color("#f27928");
    const cBar = new Color("#103e68");
    // Wide blunt nose at x = 0 tapering to narrow tail at x = 5.2
    const stations = [
      [0.0,  0.58, -0.52, 0.55],
      [0.45, 0.72, -0.60, 0.66],
      [1.35, 0.76, -0.62, 0.68],
      [2.45, 0.66, -0.54, 0.58],
      [3.55, 0.48, -0.38, 0.40],
      [4.55, 0.28, -0.23, 0.23],
      [5.20, 0.14, -0.13, 0.12]
    ];
    const bodyGeo = buildLoftedBody(THREE, stations, 32, 26, (tone, t, bx, ny) => {
      if (ny > 0.25) {
        tone.copy(cFlank).lerp(cBack, MathUtils.smoothstep(ny, 0.22, 0.82));
      } else if (ny < -0.25) {
        tone.copy(cFlank).lerp(cBelly, MathUtils.smoothstep(-ny, 0.25, 0.85));
      } else {
        tone.copy(cFlank);
      }
      // Subtle tiger bars on dorsal flank
      const bar = Math.max(0, Math.sin(bx * 5.2)) ** 3;
      if (ny > -0.05 && t > 0.14 && t < 0.84) {
        tone.lerp(cBar, bar * 0.35 * MathUtils.smoothstep(ny, -0.05, 0.55));
      }
      // Vivid crimson-red cupped mouth collar visible from side profile
      if (t < 0.08) tone.lerp(new Color("#e62a20"), (1 - t / 0.08) * 0.88);
    }, { cupDepth: 0.68, cupColor: "#e62a20", tailTip: 0.04 });
    // Classic slanted popper face: upper lip extends slightly forward of chin
    const pAttr = bodyGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const x = pAttr.getX(i);
      if (x < 0.9) {
        const k = 1 - x / 0.9;
        pAttr.setX(i, x - pAttr.getY(i) * 0.32 * k);
      }
    }
    bodyGeo.computeVertexNormals();

    const bodyMat = new MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 0.44,
      roughness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.14,
      iridescence: 0.45,
      iridescenceThicknessRange: [180, 360],
      side: DoubleSide
    });
    addMesh(THREE, pivot, bodyGeo, bodyMat);

    // 3D bold popper eyes
    for (const side of [-1, 1]) {
      const iris = addMesh(THREE, pivot, shared.geos.eye, shared.mats.redIris, 0.92, 0.14, side * 0.58);
      iris.scale.set(1.25, 1.25, 0.44);
      const pup = addMesh(THREE, pivot, shared.geos.pupil, shared.mats.pupil, 0.90, 0.14, side * 0.63);
      pup.scale.set(1.12, 1.12, 0.42);
    }

    // Belly treble
    addTreble(THREE, shared, pivot, 2.35, -0.58, 1.38);

    // Articulated feathered rear treble
    const tailPivot = new Group();
    tailPivot.position.set(5.24, -0.02, 0);
    pivot.add(tailPivot);
    addTreble(THREE, shared, tailPivot, 0.06, -0.06, 1.34);
    const feathers = [];
    const fMats = [shared.mats.whiteFeather, shared.mats.redTeaser, shared.mats.whiteFeather, shared.mats.redTeaser, shared.mats.whiteFeather, shared.mats.redTeaser];
    for (let k = 0; k < 6; k++) {
      const angle = (k / 6) * Math.PI * 2;
      const f = addMesh(THREE, tailPivot, shared.geos.feather, fMats[k], 0.14, Math.cos(angle) * 0.06, Math.sin(angle) * 0.06);
      f.rotation.set(angle, Math.sin(angle) * 0.18, Math.cos(angle) * 0.18);
      feathers.push({ mesh: f, angle });
    }

    // Line-tie eye recessed inside the cupped mouth
    addRing(THREE, shared, pivot, 0.18, 0.02, 0, true);
    const lineAnchor = new Object3D();
    lineAnchor.position.set(0.06, 0.02, 0);
    pivot.add(lineAnchor);

    let popDip = 0;
    return {
      root,
      pivot,
      lineAnchor,
      reset() {
        popDip = 0;
      },
      animate(st) {
        const { dt, phase, wobble, pulling, burst, gesture, hardYaw } = st;
        const mix = (s) => 1 - Math.exp(-dt / s);
        const wantDip = burst > 0.2 ? burst : pulling ? 0.3 : 0;
        popDip += (wantDip - popDip) * mix(wantDip > popDip ? 0.045 : 0.18);
        const shakeAmt = gesture === "shake" ? 0.24 : 0;
        // Rests tail-down / nose-up; on pop burst dips nose sharply into water then kicks up
        pivot.rotation.y = hardYaw + Math.sin(phase * 1.2) * (0.22 * wobble + shakeAmt * 0.7);
        pivot.rotation.x = Math.sin(phase + 0.4) * (0.24 * wobble + shakeAmt * 0.4);
        pivot.rotation.z = -0.26 * (1 - popDip) + 0.34 * popDip + Math.sin(phase * 2.2) * shakeAmt * 0.35;

        // Dressed feather tail streamlines on chug and flares on pause
        tailPivot.rotation.y = Math.sin(phase - 1.1) * (0.22 + 0.28 * wobble);
        tailPivot.rotation.z = Math.cos(phase - 0.9) * (0.12 + 0.14 * popDip);
        const flare = 0.28 * (1 - popDip) + 0.08;
        for (const f of feathers) {
          f.mesh.rotation.y = Math.sin(f.angle) * flare;
          f.mesh.rotation.z = Math.cos(f.angle) * flare;
        }
      }
    };
  }

  // ==================== 3. PENCIL (铅笔) ====================
  function buildPencilRig(THREE, shared) {
    const { Group, Object3D, MeshPhysicalMaterial, Color, MathUtils, DoubleSide } = THREE;
    const root = new Group();
    const pivot = new Group();
    pivot.rotation.order = "YXZ";
    root.add(pivot);

    const cHead = new Color("#f2e64b");
    const cBack = new Color("#b8d4b2");
    const cPearl = new Color("#f4f6f0");
    const cGill = new Color("#475b56");
    // Long slim streamlined torpedo silhouette (6.7 units, no lip/cup)
    const stations = [
      [0.0,  0.02, -0.02, 0.02],
      [0.35, 0.20, -0.18, 0.19],
      [0.95, 0.34, -0.29, 0.30],
      [1.95, 0.42, -0.35, 0.34],
      [3.35, 0.43, -0.36, 0.34],
      [4.75, 0.36, -0.30, 0.28],
      [5.85, 0.23, -0.20, 0.18],
      [6.52, 0.11, -0.10, 0.09],
      [6.72, 0.02, -0.02, 0.02]
    ];
    const bodyGeo = buildLoftedBody(THREE, stations, 34, 22, (tone, t, bx, ny) => {
      tone.copy(cPearl);
      if (ny > 0) {
        const headMix = 1 - MathUtils.smoothstep(t, 0.14, 0.42);
        tone.lerp(cBack, MathUtils.smoothstep(ny, 0.05, 0.78));
        tone.lerp(cHead, headMix * MathUtils.smoothstep(ny, -0.1, 0.6) * 0.9);
      }
      // Sleek lateral highlight stripe
      if (Math.abs(ny) < 0.16 && t > 0.18 && t < 0.88) {
        tone.lerp(cHead, 0.22);
      }
      if (t > 0.15 && t < 0.19 && ny > -0.3 && ny < 0.35) {
        tone.lerp(cGill, 0.55);
      }
    }, { noseTip: 0.04, tailTip: 0.04 });

    const bodyMat = new MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 0.34,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.15,
      iridescence: 0.35,
      iridescenceThicknessRange: [160, 320],
      side: DoubleSide
    });
    addMesh(THREE, pivot, bodyGeo, bodyMat);

    // Sharp slanted eyes near pointed snout
    for (const side of [-1, 1]) {
      const iris = addMesh(THREE, pivot, shared.geos.eye, shared.mats.amberIris, 0.74, 0.10, side * 0.27);
      iris.scale.set(0.92, 0.82, 0.42);
      const pup = addMesh(THREE, pivot, shared.geos.pupil, shared.mats.pupil, 0.72, 0.10, side * 0.31);
      pup.scale.set(0.84, 0.76, 0.42);
    }

    addTreble(THREE, shared, pivot, 2.7, -0.37, 1.25);
    addTreble(THREE, shared, pivot, 6.72, -0.05, 1.28);

    addRing(THREE, shared, pivot, -0.08, -0.05, 0, true);
    const lineAnchor = new Object3D();
    lineAnchor.position.set(-0.14, -0.06, 0);
    pivot.add(lineAnchor);

    let dogYaw = 0;
    return {
      root,
      pivot,
      lineAnchor,
      reset() {
        dogYaw = 0;
      },
      animate(st) {
        const { dt, phase, wobble, pulling, burst, gesture, hardYaw, dogDir } = st;
        const mix = (s) => 1 - Math.exp(-dt / s);
        const walking = pulling || burst > 0.18 || gesture === "twitch" || gesture === "steady" || gesture === "dash";
        const targetDog = walking ? dogDir * (0.76 + 0.22 * burst) : 0;
        dogYaw += (targetDog - dogYaw) * mix(walking ? 0.065 : 0.22);
        const shakeAmt = gesture === "shake" ? 0.28 : 0;

        pivot.rotation.y = hardYaw + dogYaw + Math.sin(phase * 1.6) * shakeAmt;
        // Counter-roll during walk-the-dog slash for realistic flashing belly roll
        pivot.rotation.x = -dogYaw * 0.58 + Math.sin(phase * 0.9) * (0.14 * wobble + shakeAmt * 0.45);
        // Sits tail-weighted nose-up at rest, levels out when walking the dog
        pivot.rotation.z = -0.32 * (1 - Math.min(1, Math.abs(dogYaw) * 1.2)) + Math.sin(phase * 1.4) * 0.08;
      }
    };
  }

  // ==================== 4. SPOON (亮片) ====================
  function buildSpoonRig(THREE, shared) {
    const { Group, Object3D, BufferGeometry, Float32BufferAttribute, MeshPhysicalMaterial, Color, MathUtils, DoubleSide } = THREE;
    const root = new Group();
    const pivot = new Group();
    pivot.rotation.order = "YXZ";
    root.add(pivot);

    // Compound-curved S-camber metallic teardrop casting spoon with real plate thickness
    const uSegs = 28;
    const vSegs = 14;
    const positions = [];
    const colors = [];
    const indices = [];
    const cSilver = new Color("#f0f6fa");
    const cGold = new Color("#f2c242");
    const cRuby = new Color("#e22536");
    const tone = new Color();

    const halfWidthAt = (u) => {
      // Narrow nose (u=0) -> wide cupped teardrop rear (u~0.68) -> rounded tail (u=1)
      const head = MathUtils.smoothstep(u, 0, 0.22);
      const belly = Math.sin(Math.pow(u, 0.78) * Math.PI);
      return Math.max(0.06, (0.18 + 0.64 * head) * (0.24 + 0.88 * belly));
    };

    const gridStride = (uSegs + 1) * (vSegs + 1);
    for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
      const thickSign = sideIdx === 0 ? 1 : -1;
      for (let i = 0; i <= uSegs; i++) {
        const u = i / uSegs;
        const x = u * 4.7;
        const hw = halfWidthAt(u);
        // Lengthwise S-curve camber + transverse concave cup
        const sCurve = 0.24 * Math.sin(u * Math.PI * 1.85 - 0.35);
        const thickness = 0.048 * (0.55 + 0.45 * Math.sin(u * Math.PI));
        for (let j = 0; j <= vSegs; j++) {
          const v = (j / vSegs) * 2 - 1; // -1..1
          const y = v * hw;
          const cup = (1 - v * v) * 0.26 * Math.sin(u * Math.PI);
          const z = sCurve + cup + thickSign * thickness * (1 - 0.4 * v * v);
          positions.push(x, y, z);

          // Mirror chrome center, 24k gold rim, diagonal holographic ruby-red flash stripe
          const edge = MathUtils.smoothstep(Math.abs(v), 0.55, 0.96);
          tone.copy(cSilver).lerp(cGold, edge * 0.85);
          const stripe = Math.exp(-Math.pow((v - (u * 0.9 - 0.42)) / 0.24, 2));
          if (sideIdx === 0 && u > 0.14 && u < 0.88) {
            tone.lerp(cRuby, stripe * 0.82);
          } else if (sideIdx === 1) {
            tone.lerp(cGold, 0.35);
          }
          // Subtle hammered facet shimmer
          const hammer = 0.94 + 0.06 * Math.sin(u * 26 + v * 12) * Math.cos(u * 19 - v * 14);
          tone.multiplyScalar(hammer);
          colors.push(tone.r, tone.g, tone.b);
        }
      }
      const offset = sideIdx * gridStride;
      for (let i = 0; i < uSegs; i++) {
        for (let j = 0; j < vSegs; j++) {
          const a = offset + i * (vSegs + 1) + j;
          const b = a + 1;
          const c = a + (vSegs + 1);
          const d = c + 1;
          if (sideIdx === 0) indices.push(a, c, b, b, c, d);
          else indices.push(a, b, c, b, d, c);
        }
      }
    }

    // Stitch perimeter edge between front & back faces for crisp metallic rim
    const backOff = gridStride;
    for (let i = 0; i < uSegs; i++) {
      // Top edge (j = vSegs)
      const t0 = i * (vSegs + 1) + vSegs;
      const t1 = (i + 1) * (vSegs + 1) + vSegs;
      indices.push(t0, t0 + backOff, t1, t1, t0 + backOff, t1 + backOff);
      // Bottom edge (j = 0)
      const b0 = i * (vSegs + 1);
      const b1 = (i + 1) * (vSegs + 1);
      indices.push(b0, b1, b0 + backOff, b1, b1 + backOff, b0 + backOff);
    }

    const bladeGeo = new BufferGeometry();
    bladeGeo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    bladeGeo.setAttribute("color", new Float32BufferAttribute(colors, 3));
    bladeGeo.setIndex(indices);
    bladeGeo.computeVertexNormals();

    const spoonMat = new MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 0.94,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      iridescence: 0.58,
      iridescenceThicknessRange: [150, 410],
      side: DoubleSide
    });
    addMesh(THREE, pivot, bladeGeo, spoonMat);

    // Articulated rear pivot with red plastic teaser fin & treble
    const rearPivot = new Group();
    rearPivot.position.set(4.74, 0, 0.04);
    pivot.add(rearPivot);
    addRing(THREE, shared, rearPivot, 0, 0, 0, true);
    const teaser = addMesh(THREE, rearPivot, shared.geos.feather, shared.mats.redTeaser, 0.08, 0.04, 0.04);
    teaser.scale.set(0.82, 1.35, 1);
    teaser.rotation.z = 0.22;
    addTreble(THREE, shared, rearPivot, 0.12, -0.06, 1.32);

    // Front split ring & lineAnchor
    addRing(THREE, shared, pivot, -0.08, 0, 0, true);
    const lineAnchor = new Object3D();
    lineAnchor.position.set(-0.15, 0, 0);
    pivot.add(lineAnchor);

    let tumble = 0;
    return {
      root,
      pivot,
      lineAnchor,
      reset() {
        tumble = 0;
      },
      animate(st) {
        const { dt, phase, wobble, pulling, falling, gesture, hardYaw } = st;
        const dashing = gesture === "dash";
        if (falling && !pulling) {
          // Signature fluttering tumble-fall
          tumble = (tumble + dt * (gesture === "drop" ? 5.6 : 4.2)) % (Math.PI * 2);
          pivot.rotation.y = hardYaw + Math.sin(tumble) * 0.72;
          pivot.rotation.x = Math.sin(tumble * 1.5) * 1.15;
          pivot.rotation.z = Math.cos(tumble) * 0.42;
        } else if (dashing) {
          // Rapid barrel-spin flash on dash
          tumble = (tumble + dt * 16.5) % (Math.PI * 2);
          pivot.rotation.y = hardYaw + Math.sin(phase) * 0.35;
          pivot.rotation.x = tumble;
          pivot.rotation.z = Math.sin(phase) * 0.15;
        } else {
          // Wide rhythmic S-wobble on retrieve
          pivot.rotation.y = hardYaw + Math.sin(phase * 1.05) * (0.64 * wobble + 0.14);
          pivot.rotation.x = Math.sin(phase * 1.05 + 0.6) * (0.85 * wobble + 0.12);
          pivot.rotation.z = Math.sin(phase * 1.05 + 1.1) * 0.22 * wobble;
        }
        rearPivot.rotation.y = -Math.sin(phase * 1.15) * (0.35 + 0.32 * wobble);
        rearPivot.rotation.z = Math.cos(phase * 0.95) * 0.24;
      }
    };
  }

  // ==================== 5. SPINNER (旋转亮片) ====================
  function buildSpinnerRig(THREE, shared) {
    const { Group, Object3D, CylinderGeometry, LatheGeometry, BufferGeometry, Float32BufferAttribute, MeshPhysicalMaterial, Vector2, Color, DoubleSide } = THREE;
    const root = new Group();
    const pivot = new Group();
    pivot.rotation.order = "YXZ";
    root.add(pivot);

    // Central rigid stainless steel wire shaft
    const shaftGeo = new CylinderGeometry(0.036, 0.036, 5.25, 8);
    shaftGeo.rotateZ(Math.PI / 2);
    addMesh(THREE, pivot, shaftGeo, shared.mats.chrome, 2.55, 0, 0);

    // Front twisted wire loop & lineAnchor
    addRing(THREE, shared, pivot, -0.06, 0, 0, true);
    const lineAnchor = new Object3D();
    lineAnchor.position.set(-0.14, 0, 0);
    pivot.add(lineAnchor);

    // Clevis bead at x = 1.05
    addMesh(THREE, pivot, shared.geos.bead, shared.mats.brass, 0.85, 0, 0).scale.setScalar(0.55);
    addMesh(THREE, pivot, shared.geos.bead, shared.mats.chrome, 1.15, 0, 0).scale.setScalar(0.62);

    // Independent 360-degree spinning willow-leaf metal blade on bladeOrbit!
    const bladeOrbit = new Group();
    bladeOrbit.position.set(1.15, 0, 0);
    pivot.add(bladeOrbit);

    const bladeArm = new Group();
    bladeOrbit.add(bladeArm);

    // Sculpted cupped hammered-gold/copper willow blade (x: 0 -> 2.05)
    const bU = 18;
    const bV = 10;
    const bPos = [];
    const bCol = [];
    const bIdx = [];
    const cGold = new Color("#ffd447");
    const cCop = new Color("#d87832");
    const tone = new Color();
    for (let i = 0; i <= bU; i++) {
      const u = i / bU;
      const x = 0.14 + u * 1.98;
      const hw = 0.44 * Math.sin(Math.pow(u, 0.72) * Math.PI);
      for (let j = 0; j <= bV; j++) {
        const v = (j / bV) * 2 - 1;
        const z = v * hw;
        const cup = (1 - v * v) * 0.16 * Math.sin(u * Math.PI);
        const y = 0.08 + cup;
        bPos.push(x, y, z);
        tone.copy(cGold).lerp(cCop, Math.abs(v) * 0.42 + (1 - u) * 0.15);
        bCol.push(tone.r, tone.g, tone.b);
        if (i < bU && j < bV) {
          const a = i * (bV + 1) + j;
          bIdx.push(a, a + 1, a + bV + 1, a + 1, a + bV + 2, a + bV + 1);
        }
      }
    }
    const willowGeo = new BufferGeometry();
    willowGeo.setAttribute("position", new Float32BufferAttribute(bPos, 3));
    willowGeo.setAttribute("color", new Float32BufferAttribute(bCol, 3));
    willowGeo.setIndex(bIdx);
    willowGeo.computeVertexNormals();
    const bladeMat = new MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 0.95,
      roughness: 0.12,
      clearcoat: 1.0,
      iridescence: 0.45,
      side: DoubleSide
    });
    addMesh(THREE, bladeArm, willowGeo, bladeMat);
    // Tiny clevis link connecting blade to shaft
    addRing(THREE, shared, bladeArm, 0.08, 0.06, 0, true, shared.mats.chrome);

    // Subtle spin blur halo (pre-allocated, fades in at high RPM)
    const halo = addMesh(THREE, pivot, shared.geos.spinHalo, shared.mats.spinHalo, 2.25, 0, 0);
    halo.rotation.y = Math.PI / 2;
    halo.visible = false;

    // Stacked brass & ruby attractor weighted body along rear shaft
    addMesh(THREE, pivot, shared.geos.bead, shared.mats.rubyGlass, 1.98, 0, 0).scale.set(0.95, 1.15, 1.15);
    const bellPts = [
      [0.08, 0], [0.22, 0.14], [0.28, 0.45], [0.24, 0.62],
      [0.32, 0.92], [0.36, 1.25], [0.33, 1.56], [0.22, 1.82], [0.09, 1.95]
    ].map(([r, y]) => new Vector2(r, y));
    const bellGeo = new LatheGeometry(bellPts, 18);
    bellGeo.rotateZ(-Math.PI / 2);
    addMesh(THREE, pivot, bellGeo, shared.mats.brass, 2.38, 0, 0);
    addMesh(THREE, pivot, shared.geos.bead, shared.mats.copper, 4.46, 0, 0).scale.set(0.82, 0.96, 0.96);

    // Rear dressed rooster-tail treble hook
    const tailPivot = new Group();
    tailPivot.position.set(5.16, 0, 0);
    pivot.add(tailPivot);
    addTreble(THREE, shared, tailPivot, 0.08, -0.05, 1.28);
    const fMats = [shared.mats.redTeaser, shared.mats.chartreuseFeather, shared.mats.redTeaser, shared.mats.whiteFeather, shared.mats.chartreuseFeather, shared.mats.redTeaser];
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      const f = addMesh(THREE, tailPivot, shared.geos.feather, fMats[k], 0.14, Math.cos(ang) * 0.08, Math.sin(ang) * 0.08);
      f.rotation.set(ang, Math.sin(ang) * 0.22, Math.cos(ang) * 0.22);
      f.scale.set(1.1, 1.15, 1);
    }

    let spinAngle = 0;
    let bladeFlare = 0.34;
    let rpmSmooth = 0;
    return {
      root,
      pivot,
      lineAnchor,
      bladeOrbit,
      reset() {
        spinAngle = 0;
        bladeFlare = 0.34;
        rpmSmooth = 0;
        halo.visible = false;
      },
      animate(st) {
        const { dt, phase, speed, pulling, falling, bottom, gesture, retrieveScale, hardYaw } = st;
        const mix = (s) => 1 - Math.exp(-dt / s);
        const speedNorm = Math.min(1.6, speed / 85);
        const targetRpm = bottom
          ? 0.4
          : pulling
            ? (18 + 14 * speedNorm) * (gesture === "dash" ? 1.45 : 1) * (0.7 + 0.3 * retrieveScale)
            : falling
              ? 8.5 + 4 * speedNorm // helicopters on the fall!
              : 1.5;
        rpmSmooth += (targetRpm - rpmSmooth) * mix(0.09);
        spinAngle = (spinAngle + rpmSmooth * dt) % (Math.PI * 2);
        bladeOrbit.rotation.x = spinAngle;

        const targetFlare = bottom ? 0.22 : Math.min(0.86, 0.30 + rpmSmooth * 0.02);
        bladeFlare += (targetFlare - bladeFlare) * mix(0.11);
        bladeArm.rotation.z = bladeFlare;

        const haloAlpha = Math.max(0, Math.min(0.32, (rpmSmooth - 14) / 55));
        halo.visible = haloAlpha > 0.02;
        if (halo.visible) {
          shared.mats.spinHalo.opacity = haloAlpha;
          const s = 0.72 + bladeFlare * 0.55;
          halo.scale.set(s, s, 1);
        }

        // Body tracks straight with crisp micro-vibration from spinning blade
        const vibe = Math.min(1, rpmSmooth / 24);
        pivot.rotation.y = hardYaw + Math.sin(spinAngle * 2) * 0.06 * vibe;
        pivot.rotation.x = Math.cos(spinAngle * 2) * 0.08 * vibe;
        pivot.rotation.z = Math.sin(phase) * 0.05 * vibe;
        tailPivot.rotation.y = Math.sin(phase * 1.4) * (0.14 + 0.14 * vibe);
      }
    };
  }

  // ==================== 6. CHATTER (胡须佬) ====================
  function buildChatterRig(THREE, shared) {
    const { Group, Object3D, Shape, ExtrudeGeometry, MeshPhysicalMaterial, ConeGeometry, Color, MathUtils, DoubleSide } = THREE;
    const root = new Group();
    const pivot = new Group();
    pivot.rotation.order = "YXZ";
    root.add(pivot);

    // Iconic hexagonal coffin-shaped vibrating metal front blade
    const bladePivot = new Group();
    bladePivot.position.set(0.16, 0.08, 0);
    pivot.add(bladePivot);

    const hex = new Shape();
    hex.moveTo(-1.12, 0.0);
    hex.lineTo(-0.74, 0.52);
    hex.lineTo(-0.18, 0.58);
    hex.lineTo(0.06, 0.28);
    hex.lineTo(0.06, -0.28);
    hex.lineTo(-0.18, -0.58);
    hex.lineTo(-0.74, -0.52);
    hex.closePath();
    const hexGeo = new ExtrudeGeometry(hex, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2
    });
    hexGeo.translate(0, 0, -0.0275);
    hexGeo.rotateX(Math.PI * 0.5);
    const bladePlate = addMesh(THREE, bladePivot, hexGeo, shared.mats.chrome);
    bladePlate.rotation.z = -0.78;
    bladePlate.rotation.x = 0.34;

    // Front snap-clip line-tie attached right to the vibrating blade
    addRing(THREE, shared, bladePivot, -0.66, 0.62, 0, true, shared.mats.steel);
    const lineAnchor = new Object3D();
    lineAnchor.position.set(-0.76, 0.70, 0);
    bladePivot.add(lineAnchor);

    // Sculpted baitfish lead jighead
    const cHeadTop = new Color("#1d4f28");
    const cHeadSide = new Color("#a4dc2b");
    const cHeadBelly = new Color("#e8f09c");
    const headStations = [
      [0.18, 0.08, -0.10, 0.12],
      [0.52, 0.44, -0.34, 0.42],
      [1.05, 0.50, -0.38, 0.48],
      [1.48, 0.34, -0.28, 0.36],
      [1.62, 0.14, -0.14, 0.16]
    ];
    const headGeo = buildLoftedBody(THREE, headStations, 16, 18, (tone, t, bx, ny) => {
      tone.copy(cHeadSide);
      if (ny > 0.15) tone.lerp(cHeadTop, MathUtils.smoothstep(ny, 0.15, 0.8));
      else if (ny < -0.2) tone.lerp(cHeadBelly, MathUtils.smoothstep(-ny, 0.2, 0.8));
    });
    const headMat = new MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.25,
      clearcoat: 0.9,
      side: DoubleSide
    });
    addMesh(THREE, pivot, headGeo, headMat);

    // Fierce predator jighead eyes
    for (const side of [-1, 1]) {
      const iris = addMesh(THREE, pivot, shared.geos.eye, shared.mats.redIris, 0.72, 0.14, side * 0.40);
      iris.scale.set(1.05, 1.05, 0.46);
      const pup = addMesh(THREE, pivot, shared.geos.pupil, shared.mats.pupil, 0.70, 0.14, side * 0.44);
      pup.scale.set(0.95, 0.95, 0.45);
    }

    // Concealed heavy single jig hook curving upward behind head
    addWire(THREE, pivot, [
      [0.24, 0.06, 0],
      [1.72, 0.02, 0],
      [2.85, 0.08, 0],
      [3.42, 0.42, 0],
      [3.38, 0.84, 0],
      [2.82, 0.94, 0]
    ], 0.062, shared.mats.darkSteel);
    const tip = addMesh(THREE, pivot, shared.geos.hookTip, shared.mats.darkSteel, 2.7, 0.94, 0);
    tip.rotation.z = Math.PI * 0.5;

    // Lush radial silicone skirt (16 multi-tone strands pulsing & flaring)
    const skirtMats = [shared.mats.skirtLime, shared.mats.skirtOlive, shared.mats.skirtDark, shared.mats.skirtYellow];
    const skirtStrands = [];
    const skirtRoot = new Group();
    skirtRoot.position.set(1.42, 0.02, 0);
    pivot.add(skirtRoot);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const mat = skirtMats[k % skirtMats.length];
      const holder = new Group();
      holder.position.set(0, Math.cos(a) * 0.16, Math.sin(a) * 0.16);
      skirtRoot.add(holder);
      const strand = addMesh(THREE, holder, shared.geos.skirtStrand, mat);
      strand.scale.set(1.05 + (k % 3) * 0.14, 1.15, 1);
      strand.rotation.x = a;
      skirtStrands.push({ holder, angle: a, idx: k });
    }

    // Articulated split-tail soft plastic trailer fluttering behind skirt
    const trailerPivot = new Group();
    trailerPivot.position.set(2.8, 0.0, 0);
    pivot.add(trailerPivot);
    const trailerMat = new MeshPhysicalMaterial({
      color: "#d4f258",
      roughness: 0.4,
      clearcoat: 0.6,
      transparent: true,
      opacity: 0.9,
      side: DoubleSide
    });
    const upperTail = addMesh(THREE, trailerPivot, shared.geos.feather, trailerMat, 0.1, 0.12, 0);
    upperTail.scale.set(2.3, 1.55, 1);
    upperTail.rotation.z = 0.18;
    const lowerTail = addMesh(THREE, trailerPivot, shared.geos.feather, trailerMat, 0.1, -0.14, 0);
    lowerTail.scale.set(2.2, 1.45, 1);
    lowerTail.rotation.z = -0.22;

    let chatterPhase = 0;
    let flareSmooth = 0.5;
    return {
      root,
      pivot,
      lineAnchor,
      bladePivot,
      reset() {
        chatterPhase = 0;
        flareSmooth = 0.5;
      },
      animate(st) {
        const { dt, phase, wobble, pulling, bottom, burst, gesture, retrieveScale, hardYaw } = st;
        const mix = (s) => 1 - Math.exp(-dt / s);
        const hz = bottom
          ? 2.2
          : pulling
            ? (16.5 + (gesture === "dash" ? 7 : 0)) * (0.78 + 0.22 * retrieveScale)
            : gesture === "shake"
              ? 14
              : 5.5;
        chatterPhase = (chatterPhase + hz * Math.PI * 2 * dt) % (Math.PI * 2);
        const thump = bottom ? 0.12 : pulling ? 0.95 : gesture === "shake" ? 0.72 : 0.28 + 0.4 * burst;

        // Violent blade chatter drives head shake!
        bladePivot.rotation.y = Math.sin(chatterPhase) * (0.62 * thump + 0.08);
        bladePivot.rotation.z = Math.cos(chatterPhase) * 0.18 * thump;

        pivot.rotation.y = hardYaw - Math.sin(chatterPhase) * 0.24 * thump;
        pivot.rotation.x = Math.sin(chatterPhase + 0.5) * 0.26 * thump;
        pivot.rotation.z = Math.cos(chatterPhase) * 0.09 * thump;

        // Skirt flares wide open on pause/bottom/drop, streamlines & pulses during fast retrieve
        const wantFlare = bottom || !pulling || gesture === "drop" || gesture === "drag" ? 0.68 : 0.16 + 0.18 * Math.abs(Math.sin(chatterPhase * 0.5));
        flareSmooth += (wantFlare - flareSmooth) * mix(0.11);
        for (const s of skirtStrands) {
          const flutter = Math.sin(chatterPhase * 0.5 - s.idx * 0.42) * (0.08 + 0.12 * thump);
          const f = flareSmooth + flutter;
          s.holder.rotation.z = Math.cos(s.angle) * f;
          s.holder.rotation.y = -Math.sin(s.angle) * f;
        }

        trailerPivot.rotation.y = Math.sin(chatterPhase * 0.5 - 1.2) * (0.35 * thump + 0.12);
        trailerPivot.rotation.z = Math.sin(phase * 1.3) * 0.14;
      }
    };
  }

  // ==================== 7. TEXAS RIG (德州钓组) ====================
  function buildTexasRig(THREE, shared) {
    const { Group, Object3D, LatheGeometry, BufferGeometry, Float32BufferAttribute, MeshPhysicalMaterial, ConeGeometry, Vector2, Color, MathUtils, DoubleSide, DynamicDrawUsage } = THREE;
    const root = new Group();
    const pivot = new Group();
    pivot.rotation.order = "YXZ";
    root.add(pivot);

    // Sliding tungsten conical bullet sinker (子弹铅)
    const bulletGroup = new Group();
    pivot.add(bulletGroup);
    const bulletPts = [
      [0.03, 0.0],
      [0.14, 0.14],
      [0.28, 0.42],
      [0.36, 0.72],
      [0.37, 0.92],
      [0.24, 0.95],
      [0.05, 0.90]
    ].map(([r, y]) => new Vector2(r, y));
    const bulletGeo = new LatheGeometry(bulletPts, 18);
    bulletGeo.rotateZ(-Math.PI / 2);
    addMesh(THREE, bulletGroup, bulletGeo, shared.mats.tungsten, 0.0, 0, 0);

    const lineAnchor = new Object3D();
    lineAnchor.position.set(-0.08, 0, 0);
    bulletGroup.add(lineAnchor);

    // Ruby-red glass clacker bead
    addMesh(THREE, pivot, shared.geos.bead, shared.mats.rubyGlass, 1.12, 0, 0).scale.setScalar(0.96);

    // EWG wide-gap offset worm hook (authentic crank step + deep belly + tucked weedless point)
    addRing(THREE, shared, pivot, 1.36, 0.02, 0, true, shared.mats.darkSteel);
    addWire(THREE, pivot, [
      [1.40, 0.02, 0],
      [1.76, 0.02, 0],
      [1.82, -0.34, 0],
      [2.25, -0.78, 0],
      [3.12, -0.82, 0],
      [3.68, -0.38, 0],
      [3.62, 0.18, 0],
      [3.16, 0.28, 0]
    ], 0.054, shared.mats.darkSteel);
    const tip = addMesh(THREE, pivot, shared.geos.hookTip, shared.mats.darkSteel, 3.04, 0.28, 0);
    tip.rotation.z = Math.PI * 0.5;

    // Ribbed soft-plastic worm body (watermelon-plum with magenta flake)
    const cWormBack = new Color("#5b1f4e");
    const cWormMid = new Color("#9b3162");
    const cWormBelly = new Color("#d96588");
    const wormStations = [
      [1.46, 0.16, -0.14, 0.16],
      [1.85, 0.28, -0.24, 0.26],
      [2.55, 0.30, -0.26, 0.28],
      [3.45, 0.26, -0.23, 0.25],
      [4.28, 0.19, -0.17, 0.18]
    ];
    const wormGeo = buildLoftedBody(THREE, wormStations, 26, 16, (tone, t, bx, ny) => {
      const rib = 0.92 + 0.08 * Math.sin(bx * 24);
      tone.copy(cWormMid);
      if (ny > 0.1) tone.lerp(cWormBack, MathUtils.smoothstep(ny, 0.1, 0.85));
      else if (ny < -0.2) tone.lerp(cWormBelly, MathUtils.smoothstep(-ny, 0.2, 0.85));
      const flake = Math.sin(bx * 67 + ny * 31);
      if (flake > 0.84) tone.offsetHSL(0.01, 0.1, 0.18);
      tone.multiplyScalar(rib);
    });
    const wormMat = new MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.38,
      clearcoat: 0.72,
      clearcoatRoughness: 0.24,
      side: DoubleSide
    });
    addMesh(THREE, pivot, wormGeo, wormMat);

    // Pre-allocated dynamic deforming curly ribbon tail (updated in-place, zero per-frame allocation)
    const tailSegs = 44;
    const tPos = new Float32Array((tailSegs + 1) * 2 * 3);
    const tIdx = [];
    for (let i = 0; i < tailSegs; i++) {
      const a = 2 * i;
      tIdx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    const tailGeo = new BufferGeometry();
    const tailPosAttr = new Float32BufferAttribute(tPos, 3);
    tailPosAttr.setUsage(DynamicDrawUsage);
    tailGeo.setAttribute("position", tailPosAttr);
    tailGeo.setIndex(tIdx);
    const tailMat = new MeshPhysicalMaterial({
      color: "#c83b72",
      emissive: "#55122b",
      emissiveIntensity: 0.16,
      roughness: 0.38,
      clearcoat: 0.52,
      transparent: true,
      opacity: 0.9,
      side: DoubleSide
    });
    const tailRibbon = addMesh(THREE, pivot, tailGeo, tailMat, 4.22, 0, 0);
    tailRibbon.frustumCulled = false;

    const deformTail = (phaseVal, activity) => {
      const flow = MathUtils.smoothstep(activity, 0.05, 0.95);
      const len = MathUtils.lerp(1.75, 3.05, flow);
      for (let i = 0; i <= tailSegs; i++) {
        const u = i / tailSegs;
        const skirt = MathUtils.smoothstep(u, 0, 0.18);
        const wave = phaseVal - u * 6.8;
        const ang = -0.95 + Math.PI * 2 * (1.42 - 0.18 * flow) * u + flow * (phaseVal * 0.85 + 0.3 * Math.sin(wave) * skirt);
        const coil = skirt * (0.56 - 0.28 * u) * (1 + 0.24 * flow * Math.sin(wave - 0.4));
        const cx = len * u + 0.10 * flow * skirt * Math.sin(wave) * u;
        const cy = coil * Math.sin(ang);
        const cz = coil * Math.cos(ang);
        const width = MathUtils.lerp(0.18, 0.88, skirt) * (1 - 0.94 * Math.pow(MathUtils.smoothstep(u, 0.18, 1), 0.82));
        const twist = ang + 0.58 + 0.22 * flow * Math.sin(wave - 0.85);
        for (let edge = 0; edge < 2; edge++) {
          const margin = width * (edge ? 0.65 : -0.35);
          tailPosAttr.setXYZ(
            2 * i + edge,
            cx + margin * 0.18 * skirt,
            cy + margin * Math.sin(twist),
            cz + margin * Math.cos(twist)
          );
        }
      }
      tailPosAttr.needsUpdate = true;
      tailGeo.computeVertexNormals();
    };
    deformTail(0, 0.2);

    let bulletSlide = 0;
    let tailAct = 0.2;
    let tailPhase = 0;
    return {
      root,
      pivot,
      lineAnchor,
      bulletGroup,
      reset() {
        bulletSlide = 0;
        tailAct = 0.2;
        tailPhase = 0;
        bulletGroup.position.x = 0;
        deformTail(0, 0.2);
      },
      animate(st) {
        const { dt, speed, pulling, falling, bottom, burst, gesture, hardYaw } = st;
        const mix = (s) => 1 - Math.exp(-dt / s);
        // Bullet sinker slides slightly forward during free-fall and clicks back against glass bead on hop/drag
        const wantSlide = falling && !pulling ? -0.34 : 0;
        bulletSlide += (wantSlide - bulletSlide) * mix(0.12);
        bulletGroup.position.x = bulletSlide;

        const wantAct = bottom && !pulling && gesture !== "shake"
          ? 0.16
          : MathUtils.clamp(speed / 65 + burst * 0.65 + (gesture === "shake" ? 0.55 : 0) + (gesture === "drag" ? 0.35 : 0), 0.22, 1);
        tailAct += (wantAct - tailAct) * mix(0.08);
        tailPhase = (tailPhase + dt * (2.6 + 8.5 * tailAct)) % (Math.PI * 2);
        deformTail(tailPhase, tailAct);

        const shakeAmt = gesture === "shake" ? 0.24 : 0;
        pivot.rotation.y = hardYaw + Math.sin(tailPhase * 0.7) * (0.14 * tailAct + shakeAmt);
        pivot.rotation.x = Math.sin(tailPhase * 0.9) * (0.12 * tailAct + shakeAmt * 0.7);
        // Nose-down on bottom/fall, noses up on hop
        const basePitch = bottom ? 0.14 : falling ? 0.38 : -0.18;
        pivot.rotation.z = basePitch + Math.sin(tailPhase) * shakeAmt * 0.5;
      }
    };
  }

  // ==================== 8. SWIMBAIT (大型泳饵) ====================
  function buildSwimbaitRig(THREE, shared) {
    const { Group, Object3D, Shape, ExtrudeGeometry, MeshPhysicalMaterial, Color, MathUtils, DoubleSide } = THREE;
    const root = new Group();
    const pivot = new Group();
    pivot.rotation.order = "YXZ";
    root.add(pivot);

    // Rich trout/shad palette for commanding 4-segment multi-jointed swimbait
    const cBack = new Color("#285754");
    const cSilver = new Color("#dae6ec");
    const cRose = new Color("#ec8ca6");
    const cBelly = new Color("#f5f3e8");
    const cSpot = new Color("#142b2a");
    const swimColor = (tone, t, bx, ny) => {
      tone.copy(cSilver);
      if (ny > 0.18) {
        tone.lerp(cBack, MathUtils.smoothstep(ny, 0.18, 0.85));
        const dot = Math.sin(bx * 7.8 + ny * 9.1) * Math.cos(bx * 6.3 - ny * 8.2);
        if (dot > 0.55 && ny > 0.3) tone.lerp(cSpot, 0.72);
      } else if (ny < -0.35) {
        tone.lerp(cBelly, MathUtils.smoothstep(-ny, 0.35, 0.9));
      } else {
        // Soft rose lateral rainbow-trout stripe
        const band = Math.exp(-Math.pow((ny + 0.04) / 0.24, 2));
        tone.lerp(cRose, band * 0.58);
      }
    };
    const bodyMat = new MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 0.42,
      roughness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.15,
      iridescence: 0.42,
      iridescenceThicknessRange: [170, 350],
      side: DoubleSide
    });

    // Helper for sculpted 3D fins
    const makeFin = (pts, depth = 0.03) => {
      const sh = new Shape();
      sh.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
      sh.closePath();
      const g = new ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
      g.translate(0, 0, -depth * 0.5);
      return g;
    };

    // Segment 0: Head + front torso (x: 0 -> 2.22)
    const seg0Geo = buildLoftedBody(THREE, [
      [0.0,  0.06, -0.08, 0.06],
      [0.32, 0.44, -0.40, 0.34],
      [0.95, 0.78, -0.66, 0.54],
      [1.68, 0.96, -0.80, 0.62],
      [2.22, 1.00, -0.82, 0.62]
    ], 18, 22, swimColor, { noseTip: 0.04 });
    addMesh(THREE, pivot, seg0Geo, bodyMat);

    // Eyes, gill arcs & pectoral fins on seg0
    const pecGeo = makeFin([[0, 0], [0.75, -0.34], [0.58, -0.58], [0.05, -0.18]], 0.024);
    for (const side of [-1, 1]) {
      const iris = addMesh(THREE, pivot, shared.geos.eye, shared.mats.silverIris, 0.64, 0.14, side * 0.42);
      iris.scale.set(1.25, 1.25, 0.42);
      const pup = addMesh(THREE, pivot, shared.geos.pupil, shared.mats.pupil, 0.62, 0.14, side * 0.47);
      pup.scale.set(1.08, 1.08, 0.4);
      const pec = addMesh(THREE, pivot, pecGeo, shared.mats.finTranslucent, 1.28, -0.32, side * 0.54);
      pec.rotation.y = side * -0.42;
      pec.rotation.x = side * 0.28;
    }
    addTreble(THREE, shared, pivot, 1.72, -0.82, 1.48);

    // Twin hinge eyelets between seg0 & seg1
    addRing(THREE, shared, pivot, 2.26, 0.32, 0, true);
    addRing(THREE, shared, pivot, 2.26, -0.28, 0, true);

    // Segment 1: Mid-front (piv1 at x = 2.30, local x: 0 -> 1.88)
    const piv1 = new Group();
    piv1.position.set(2.30, 0, 0);
    pivot.add(piv1);
    const seg1Geo = buildLoftedBody(THREE, [
      [0.08, 0.96, -0.78, 0.58],
      [0.65, 0.95, -0.76, 0.56],
      [1.30, 0.86, -0.68, 0.48],
      [1.86, 0.72, -0.56, 0.40]
    ], 14, 20, (tone, t, bx, ny) => swimColor(tone, t, bx + 2.3, ny));
    addMesh(THREE, piv1, seg1Geo, bodyMat);
    // Dorsal fin on seg1
    const dorsalGeo = makeFin([[0, 0], [0.42, 0.64], [1.42, 0.54], [1.56, -0.02]], 0.03);
    addMesh(THREE, piv1, dorsalGeo, shared.mats.finTranslucent, 0.16, 0.86, 0);
    addTreble(THREE, shared, piv1, 1.15, -0.68, 1.44);
    addRing(THREE, shared, piv1, 1.92, 0.22, 0, true);
    addRing(THREE, shared, piv1, 1.92, -0.18, 0, true);

    // Segment 2: Mid-rear (piv2 at local x = 1.96, local x: 0 -> 1.56)
    const piv2 = new Group();
    piv2.position.set(1.96, 0, 0);
    piv1.add(piv2);
    const seg2Geo = buildLoftedBody(THREE, [
      [0.08, 0.68, -0.52, 0.38],
      [0.62, 0.54, -0.42, 0.30],
      [1.18, 0.38, -0.32, 0.22],
      [1.54, 0.28, -0.25, 0.16]
    ], 12, 18, (tone, t, bx, ny) => swimColor(tone, t, bx + 4.26, ny));
    addMesh(THREE, piv2, seg2Geo, bodyMat);
    const analGeo = makeFin([[0, 0], [0.35, -0.40], [0.92, -0.30], [1.02, 0.05]], 0.026);
    addMesh(THREE, piv2, analGeo, shared.mats.finTranslucent, 0.24, -0.44, 0);
    addRing(THREE, shared, piv2, 1.60, 0.06, 0, true);

    // Segment 3: Tail peduncle + sculpted forked caudal tail fin (piv3 at local x = 1.64)
    const piv3 = new Group();
    piv3.position.set(1.64, 0, 0);
    piv2.add(piv3);
    const seg3Geo = buildLoftedBody(THREE, [
      [0.06, 0.26, -0.23, 0.15],
      [0.48, 0.22, -0.20, 0.11],
      [0.86, 0.24, -0.22, 0.08]
    ], 8, 14, (tone, t, bx, ny) => swimColor(tone, t, bx + 5.90, ny));
    addMesh(THREE, piv3, seg3Geo, bodyMat);
    const caudalGeo = makeFin([
      [0.0, 0.18],
      [1.22, 0.98],
      [1.36, 0.72],
      [0.78, 0.0],
      [1.36, -0.74],
      [1.20, -0.96],
      [0.0, -0.18]
    ], 0.036);
    addMesh(THREE, piv3, caudalGeo, shared.mats.finTranslucent, 0.72, 0, 0);

    addRing(THREE, shared, pivot, -0.09, -0.02, 0, false);
    const lineAnchor = new Object3D();
    lineAnchor.position.set(-0.18, -0.02, 0);
    pivot.add(lineAnchor);

    let swimPhase = 0;
    let slashBias = 0;
    return {
      root,
      pivot,
      lineAnchor,
      joints: [piv1, piv2, piv3],
      reset() {
        swimPhase = 0;
        slashBias = 0;
        piv1.rotation.y = piv2.rotation.y = piv3.rotation.y = 0;
      },
      animate(st) {
        const { dt, speed, pulling, bottom, burst, gesture, retrieveScale, hardYaw, dogDir } = st;
        const mix = (s) => 1 - Math.exp(-dt / s);
        const speedFactor = MathUtils.clamp(speed / 72, 0.25, 1.8);
        const freq = bottom
          ? 0.9
          : pulling
            ? (2.8 + 1.4 * speedFactor) * (gesture === "dash" ? 1.4 : 1) * (0.78 + 0.22 * retrieveScale)
            : 1.8;
        swimPhase = (swimPhase + freq * Math.PI * 2 * dt) % (Math.PI * 2);

        // Glide-bait jackknife slash bias on twitch/dash
        const wantSlash = (gesture === "twitch" || gesture === "dash") && burst > 0.2 ? dogDir * 0.42 * burst : 0;
        slashBias += (wantSlash - slashBias) * mix(wantSlash !== 0 ? 0.06 : 0.18);

        const amp = bottom ? 0.14 : pulling ? 0.88 + 0.2 * burst : 0.45;
        // Progressive traveling S-wave across all 4 articulated segments
        pivot.rotation.y = hardYaw + Math.sin(swimPhase) * 0.18 * amp + slashBias * 0.75;
        pivot.rotation.x = Math.sin(swimPhase + 0.5) * 0.18 * amp - slashBias * 0.4;
        pivot.rotation.z = Math.sin(swimPhase * 0.5) * 0.06;

        piv1.rotation.y = Math.sin(swimPhase - 0.95) * 0.28 * amp + slashBias * 0.52;
        piv2.rotation.y = Math.sin(swimPhase - 1.95) * 0.38 * amp + slashBias * 0.64;
        piv3.rotation.y = Math.sin(swimPhase - 2.95) * 0.52 * amp + slashBias * 0.72;
        piv3.rotation.x = Math.sin(swimPhase - 2.4) * 0.12 * amp;
      }
    };
  }

  // ==================== REUSABLE 3D FX POOL ====================
  // Pre-allocated ripple rings, spray droplets, and metallic flash glints (0 per-frame allocation)
  function createFxPool(THREE, shared, parentGroup) {
    const { Group, Mesh, MeshBasicMaterial, DoubleSide } = THREE;
    const group = new Group();
    parentGroup.add(group);

    const rings = [];
    for (let i = 0; i < 4; i++) {
      const mat = new MeshBasicMaterial({
        color: "#e6f8ff",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: DoubleSide
      });
      const m = new Mesh(shared.geos.ripple, mat);
      m.visible = false;
      m.rotation.x = 0.72; // tilted water-surface perspective
      group.add(m);
      rings.push({ mesh: m, mat, age: 0, life: 0, x: 0, y: 0, maxScale: 3.2 });
    }

    const droplets = [];
    for (let i = 0; i < 10; i++) {
      const m = new Mesh(shared.geos.droplet, shared.mats.droplet);
      m.visible = false;
      group.add(m);
      droplets.push({ mesh: m, age: 0, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
    }

    const glints = [];
    for (let i = 0; i < 2; i++) {
      const m = new Mesh(shared.geos.glint, shared.mats.glint);
      m.visible = false;
      group.add(m);
      glints.push({ mesh: m, age: 0, life: 0, x: 0, y: 0, z: 0, maxScale: 1.5, spin: 0 });
    }

    let ringCursor = 0;
    let dropCursor = 0;
    let glintCursor = 0;

    return {
      group,
      reset() {
        for (const r of rings) { r.life = 0; r.mesh.visible = false; }
        for (const d of droplets) { d.life = 0; d.mesh.visible = false; }
        for (const g of glints) { g.life = 0; g.mesh.visible = false; }
      },
      spawnRing(ox = 0, oy = 0, maxScale = 3.2, life = 0.48) {
        const r = rings[ringCursor++ % rings.length];
        r.age = 0;
        r.life = life;
        r.x = ox;
        r.y = oy;
        r.maxScale = maxScale;
        r.mesh.position.set(ox, oy, -0.2);
        r.mesh.scale.set(0.4, 0.28, 1);
        r.mat.opacity = 0.65;
        r.mesh.visible = true;
      },
      spawnSpray(count = 5, dirX = -1, power = 1, ox = 0, oy = 0) {
        for (let i = 0; i < count; i++) {
          const d = droplets[dropCursor++ % droplets.length];
          d.age = 0;
          d.life = 0.28 + Math.random() * 0.24;
          d.x = ox + (Math.random() - 0.5) * 0.4;
          d.y = oy + (Math.random() - 0.5) * 0.3;
          d.z = 0.2 + Math.random() * 0.4;
          d.vx = dirX * (2.2 + Math.random() * 4.8) * power + (Math.random() - 0.5) * 2.8;
          d.vy = (3.4 + Math.random() * 4.8) * power;
          d.vz = (Math.random() - 0.5) * 2.0;
          d.mesh.position.set(d.x, d.y, d.z);
          d.mesh.scale.setScalar(0.85 + Math.random() * 0.45);
          d.mesh.visible = true;
        }
      },
      spawnGlint(ox = 1.6, oy = 0.1, maxScale = 1.65) {
        const g = glints[glintCursor++ % glints.length];
        g.age = 0;
        g.life = 0.22;
        g.x = ox;
        g.y = oy;
        g.z = 0.85;
        g.maxScale = maxScale;
        g.spin = Math.random() * Math.PI;
        g.mesh.position.set(g.x, g.y, g.z);
        g.mesh.scale.setScalar(0.1);
        g.mesh.rotation.z = g.spin;
        g.mesh.visible = true;
      },
      update(dt, shiftX, shiftY) {
        for (const r of rings) {
          if (r.life <= 0) continue;
          r.age += dt;
          if (r.age >= r.life) {
            r.life = 0;
            r.mesh.visible = false;
            continue;
          }
          r.x -= shiftX;
          r.y -= shiftY;
          const k = r.age / r.life;
          const s = 0.45 + r.maxScale * k;
          r.mesh.position.set(r.x, r.y, -0.2);
          r.mesh.scale.set(s, s * 0.52, 1);
          r.mat.opacity = 0.62 * (1 - k) * (1 - k);
        }
        for (const d of droplets) {
          if (d.life <= 0) continue;
          d.age += dt;
          if (d.age >= d.life) {
            d.life = 0;
            d.mesh.visible = false;
            continue;
          }
          d.vy -= 18 * dt;
          d.x += d.vx * dt - shiftX;
          d.y += d.vy * dt - shiftY;
          d.z += d.vz * dt;
          const k = d.age / d.life;
          d.mesh.position.set(d.x, d.y, d.z);
          d.mesh.scale.setScalar(Math.max(0.05, (1 - k) * 1.15));
        }
        for (const g of glints) {
          if (g.life <= 0) continue;
          g.age += dt;
          if (g.age >= g.life) {
            g.life = 0;
            g.mesh.visible = false;
            continue;
          }
          const k = g.age / g.life;
          const pulse = Math.sin(k * Math.PI);
          g.mesh.position.set(g.x, g.y, g.z);
          g.mesh.rotation.z = g.spin + k * 0.9;
          g.mesh.scale.setScalar(Math.max(0.05, pulse * g.maxScale));
        }
      }
    };
  }

  // ==================== ENHANCED LURE CLASS ====================
  function enhanceLureClass(BaseLure, THREE) {
    const { Vector2, Vector3, MathUtils } = THREE;

    return class EnhancedLure extends BaseLure {
      constructor(vibPaint, vibFoilRoughness) {
        super(vibPaint, vibFoilRoughness);
        this.retrieveScale = 1;
        this.gesture = "";
        this._lineTmp = new Vector3();
        this._shared = createSharedAssets(THREE);
        this._rigs = {
          frog: buildFrogRig(THREE, this._shared),
          popper: buildPopperRig(THREE, this._shared),
          pencil: buildPencilRig(THREE, this._shared),
          spoon: buildSpoonRig(THREE, this._shared),
          spinner: buildSpinnerRig(THREE, this._shared),
          chatter: buildChatterRig(THREE, this._shared),
          texas: buildTexasRig(THREE, this._shared),
          swimbait: buildSwimbaitRig(THREE, this._shared)
        };
        for (const rig of Object.values(this._rigs)) {
          rig.root.visible = false;
          this.group.add(rig.root);
        }
        this._fx = createFxPool(THREE, this._shared, this.group);
        this._activeRig = null;
        this._bobSeed = Math.random() * Math.PI * 2;
        this.setKind(this.kind || "jig-paddle-tail");
        this.reset();
      }

      setKind(kind = "jig-paddle-tail") {
        const resolved = Object.hasOwn(LURE_CONFIG, kind) ? kind : "jig-paddle-tail";
        super.setKind(resolved);
        if (!this._rigs) return;
        const rig = this._rigs[resolved] || null;
        this._activeRig = rig;
        for (const [id, r] of Object.entries(this._rigs)) {
          r.root.visible = id === resolved;
        }
        if (rig) {
          this.jig.visible = false;
          this.tail.visible = false;
          this.curl.ribbon.visible = false;
          this.wacky.group.visible = false;
          this.hardPivot.visible = false;
          this.minnow.visible = false;
          this.vib.visible = false;
        }
      }

      linePoint() {
        const anchorObj = this.jig.visible ? this.jigEye : this._activeRig?.lineAnchor;
        if (!anchorObj) return this.pos;
        this.group.updateMatrixWorld(true);
        const tmp = this._lineTmp || new Vector3();
        const offset = anchorObj.getWorldPosition(tmp).sub(this.group.position);
        return new Vector2(this.pos.x + offset.x, this.pos.y - offset.y);
      }

      reset() {
        const savedScale = Number.isFinite(this.retrieveScale) && this.retrieveScale > 0 ? this.retrieveScale : 1;
        super.reset();
        this.retrieveScale = savedScale;
        this.gesture = "";
        this.floatY = null;
        this._dogDir = 1;
        this._dogTimer = 0;
        this._actionTimer = 0;
        this._gestureBurst = 0;
        this._gestureCool = 0;
        this._prevGesture = "";
        this._splashCool = 0;
        this._hopCool = 0;
        this._glintCool = 0;
        this._huntTimer = 0.8;
        if (this._rigs) {
          for (const rig of Object.values(this._rigs)) rig.reset();
        }
        if (this._fx) this._fx.reset();
      }

      startCast(from, to) {
        super.startCast(from, to);
        this.floatY = to.y;
        this._dogDir = this.fallFacing || 1;
        this._dogTimer = 0;
        this._actionTimer = 0;
        this._gestureBurst = 0;
        this._gestureCool = 0;
        this._prevGesture = "";
        if (this._fx) this._fx.reset();
        if (this._activeRig) {
          this._activeRig.pivot.rotation.set(0, this.hardYaw, 0);
        }
      }

      _triggerSplash(ctx, ringScale = 2.8, drops = 4, dirX = 0, power = 1) {
        if (this._fx) {
          this._fx.spawnRing(0, 0, ringScale, 0.48);
          if (drops > 0) this._fx.spawnSpray(drops, dirX, power, 0, 0.15);
        }
        if (this._splashCool <= 0 && ctx.onSplash) {
          this._splashCool = 0.36;
          ctx.onSplash(this.pos);
        }
      }

      _triggerHopFx(ctx, ringScale = 2.2) {
        if (this._fx) {
          this._fx.spawnRing(0, -0.3, ringScale, 0.42);
        }
        if (this._hopCool <= 0 && ctx.onHop) {
          this._hopCool = 0.38;
          ctx.onHop(this.pos);
        }
      }

      update(dt, t, ctx) {
        const { anchor, holding, surfaceY, originX, originY, viewH } = ctx;
        const safeDt = dt > 1e-5 ? dt : 1e-5;
        this.time = t;
        const prevX = this.pos.x;
        const prevY = this.pos.y;
        const wasCasting = this.mode === "cast";
        // Full-water clicks may land inside the small visual margins. Ease
        // back to the playable field on subsequent frames instead of snapping.
        const edgeStep = dt * 180;
        const bottomY = ctx.water ? Math.max(ctx.bottomY, prevY-edgeStep) : ctx.bottomY;

        const cfg = LURE_CONFIG[this.kind] || LURE_CONFIG["jig-paddle-tail"];
        const rScale = Number.isFinite(this.retrieveScale) && this.retrieveScale > 0
          ? MathUtils.clamp(this.retrieveScale, 0.35, 2.5)
          : 1;
        const gesture = typeof this.gesture === "string" ? this.gesture : "";

        this._splashCool = Math.max(0, (this._splashCool || 0) - dt);
        this._hopCool = Math.max(0, (this._hopCool || 0) - dt);
        this._glintCool = Math.max(0, (this._glintCool || 0) - dt);
        this._gestureCool = Math.max(0, (this._gestureCool || 0) - dt);
        this._gestureBurst = Math.max(0, (this._gestureBurst || 0) - dt * 2.8);

        const freshGesture = gesture && (gesture !== this._prevGesture || this._gestureCool <= 0);
        this._prevGesture = gesture;

        const sink = cfg.sink;
        let retrieve = cfg.retrieve * rScale;
        if (gesture === "dash") retrieve *= 1.38;
        else if (gesture === "drag") retrieve *= 0.66;
        else if (gesture === "shake") retrieve *= 0.45;
        else if (gesture === "twitch" || gesture === "hop") retrieve *= 1.12;
        else if (gesture === "steady") retrieve *= 1.02;

        if (wasCasting) {
          const reach=Math.abs(this.castTo.x-this.castFrom.x);
          const duration=ctx.water ? .30+Math.min(.30,reach/3900) : .30;
          this.castT = Math.min(1,this.castT + dt / duration);
          const k=this.castT;
          // One continuous ballistic path, including casts across the middle.
          const lift=ctx.water ? Math.max(0,Math.min(this.castFrom.y-originY-20,
            (this.castTo.y-this.castFrom.y)*.29+Math.min(150,reach*.12))) : 0;
          this.pos.set(MathUtils.lerp(this.castFrom.x,this.castTo.x,k),
            MathUtils.lerp(this.castFrom.y,this.castTo.y,k)-4*lift*k*(1-k));
          if (k >= 1) {
            this.pos.copy(this.castTo);
            this.length = this.pos.distanceTo(anchor);
            this.floatY = ctx.water && cfg.topwater ? surfaceY+8 :
              MathUtils.clamp(this.castTo.y, surfaceY + 12, Math.max(surfaceY + 16, bottomY - 18));
            this._triggerSplash(ctx, 3.3, 5, this.fallFacing * 0.4, 0.85);
            this.mode = "fall";
            this.vel.set(0, cfg.topwater ? 14 : Math.min(24, sink * 0.44));
          }
        } else if (this.mode !== "hooked" && this.mode !== "fight") {
          const dxA = anchor.x - this.pos.x;
          const dyA = anchor.y - this.pos.y;
          const distA = Math.hypot(dxA, dyA) || 1;
          const pullDirX = dxA / distA;
          const pullDirY = dyA / distA;

          // Gesture impulse triggers (works both while holding or on pause taps)
          if (freshGesture) {
            if (gesture === "twitch") {
              this._gestureBurst = 1.0;
              this._gestureCool = 0.34;
              this._dogDir = -(this._dogDir || 1);
              if (cfg.topwater) {
                if (this.kind === "popper") {
                  this.vel.x += pullDirX * 115 * rScale;
                  this.vel.y += 14;
                  this._triggerSplash(ctx, 3.5, 7, pullDirX, 1.25);
                } else if (this.kind === "pencil") {
                  this.vel.x += pullDirX * 92 * rScale;
                  this.vel.y += this._dogDir * 36;
                  this._triggerSplash(ctx, 2.7, 3, pullDirX * 0.5, 0.75);
                } else {
                  // frog twitch-skip
                  this.vel.x += pullDirX * 105 * rScale;
                  this.vel.y -= 28;
                  this.hopT = 0.18;
                  this.mode = "hop";
                  this._triggerSplash(ctx, 3.0, 5, pullDirX * 0.4, 0.9);
                }
              } else {
                this.vel.x += pullDirX * 92 * rScale;
                this.vel.y += Math.min(-24, pullDirY * 55) - 22;
                if (this.kind === "spoon" || this.kind === "spinner" || this.kind === "chatter" || this.kind === "swimbait") {
                  if (this._fx) this._fx.spawnGlint(1.6, 0.1, 1.75);
                }
              }
            } else if (gesture === "hop") {
              this._gestureBurst = 1.0;
              this._gestureCool = 0.42;
              this.hopT = 0.24;
              this.mode = "hop";
              if (cfg.topwater) {
                this.vel.x += pullDirX * 112 * rScale;
                this.vel.y -= 42;
                this._triggerSplash(ctx, 3.2, this.kind === "popper" ? 7 : 5, pullDirX, this.kind === "popper" ? 1.2 : 0.95);
              } else {
                this.vel.x += pullDirX * 58 * rScale;
                this.vel.y = -132 * (0.85 + 0.15 * rScale);
                this._triggerHopFx(ctx, 2.5);
              }
            } else if (gesture === "dash") {
              this._gestureBurst = 0.9;
              this._gestureCool = 0.36;
              if (cfg.topwater) {
                this._triggerSplash(ctx, 3.0, 5, pullDirX, 1.05);
              } else if (this._fx && (this.kind === "spoon" || this.kind === "spinner" || this.kind === "chatter")) {
                this._fx.spawnGlint(1.8, 0.05, 1.8);
              }
            } else if (gesture === "shake") {
              this._gestureBurst = 0.55;
              this._gestureCool = 0.26;
              if (cfg.topwater && this._fx) {
                this._fx.spawnRing(0, 0, 2.0, 0.36);
              }
            }
          }

          const activeHolding = holding && gesture !== "drop";
          if (activeHolding) {
            if (distA > 34) {
              const step = Math.min(distA - 26, retrieve * dt);
              this.pos.x += pullDirX * step;
              this.pos.y += pullDirY * step;
            }

            // Lure-specific retrieve trajectories
            if (this.kind === "frog") {
              this._actionTimer += dt * rScale;
              if (this._actionTimer >= 0.62) {
                this._actionTimer = 0;
                this._gestureBurst = Math.max(this._gestureBurst, 0.78);
                this.pos.x += pullDirX * 10 * rScale;
                this.pos.y -= 4;
                this._triggerSplash(ctx, 2.8, 4, pullDirX * 0.4, 0.8);
              }
            } else if (this.kind === "popper") {
              this._actionTimer += dt * rScale;
              if (this._actionTimer >= 0.7) {
                this._actionTimer = 0;
                this._gestureBurst = Math.max(this._gestureBurst, 0.85);
                this.pos.x += pullDirX * 9 * rScale;
                this._triggerSplash(ctx, 3.3, 6, pullDirX, 1.15);
              }
            } else if (this.kind === "pencil") {
              this._dogTimer += dt * (gesture === "dash" ? 1.45 : 1) * (0.8 + 0.2 * rScale);
              if (this._dogTimer >= 0.34) {
                this._dogTimer = 0;
                this._dogDir = -(this._dogDir || 1);
                if (this._fx) this._fx.spawnRing(0, 0, 2.3, 0.38);
                if (this._splashCool <= 0 && ctx.onSplash) {
                  this._splashCool = 0.52;
                  ctx.onSplash(this.pos);
                }
              }
              // Walk-the-dog gentle perpendicular S-weave while reeling
              if (distA > 48) {
                const perpX = -pullDirY;
                const perpY = pullDirX;
                const sway = this._dogDir * 32 * dt;
                this.pos.x += perpX * sway * 0.35;
                this.pos.y += perpY * sway * 0.55;
              }
            } else if (this.kind === "chatter") {
              // Periodic micro-hunting dart
              this._huntTimer -= dt;
              if (this._huntTimer <= 0) {
                this._huntTimer = 0.55 + Math.random() * 0.55;
                this.pos.y += (Math.random() - 0.5) * 9;
                if (this._fx) this._fx.spawnGlint(0.2, 0.1, 1.35);
              }
            } else if (this.kind === "texas" && gesture === "drag" && this.pos.y > bottomY - 34) {
              // Hugging bottom during drag
              this.pos.y = MathUtils.lerp(this.pos.y, bottomY, Math.min(1, 5 * dt));
              this._actionTimer += dt;
              if (this._actionTimer >= 0.72) {
                this._actionTimer = 0;
                this._triggerHopFx(ctx, 1.9);
              }
            } else if (this.kind === "swimbait" && distA > 50) {
              // Wide S-curve swim weave
              const sway = Math.sin(t * 4.2 * (0.85 + 0.15 * rScale)) * 22 * dt;
              this.pos.y += sway * 0.65;
            }

            // Apply residual impulse velocity smoothly
            this.vel.x *= 1 - Math.min(1, 7 * dt);
            this.vel.y *= 1 - Math.min(1, 7 * dt);
            this.pos.x += this.vel.x * dt * 0.32;
            this.pos.y += this.vel.y * dt * 0.32;

            if (cfg.topwater) {
              this.floatY = MathUtils.clamp(this.pos.y, surfaceY + 12, Math.max(surfaceY + 16, bottomY - 18));
            }

            this.vel.set((this.pos.x - prevX) / safeDt, (this.pos.y - prevY) / safeDt);
            if (Math.abs(this.vel.x) > 5) this.fallFacing = Math.sign(this.vel.x);
            this.mode = this.hopT > 0 ? "hop" : distA < 120 ? "reel" : "lift";
          } else if (cfg.topwater) {
            // Topwater lures float buoyantly near their cast/last landing floatY — NEVER forced to screen top!
            if (this.floatY == null) {
              this.floatY = MathUtils.clamp(this.pos.y, surfaceY + 12, Math.max(surfaceY + 16, bottomY - 18));
            } else if (Math.abs(this.pos.y - this.floatY) > 78) {
              // Adapt smoothly if spat out by a fish in another water layer
              this.floatY = MathUtils.clamp(this.pos.y - 22, surfaceY + 12, Math.max(surfaceY + 16, bottomY - 18));
            }
            if (this.mode === "lift" || this.mode === "reel") {
              this.mode = "fall";
            }
            const bobTarget = this.floatY + Math.sin(t * 2.5 + this._bobSeed) * 2.4;
            const springAcc = (bobTarget - this.pos.y) * 14 - this.vel.y * 4.8;
            this.vel.y += springAcc * dt;
            this.vel.x *= 1 - Math.min(1, 3.4 * dt);
            this.pos.x += this.vel.x * dt;
            this.pos.y += this.vel.y * dt;
            if (Math.abs(this.vel.x) > 8) this.fallFacing = Math.sign(this.vel.x);
          } else {
            // Sinking lures (original 5 + spoon, spinner, chatter, texas, swimbait)
            if (this.mode === "lift" || this.mode === "reel") {
              this.mode = "fall";
              this.vel.y = Math.max(Math.min(16, sink * 0.3), this.vel.y * 0.2);
            }
            const sinkEff = gesture === "drop" && (this.kind === "spoon" || this.kind === "swimbait")
              ? sink * 0.84
              : gesture === "shake"
                ? sink * 0.35
                : sink;
            this.vel.y += sinkEff * 2.25 * dt;
            this.vel.y = Math.min(this.vel.y, sinkEff);
            this.vel.x *= 1 - Math.min(1, (this.kind === "spoon" ? 1.8 : 2.6) * dt);

            // Spoon leaf-flutter pendulum horizontal glide while falling
            if (this.kind === "spoon" && this.mode === "fall" && this.pos.y < bottomY - 6) {
              this.vel.x += Math.sin(t * 4.5 + this._bobSeed) * 145 * dt;
              this.vel.x = MathUtils.clamp(this.vel.x, -68, 68);
            } else if (this.kind === "swimbait" && this.mode === "fall" && this.pos.y < bottomY - 8) {
              // Gentle forward glide on initial drop
              this.vel.x += (this.fallFacing || -1) * 18 * dt;
              this.vel.x = MathUtils.clamp(this.vel.x, -42, 42);
            }

            this.pos.x += this.vel.x * dt;
            this.pos.y += this.vel.y * dt;
            if (this.pos.y >= bottomY) {
              this.pos.y = bottomY;
              if (this.vel.y > 50) {
                this.vel.y *= -0.12;
              } else {
                this.vel.set(0, 0);
                if (this.mode !== "bottom") this.mode = "bottom";
              }
            }
          }

          const surfaceLimit=surfaceY+(cfg.topwater&&ctx.water?4:8);
          if (this.pos.y < surfaceLimit) {
            this.pos.y = surfaceLimit;
            this.vel.y = Math.max(0, this.vel.y);
          }
          if (this.pos.y > bottomY) {
            this.pos.y = bottomY;
            this.vel.y = Math.min(0, this.vel.y);
          }

          const dx2 = this.pos.x - anchor.x;
          const dy2 = this.pos.y - anchor.y;
          const d2 = Math.hypot(dx2, dy2);
          // Never teleport the lure when the angler changes hands or walks
          // the mouse across a wide screen. Keep the legacy test rig standalone.
          const maxLen = ctx.water ? Math.hypot(ctx.water.w,ctx.water.h) : 430;
          if (d2 > maxLen) {
            this.pos.set(anchor.x + (dx2 / d2) * maxLen, anchor.y + (dy2 / d2) * maxLen);
            this.vel.multiplyScalar(0.3);
          }
          if(ctx.water){
            const field=ctx.water;
            this.pos.x=MathUtils.clamp(this.pos.x,Math.min(field.x,prevX+edgeStep),
              Math.max(field.x+field.w,prevX-edgeStep));
            // A deep click lands first. Floating lures then rise to the surface
            // and a minnow returns to its swimming depth, slowing near the limit.
            const depthLimit=cfg.topwater ? surfaceY+12 :
              this.kind==='minnow' ? surfaceY+field.h*.42 : bottomY;
            const excess=Math.max(0,prevY-depthLimit);
            const rise=Math.min(1.65*field.h,90+excess*7)*dt;
            this.pos.y=Math.min(this.pos.y,depthLimit+Math.max(0,excess-rise));
            if(cfg.topwater){
              this.floatY=surfaceY+8;
              this.vel.y=MathUtils.clamp(this.vel.y,-24,24);
            }else if(this.pos.y>=depthLimit&&this.vel.y>0)this.vel.y=0;
          }
          this.length = Math.hypot(this.pos.x - anchor.x, this.pos.y - anchor.y);

          // Original jig idle bottom hop preserved
          if (this.mode === "bottom" && !holding && this.jig.visible) {
            this.hopTimer -= dt;
            if (this.hopTimer <= 0) {
              this.hopTimer = 1.8 + Math.random() * 1.8;
              this.hopT = 0.22;
              this.vel.y = -120;
              this.vel.x = (Math.random() - 0.5) * 34;
              this.mode = "hop";
              if (ctx.onHop) ctx.onHop(this.pos);
            }
          }
          if (this.hopT > 0) {
            this.hopT -= dt;
            if (this.hopT <= 0 && this.mode === "hop") this.mode = "fall";
          }
        }

        this.moveVy = dt > 0 ? (this.pos.y - prevY) / safeDt : 0;
        this.animate(dt, anchor, holding);

        if (this._fx) {
          const shiftX = (this.pos.x - prevX) / this.pxPerCm;
          const shiftY = -(this.pos.y - prevY) / this.pxPerCm;
          // A new impact ring originates here, not at the previous flight sample.
          this._fx.update(dt, wasCasting ? 0 : shiftX, wasCasting ? 0 : shiftY);
        }

        this.layout(originX, originY, viewH);
      }

      animate(dt, anchor, holding) {
        if (dt <= 0) return;
        const rScale = Number.isFinite(this.retrieveScale) && this.retrieveScale > 0
          ? MathUtils.clamp(this.retrieveScale, 0.35, 2.5)
          : 1;
        const gesture = typeof this.gesture === "string" ? this.gesture : "";

        // Original 5 lures: preserve exact original animate() + subtle gesture responsiveness
        if (!this._activeRig) {
          super.animate(dt, anchor, holding);
          if (gesture === "shake") {
            this.elastic.energy = Math.max(this.elastic.energy, 0.72);
            this.wobble = Math.max(this.wobble, 0.65);
            this.angle += Math.sin(this.phase * 2.2) * 0.08;
          } else if (gesture === "twitch" || gesture === "dash") {
            this.elastic.energy = Math.max(this.elastic.energy, 0.85);
            this.wobble = Math.min(1.2, this.wobble + 0.25 * (this._gestureBurst || 0));
          }
          if (this.kind === "vib" && this.flashInterest > 0.78 && this._glintCool <= 0 && this._fx) {
            this._glintCool = 0.28;
            this._fx.spawnGlint(0.8, 0, 1.35);
          }
          return;
        }

        // 8 new rigs animation driver
        const e = this.elastic;
        const speed = Math.hypot(this.vel.x, this.vel.y);
        this.speed = speed;
        const bottom = this.mode === "bottom";
        const falling = this.mode === "fall";
        const lifting = this.mode === "lift" || this.mode === "reel" || this.mode === "hop";
        const pulling = (lifting && speed > 4) || (holding && gesture !== "drop" && this.mode !== "cast");
        const mix = (seconds) => 1 - Math.exp(-dt / seconds);

        const vy = MathUtils.clamp(this.moveVy || 0, -310, 310);
        const prevVy = e.filteredVy;
        e.filteredVy += (vy - e.filteredVy) * mix(0.055);
        const kick = Math.min(1, Math.abs(e.filteredVy - prevVy) / (300 * Math.max(dt, 8e-3)));
        if (e.mode !== this.mode && (falling || lifting)) e.energy = Math.max(e.energy, 0.74);
        e.mode = this.mode;
        e.energy = Math.max(e.energy * Math.exp(-dt / 0.27), kick * 0.66, (this._gestureBurst || 0) * 0.6);

        const baseHz = this.kind === "chatter" ? (pulling ? 12 : 4.5)
          : this.kind === "spinner" ? (pulling ? 10 : 4)
          : this.kind === "spoon" ? (pulling ? 7.2 : 3.8)
          : this.kind === "pencil" ? (pulling ? 6.2 : 2.6)
          : this.kind === "swimbait" ? (pulling ? 4.4 : 2.1)
          : (pulling ? 6.4 : 2.8);
        const gestureHzMul = gesture === "dash" ? 1.35 : gesture === "shake" ? 1.55 : gesture === "drag" ? 0.75 : 1;
        this.phase = (this.phase + baseHz * gestureHzMul * (0.8 + 0.2 * rScale) * Math.PI * 2 * dt) % (Math.PI * 2);

        const targetWobble = bottom
          ? (gesture === "shake" ? 0.65 : gesture === "drag" ? 0.32 : 0.06)
          : pulling
            ? Math.min(1.2, 0.85 + 0.35 * (this._gestureBurst || 0))
            : Math.min(1, 0.28 + 0.55 * (this._gestureBurst || 0) + (gesture === "shake" ? 0.5 : 0));
        this.wobble += (targetWobble - this.wobble) * mix(0.09);

        // Metallic flashInterest for spoon, spinner, chatter, swimbait
        if (this.kind === "spoon") {
          this.flashInterest = (falling || pulling) ? Math.min(1, this.wobble * (0.45 + 0.55 * Math.abs(Math.sin(this.phase + 0.3)))) : 0;
        } else if (this.kind === "spinner") {
          this.flashInterest = !bottom ? Math.min(1, (pulling ? 0.88 : 0.45) * (0.65 + 0.35 * Math.abs(Math.sin(this.phase * 1.4)))) : 0;
        } else if (this.kind === "chatter") {
          this.flashInterest = pulling ? Math.min(1, 0.75 * Math.abs(Math.sin(this.phase * 1.2))) : 0;
        } else if (this.kind === "swimbait" || this.kind === "pencil" || this.kind === "popper") {
          this.flashInterest = pulling || (this._gestureBurst || 0) > 0.2 ? Math.min(0.7, this.wobble * 0.48) : 0;
        } else {
          this.flashInterest = (this._gestureBurst || 0) * 0.35;
        }

        // Occasional metallic flash star glint on peak metal roll
        if ((this.kind === "spoon" || this.kind === "spinner") && this.flashInterest > 0.72 && this._glintCool <= 0 && this._fx) {
          this._glintCool = this.kind === "spinner" ? 0.32 : 0.42;
          this._fx.spawnGlint(this.kind === "spinner" ? 1.8 : 2.1, 0.1, 1.45);
        }

        const facing = this.fallFacing || -1;
        const towardRight = facing > 0;
        const targetYaw = towardRight ? Math.PI : 0;
        this.hardYaw += (targetYaw - this.hardYaw) * mix(0.095);

        const tow = Math.atan2(anchor.y - this.pos.y, this.pos.x - anchor.x);
        const relPitch = MathUtils.euclideanModulo(tow + (towardRight ? Math.PI : 0) + Math.PI, 2 * Math.PI) - Math.PI;
        const cfg = LURE_CONFIG[this.kind];
        let wantAngle;
        if (cfg.topwater) {
          wantAngle = pulling ? MathUtils.clamp(relPitch * 0.45, -0.35, 0.35) : 0;
        } else if (this.mode === "hop") {
          wantAngle = 0.52 * facing;
        } else if (pulling) {
          wantAngle = MathUtils.clamp(relPitch, -0.68, 0.68);
        } else if (falling) {
          const noseDip = this.kind === "texas" ? 0.42 : this.kind === "spoon" ? 0.24 : this.kind === "swimbait" ? 0.14 : 0.3;
          wantAngle = noseDip * -facing;
        } else {
          wantAngle = 0.12 * -facing;
        }
        this.angle += (MathUtils.euclideanModulo(wantAngle - this.angle + Math.PI, 2 * Math.PI) - Math.PI) * mix(0.1);

        this._activeRig.animate({
          dt,
          phase: this.phase,
          speed,
          wobble: this.wobble,
          pulling,
          falling,
          bottom,
          burst: this._gestureBurst || 0,
          gesture,
          retrieveScale: rScale,
          hardYaw: this.hardYaw,
          dogDir: this._dogDir || 1
        });
      }

      layout(originX, originY, viewH) {
        super.layout(originX, originY, viewH);
        if (this._fx) {
          // Keep water ripples and spray upright in screen space regardless of lure pitch
          this._fx.group.rotation.z = -this.angle;
        }
      }
    };
  }

  if (typeof Lure === "function" && typeof three_module_exports === "object") {
    Lure = enhanceLureClass(Lure, three_module_exports);
  }
  if (typeof module === "object" && module && module.exports) {
    module.exports = { enhanceLureClass, NEW_LURE_IDS, ORIGINAL_LURE_IDS, ALL_LURE_IDS, LURE_CONFIG };
  }
  })();

/* Globo de puntos (Three.js): presencia de Valora en EMEA y LATAM */
window.Globe = (() => {
  const HUBS = { mad: [40.42, -3.70], cdmx: [19.43, -99.13] };
  const EMEA = [[46.6, 2.3], [52.1, 5.3], [39.4, -8.2], [52.4, -1.5], [39.0, 35.0]];
  const LATAM = [[14.6, -90.5], [9.9, -84.0], [18.7, -70.2], [-33.4, -70.6], [4.7, -74.1], [-0.2, -78.5], [9.0, -79.5], [-12.0, -77.0]];
  const deg = Math.PI / 180;
  const v3 = (lat, lon, r = 1) => new THREE.Vector3(r * Math.cos(lat * deg) * Math.sin(lon * deg), r * Math.sin(lat * deg), r * Math.cos(lat * deg) * Math.cos(lon * deg));

  function init(canvas) {
    if (!canvas || !window.THREE || !window.GLOBE_DOTS) return;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return; }
    const dpr = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0, 4.6);
    const globe = new THREE.Group();
    scene.add(globe);

    // esfera interior que tapa los puntos traseros
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(0.985, 64, 64), new THREE.MeshBasicMaterial({ color: 0x001a3a, transparent: true, opacity: 0.88 })));

    // puntos de tierra
    const D = window.GLOBE_DOTS, n = D.length / 2;
    const pos = new Float32Array(n * 3), hot = new Float32Array(n);
    const pres = [...EMEA, ...LATAM, HUBS.mad, HUBS.cdmx].map(([a, b]) => v3(a, b));
    for (let i = 0; i < n; i++) {
      const p = v3(D[i * 2], D[i * 2 + 1]);
      pos.set([p.x, p.y, p.z], i * 3);
      let h = 0; pres.forEach((q) => { const d = p.distanceTo(q); if (d < 0.12) h = Math.max(h, 1 - d / 0.12); });
      hot[i] = h;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("hot", new THREE.BufferAttribute(hot, 1));
    const dotMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uSize: { value: 2.6 * dpr }, uTime: { value: 0 } },
      vertexShader: `attribute float hot; varying float vHot; varying float vFace; uniform float uSize; uniform float uTime;
        void main(){ vHot = hot; vec4 mv = modelViewMatrix * vec4(position,1.0);
          vec3 n = normalize(mat3(modelViewMatrix) * position); vFace = n.z;
          gl_PointSize = uSize * (1.0 + hot * (0.9 + 0.3*sin(uTime*2.0 + position.x*20.0)));
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vHot; varying float vFace;
        void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if(d>0.5) discard;
          vec3 base = vec3(0.56,0.72,0.87); vec3 hotc = vec3(0.44,0.88,0.69);
          float a = smoothstep(0.5,0.2,d) * (0.35 + 0.65*smoothstep(-0.1,0.6,vFace));
          gl_FragColor = vec4(mix(base, hotc, vHot), a * (0.55 + vHot*0.45)); }`,
    });
    globe.add(new THREE.Points(g, dotMat));

    // arcos
    const arcs = [];
    const arcMat = (c) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.85 });
    function arc(a, b, color, delay) {
      const A = v3(...a), B = v3(...b);
      const mid = A.clone().add(B).multiplyScalar(0.5);
      const lift = 1 + A.distanceTo(B) * 0.22;
      mid.normalize().multiplyScalar(lift);
      const curve = new THREE.QuadraticBezierCurve3(A, mid, B);
      const pts = curve.getPoints(80);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      geo.setDrawRange(0, 0);
      const line = new THREE.Line(geo, arcMat(color));
      globe.add(line);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      globe.add(head);
      arcs.push({ geo, curve, head, delay, line });
    }
    arc(HUBS.mad, HUBS.cdmx, 0xffffff, 0);
    EMEA.forEach((c, i) => arc(HUBS.mad, c, 0x8fb8de, 0.4 + i * 0.25));
    LATAM.forEach((c, i) => arc(HUBS.cdmx, c, 0x6fe0b0, 0.8 + i * 0.22));

    // anillos de hubs
    const rings = Object.entries(HUBS).map(([k, ll]) => {
      const p = v3(...ll, 1.003);
      const m = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.028, 40), new THREE.MeshBasicMaterial({ color: 0x6fe0b0, transparent: true, side: THREE.DoubleSide }));
      m.position.copy(p); m.lookAt(p.clone().multiplyScalar(2));
      globe.add(m);
      const core = new THREE.Mesh(new THREE.CircleGeometry(0.014, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      core.position.copy(p); core.lookAt(p.clone().multiplyScalar(2)); globe.add(core);
      return { k, m, p, label: document.querySelector(`[data-hub="${k}"]`) };
    });

    // orientación inicial: Atlántico al frente
    let rotY = 52 * deg, rotX = 0.42, velY = 0.0009, dragging = false, lx = 0, ly = 0;
    globe.rotation.set(rotX, rotY, 0);
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", (e) => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointerup", () => (dragging = false));
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      rotY += dx * 0.005; rotX = Math.max(-0.6, Math.min(0.9, rotX + dy * 0.003)); velY = dx * 0.0004;
    });

    const hero = canvas.closest("section");
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    resize(); addEventListener("resize", resize);

    let visible = true;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
    const t0 = performance.now();
    const tmp = new THREE.Vector3();
    function loop() {
      requestAnimationFrame(loop);
      if (!visible) return;
      const t = (performance.now() - t0) / 1000;
      if (!dragging) { velY += (0.0009 - velY) * 0.02; rotY += velY; }
      globe.rotation.set(rotX, rotY, 0);
      dotMat.uniforms.uTime.value = t;
      arcs.forEach((a) => {
        const cyc = 5.5, k = ((t - a.delay) % cyc + cyc) % cyc / cyc;
        const grow = Math.min(1, Math.max(0, (t - a.delay) / 1.6));
        const fade = k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1;
        a.geo.setDrawRange(0, Math.floor(81 * grow));
        a.line.material.opacity = 0.75 * (t - a.delay > 1.6 ? 0.55 + 0.45 * fade : 1);
        const hk = (t - a.delay) < 0 ? 0 : k;
        a.head.position.copy(a.curve.getPoint(Math.min(hk / 0.85, 1)));
        a.head.visible = t > a.delay && hk < 0.85;
      });
      rings.forEach((r, i) => {
        const s = 1 + ((t * 0.8 + i * 0.5) % 1) * 2.2;
        r.m.scale.setScalar(s); r.m.material.opacity = 1 - ((t * 0.8 + i * 0.5) % 1);
        if (r.label && hero) {
          tmp.copy(r.p).applyMatrix4(globe.matrixWorld);
          const facing = tmp.clone().normalize().dot(camera.position.clone().normalize());
          tmp.project(camera);
          const cr = canvas.getBoundingClientRect(), hr = hero.getBoundingClientRect();
          const x = (tmp.x * 0.5 + 0.5) * cr.width + cr.left - hr.left, y = (-tmp.y * 0.5 + 0.5) * cr.height + cr.top - hr.top;
          r.label.style.transform = `translate(${x + 12}px, ${y - 12}px)`;
          r.label.style.opacity = facing > 0.25 && innerWidth > 900 ? Math.min(1, (facing - 0.25) * 4) * Math.min(1, t / 2) : 0;
        }
      });
      renderer.render(scene, camera);
    }
    loop();
  }
  return { init };
})();

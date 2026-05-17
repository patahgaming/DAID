/**
 * MapScene.js — Three.js 2D seamless zoom map
 */

const THREE = window.THREE;

export class MapScene {
  constructor(container) {
    this.container = container;
    this.renderer = null;
    this.camera = null;
    this.scene = null;
    this.mapMesh = null;

    this._initRenderer();
    this._initCamera();
    this._initScene();
    this._loadMap();
    this._setupZoom();
    this._setupPan();
    this._handleResize();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.container.appendChild(this.renderer.domElement);
  }

  _initCamera() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera = new THREE.OrthographicCamera(
      -w / 2, w / 2, h / 2, -h / 2, 0.1, 1000
    );
    this.camera.position.z = 10;
    this.camera.zoom = 1;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0f);

    // Ambient grid helper
    const gridSize = 2000;
    const gridDivisions = 40;
    const gridHelper = new THREE.GridHelper(gridSize, gridDivisions, 0x222233, 0x111122);
    gridHelper.position.z = -1;
    this.scene.add(gridHelper);
  }

  _loadMap() {
    // Try loading world SVG as texture
    const loader = new THREE.TextureLoader();
    const svgUrl = `http://localhost:${location.port || 3000}/game/world/svg`;

    // Create a fallback placeholder plane
    const placeholderGeo = new THREE.PlaneGeometry(800, 600);
    const placeholderMat = new THREE.MeshBasicMaterial({
      color: 0x1a1a2e,
      transparent: true,
      opacity: 0.5,
    });
    const placeholder = new THREE.Mesh(placeholderGeo, placeholderMat);
    placeholder.position.z = -0.5;
    this.scene.add(placeholder);

    // Try to load actual map
    loader.load(
      '/world/svg', // try relative path
      (texture) => {
        const aspect = texture.image.width / texture.image.height || 1.33;
        const geo = new THREE.PlaneGeometry(1000 * aspect, 1000);
        const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
        this.mapMesh = new THREE.Mesh(geo, mat);

        // Remove placeholder
        this.scene.remove(placeholder);

        this.scene.add(this.mapMesh);
        console.log('✓ Map loaded');
      },
      undefined,
      () => {
        console.log('No world.svg found — using grid placeholder');
      }
    );

    // Add some marker points (locations)
    this._addMarkers();
  }

  _addMarkers() {
    const locations = [
      { name: 'Ironholm', x: -200, y: 250, color: 0x44aaff },
      { name: 'Veldrath', x: -100, y: -50, color: 0xff6644 },
      { name: 'Whispering Woods', x: -150, y: -20, color: 0x44cc44 },
      { name: 'Morghast Ruins', x: 150, y: -150, color: 0xcc4444 },
    ];

    for (const loc of locations) {
      const dotGeo = new THREE.CircleGeometry(6, 16);
      const dotMat = new THREE.MeshBasicMaterial({ color: loc.color });
      const dot = new THREE.Mesh(dotGeo, dotMat);

      // Place on top: z = 1
      dot.position.set(loc.x, loc.y, 1);
      this.scene.add(dot);

      // Add glow ring
      const ringGeo = new THREE.RingGeometry(7, 10, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: loc.color,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(loc.x, loc.y, 0.9);
      this.scene.add(ring);
    }
  }

  _setupZoom() {
    let isDragging = false;
    let lastMouse = { x: 0, y: 0 };

    // Mouse wheel zoom
    window.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
      this.camera.zoom *= zoomFactor;
      this.camera.zoom = Math.max(0.3, Math.min(8, this.camera.zoom));
      this.camera.updateProjectionMatrix();
    }, { passive: false });

    // Pinch zoom for touch
    let lastPinchDist = 0;
    window.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        lastPinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
      }
    });

    window.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const delta = dist / lastPinchDist;
        this.camera.zoom *= delta;
        this.camera.zoom = Math.max(0.3, Math.min(8, this.camera.zoom));
        this.camera.updateProjectionMatrix();
        lastPinchDist = dist;
      }
    });
  }

  _setupPan() {
    let isDragging = false;
    let lastMouse = { x: 0, y: 0 };

    this.renderer.domElement.addEventListener('mousedown', (e) => {
      if (e.button === 0) { // left click
        isDragging = true;
        lastMouse = { x: e.clientX, y: e.clientY };
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = (e.clientX - lastMouse.x) / this.camera.zoom;
      const dy = (e.clientY - lastMouse.y) / this.camera.zoom;
      this.camera.position.x -= dx;
      this.camera.position.y += dy;
      lastMouse = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => { isDragging = false; });
  }

  _handleResize() {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      this.camera.left = -w / 2;
      this.camera.right = w / 2;
      this.camera.top = h / 2;
      this.camera.bottom = -h / 2;
      this.camera.updateProjectionMatrix();

      this.renderer.setSize(w, h);
    });
  }

  /** Animation loop */
  render() {
    const animate = () => {
      requestAnimationFrame(animate);
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }
}

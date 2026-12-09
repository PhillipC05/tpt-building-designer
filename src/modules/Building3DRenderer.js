/**
 * TPT Building Designer - 3D Building Renderer Module
 * 
 * Real-time 3D exterior and interior rendering with materials
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

class Building3DRenderer {

  constructor(containerElement, buildingModel) {
    this.container = containerElement;
    this.building = buildingModel;
    
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    
    this.buildingGroup = null;
    this.animated = true;
    
    this.materials = this.createMaterials();
    
    this.init();
  }

  createMaterials() {
    return {
      concrete: new THREE.MeshStandardMaterial({
        color: 0xb8b8b8,
        roughness: 0.9,
        metalness: 0.1
      }),
      glass: new THREE.MeshStandardMaterial({
        color: 0x88bbdd,
        transparent: true,
        opacity: 0.6,
        roughness: 0.1,
        metalness: 0.9
      }),
      facade: new THREE.MeshStandardMaterial({
        color: 0x667788,
        roughness: 0.6,
        metalness: 0.3
      }),
      floor: new THREE.MeshStandardMaterial({
        color: 0xf0f0f0,
        roughness: 0.7,
        side: THREE.DoubleSide
      }),
      ground: new THREE.MeshStandardMaterial({
        color: 0x556644,
        roughness: 1.0
      }),
      core: new THREE.MeshStandardMaterial({
        color: 0x444444,
        roughness: 0.8
      })
    };
  }

  init() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 5000);
    this.camera.position.set(
      this.building.parameters.buildingWidth * 2,
      this.building.parameters.floorCount * 2,
      this.building.parameters.buildingDepth * 2.5
    );

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2.1;

    this.addLighting();
    this.addGround();
    this.renderBuilding();

    window.addEventListener('resize', () => this.onResize());
    
    this.animate();
  }

  addLighting() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
    sunLight.position.set(80, 120, 60);
    sunLight.castShadow = true;
    
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 500;
    sunLight.shadow.camera.left = -100;
    sunLight.shadow.camera.right = 100;
    sunLight.shadow.camera.top = 100;
    sunLight.shadow.camera.bottom = -100;
    
    this.scene.add(sunLight);

    const hemisphereLight = new THREE.HemisphereLight(0xddeeff, 0x332211, 0.3);
    this.scene.add(hemisphereLight);
  }

  addGround() {
    const groundGeometry = new THREE.PlaneGeometry(500, 500);
    const ground = new THREE.Mesh(groundGeometry, this.materials.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  renderBuilding() {
    this.buildingGroup = new THREE.Group();
    
    const w = this.building.parameters.buildingWidth;
    const d = this.building.parameters.buildingDepth;
    const fh = this.building.parameters.floorToFloorHeight;
    const floors = this.building.parameters.floorCount;
    const windowRatio = this.building.parameters.facadeWindowRatio;

    const slabThickness = 0.3;

    for (let floor = 0; floor < floors; floor++) {
      const elevation = floor * fh;

      const floorSlab = new THREE.Mesh(
        new THREE.BoxGeometry(w, slabThickness, d),
        this.materials.concrete
      );
      floorSlab.position.set(w/2, elevation + slabThickness/2, d/2);
      floorSlab.receiveShadow = true;
      floorSlab.castShadow = true;
      this.buildingGroup.add(floorSlab);

      const wallHeight = fh - slabThickness;
      
      this.addFacadeWall(w, d, wallHeight, elevation, windowRatio, 'front');
      this.addFacadeWall(w, d, wallHeight, elevation, windowRatio, 'back');
      this.addFacadeWall(w, d, wallHeight, elevation, windowRatio, 'left');
      this.addFacadeWall(w, d, wallHeight, elevation, windowRatio, 'right');
    }

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w, slabThickness, d),
      this.materials.concrete
    );
    roof.position.set(w/2, floors * fh + slabThickness/2, d/2);
    roof.castShadow = true;
    roof.receiveShadow = true;
    this.buildingGroup.add(roof);

    const coreWidth = w * 0.15;
    const coreDepth = d * 0.25;
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(coreWidth, floors * fh, coreDepth),
      this.materials.core
    );
    core.position.set(w/2, (floors * fh) / 2, d/2);
    core.castShadow = true;
    this.buildingGroup.add(core);

    this.scene.add(this.buildingGroup);
  }

  addFacadeWall(w, d, height, elevation, windowRatio, side) {
    let wallGeometry, x, y, z, _rx, _ry, _rz;
    let length;

    switch(side) {
      case 'front':
        length = w;
        wallGeometry = new THREE.BoxGeometry(length, height, 0.2);
        x = w/2;
        y = elevation + height/2 + 0.3;
        z = 0;
        break;
      case 'back':
        length = w;
        wallGeometry = new THREE.BoxGeometry(length, height, 0.2);
        x = w/2;
        y = elevation + height/2 + 0.3;
        z = d;
        break;
      case 'left':
        length = d;
        wallGeometry = new THREE.BoxGeometry(0.2, height, length);
        x = 0;
        y = elevation + height/2 + 0.3;
        z = d/2;
        break;
      case 'right':
        length = d;
        wallGeometry = new THREE.BoxGeometry(0.2, height, length);
        x = w;
        y = elevation + height/2 + 0.3;
        z = d/2;
        break;
    }

    const solidPart = wallGeometry.clone();
    const _windowPart = wallGeometry.clone();

    const solidWall = new THREE.Mesh(solidPart, this.materials.facade);
    solidWall.position.set(x, y, z);
    solidWall.castShadow = true;
    solidWall.receiveShadow = true;
    this.buildingGroup.add(solidWall);

    const windowCount = Math.floor(length / 3);
    const windowWidth = (length / windowCount) * windowRatio;
    const windowHeight = height * windowRatio;

    for (let i = 0; i < windowCount; i++) {
      let wx, wy, wz;
      
      if (side === 'front' || side === 'back') {
        wx = (i + 0.5) * (length / windowCount);
        wy = y;
        wz = z;
      } else {
        wx = x;
        wy = y;
        wz = (i + 0.5) * (length / windowCount);
      }

      const window = new THREE.Mesh(
        new THREE.BoxGeometry(
          side === 'front' || side === 'back' ? windowWidth : 0.21,
          windowHeight,
          side === 'front' || side === 'back' ? 0.21 : windowWidth
        ),
        this.materials.glass
      );
      
      window.position.set(wx, wy, wz);
      this.buildingGroup.add(window);
    }
  }

  setCutaway(enabled) {
    this.buildingGroup.children.forEach(mesh => {
      if (mesh.material === this.materials.facade || mesh.material === this.materials.concrete) {
        mesh.visible = !enabled;
      }
    });
  }

  onResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  animate() {
    if (!this.animated) return;
    
    requestAnimationFrame(() => this.animate());
    
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this.animated = false;
    this.renderer.dispose();
    this.container.removeChild(this.renderer.domElement);
  }
}

export default Building3DRenderer;
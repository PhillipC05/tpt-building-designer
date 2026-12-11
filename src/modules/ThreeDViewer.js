/**
 * TPT Building Designer - 3D Viewer Module
 * Three.js based 3D visualisation engine for building models
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { SmoothZoom } from './SmoothZoom.js';

export class ThreeDViewer {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.buildingMesh = null;
        this.floorGroups = [];
        this._resizeListeners = [];
        
        this.materials = {
            concrete: new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.8 }),
            glass: new THREE.MeshStandardMaterial({ color: 0x6fa3b8, transparent: true, opacity: 0.72, metalness: 0.35, roughness: 0.15, depthWrite: false }),
            amenityGlass: new THREE.MeshStandardMaterial({ color: 0xe0b87a, transparent: true, opacity: 0.72, metalness: 0.2, roughness: 0.2, depthWrite: false }),
            plant: new THREE.MeshStandardMaterial({ color: 0x3f4a57, roughness: 0.9 }),
            stone: new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.85 }),
            mullion: new THREE.MeshStandardMaterial({ color: 0x2f3a46, metalness: 0.6, roughness: 0.35 }),
            parapet: new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.7 }),
            steel: new THREE.MeshStandardMaterial({ color: 0x666666, metalness: 0.9, roughness: 0.2 }),
            floor: new THREE.MeshStandardMaterial({ color: 0xdddddd, side: THREE.DoubleSide }),
            core: new THREE.MeshStandardMaterial({ color: 0x555555 }),
            piling: new THREE.MeshStandardMaterial({ color: 0x665544, roughness: 0.9 }),
            powerCable: new THREE.MeshStandardMaterial({ color: 0xcc2222 }),
            dataCable: new THREE.MeshStandardMaterial({ color: 0x2222cc }),
            cableTray: new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.6 })
        };
        
        this.visibleLayers = {
            structure: true,
            foundations: true,
            services: true
        };
    }

    init(containerElement) {
        // Guard against zero size container
        const width = containerElement.clientWidth || 1;
        const height = containerElement.clientHeight || 1;
        
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xf0f0f0);
        
        // Camera
        this.camera = new THREE.PerspectiveCamera(
            60, 
            width / height, 
            0.1, 
            5000
        );
        this.camera.position.set(
            this.building.parameters.buildingWidth * 2,
            this.building.totalHeight * 0.5,
            this.building.parameters.buildingDepth * 2
        );
        
        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        
        containerElement.appendChild(this.renderer.domElement);
        
        // Window resize handler
        this.handleResize = () => {
            const w = containerElement.clientWidth || 1;
            const h = containerElement.clientHeight || 1;
            
            // Ignore zero-size layouts; keep the last valid size instead
            if (containerElement.clientWidth === 0 || containerElement.clientHeight === 0) return;

            this.camera.aspect = w / h;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(w, h);
            this._resizeListeners.forEach(fn => fn(w, h));
        };
        
        window.addEventListener('resize', this.handleResize);
        
        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this._updateZoomLimits();
        this.smoothZoom = new SmoothZoom(this.camera, this.controls, this.renderer.domElement);

        // Lighting
        this.setupLighting();
        
        // Generate building geometry
        this.generateBuildingGeometry();
        
        // Ground plane
        this.createGroundPlane();
        
        // Start animation loop
        this.animate();
    }

    /**
     * Limit how far the orbit camera can zoom. Without limits, zooming in can move the
     * camera inside the building (walls are back-face culled, so the model vanishes) and
     * zooming out can send it so far away that the model is lost.
     */
    _updateZoomLimits() {
        const p = this.building.parameters;
        const footprint = Math.max(p.buildingWidth, p.buildingDepth);
        this.controls.minDistance = footprint * 0.8 + 5;
        this.controls.maxDistance = Math.hypot(p.buildingWidth, p.buildingDepth, this.building.totalHeight) * 2.5;
    }

    setupLighting() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 200, 100);
        directionalLight.castShadow = true;
        this.scene.add(directionalLight);
        
        const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.3);
        this.scene.add(hemisphereLight);
    }

    generateBuildingGeometry() {
        this.buildingMesh = new THREE.Group();
        
        const p = this.building.parameters;
        const coreSize = Math.sqrt(this.building.floorArea * p.coreRatio);
        
        // Create each floor
        this.building.floors.forEach((floor, floorIndex) => {
            const floorGroup = new THREE.Group();
            floorGroup.userData.floorIndex = floorIndex;
            
            // Floor slab
            const slabGeometry = new THREE.BoxGeometry(
                p.buildingWidth,
                0.3,
                p.buildingDepth
            );
            const slab = new THREE.Mesh(slabGeometry, this.materials.concrete);
            slab.position.set(0, floor.elevation + 0.15, 0);
            slab.receiveShadow = true;
            floorGroup.add(slab);
            slab.castShadow = true;
            
            // Walls
            if (floor.height > 0) {
                // Exterior facade
                const wallHeight = floor.height - 0.3;
                const facadeGeometry = new THREE.BoxGeometry(
                    p.buildingWidth + 0.2,
                    wallHeight,
                    p.buildingDepth + 0.2
                );
                // Plant floors read as solid louvred bands; amenity floors get a warm glass tint
                const facadeMaterial = floor.type === 'MECHANICAL' ? this.materials.plant
                    : floor.type === 'AMENITY' ? this.materials.amenityGlass
                    : this.materials.glass;
                const facade = new THREE.Mesh(facadeGeometry, facadeMaterial);
                facade.position.set(0, floor.elevation + 0.3 + wallHeight / 2, 0);
                floorGroup.add(facade);
                
                // Core
                const coreGeometry = new THREE.BoxGeometry(coreSize, wallHeight, coreSize);
                const core = new THREE.Mesh(coreGeometry, this.materials.core);
                core.position.set(0, floor.elevation + 0.3 + wallHeight / 2, 0);
                core.castShadow = true;
                floorGroup.add(core);
            }
            
            this.floorGroups.push(floorGroup);
            this.buildingMesh.add(floorGroup);
        });
        
        // Tower massing: podium, vertical mullions and crown
        this.generateTowerDetails();

        // Add Foundations and Piling
        this.generateFoundations();
        
        // Add MEP Services
        this.generateMEPServices();
        
        this.scene.add(this.buildingMesh);
    }

    /**
     * Adds the parts that make the stack read as a skyscraper rather than a stack of slabs:
     * a stone podium at the base, vertical mullions on each face, and a crown with a
     * parapet, plant room and mast.
     */
    generateTowerDetails() {
        const p = this.building.parameters;
        const floors = this.building.floors;
        const W = p.buildingWidth;
        const D = p.buildingDepth;
        const last = floors[floors.length - 1];
        const top = last.elevation + last.height;
        const add = (geometry, material, x, y, z) => {
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(x, y, z);
            mesh.castShadow = true;
            this.buildingMesh.add(mesh);
            return mesh;
        };

        // Podium over the first two levels, slightly wider than the tower
        const podiumHeight = floors[0].height + (floors[1] ? floors[1].height : 0);
        add(new THREE.BoxGeometry(W + 8, podiumHeight, D + 8), this.materials.stone, 0, podiumHeight / 2, 0);

        // Vertical mullions on all four faces, spaced on the facade grid
        const mullionW = 0.35;
        const gx = Math.max(p.facadeGridX || 4.2, 1);
        const gy = Math.max(p.facadeGridY || 3.9, 1);
        const mullionGeo = (w, d) => new THREE.BoxGeometry(w, top, d);
        for (let x = -W / 2; x <= W / 2 + 1e-6; x += gx) {
            add(mullionGeo(mullionW, mullionW), this.materials.mullion, x, top / 2, D / 2);
            add(mullionGeo(mullionW, mullionW), this.materials.mullion, x, top / 2, -D / 2);
        }
        for (let z = -D / 2; z <= D / 2 + 1e-6; z += gy) {
            add(mullionGeo(mullionW, mullionW), this.materials.mullion, W / 2, top / 2, z);
            add(mullionGeo(mullionW, mullionW), this.materials.mullion, -W / 2, top / 2, z);
        }

        // Crown: parapet, plant room and mast
        add(new THREE.BoxGeometry(W + 0.8, 1.2, D + 0.8), this.materials.parapet, 0, top + 0.6, 0);
        add(new THREE.BoxGeometry(W * 0.45, 4, D * 0.45), this.materials.plant, 0, top + 1.2 + 2, 0);
        add(new THREE.CylinderGeometry(0.4, 0.6, 18, 12), this.materials.steel, 0, top + 1.2 + 4 + 9, 0);
    }

    generateFoundations() {
        const p = this.building.parameters;
        
        // Pile cap slab
        const pileCapGeometry = new THREE.BoxGeometry(p.buildingWidth, 1.2, p.buildingDepth);
        const pileCap = new THREE.Mesh(pileCapGeometry, this.materials.concrete);
        pileCap.position.set(0, -0.6, 0);
        pileCap.castShadow = true;
        pileCap.receiveShadow = true;
        this.buildingMesh.add(pileCap);
        
        // Generate bored piles
        const pileCountX = Math.floor(p.buildingWidth / 6);
        const pileCountY = Math.floor(p.buildingDepth / 6);
        const pileDepth = 18; // 18m deep piles
        
        for (let x = 0; x < pileCountX; x++) {
            for (let y = 0; y < pileCountY; y++) {
                const pileGeometry = new THREE.CylinderGeometry(0.45, 0.45, pileDepth, 12);
                const pile = new THREE.Mesh(pileGeometry, this.materials.piling);
                pile.position.set(
                    -p.buildingWidth/2 + 3 + x * 6,
                    -pileDepth/2 - 0.6,
                    -p.buildingDepth/2 + 3 + y * 6
                );
                pile.castShadow = true;
                this.buildingMesh.add(pile);
            }
        }
    }

    generateMEPServices() {
        const p = this.building.parameters;
        const _coreSize = Math.sqrt(this.building.floorArea * p.coreRatio);
        
        this.building.floors.forEach((floor, floorIndex) => {
            const floorGroup = this.floorGroups[floorIndex];
            const baseHeight = floor.elevation + 0.35;
            
            // Perimeter cable tray runs
            const trayPositions = [
                { x: 0, z: -p.buildingDepth/2 + 1.5 },
                { x: 0, z: p.buildingDepth/2 - 1.5 },
                { x: -p.buildingWidth/2 + 1.5, z: 0 },
                { x: p.buildingWidth/2 - 1.5, z: 0 }
            ];
            
            trayPositions.forEach(pos => {
                // Main cable tray
                const trayGeometry = new THREE.BoxGeometry(p.buildingWidth * 0.9, 0.08, 0.3);
                const tray = new THREE.Mesh(trayGeometry, this.materials.cableTray);
                tray.position.set(pos.x, baseHeight + 2.6, pos.z);
                floorGroup.add(tray);
                
                // Power cables inside tray
                for (let i = 0; i < 6; i++) {
                    const cableGeo = new THREE.CylinderGeometry(0.015, 0.015, p.buildingWidth * 0.88, 6);
                    const cable = new THREE.Mesh(cableGeo, i < 4 ? this.materials.powerCable : this.materials.dataCable);
                    cable.rotation.z = Math.PI / 2;
                    cable.position.set(pos.x, baseHeight + 2.6 + 0.01 + i * 0.022, pos.z);
                    floorGroup.add(cable);
                }
            });
            
            // Distribution cable runs from core to perimeter
            const runCount = 8;
            for (let i = 0; i < runCount; i++) {
                const angle = (i / runCount) * Math.PI * 2;
                const runLength = p.buildingWidth * 0.42;
                
                const cableGeo = new THREE.CylinderGeometry(0.012, 0.012, runLength, 6);
                const cable = new THREE.Mesh(cableGeo, i % 2 === 0 ? this.materials.powerCable : this.materials.dataCable);
                
                cable.rotation.x = Math.PI / 2;
                cable.rotation.z = angle;
                cable.position.set(
                    Math.cos(angle) * runLength / 2,
                    baseHeight + 2.7,
                    Math.sin(angle) * runLength / 2
                );
                floorGroup.add(cable);
            }
        });
    }

    createGroundPlane() {
        const groundSize = Math.max(
            this.building.parameters.buildingWidth, 
            this.building.parameters.buildingDepth
        ) * 5;
        
        const groundGeometry = new THREE.PlaneGeometry(groundSize, groundSize);
        const ground = new THREE.Mesh(groundGeometry, this.materials.floor);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.1;
        ground.receiveShadow = true;
        this.scene.add(ground);
        
        // Grid helper
        const grid = new THREE.GridHelper(groundSize, 50, 0x000000, 0x888888);
        grid.material.opacity = 0.2;
        grid.material.transparent = true;
        this.scene.add(grid);
    }

    /**
     * Register a callback invoked with (width, height) after the renderer is resized.
     * Used by post-processing passes that hold their own render targets.
     */
    onResize(fn) {
        this._resizeListeners.push(fn);
    }

    animate() {
        if (!this.renderer || !this.scene || !this.camera) return;
        
        requestAnimationFrame(() => this.animate());
        
        // Skip rendering when canvas has zero dimensions (prevents WebGL framebuffer errors)
        const canvas = this.renderer.domElement;
        if (canvas.width === 0 || canvas.height === 0) return;
        
        this.controls.update();
        this.smoothZoom?.update();
        this.renderer.render(this.scene, this.camera);
    }

    setView(viewType) {
        const p = this.building.parameters;
        const distance = Math.max(p.buildingWidth, p.buildingDepth) * 2.5;
        
        switch(viewType) {
            case 'front':
                this.camera.position.set(0, this.building.totalHeight * 0.5, distance);
                break;
            case 'side':
                this.camera.position.set(distance, this.building.totalHeight * 0.5, 0);
                break;
            case 'top':
                this.camera.position.set(0, distance, 0);
                break;
            case 'iso':
                this.camera.position.set(distance, this.building.totalHeight * 0.7, distance);
                break;
        }
        
        this.controls.target.set(0, this.building.totalHeight * 0.4, 0);
        this.controls.update();
    }

    toggleWireframe(enabled) {
        Object.values(this.materials).forEach(material => {
            material.wireframe = enabled;
        });
    }

    setVisibleFloor(floorIndex) {
        if (floorIndex === -1) {
            // Show all floors
            this.floorGroups.forEach(group => group.visible = true);
        } else {
            // Show only selected floor
            this.floorGroups.forEach((group, idx) => {
                group.visible = (idx === floorIndex);
            });
            
            // Move camera to floor height
            const floor = this.building.floors[floorIndex];
            this.controls.target.set(0, floor.elevation + floor.height / 2, 0);
            this.controls.update();
        }
    }

    showFloorsUpTo(floorIndex) {
        this.floorGroups.forEach((group, idx) => {
            group.visible = (idx <= floorIndex);
        });
    }

    /**
     * Update building geometry in-place when model parameters change.
     * Reuses the existing scene, renderer, camera, and controls — only
     * disposes and rebuilds the building mesh group.
     */
    update() {
        if (!this.scene) return;

        // Remove old building mesh and dispose its geometries
        if (this.buildingMesh) {
            this.buildingMesh.traverse(obj => {
                if (obj.isMesh) {
                    obj.geometry.dispose();
                }
            });
            this.scene.remove(this.buildingMesh);
        }

        this.buildingMesh = null;
        this.floorGroups = [];

        // Reposition camera for new building dimensions
        const p = this.building.parameters;
        this.camera.position.set(
            p.buildingWidth * 2,
            this.building.totalHeight * 0.5,
            p.buildingDepth * 2
        );
        this.controls.target.set(0, this.building.totalHeight * 0.4, 0);
        this._updateZoomLimits();
        this.controls.update();

        // Rebuild building geometry
        this.generateBuildingGeometry();
    }

    dispose() {
        // Stop animation loop
        this.animationId = null;
        
        // Remove resize listener
        if (this.handleResize) {
            window.removeEventListener('resize', this.handleResize);
        }
        
        // Remove canvas from DOM
        if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
            this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
        }
        
        // Dispose renderer
        if (this.renderer) {
            this.renderer.dispose();
        }
        
        this.smoothZoom?.dispose();

        // Dispose controls
        if (this.controls) {
            this.controls.dispose();
        }
        
        // Release GPU resources: every geometry and material in the scene, plus the shared palette
        if (this.scene) {
            this.scene.traverse(obj => {
                obj.geometry?.dispose();
                for (const m of [].concat(obj.material ?? [])) m?.dispose?.();
            });
        }
        for (const m of Object.values(this.materials || {})) m?.dispose?.();

        // Clear scene references
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.buildingMesh = null;
    }
}
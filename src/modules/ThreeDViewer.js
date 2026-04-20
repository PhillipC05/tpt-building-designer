/**
 * TPT Building Designer - 3D Viewer Module
 * Three.js based 3D visualisation engine for building models
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export class ThreeDViewer {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.buildingMesh = null;
        
        this.materials = {
            concrete: new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.8 }),
            glass: new THREE.MeshStandardMaterial({ color: 0x88ccff, transparent: true, opacity: 0.6 }),
            steel: new THREE.MeshStandardMaterial({ color: 0x666666, metalness: 0.9, roughness: 0.2 }),
            floor: new THREE.MeshStandardMaterial({ color: 0xdddddd, side: THREE.DoubleSide }),
            core: new THREE.MeshStandardMaterial({ color: 0x555555 })
        };
    }

    init(containerElement) {
        // Scene setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xf0f0f0);
        
        // Camera
        this.camera = new THREE.PerspectiveCamera(
            60, 
            containerElement.clientWidth / containerElement.clientHeight, 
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
        this.renderer.setSize(containerElement.clientWidth, containerElement.clientHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        
        containerElement.appendChild(this.renderer.domElement);
        
        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        
        // Lighting
        this.setupLighting();
        
        // Generate building geometry
        this.generateBuildingGeometry();
        
        // Ground plane
        this.createGroundPlane();
        
        // Start animation loop
        this.animate();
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
        this.building.floors.forEach((floor) => {
            // Floor slab
            const slabGeometry = new THREE.BoxGeometry(
                p.buildingWidth,
                0.3,
                p.buildingDepth
            );
            const slab = new THREE.Mesh(slabGeometry, this.materials.concrete);
            slab.position.set(0, floor.elevation + 0.15, 0);
            slab.receiveShadow = true;
            slab.castShadow = true;
            this.buildingMesh.add(slab);
            
            // Walls
            if (floor.height > 0) {
                // Exterior facade
                const wallHeight = floor.height - 0.3;
                const facadeGeometry = new THREE.BoxGeometry(
                    p.buildingWidth + 0.2,
                    wallHeight,
                    p.buildingDepth + 0.2
                );
                const facade = new THREE.Mesh(facadeGeometry, this.materials.glass);
                facade.position.set(0, floor.elevation + 0.3 + wallHeight / 2, 0);
                this.buildingMesh.add(facade);
                
                // Core
                const coreGeometry = new THREE.BoxGeometry(coreSize, wallHeight, coreSize);
                const core = new THREE.Mesh(coreGeometry, this.materials.core);
                core.position.set(0, floor.elevation + 0.3 + wallHeight / 2, 0);
                core.castShadow = true;
                this.buildingMesh.add(core);
            }
        });
        
        this.scene.add(this.buildingMesh);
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

    animate() {
        requestAnimationFrame(() => this.animate());
        this.controls.update();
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

    dispose() {
        this.renderer.dispose();
    }
}
/**
 * TPT Building Designer - Rendering Engine
 * Photorealistic rendering and visualisation pipeline
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { SAOPass } from 'three/examples/jsm/postprocessing/SAOPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { GammaCorrectionShader } from 'three/examples/jsm/shaders/GammaCorrectionShader.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

export class RenderingEngine {
    constructor(viewer) {
        this.viewer = viewer;
        this.composer = null;
        this.renderSettings = {
            quality: 'high',
            antiAliasing: true,
            ambientOcclusion: true,
            shadows: 'soft',
            exposure: 1.0
        };
    }

    init() {
        const size = new THREE.Vector2();
        this.viewer.renderer.getSize(size);
        
        // Release render targets from any previous pipeline (quality switches rebuild it)
        if (this.composer) {
            this.composer.dispose();
        }

        // Setup post processing pipeline
        this.composer = new EffectComposer(this.viewer.renderer);

        // Keep composer render targets in step with window resizes (once per engine)
        if (!this._resizeHooked && typeof this.viewer.onResize === 'function') {
            this.viewer.onResize((w, h) => this.composer?.setSize(w, h));
            this._resizeHooked = true;
        }
        
        // Base render pass
        const renderPass = new RenderPass(this.viewer.scene, this.viewer.camera);
        this.composer.addPass(renderPass);
        
        // Ambient Occlusion
        if (this.renderSettings.ambientOcclusion) {
            const saoPass = new SAOPass(this.viewer.scene, this.viewer.camera, false, true);
            saoPass.params.saoBias = 0.5;
            saoPass.params.saoIntensity = 0.18;
            saoPass.params.saoScale = 100;
            saoPass.params.saoKernelRadius = 25;
            saoPass.params.saoBlur = true;
            this.composer.addPass(saoPass);
        }
        
        // Gamma correction
        const gammaPass = new ShaderPass(GammaCorrectionShader);
        this.composer.addPass(gammaPass);
        
        // Anti-aliasing
        if (this.renderSettings.antiAliasing) {
            const smaaPass = new SMAAPass(size.width, size.height);
            this.composer.addPass(smaaPass);
        }
        
        // Override viewer render loop
        this.viewer.renderer.setAnimationLoop(() => {
            // Skip while the canvas has no size: rendering into zero-size targets
            // raises "Framebuffer is incomplete: Attachment has zero size"
            const canvas = this.viewer.renderer.domElement;
            if (canvas.width === 0 || canvas.height === 0) return;

            this.viewer.controls.update();
            this.composer.render();
        });
    }

    setQualityLevel(level) {
        const presets = {
            quick: { shadowMap: THREE.BasicShadowMap, ao: false, aa: false, pixelRatio: 0.7 },
            full: { shadowMap: THREE.PCFSoftShadowMap, ao: true, aa: true, pixelRatio: window.devicePixelRatio }
        };
        
        const preset = presets[level] || presets.full;
        this.viewer.renderer.shadowMap.type = preset.shadowMap;
        this.viewer.renderer.setPixelRatio(preset.pixelRatio);
        this.renderSettings.ambientOcclusion = preset.ao;
        this.renderSettings.antiAliasing = preset.aa;
        this.renderSettings.quality = level;
        
        // Re-init composer pipeline with new settings
        this.init();
    }

    enableAutoQualitySwitching() {
        // Automatically drop to quick mode while camera is moving
        let qualityTimeout;
        
        this.viewer.controls.addEventListener('start', () => {
            clearTimeout(qualityTimeout);
            if (this.renderSettings.quality !== 'quick') {
                this.setQualityLevel('quick');
            }
        });
        
        this.viewer.controls.addEventListener('end', () => {
            qualityTimeout = setTimeout(() => {
                this.setQualityLevel('full');
            }, 300);
        });
    }

    renderStaticImage(width, height, format = 'image/png') {
        const originalSize = new THREE.Vector2();
        this.viewer.renderer.getSize(originalSize);
        
        // Set render resolution
        this.viewer.renderer.setSize(width, height, false);
        this.viewer.camera.aspect = width / height;
        this.viewer.camera.updateProjectionMatrix();
        
        // Render frame
        this.composer.render();
        
        // Capture image
        const imageData = this.viewer.renderer.domElement.toDataURL(format, 1.0);
        
        // Restore original size
        this.viewer.renderer.setSize(originalSize.x, originalSize.y, false);
        this.viewer.camera.aspect = originalSize.x / originalSize.y;
        this.viewer.camera.updateProjectionMatrix();
        
        return imageData;
    }

    setSunPosition(azimuth, altitude) {
        const sunDistance = 1000;
        
        const directionalLight = this.viewer.scene.children.find(
            child => child instanceof THREE.DirectionalLight
        );
        
        if (directionalLight) {
            const x = sunDistance * Math.cos(altitude) * Math.sin(azimuth);
            const y = sunDistance * Math.sin(altitude);
            const z = sunDistance * Math.cos(altitude) * Math.cos(azimuth);
            
            directionalLight.position.set(x, y, z);
            directionalLight.target.position.set(0, this.viewer.building.totalHeight * 0.4, 0);
        }
    }

    setTimeOfDay(hour, latitude = -36.8485) {
        const dayOfYear = 180;
        const declination = 23.45 * Math.sin(Math.PI * (284 + dayOfYear) / 365) * Math.PI / 180;
        const hourAngle = (hour - 12) * 15 * Math.PI / 180;
        const latRad = latitude * Math.PI / 180;
        
        const altitude = Math.asin(
            Math.sin(latRad) * Math.sin(declination) + 
            Math.cos(latRad) * Math.cos(declination) * Math.cos(hourAngle)
        );
        
        const azimuth = Math.atan2(
            -Math.sin(hourAngle) * Math.cos(declination),
            Math.cos(latRad) * Math.sin(declination) - 
            Math.sin(latRad) * Math.cos(declination) * Math.cos(hourAngle)
        );
        
        this.setSunPosition(azimuth, altitude);
    }
}
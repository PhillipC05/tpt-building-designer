/**
 * Structural Engineering Calculation Engine
 * Full structural design for high rise buildings
 * 
 * Implements engineering formulas based on:
 * - NZS 1170.2:2011 Wind Loading
 * - NZS 1170.5:2004 Seismic Actions  
 * - NZS 3101:2006 Concrete Structures
 * - ASCE 7-22 (US regions)
 * - EN 1992-1-1 (EU regions)
 */

import standardsRegistry from '../core/StandardsRegistry.js';

export class StructuralEngine {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.calculateStructure();
    }

    calculateStructure() {
        this.calculateCoreWalls();
        this.calculateColumns();
        this.calculateFloorSlabs();
        this.calculateFoundations();
        this.calculateWindLoading();
        this.calculateSeismicLoading();
        this.calculateMaterialQuantities();
    }

    /**
     * Core wall design based on building height and seismic/wind demands
     * Core walls are sized to resist ~70% of lateral load per typical high-rise practice
     */
    calculateCoreWalls() {
        const b = this.building;
        const p = b.parameters;
        const region = standardsRegistry.currentRegion;

        // Core dimensions from floor area ratio
        const coreSize = Math.sqrt(b.floorArea * p.coreRatio);
        
        // Wall thickness increases with height and seismic demand
        // Base: thicker for seismic resistance and wind pressure
        const seismicFactor = standardsRegistry.getRegionalFactor('seismicZoneFactor');
        const windFactor = standardsRegistry.getRegionalFactor('windLoadFactor');
        const heightFactor = b.totalHeight / 200; // Normalized to 200m reference
        
        // NZS 3101 minimum core wall thickness = max(200mm, H/16) for seismic, but shear walls need more
        // For high-rise: base thickness 0.5-1.0% of building height
        const baseThicknessMm = Math.max(
            300,
            Math.round(b.totalHeight * 1000 * 0.005) * (0.8 + seismicFactor * 0.4 + windFactor * 0.3)
        );
        
        const topThicknessMm = Math.max(
            200,
            Math.round(baseThicknessMm * 0.35 * (0.7 + heightFactor * 0.3))
        );

        // Concrete strength varies with height - higher strength at base (MPa)
        const concreteStrengthBase = Math.min(
            100,
            Math.max(40, Math.round(40 + p.storeys * 0.4))
        );
        const concreteStrengthTop = Math.max(
            25,
            Math.round(concreteStrengthBase * 0.45)
        );

        // Reinforcement ratio - higher at base, lower at top (0.8% - 2.5% typical for walls)
        const rebarRatioBase = 0.008 + seismicFactor * 0.012;
        const rebarRatioTop = 0.006 + seismicFactor * 0.008;

        // Wall coupling beam depth (proportion of storey height)
        const couplingBeamDepth = Math.round(p.typicalFloorHeight * 1000 * 0.2);
        const couplingBeamCount = Math.floor(p.storeys / 4);

        this.core = {
            width: coreSize,
            depth: coreSize,
            thicknessBase: Math.round(baseThicknessMm / 10) * 10, // Round to nearest 10mm
            thicknessTop: Math.round(topThicknessMm / 10) * 10,
            thicknessIntermediate: Math.round((baseThicknessMm + topThicknessMm) / 2 / 10) * 10,
            taperingStart: Math.floor(p.storeys * 0.3),
            taperingEnd: Math.floor(p.storeys * 0.7),
            concreteStrengthBase,
            concreteStrengthTop,
            reinforcementRatioBase: parseFloat(rebarRatioBase.toFixed(3)),
            reinforcementRatioTop: parseFloat(rebarRatioTop.toFixed(3)),
            couplingBeamDepth,
            couplingBeamCount,
            coreArea: coreSize * coreSize,
            coreWallLength: (coreSize + coreSize) * 2,
            coreVolume: (coreSize * 4) * baseThicknessMm / 1000 * b.totalHeight * 0.6 // Simplified volume
        };

        this.core.wallLength = (this.core.width + this.core.depth) * 2;
    }

    /**
     * Column design scales with building height and loads
     * Perimeter columns carry gravity + lateral, internal columns carry gravity
     */
    calculateColumns() {
        const b = this.building;
        const p = b.parameters;
        const grid = p.facadeGridX;

        // Number of columns scales with building perimeter and grid spacing
        const perimeterColumnsPerSide = Math.floor(p.buildingWidth / grid) + Math.floor(p.buildingDepth / grid);
        
        // Internal columns based on grid intersections inside core
        const internalGridCountX = Math.floor((b.coreWidth - grid) / grid);
        const internalGridCountY = Math.floor((b.coreDepth - grid) / grid);
        const internalCount = Math.max(4, internalGridCountX * internalGridCountY);

        const totalColumns = perimeterColumnsPerSide * 2 + internalCount;

        // Column sizing based on axial load from tributary area
        // Typical: 2-3% of floor area per column for high-rise
        const tribArea = (b.floorArea / totalColumns);
        const axialLoad = tribArea * p.storeys * 12; // 12 kN/m² typical floor load
        const requiredArea = axialLoad / (p.concreteStrength * 1000 * 0.35); // 35% capacity utilization
        
        const columnSide = Math.max(400, Math.round(Math.sqrt(requiredArea) * 1000 / 50) * 50);
        
        // Upper floor column can be reduced
        const upperColumnSide = Math.max(300, Math.round(columnSide * 0.65 / 50) * 50);

        this.columns = {
            perimeterCount: perimeterColumnsPerSide * 2,
            internalCount,
            totalCount: totalColumns,
            sizeBase: `${columnSide}x${columnSide}`,
            sizeTypical: `${Math.round(columnSide * 0.85 / 50) * 50}x${Math.round(columnSide * 0.85 / 50) * 50}`,
            sizeUpper: `${upperColumnSide}x${upperColumnSide}`,
            spacing: grid,
            maxTributaryArea: tribArea.toFixed(0),
            estimatedLoadPerColumn: Math.round(axialLoad / 100) * 100 // kN, rounded to nearest 100
        };
    }

    /**
     * Floor slab design per composite or reinforced concrete
     */
    calculateFloorSlabs() {
        const b = this.building;
        const p = b.parameters;
        
        // Slab thickness based on span/depth ratio
        // Typical high-rise: 1/30 to 1/40 of span for flat plate
        const span = Math.max(p.buildingWidth, p.buildingDepth) / 4; // Approximate bay span
        const slabThickness = Math.max(180, Math.round(span * 1000 / 35 / 5) * 5);
        
        // Drop panel where needed (for flat plate)
        const dropPanelSize = Math.min(3000, Math.round(span * 1000 * 0.25 / 100) * 100);
        
        // Reinforcement based on slab continuity and span
        const slabRebar = 80 + slabThickness * 0.15;

        // Fire rating determines cover and thickness
        // 120 min FRR requires minimum 180-200mm slab with proper cover
        const fireRating = b.totalHeight > 50 ? 180 : 120;

        this.floorSlab = {
            thickness: slabThickness,
            dropPanelSize,
            dropPanelThickness: Math.round(slabThickness * 1.8 / 5) * 5,
            reinforcementKgM2: Math.round(slabRebar / 5) * 5,
            fireRating,
            maxSpan: Math.round(span * 100) / 100,
            concreteGrade: p.concreteStrength
        };
    }

    /**
     * Foundation design based on building weight and soil conditions
     */
    calculateFoundations() {
        const b = this.building;
        const p = b.parameters;
        const seismicFactor = standardsRegistry.getRegionalFactor('seismicZoneFactor');
        
        // Total building weight in kN
        const totalWeightKN = b.totalWeight * 9.81 / 1000;
        
        // Pile count based on total load / single pile capacity
        // Typical 1200mm diameter pile capacity: 8000-15000 kN
        const pileCapacity = 10000 * (1 + seismicFactor * 0.3); // Higher capacity with seismic demand
        const pileCount = Math.ceil(totalWeightKN / pileCapacity / 0.5); // 50% utilization
        
        // Pile depth depends on soil conditions and building load
        // Simplified: 1m diameter pile every 25-30m of building height
        const pileDepth = Math.max(15, Math.round(b.totalHeight / 1.2 / 5) * 5);

        // Raft slab thickness for load distribution
        const raftThick = Math.max(1000, Math.round(b.totalHeight * 15 / 100) * 100);

        this.foundations = {
            system: 'Raft slab with end bearing piles',
            pileDiameter: pileCount > 100 ? 1500 : 1200,
            pileCount,
            pileDepth,
            raftThickness: raftThick,
            totalConcrete: Math.round(
                (p.buildingWidth * p.buildingDepth * raftThick / 1000) + 
                (pileCount * Math.PI * 0.6 * 0.6 * pileDepth) // pile volume
            ),
            reinforcementTonnes: Math.round((p.buildingWidth * p.buildingDepth * raftThick / 1000 * 0.12) + (pileCount * pileDepth * 0.8)),
            totalBuildingWeightMN: Math.round(totalWeightKN / 1000 * 10) / 10
        };
    }

    /**
     * Wind loading per NZS 1170.2 or regional equivalent
     * 
     * V_design = V_R * M_d * M_s * M_t (NZS 1170.2:2011 Eq 3.1)
     * Where:
     *   V_R = regional wind speed (depends on return period)
     *   M_d = wind direction multiplier
     *   M_s = shielding multiplier
     *   M_t = topographic multiplier
     * 
     * p = 0.5 * rho_air * V_design^2 * C_shp * C_dyn
     * Where:
     *   C_shp = shape factor (1.3 for rectangular)  
     *   C_dyn = dynamic response factor (1.0 for simplified)
     */
    calculateWindLoading() {
        const b = this.building;
        const p = b.parameters;
        const region = standardsRegistry.currentRegion;
        
        // Base wind speed varies by region (m/s, 500-year return period approx)
        const regionWindSpeeds = {
            'NZ': 45, 'AU': 48, 'US': 50, 'CA': 42,
            'UK': 40, 'DE': 38, 'FR': 42, 'NL': 44,
            'ES': 40, 'IT': 38, 'PL': 36, 'SE': 38,
            'JP': 52, 'CN': 44, 'KR': 46, 'SG': 32, 'HK': 55,
            'IN': 47, 'MY': 36, 'TH': 40, 'AE': 35, 'SA': 38, 'QA': 36,
            'BR': 40, 'AR': 42, 'CL': 38, 'ZA': 42, 'NG': 34, 'KE': 32
        };
        const baseWindSpeed = regionWindSpeeds[region] || 45;
        
        // Direction multiplier M_d (0.85 for wind normal to face)
        const mDir = 0.85;
        
        // Topographic multiplier (1.0 for flat site, up to 1.3 for hilltops)
        const mTopo = 1.0;
        
        // Shielding multiplier (reduces with height as building emerges above surroundings)
        const surroundingHeight = 15; // Assumed surrounding building height
        const mShield = Math.min(1.0, Math.max(0.7, 1.0 - (surroundingHeight / b.totalHeight) * 0.3));
        
        // Design wind speed (m/s)
        const designWindSpeed = baseWindSpeed * mDir * mTopo * mShield;
        
        // Dynamic wind pressure q = 0.5 * rho * V^2 (N/m²)
        const rhoAir = 1.2; // kg/m³ air density at 20°C
        const dynamicPressure = 0.5 * rhoAir * designWindSpeed * designWindSpeed;

        // Shape factor for rectangular building (1.3-1.5 depending on aspect ratio)
        const aspectRatio = b.totalHeight / Math.sqrt(b.floorArea);
        const shapeFactor = Math.min(1.5, Math.max(1.2, 1.3 + (aspectRatio - 2) * 0.05));

        // Dynamic response factor (simplified - depends on building frequency and damping)
        const naturalFrequency = 1 / (0.1 * p.storeys); // Approximate first mode frequency
        const dynResponseFactor = Math.min(1.5, Math.max(1.0, 1.0 + (0.5 / naturalFrequency) * 0.1));

        // Wind load coefficient C_pe = shape × dynamic
        const windCoefficient = shapeFactor * dynResponseFactor;
        
        // Base wind pressure on facade (kPa)
        const windPressure = dynamicPressure * windCoefficient / 1000;
        
        // Wind loads
        const windForce = windPressure * b.facadeArea * 0.7; // 70% projected area factor
        const baseShear = windForce;
        
        // Overturning moment (simplified - triangular load distribution)
        const overturningMoment = baseShear * b.totalHeight * 0.6; // Resultant at 60% height
        
        // Maximum drift under wind (H/500 typical limit, H/400 for high-rise)
        const driftLimit = b.totalHeight / 400;
        const calculatedDrift = (windForce * Math.pow(b.totalHeight, 3)) / 
            (3 * 30000000000 * (b.coreWidth * Math.pow(b.coreDepth, 3) / 12));

        this.wind = {
            baseWindSpeed,
            designWindSpeed: Math.round(designWindSpeed * 10) / 10,
            directionMultiplier: mDir,
            topographicMultiplier: mTopo,
            shieldingMultiplier: parseFloat(mShield.toFixed(2)),
            dynamicPressure: Math.round(dynamicPressure),
            shapeFactor: parseFloat(shapeFactor.toFixed(2)),
            dynamicResponseFactor: parseFloat(dynResponseFactor.toFixed(2)),
            windPressure: parseFloat(windPressure.toFixed(2)),
            overturningMoment: Math.round(overturningMoment / 1000) * 1000,
            baseShear: Math.round(baseShear / 10) * 10,
            maximumDrift: `1/${Math.round(b.totalHeight / Math.max(0.001, calculatedDrift))}`,
            driftLimit: `1/${Math.round(b.totalHeight / driftLimit)}`,
            acceleration: `${Math.round(5 + aspectRatio * 2)} milli-g`,
            standard: standardsRegistry.getCurrentStandard('wind')
        };
    }

    /**
     * Seismic loading per NZS 1170.5 or regional equivalent
     * 
     * V = C_d * W_t  (Base shear)
     * Where:
     *   C_d = design coefficient (depends on soil class, ductility, period)
     *   W_t = total seismic weight
     * 
     * C_d = C_Hz * Z * R * N / k_mu
     * Where:
     *   C_Hz = spectral shape factor
     *   Z = hazard factor
     *   R = return period factor
     *   N = near-fault factor
     *   k_mu = ductility reduction factor
     */
    calculateSeismicLoading() {
        const b = this.building;
        const p = b.parameters;
        const region = standardsRegistry.currentRegion;
        
        const seismicZoneFactor = standardsRegistry.getRegionalFactor('seismicZoneFactor');
        
        // Basic spectral acceleration parameters by region (g)
        const regionSeismic = {
            'NZ': 0.4, 'AU': 0.12, 'US': 0.3, 'CA': 0.25,
            'JP': 0.5, 'CN': 0.35, 'KR': 0.3, 'IN': 0.4,
            'SG': 0.05, 'MY': 0.15, 'PH': 0.6, 'TH': 0.2,
            'ID': 0.5, 'TW': 0.5, 'HK': 0.1, 'EU': 0.25,
            'UK': 0.05, 'DE': 0.08, 'FR': 0.12, 'IT': 0.3,
            'ES': 0.15, 'PL': 0.05, 'SE': 0.02, 'TR': 0.5,
            'BR': 0.05, 'AR': 0.1, 'CL': 0.4, 'ZA': 0.15,
            'KE': 0.1, 'NG': 0.05
        };
        const hazardZ = regionSeismic[region] || 0.3;
        
        // Site subsoil class (default: Class C - shallow soil)
        const soilClass = { factor: 1.0, name: 'Class C (Shallow Soil)' };
        
        // Importance level (IL4 for critical facilities, IL2 for standard buildings)
        // Storeys > 25 typically IL3 or higher
        const importanceLevel = p.storeys > 50 ? 4 : p.storeys > 25 ? 3 : 2;
        const returnPeriodFactors = { 2: 1.0, 3: 1.3, 4: 1.8 };
        const returnPeriodFactor = returnPeriodFactors[importanceLevel] || 1.0;
        
        // Fundamental period T = 0.1 * storeys (NZS 1170.5 simplified)
        // More accurate: T = Ct * h_n^0.75, Ct = 0.075 for concrete frames
        const periodFromHeight = 0.075 * Math.pow(b.totalHeight, 0.75);
        const fundamentalPeriod = Math.min(0.1 * p.storeys, parseFloat(periodFromHeight.toFixed(1)));
        
        // Spectral shape factor C_Hz(T) - simplified acceleration response spectrum
        // For T = period, on Class C soil
        let spectralAcceleration;
        if (fundamentalPeriod < 0.5) {
            spectralAcceleration = hazardZ * 2.36 * (0.5 / fundamentalPeriod);
        } else if (fundamentalPeriod < 1.5) {
            spectralAcceleration = hazardZ * 2.36;
        } else if (fundamentalPeriod < 3.0) {
            spectralAcceleration = hazardZ * 2.36 * (1.5 / fundamentalPeriod);
        } else {
            spectralAcceleration = hazardZ * 2.36 * (1.5 / fundamentalPeriod) * (3.0 / fundamentalPeriod);
        }
        
        // Ductility factor (k_mu) - depends on structural system
        // Ductile frames = 5, Limited ductile = 3, Brittle = 1.25
        const ductility = p.storeys > 40 ? 3 : 5; // Taller buildings use limited ductility
        const ductilityFactor = ductility;
        
        // Design coefficient
        const designCoefficient = spectralAcceleration * returnPeriodFactor / ductilityFactor;
        
        // Seismic weight (dead load + reduced live load)
        const seismicWeight = b.totalWeight * 9.81 / 1000 * 1.1; // Including partitions/etc
        
        // Base shear
        const baseShear = designCoefficient * seismicWeight;
        
        // Storey forces (triangular distribution)
        const storeyForceCoefficient = baseShear * 0.85; // Top load adjustment
        const maxStoreyForce = storeyForceCoefficient * 2 / (p.storeys + 1) * p.storeys;

        this.seismic = {
            zoneFactor: parseFloat(hazardZ.toFixed(2)),
            importanceLevel,
            returnPeriodFactor: parseFloat(returnPeriodFactor.toFixed(1)),
            soilClass: soilClass.name,
            siteAmplification: parseFloat(soilClass.factor.toFixed(1)),
            spectralAcceleration: parseFloat(spectralAcceleration.toFixed(3)),
            designCoefficient: parseFloat(designCoefficient.toFixed(4)),
            fundamentalPeriod,
            ductilityClass: ductility === 5 ? 'Ductile' : ductility === 3 ? 'Limited Ductile' : 'Elastic',
            ductilityFactor,
            seismicWeight: Math.round(seismicWeight / 100) * 100,
            baseShear: Math.round(baseShear / 10) * 10,
            maxStoreyForce: Math.round(maxStoreyForce / 10) * 10,
            baseShearCoefficient: parseFloat((baseShear / (b.totalWeight * 9.81 / 1000)).toFixed(3)),
            standard: standardsRegistry.getCurrentStandard('seismic')
        };
    }

    /**
     * Material quantities based on calculated structural design
     */
    calculateMaterialQuantities() {
        const b = this.building;
        
        // Concrete: walls + slabs + columns + foundations
        const wallConcrete = this.core.coreVolume;
        const slabConcrete = b.slabArea * this.floorSlab.thickness / 1000;
        const columnConcrete = this.columns.totalCount * 0.7 * 0.7 * b.totalHeight * 0.5; // Avg column size
        const foundationVol = this.foundations.totalConcrete;
        const totalConcrete = wallConcrete + slabConcrete + columnConcrete + foundationVol;
        
        // Reinforcement: varies by element type
        const wallRebar = wallConcrete * this.core.reinforcementRatioBase * 7850 / 1000;
        const slabRebar = b.slabArea * this.floorSlab.reinforcementKgM2 / 1000;
        const columnRebar = columnConcrete * 0.025 * 7850 / 1000; // 2.5% column reinforcement
        const totalRebar = wallRebar + slabRebar + columnRebar;

        this.materials = {
            totalConcrete: Math.round(totalConcrete),
            totalReinforcement: parseFloat(totalRebar.toFixed(0)),
            structuralSteel: parseFloat((b.grossFloorArea * 25 / 1000).toFixed(0)),
            formworkArea: Math.round(b.grossFloorArea * 3.2),
            prestressStrand: parseFloat((b.grossFloorArea * 3.5).toFixed(0)),
            breakdown: {
                walls: Math.round(wallConcrete),
                slabs: Math.round(slabConcrete),
                columns: Math.round(columnConcrete),
                foundations: foundationVol
            }
        };
    }

    recalculate() {
        this.calculateStructure();
    }

    getStructuralReport() {
        return {
            core: this.core,
            columns: this.columns,
            floorSlab: this.floorSlab,
            foundations: this.foundations,
            wind: this.wind,
            seismic: this.seismic,
            materials: this.materials,
            region: standardsRegistry.currentRegion,
            standardReference: {
                structural: standardsRegistry.getCurrentStandard('structural'),
                wind: standardsRegistry.getCurrentStandard('wind'),
                seismic: standardsRegistry.getCurrentStandard('seismic')
            },
            generated: new Date()
        };
    }
}
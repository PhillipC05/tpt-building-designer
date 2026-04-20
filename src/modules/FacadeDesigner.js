/**
 * Facade Aesthetics & Engineering Designer
 * Complete facade system design from aesthetics to installation details
 */

export class FacadeDesigner {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.designFacade();
    }

    designFacade() {
        this.calculateGridSystem();
        this.calculatePanelTypes();
        this.designAesthetics();
        this.calculatePerformance();
        this.calculateQuantities();
    }

    calculateGridSystem() {
        const p = this.building.parameters;
        
        this.grid = {
            moduleWidth: p.facadeGridX,
            moduleHeight: p.facadeGridY,
            horizontalModules: Math.round(p.buildingWidth / p.facadeGridX),
            verticalModules: Math.round(this.building.totalHeight / p.facadeGridY),
            mullionProfile: '180mm',
            transomProfile: '150mm',
            glazingRebate: 25
        };

        this.grid.totalPanels = this.grid.horizontalModules * this.grid.verticalModules * 4;
    }

    calculatePanelTypes() {
        this.panels = {
            visionGlass: {
                percentage: 0.7,
                count: Math.round(this.grid.totalPanels * 0.7),
                glassType: 'Double glazed low-e IGU',
                outerPane: '10mm toughened',
                innerPane: '8.76mm laminated',
                cavity: '16mm argon filled',
                uValue: 1.1,
                solarHeatGain: 0.28,
                visibleTransmittance: 0.62
            },
            spandrel: {
                percentage: 0.3,
                count: Math.round(this.grid.totalPanels * 0.3),
                backing: '25mm aluminium composite',
                insulation: '50mm mineral wool',
                finish: 'Metallic silver anodised'
            },
            shadowBox: {
                percentage: 0.15,
                verticalSpacing: 6,
                depth: 300
            }
        };
    }

    designAesthetics() {
        this.aesthetics = {
            primaryColour: 'Natural anodised aluminium',
            accentColour: 'Bronze metallic finish',
            windowReveal: 50,
            verticalExpressions: true,
            horizontalBanding: false,
            cornerTreatment: 'Mitred glass',
            crownDetail: 'Recessed mechanical screen',
            groundFloorTreatment: 'Double height glazing',
            canopyProjection: 4.5
        };
    }

    calculatePerformance() {
        this.performance = {
            airPermeability: 'Class 3',
            waterTightness: 'Class 9A',
            windResistance: 'Class C5',
            acousticReduction: 42,
            fireRating: '-/60/60',
            impactResistance: 'Class 3',
            cycleTesting: 10000,
            designLife: 50
        };
    }

    calculateQuantities() {
        const h = this.building.totalHeight;
        
        this.quantities = {
            glassArea: this.building.facadeArea * 0.65,
            aluminiumExtrusions: this.building.facadeArea * 8.2,
            sealantLength: h * 4 * 8,
            gaskets: h * 4 * 12,
            insulation: this.building.facadeArea * 0.45,
            brackets: this.grid.totalPanels * 4,
            bolts: this.grid.totalPanels * 16
        };
    }

    recalculate() {
        this.designFacade();
    }

    getFacadeReport() {
        return {
            grid: this.grid,
            panels: this.panels,
            aesthetics: this.aesthetics,
            performance: this.performance,
            quantities: this.quantities,
            generated: new Date()
        };
    }
}
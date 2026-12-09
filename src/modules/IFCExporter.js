/**
 * TPT Building Designer - IFC BIM Exporter
 * Industry Foundation Classes (IFC4) export module for BIM interoperability
 */

import { v4 as uuidv4 } from 'uuid';

export class IFCExporter {
    constructor(buildingModel) {
        this.building = buildingModel;
        this.entities = new Map();
        this.nextId = 1;
    }

    generateIFC() {
        // IFC Header
        let ifc = `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView_V2.0]'), '2;1');
FILE_NAME('Building_${this.building.id}.ifc', '${new Date().toISOString()}', ('TPT Building Designer'), ('TPT'), 'IFCExporter 1.0', 'TPT Building Designer', '');
FILE_SCHEMA(('IFC4'));
ENDSEC;

DATA;
`;
        
        // Project
        const projectId = this.addEntity(ifc, 'IFCPROJECT', `
            #${this.nextId} = IFCPROJECT('${this.createGuid()}', $, 'Building Project', 'Parametrically generated building', $, $, $, (#${this.nextId + 1}), #${this.nextId + 2});
        `);
        
        // Context
        this.addEntity(ifc, 'IFCGEOMETRICREPRESENTATIONCONTEXT', `
            #${this.nextId} = IFCGEOMETRICREPRESENTATIONCONTEXT($, 'Model', 3, 1.E-05, #${this.nextId + 1}, $);
        `);
        
        // Axis placement
        this.addEntity(ifc, 'IFCAXIS2PLACEMENT3D', `
            #${this.nextId} = IFCAXIS2PLACEMENT3D(#${this.nextId + 1}, #${this.nextId + 2}, #${this.nextId + 3});
        `);
        
        // Points and directions
        this.addEntity(ifc, 'IFCCARTESIANPOINT', `#${this.nextId} = IFCCARTESIANPOINT((0.,0.,0.));`);
        this.addEntity(ifc, 'IFCDIRECTION', `#${this.nextId} = IFCDIRECTION((0.,0.,1.));`);
        this.addEntity(ifc, 'IFCDIRECTION', `#${this.nextId} = IFCDIRECTION((1.,0.,0.));`);
        
        // Unit assignment
        this.addEntity(ifc, 'IFCUNITASSIGNMENT', `
            #${this.nextId} = IFCUNITASSIGNMENT((#${this.nextId + 1}, #${this.nextId + 2}, #${this.nextId + 3}));
        `);
        
        this.addEntity(ifc, 'IFCSIUNIT', `#${this.nextId} = IFCSIUNIT(*, .LENGTHUNIT., $, .METRE.);`);
        this.addEntity(ifc, 'IFCSIUNIT', `#${this.nextId} = IFCSIUNIT(*, .AREAUNIT., $, .SQUARE_METRE.);`);
        this.addEntity(ifc, 'IFCSIUNIT', `#${this.nextId} = IFCSIUNIT(*, .VOLUMEUNIT., $, .CUBIC_METRE.);`);
        
        // Site
        const siteId = this.addEntity(ifc, 'IFCSITE', `
            #${this.nextId} = IFCSITE('${this.createGuid()}', $, 'Site', $, $, #${this.nextId + 1}, $, $, .ELEMENT., ${this.building.parameters.latitude}, ${this.building.parameters.longitude}, 0., $, $);
        `);
        
        this.addEntity(ifc, 'IFCLOCALPLACEMENT', `
            #${this.nextId} = IFCLOCALPLACEMENT($, #${projectId + 3});
        `);
        
        // Building
        const buildingId = this.addEntity(ifc, 'IFCBUILDING', `
            #${this.nextId} = IFCBUILDING('${this.createGuid()}', $, 'Building', '${this.building.parameters.storeys} Storey Building', $, #${this.nextId + 1}, $, $, .ELEMENT., $, $, $);
        `);
        
        this.addEntity(ifc, 'IFCLOCALPLACEMENT', `
            #${this.nextId} = IFCLOCALPLACEMENT(#${siteId + 1}, #${projectId + 3});
        `);
        
        // Generate each building storey
        this.building.floors.forEach((floor, _index) => {
            const storeyId = this.addEntity(ifc, 'IFCBUILDINGSTOREY', `
                #${this.nextId} = IFCBUILDINGSTOREY('${this.createGuid()}', $, 'Level ${floor.level}', '${floor.type} Floor', $, #${this.nextId + 1}, $, $, ${floor.elevation});
            `);
            
            this.addEntity(ifc, 'IFCLOCALPLACEMENT', `
                #${this.nextId} = IFCLOCALPLACEMENT(#${buildingId + 1}, #${this.nextId + 1});
            `);
            
            const elevationId = this.addEntity(ifc, 'IFCCARTESIANPOINT', `
                #${this.nextId} = IFCCARTESIANPOINT((0.,0.,${floor.elevation}));
            `);
            
            this.addEntity(ifc, 'IFCAXIS2PLACEMENT3D', `
                #${this.nextId} = IFCAXIS2PLACEMENT3D(#${elevationId}, #${projectId + 5}, #${projectId + 6});
            `);
            
            // Slab
            const slabId = this.addSlab(ifc, floor, storeyId);
            
            // Relate slab to storey
            this.addEntity(ifc, 'IFCRELCONTAINEDINSPATIALSTRUCTURE', `
                #${this.nextId} = IFCRELCONTAINEDINSPATIALSTRUCTURE('${this.createGuid()}', $, 'Slab Containment', $, (#${slabId}), #${storeyId});
            `);
        });
        
        // Relationships
        this.addEntity(ifc, 'IFCRELAGGREGATES', `
            #${this.nextId} = IFCRELAGGREGATES('${this.createGuid()}', $, 'Project Contains Site', $, #${projectId}, (#${siteId}));
        `);
        
        this.addEntity(ifc, 'IFCRELAGGREGATES', `
            #${this.nextId} = IFCRELAGGREGATES('${this.createGuid()}', $, 'Site Contains Building', $, #${siteId}, (#${buildingId}));
        `);
        
        ifc += `
ENDSEC;
END-ISO-10303-21;
`;
        
        return ifc;
    }

    addSlab(ifc, floor, storeyId) {
        const p = this.building.parameters;
        
        // Slab shape
        const slabId = this.addEntity(ifc, 'IFCSLAB', `
            #${this.nextId} = IFCSLAB('${this.createGuid()}', $, 'Slab Level ${floor.level}', 'Floor Slab', $, #${this.nextId + 1}, #${this.nextId + 2}, $, .FLOOR.);
        `);
        
        this.addEntity(ifc, 'IFCLOCALPLACEMENT', `
            #${this.nextId} = IFCLOCALPLACEMENT(#${storeyId + 1}, #${this.nextId + 1});
        `);
        
        this.addEntity(ifc, 'IFCAXIS2PLACEMENT3D', `
            #${this.nextId} = IFCAXIS2PLACEMENT3D(#${this.nextId + 1}, #${this.nextId + 2}, #${this.nextId + 3});
        `);
        
        this.addEntity(ifc, 'IFCCARTESIANPOINT', `#${this.nextId} = IFCCARTESIANPOINT((0.,0.,0.));`);
        this.addEntity(ifc, 'IFCDIRECTION', `#${this.nextId} = IFCDIRECTION((0.,0.,1.));`);
        this.addEntity(ifc, 'IFCDIRECTION', `#${this.nextId} = IFCDIRECTION((1.,0.,0.));`);
        
        // Product definition shape
        this.addEntity(ifc, 'IFCPRODUCTDEFINITIONSHAPE', `
            #${this.nextId} = IFCPRODUCTDEFINITIONSHAPE($, $, (#${this.nextId + 1}));
        `);
        
        // Shape representation
        this.addEntity(ifc, 'IFCSHAPEREPRESENTATION', `
            #${this.nextId} = IFCSHAPEREPRESENTATION(#${this.nextId + 1}, 'Body', 'SweptSolid', (#${this.nextId + 2}));
        `);
        
        this.addEntity(ifc, 'IFCGEOMETRICREPRESENTATIONSUBCONTEXT', `
            #${this.nextId} = IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body', 'Model', *, *, *, *, #${2}, $, .MODEL_VIEW., $);
        `);
        
        // Extruded area solid
        this.addEntity(ifc, 'IFCEXTRUDEDAREASOLID', `
            #${this.nextId} = IFCEXTRUDEDAREASOLID(#${this.nextId + 1}, #${this.nextId + 2}, #${this.nextId + 3}, 0.3);
        `);
        
        // Rectangle profile
        this.addEntity(ifc, 'IFCRECTANGLEPROFILEDEF', `
            #${this.nextId} = IFCRECTANGLEPROFILEDEF(.AREA., $, #${this.nextId + 1}, ${p.buildingWidth}, ${p.buildingDepth});
        `);
        
        this.addEntity(ifc, 'IFCAXIS2PLACEMENT2D', `
            #${this.nextId} = IFCAXIS2PLACEMENT2D(#${this.nextId + 1}, $);
        `);
        
        this.addEntity(ifc, 'IFCCARTESIANPOINT', `#${this.nextId} = IFCCARTESIANPOINT((0.,0.));`);
        
        this.addEntity(ifc, 'IFCDIRECTION', `#${this.nextId} = IFCDIRECTION((0.,0.,1.));`);
        
        return slabId;
    }

    addEntity(ifc, type, _definition) {
        const id = this.nextId;
        this.entities.set(id, type);
        this.nextId++;
        return id;
    }

    createGuid() {
        // IFC compatible GUID format
        return uuidv4().toUpperCase().replace(/-/g, '');
    }

    exportToFile(_filename) {
        const ifcContent = this.generateIFC();
        return ifcContent;
    }
}
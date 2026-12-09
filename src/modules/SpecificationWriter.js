/**
 * Specification Writer
 * Generates NATSPEC-style specification clauses per trade, populated from
 * the live building model. Each section is split into the usual three parts:
 * 1 General, 2 Products, 3 Execution.
 *
 * Clause text is a starting draft for the specifier to review. Section
 * numbering follows the CSI MasterFormat-style scheme used in NZ/AU practice.
 */

export default class SpecificationWriter {
  constructor(buildingModel) {
    this.building = buildingModel;
  }

  static get SECTIONS() {
    return {
      GROUNDWORKS: { number: '31 00 00', title: 'Earthworks and Foundations' },
      STRUCTURAL:  { number: '03 30 00', title: 'Cast-in-Place Concrete' },
      STEEL:       { number: '05 12 00', title: 'Structural Steel Framing' },
      FACADE:      { number: '08 44 00', title: 'Curtain Wall and Glazed Assemblies' },
      MECHANICAL:  { number: '23 00 00', title: 'Heating, Ventilating and Air Conditioning' },
      ELECTRICAL:  { number: '26 00 00', title: 'Electrical Services' },
      PLUMBING:    { number: '22 00 00', title: 'Plumbing and Hydraulic Services' },
      FIRE:        { number: '21 00 00', title: 'Fire Suppression and Detection' },
      FINISHES:    { number: '09 00 00', title: 'Interior Finishes' },
    };
  }

  /** Full specification section for one trade. */
  generateSection(tradeCode) {
    const meta = SpecificationWriter.SECTIONS[tradeCode];
    if (!meta) throw new Error(`No specification template for trade: ${tradeCode}`);
    const builder = this[`_${tradeCode.toLowerCase()}Clauses`];
    const clauses = builder.call(this);
    return {
      tradeCode,
      section: meta.number,
      title: meta.title,
      status: 'DRAFT — for specifier review',
      parts: {
        general: clauses.general,
        products: clauses.products,
        execution: clauses.execution,
      },
    };
  }

  generateAll() {
    return Object.keys(SpecificationWriter.SECTIONS).map(t => this.generateSection(t));
  }

  /** Plain-text rendering of a section, for trade packs or export. */
  toText(section) {
    const lines = [`SECTION ${section.section} — ${section.title.toUpperCase()}`, `(${section.status})`, ''];
    const parts = [['1 GENERAL', section.parts.general], ['2 PRODUCTS', section.parts.products], ['3 EXECUTION', section.parts.execution]];
    for (const [heading, items] of parts) {
      lines.push(heading);
      items.forEach((c, i) => lines.push(`  ${heading[0]}.${i + 1}  ${c}`));
      lines.push('');
    }
    return lines.join('\n');
  }

  // ─── Trade clause builders ───────────────────────────────────────────────

  _groundworksClauses() {
    const s = this.building.structural?.foundations;
    const p = this.building.parameters;
    return {
      general: [
        'Refer to NZS 3101 for concrete structures and NZBC Clause B1 (Structure).',
        'Piling contractor to provide pile installation records for every pile, including depth, concrete volume and founding-stratum confirmation.',
      ],
      products: [
        `Bored cast-in-place piles, nominal diameter ${s?.pileDiameter ?? 'TBC'} mm, ${s?.pileCount ?? 'TBC'} piles, ${s?.pileDepth ?? 'TBC'} m deep.`,
        `Raft slab thickness ${s?.raftThickness ?? 'TBC'} mm, concrete grade ${p.concreteStrength} MPa, to structural design.`,
        'Reinforcement to AS/NZS 4671, deformed bars grade 500E unless noted otherwise.',
      ],
      execution: [
        'Pile cut-off and pile-cap works to be surveyed and recorded before raft placement.',
        'Raft concrete to be placed in continuous pours with a documented pour sequence; construction joints per structural drawings.',
      ],
    };
  }

  _structuralClauses() {
    const p = this.building.parameters;
    const core = this.building.structural?.core;
    const slab = this.building.structural?.floorSlab;
    return {
      general: [
        'Design to NZS 3101 for concrete structures and NZS 1170 for actions.',
        `Concrete construction to NZBC Clause B1 (Structure) for a ${p.storeys}-storey building.`,
      ],
      products: [
        `Concrete grades: core walls base ${core?.concreteStrengthBase ?? p.concreteStrength} MPa, upper zones ${core?.concreteStrengthTop ?? 'TBC'} MPa (f'c at 28 days).`,
        `Flat slab thickness ${slab?.thickness ?? 'TBC'} mm with drop panels ${slab?.dropPanelSize ?? 'TBC'} mm.`,
        'Reinforcing steel: AS/NZS 4671, grade 500E deformed bars; welded wire mesh to AS/NZS 4671.',
        'Admixtures and supplementary cementitious materials to be proposed by the supplier and accepted by the engineer.',
      ],
      execution: [
        'Formwork to be designed and certified by the formwork contractor; striking times to be agreed with the engineer.',
        'Reinforcement cover per NZS 3101 for the specified exposure classification.',
        'Concrete testing: cylinders at the frequency required by NZS 3112 / NZS 3101 for each pour.',
        'Vertical movement of core and columns to be monitored and compensated for in slab levels.',
      ],
    };
  }

  _steelClauses() {
    const p = this.building.parameters;
    return {
      general: [
        'Design to NZS 3404 for steel structures; fabrication to AS/NZS 5131.',
        'Welding procedures and welder qualifications to AS/NZS 1554 (structural steel welding).',
      ],
      products: [
        `Structural steel grade ${p.steelGrade} MPa (yield) hot-rolled sections unless noted otherwise.`,
        'High-strength structural bolts to AS/NZS 1252 with tensioning to the method specified in NZS 3404.',
      ],
      execution: [
        'Erection sequence and temporary bracing to be submitted by the erector before commencement.',
        'Mill certificates to be retained for traceability of all primary members.',
      ],
    };
  }

  _facadeClauses() {
    const p = this.building.parameters;
    return {
      general: [
        'Facade systems to NZBC Clause E2 (External Moisture) and B1 (Structure) for wind loads.',
        'Performance testing of prototype panels (air, water and structural) before production.',
      ],
      products: [
        `Module grid ${p.facadeGridX} m × ${p.facadeGridY} m, unitised curtain wall.`,
        `Glazing to achieve the energy performance assumed in the energy model (NZBC Clause H1).`,
        'Sealants to be compatible with all substrates; sealant schedule to be provided before ordering.',
      ],
      execution: [
        'Installation sequence to be coordinated with slab edge levels and crane programme.',
        'Water testing of completed panel-to-slab interfaces at not less than the frequency stated in the test plan.',
      ],
    };
  }

  _mechanicalClauses() {
    const p = this.building.parameters;
    return {
      general: [
        'Design to NZBC Clause G4 (Ventilation) and H1 (Energy Efficiency).',
        `Mechanical plant designed for ${p.storeys} storeys with mechanical floors at ${p.mechanicalFloorInterval}-storey intervals.`,
      ],
      products: [
        'Air handling units, fans and chillers to be selected for minimum part-load efficiency as stated in the energy model.',
        'Ductwork to be galvanised steel to SMACNA or equivalent; fire dampers where ducts penetrate fire-rated elements.',
      ],
      execution: [
        'Testing, adjusting and balancing (TAB) to be carried out by an independent certified contractor.',
        'Commissioning to include functional performance tests for smoke-control systems.',
      ],
    };
  }

  _electricalClauses() {
    return {
      general: [
        'Design and installation to AS/NZS 3000 (Wiring Rules) and AS/NZS 3008 where applicable.',
        'Lighting design to achieve the illuminance targets and LPD limits in the lighting schedule.',
      ],
      products: [
        'Switchboards to AS/NZS 61439 series; main switchboard arc-fault and protection coordination study required.',
        'Emergency and exit lighting to AS 2293.1 and the NZBC Clause F6 (Visibility in Escape Routes).',
      ],
      execution: [
        'Cable installation with fire-rated penetrations sealed to NZBC Clause C (Fire).',
        'Insulation resistance and earth continuity testing to be documented for every circuit.',
      ],
    };
  }

  _plumbingClauses() {
    return {
      general: [
        'Design and installation to AS/NZS 3500 series (Plumbing and Drainage) and NZ Building Code G12/G13.',
        'Backflow prevention devices to be tested and certified at commissioning.',
      ],
      products: [
        'Water supply pipework: copper or PEX-AL-PEX, as per the approved piping schedule.',
        'Drainage: uPVC to AS/NZS 1260 unless otherwise noted; stack and branch sizes per the hydraulic model.',
      ],
      execution: [
        'Pressure testing of all supply pipework before concealment.',
        'Riser penetrations sealed to the fire-resistance rating of the element.',
      ],
    };
  }

  _fireClauses() {
    return {
      general: [
        'Fire systems to NZBC Clause C (Protection from Fire) and the fire engineering report.',
        'Systems to be installed by a suitably qualified contractor and tested to AS 1851 (maintenance of fire protection systems).',
      ],
      products: [
        'Sprinkler system to AS 2118 (automatic fire sprinkler systems) as required by the fire engineering report.',
        'Fire detection and alarm system to AS 1670.1 with addressable devices per zone.',
        'Smoke control system to the design in the smoke-control report.',
      ],
      execution: [
        'Commissioning witnessed by the fire engineer and the authority having jurisdiction.',
        'As-built records and maintenance schedules to be handed over before practical completion.',
      ],
    };
  }

  _finishesClauses() {
    return {
      general: [
        'Finishes to NZBC Clause C (fire hazard properties for linings) and Clause D1 (Access routes) where applicable.',
        'Mock-up areas to be approved before bulk installation.',
      ],
      products: [
        'Wall and ceiling linings to meet the fire hazard performance required by NZBC Clause C.',
        'Floor finishes to slip-resistance requirements as specified in the architectural schedule.',
      ],
      execution: [
        'Acoustic separation between tenancies to be verified after installation of ceiling and partitions.',
        'Protection of finished surfaces until handover.',
      ],
    };
  }
}

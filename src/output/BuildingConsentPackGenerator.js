/**
 * Building Consent Pack Generator
 * Assembles the document register and summary sections that accompany an
 * NZ building consent application (NZBC / Building Act 2004 process).
 *
 * It does not produce signed or certified documents. It collects the outputs
 * of the design modules, lists the documents still required, and flags open
 * compliance items. Producer statements (PS1–PS4) are listed as placeholders
 * for the responsible design professionals to issue.
 *
 * Modules that are not attached to the building are reported as NOT ATTACHED
 * rather than causing the pack to fail.
 */

export default class BuildingConsentPackGenerator {
  constructor(buildingModel) {
    this.building = buildingModel;
  }

  /** `module` is the attached building property that produces the source data, or null for manual documents. */
  static get REQUIRED_DOCUMENTS() {
    return [
      { id: 'A1', name: 'Architectural drawings (site, floor plans, elevations, sections)', module: 'floorPlanGenerator', owner: 'Architect' },
      { id: 'B1', name: 'Structural design statement and calculations (NZS 1170, NZS 3101, NZS 3404)', module: 'structural', owner: 'Structural engineer' },
      { id: 'B2', name: 'Reinforcement schedule', module: 'structural', owner: 'Structural engineer' },
      { id: 'B3', name: 'Geotechnical investigation and foundation design', module: null, owner: 'Geotechnical engineer' },
      { id: 'C1', name: 'Fire engineering report (C/AS1 or alternative solution)', module: 'fire', owner: 'Fire engineer' },
      { id: 'C2', name: 'Smoke control design report', module: 'smokeControl', owner: 'Fire engineer' },
      { id: 'D1', name: 'Accessibility compliance (D1 access routes)', module: 'accessibilityAudit', owner: 'Architect' },
      { id: 'E1', name: 'Facade and external moisture details (E2)', module: 'facade', owner: 'Facade engineer' },
      { id: 'G1', name: 'Hydraulic and drainage design (G12 / G13)', module: 'waterManagement', owner: 'Hydraulic engineer' },
      { id: 'G2', name: 'Mechanical ventilation design (G4)', module: 'mep', owner: 'Mechanical engineer' },
      { id: 'H1', name: 'Energy efficiency calculations (H1)', module: 'energy', owner: 'Energy assessor' },
      { id: 'F1', name: 'Lighting design and LPD calculations', module: 'lighting', owner: 'Electrical engineer' },
      { id: 'X1', name: 'Specifications (NATSPEC-style, per trade)', module: 'specifications', owner: 'Specifier' },
    ];
  }

  static get PRODUCER_STATEMENTS() {
    return [
      { id: 'PS1', name: 'Design — structural', issuer: 'Structural engineer (Chartered Professional Engineer)' },
      { id: 'PS1-F', name: 'Design — fire', issuer: 'Fire engineer' },
      { id: 'PS1-M', name: 'Design — mechanical / hydraulic / electrical', issuer: 'Services engineers' },
      { id: 'PS2', name: 'Design review', issuer: 'Independent reviewer' },
      { id: 'PS3', name: 'Construction review', issuer: 'Engineer of record, during construction' },
      { id: 'PS4', name: 'Completion', issuer: 'Engineer of record, at completion' },
    ];
  }

  _moduleStatus(moduleName) {
    return this.building[moduleName] ? 'ATTACHED' : 'NOT ATTACHED';
  }

  /** Collects module outputs into one object. Missing modules yield null. */
  collectSummaries() {
    const b = this.building;
    const p = b.parameters;
    const safe = (fn) => { try { return fn(); } catch (e) { return { error: e.message }; } };

    return {
      project: {
        storeys: p.storeys,
        totalHeightM: Math.round(b.totalHeight * 10) / 10,
        footprintM: `${p.buildingWidth} × ${p.buildingDepth}`,
        grossFloorAreaM2: Math.round(b.grossFloorArea),
        latitude: p.latitude,
        longitude: p.longitude,
      },
      structural: b.structural ? {
        core: b.structural.core,
        columns: b.structural.columns,
        foundations: b.structural.foundations,
        totalConcreteM3: b.structural.materials?.totalConcrete,
        rebar: safe(() => b.structural.generateRebarSchedule().summary),
      } : null,
      fire: b.fire ? safe(() => b.fire.getFireReport()) : null,
      accessibility: b.accessibilityAudit ? safe(() => b.accessibilityAudit.getReport()) : null,
      energy: b.energy ? safe(() => b.energy.getEnergyReport()) : null,
      lighting: b.lighting ? safe(() => b.lighting.generateBuildingSummary()) : null,
      compliance: b.compliance ? safe(() => b.compliance.runFullComplianceCheck()) : null,
    };
  }

  /** Document register with a status for each required document. */
  buildDocumentRegister() {
    return BuildingConsentPackGenerator.REQUIRED_DOCUMENTS.map(doc => {
      const sourceStatus = doc.module ? this._moduleStatus(doc.module) : 'MANUAL';
      return {
        ...doc,
        sourceStatus,
        // A generated draft exists when the source module is attached; the owner still has to issue it.
        status: sourceStatus === 'ATTACHED' ? 'DRAFT GENERATED — owner to issue' : 'OUTSTANDING',
      };
    });
  }

  /** Open items: compliance violations and warnings, plus documents whose source module is missing. */
  buildOpenItems(summaries, register = this.buildDocumentRegister()) {
    const items = [];
    const c = summaries.compliance;
    if (c && !c.error) {
      c.violations.forEach(v => items.push({ severity: 'VIOLATION', description: v.description, standard: v.standard, recommendation: v.recommendation }));
      c.warnings.forEach(w => items.push({ severity: 'WARNING', description: w.description, standard: w.standard, recommendation: w.recommendation }));
    }
    for (const doc of register) {
      if (doc.sourceStatus === 'NOT ATTACHED') {
        items.push({ severity: 'MISSING', description: `${doc.id} ${doc.name}`, standard: '', recommendation: `Attach module "${doc.module}" or prepare manually` });
      }
    }
    return items;
  }

  generate() {
    const summaries = this.collectSummaries();
    const register = this.buildDocumentRegister();
    return {
      generatedAt: new Date().toISOString(),
      status: 'DRAFT — not for lodgement until reviewed and issued by the responsible professionals',
      summaries,
      documentRegister: register,
      producerStatements: BuildingConsentPackGenerator.PRODUCER_STATEMENTS,
      openItems: this.buildOpenItems(summaries, register),
    };
  }

  /** Markdown rendering of the pack, suitable for a cover memo or export. */
  toMarkdown(pack = this.generate()) {
    const s = pack.summaries;
    const lines = [
      '# Building Consent Pack — Draft',
      '',
      `Status: ${pack.status}`,
      `Generated: ${pack.generatedAt}`,
      '',
      '## Project',
      `- Storeys: ${s.project.storeys}`,
      `- Height: ${s.project.totalHeightM} m`,
      `- Footprint: ${s.project.footprintM} m`,
      `- Gross floor area: ${s.project.grossFloorAreaM2} m²`,
      '',
      '## Document register',
      '| ID | Document | Source | Status | Owner |',
      '|----|----------|--------|--------|-------|',
      ...pack.documentRegister.map(d => `| ${d.id} | ${d.name} | ${d.sourceStatus} | ${d.status} | ${d.owner} |`),
      '',
      '## Producer statements (to be issued)',
      ...pack.producerStatements.map(ps => `- ${ps.id} — ${ps.name} (${ps.issuer})`),
      '',
      '## Open items',
      ...(pack.openItems.length === 0
        ? ['- None']
        : pack.openItems.map(i => `- [${i.severity}] ${i.description}${i.standard ? ` — ${i.standard}` : ''}`)),
    ];
    return lines.join('\n');
  }
}

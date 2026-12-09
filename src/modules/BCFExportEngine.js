import { buildBcfArchive, readBcfArchive } from '../core/BcfMarkup.js';

/**
 * TPT Building Designer - BCF (BIM Collaboration Format) Export Engine
 * Phase 18: OpenBIM Interoperability
 * 
 * BIM Collaboration Format 2.1 exporter for issue tracking, clash detection,
 * comments and collaborative workflows compatible with all major BIM platforms
 */

class BCFExportEngine {
  constructor(buildingModel) {
    this.building = buildingModel;
    this.issues = [];
    this.viewpoints = [];
    this.comments = [];
  }

  createIssue(issueData) {
    const issue = {
      guid: this.generateGuid(),
      title: issueData.title,
      description: issueData.description || '',
      priority: issueData.priority || 'NORMAL',
      status: issueData.status || 'OPEN',
      type: issueData.type || 'ERROR',
      creationDate: new Date().toISOString(),
      author: 'TPT Building Designer',
      assignee: issueData.assignee || 'Architect',
      dueDate: issueData.dueDate || null,
      tags: issueData.tags || [],
      viewpoints: [],
      comments: [],
      location: issueData.location || null,
      reference: issueData.reference || null
    };

    this.issues.push(issue);
    return issue;
  }

  generateViewpoint(elementId, cameraPosition, cameraDirection) {
    const viewpoint = {
      guid: this.generateGuid(),
      elementId: elementId,
      camera: {
        x: cameraPosition[0],
        y: cameraPosition[1],
        z: cameraPosition[2],
        directionX: cameraDirection[0],
        directionY: cameraDirection[1],
        directionZ: cameraDirection[2],
        fieldOfView: 60
      },
      components: {
        visible: [elementId],
        selected: [elementId],
        hidden: []
      },
      snapshot: null
    };

    this.viewpoints.push(viewpoint);
    return viewpoint;
  }

  addComment(issueGuid, commentText, author) {
    const comment = {
      guid: this.generateGuid(),
      issueGuid: issueGuid,
      text: commentText,
      author: author || 'System',
      date: new Date().toISOString(),
      modifiedDate: null
    };

    this.comments.push(comment);
    
    const issue = this.issues.find(i => i.guid === issueGuid);
    if (issue) {
      issue.comments.push(comment.guid);
    }

    return comment;
  }

  generateComplianceIssues() {
    const complianceReport = this.building.compliance.runFullComplianceCheck();
    
    if (complianceReport.summary.violations > 0) {
      complianceReport.violations.forEach(violation => {
        this.createIssue({
          title: `Code Compliance Violation: ${violation.clause}`,
          description: violation.description,
          priority: 'HIGH',
          type: 'CLASH',
          status: 'OPEN',
          tags: ['compliance', 'building-code', violation.standard],
          location: violation.location
        });
      });
    }

    return this.issues;
  }

  generateClashIssues() {
    const clashes = this.detectClashes();
    
    clashes.forEach(clash => {
      this.createIssue({
        title: `Clash Detected: ${clash.elementA} vs ${clash.elementB}`,
        description: `Interference detected at ${clash.location} with ${clash.intersectionVolume.toFixed(2)}m³ overlap`,
        priority: clash.severity === 'SEVERE' ? 'CRITICAL' : 'HIGH',
        type: 'CLASH',
        tags: ['clash', 'coordination', clash.systemA, clash.systemB],
        location: clash.location
      });
    });

    return clashes;
  }

  detectClashes() {
    // Simulated clash detection results
    return [
      {
        elementA: 'STRUCT_BEAM_127',
        elementB: 'MEP_DUCT_412',
        systemA: 'Structure',
        systemB: 'Mechanical',
        location: { level: 23, x: 18.2, y: 22.5, z: 89.7 },
        intersectionVolume: 0.018,
        severity: 'MODERATE'
      },
      {
        elementA: 'STRUCT_COLUMN_89',
        elementB: 'MEP_PIPE_763',
        systemA: 'Structure',
        systemB: 'Hydraulic',
        location: { level: 45, x: 12.7, y: 34.1, z: 179.4 },
        intersectionVolume: 0.042,
        severity: 'SEVERE'
      }
    ];
  }

  /** Each issue as a BCF topic, with the comments made on it. */
  toBcfTopics() {
    return this.issues.map(issue => ({
      guid: issue.guid,
      title: issue.title,
      status: issue.status,
      priority: issue.priority,
      creationDate: issue.creationDate,
      author: issue.author,
      description: issue.description,
      comments: this.comments
        .filter(c => c.issueGuid === issue.guid)
        .map(c => ({ guid: c.guid, author: c.author, date: c.date, text: c.text })),
    }));
  }

  /** Build a BCF 2.1 archive (a .bcf zip file) containing every issue. */
  exportBCF() {
    return buildBcfArchive({
      projectId: this.building.id,
      projectName: this.building.parameters.projectName || 'TPT Skyscraper',
      topics: this.toBcfTopics(),
    });
  }

  exportToFile() {
    return {
      filename: `TPT_Issues_${new Date().toISOString().split('T')[0]}.bcf`,
      content: this.exportBCF(),
      issueCount: this.issues.length,
      commentCount: this.comments.length,
      viewpointCount: this.viewpoints.length
    };
  }

  /**
   * Read a BCF 2.1 file (from this tool or another BIM platform) into this engine.
   * Topics already present by GUID are skipped. Returns the number of topics imported.
   */
  importBCF(buffer) {
    const { topics } = readBcfArchive(buffer);
    let imported = 0;
    for (const topic of topics) {
      if (this.issues.some(i => i.guid === topic.guid)) continue;
      const issue = {
        guid: topic.guid,
        title: topic.title,
        description: topic.description,
        priority: topic.priority,
        status: topic.status,
        type: 'ERROR',
        creationDate: topic.creationDate,
        author: topic.author,
        assignee: 'Architect',
        dueDate: null,
        tags: [],
        viewpoints: [],
        comments: [],
        location: null,
        reference: null
      };
      this.issues.push(issue);
      for (const c of topic.comments) {
        this.comments.push({ guid: c.guid, issueGuid: topic.guid, text: c.text, author: c.author, date: c.date, modifiedDate: null });
        issue.comments.push(c.guid);
      }
      imported++;
    }
    return imported;
  }

  generateGuid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  getExportSummary() {
    return {
      totalIssues: this.issues.length,
      openIssues: this.issues.filter(i => i.status === 'OPEN').length,
      criticalIssues: this.issues.filter(i => i.priority === 'CRITICAL').length,
      highIssues: this.issues.filter(i => i.priority === 'HIGH').length,
      comments: this.comments.length,
      viewpoints: this.viewpoints.length
    };
  }
}

export default BCFExportEngine;
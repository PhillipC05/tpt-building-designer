/**
 * BCF 2.1 export and import: zip container, XML markup and the engine round trip.
 * The fixture was written by Python's zipfile module (deflate compression,
 * prefixed XML names, numeric entities), so it is an independent reference.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { crc32, writeZip, readZip } from '../src/core/BcfArchive.js';
import { parseXml, buildTopicXml, parseTopicXml, buildBcfArchive, readBcfArchive, escapeXml } from '../src/core/BcfMarkup.js';
import BCFExportEngine from '../src/modules/BCFExportEngine.js';
import { BuildingModel } from '../src/core/BuildingModel.js';

const FIXTURE = 'tests/fixtures/external-deflated.bcf';

describe('zip container', () => {
  it('computes the standard CRC-32 check value', () => {
    expect(crc32(Buffer.from('123456789'))).toBe(0xcbf43926);
  });

  it('round-trips entries through writeZip and readZip', () => {
    const archive = writeZip([
      { name: 'a.txt', data: 'hello' },
      { name: 'folder/b.xml', data: Buffer.from('<x/>') },
    ]);
    const files = readZip(archive);
    expect([...files.keys()]).toEqual(['a.txt', 'folder/b.xml']);
    expect(files.get('a.txt').toString()).toBe('hello');
    expect(files.get('folder/b.xml').toString()).toBe('<x/>');
  });

  it('reads deflate-compressed entries written by another tool', () => {
    const files = readZip(readFileSync(FIXTURE));
    expect([...files.keys()]).toContain('bcf.version');
    expect(files.get('project.xml').toString()).toContain('Ferry Terminal');
  });

  it('rejects data that is not a zip archive', () => {
    expect(() => readZip(Buffer.from('not a zip file at all, just text'))).toThrow(/Not a zip archive/);
  });
});

describe('XML reader', () => {
  it('handles prefixes, entities, CDATA, comments and declarations', () => {
    const doc = parseXml(
      '<?xml version="1.0"?><!-- note --><a:Root x="1 &amp; 2"><a:Item>R&#233;sum&#xE9; &lt;ok&gt;</a:Item>' +
      '<Raw><![CDATA[1 < 2 & 3]]></Raw><Empty/></a:Root>'
    );
    const root = doc.children[0];
    expect(root.name).toBe('Root');
    expect(root.attrs.x).toBe('1 & 2');
    expect(root.children[0].text).toBe('Résumé <ok>');
    expect(root.children[1].text).toBe('1 < 2 & 3');
    expect(root.children[2].children).toEqual([]);
  });

  it('rejects unclosed elements', () => {
    expect(() => parseXml('<Markup><Topic>')).toThrow(/unclosed/);
  });

  it('escapes the characters XML reserves', () => {
    expect(escapeXml('a & b < c > d "e" \'f\'')).toBe('a &amp; b &lt; c &gt; d &quot;e&quot; &apos;f&apos;');
  });
});

describe('topic markup', () => {
  const topic = {
    guid: '11111111-2222-4333-8444-555555555555',
    title: 'Clash: duct & beam <L5>',
    status: 'OPEN',
    priority: 'HIGH',
    creationDate: '2026-01-02T03:04:05.000Z',
    author: 'Tester',
    description: 'Line one\nLine two "quoted"',
    comments: [{ guid: 'c1', date: '2026-01-03T00:00:00Z', author: 'Eng', text: 'Moved 200 < 300 mm' }],
  };

  it('round-trips a topic including special characters and comments', () => {
    const parsed = parseTopicXml(buildTopicXml(topic));
    expect(parsed.guid).toBe(topic.guid);
    expect(parsed.title).toBe(topic.title);
    expect(parsed.status).toBe('OPEN');
    expect(parsed.priority).toBe('HIGH');
    expect(parsed.description).toBe(topic.description);
    expect(parsed.comments).toEqual([
      { guid: 'c1', date: '2026-01-03T00:00:00Z', author: 'Eng', text: 'Moved 200 < 300 mm' },
    ]);
  });

  it('rejects markup without a Topic', () => {
    expect(() => parseTopicXml('<Markup xmlns="x"></Markup>')).toThrow(/no Topic/);
  });
});

describe('BCF archive', () => {
  it('reads the reference fixture written by another tool', () => {
    const { projectId, projectName, topics } = readBcfArchive(readFileSync(FIXTURE));
    expect(projectId).toBe('proj-42');
    expect(projectName).toBe('Ferry Terminal');
    expect(topics).toHaveLength(1);
    const [topic] = topics;
    expect(topic.title).toBe('Column grid clash & offset');
    expect(topic.priority).toBe('CRITICAL');
    expect(topic.status).toBe('ACTIVE');
    expect(topic.comments[0].text).toBe('Duct reroute agreed – see RFI 14');
  });

  it('rejects a zip that is not BCF', () => {
    const notBcf = writeZip([{ name: 'readme.txt', data: 'hi' }]);
    expect(() => readBcfArchive(notBcf)).toThrow(/bcf.version/);
  });

  it('round-trips topics through buildBcfArchive and readBcfArchive', () => {
    const archive = buildBcfArchive({
      projectId: 'p1',
      projectName: 'Test',
      topics: [{ guid: 'g1', title: 'T', status: 'OPEN', priority: 'NORMAL', creationDate: '', author: 'A', description: '', comments: [] }],
    });
    const back = readBcfArchive(archive);
    expect(back.projectId).toBe('p1');
    expect(back.topics.map(t => t.guid)).toEqual(['g1']);
  });
});

describe('BCFExportEngine', () => {
  const makeEngine = () => new BCFExportEngine(new BuildingModel({ storeys: 10, buildingWidth: 20, buildingDepth: 20 }));

  it('exports issues and comments and imports them into a fresh engine', () => {
    const source = makeEngine();
    const issue = source.createIssue({ title: 'Stair width', description: 'Check 1.2m', priority: 'HIGH' });
    source.addComment(issue.guid, 'Confirmed', 'Structural');

    const target = makeEngine();
    expect(target.importBCF(source.exportBCF())).toBe(1);
    expect(target.issues[0]).toMatchObject({ guid: issue.guid, title: 'Stair width', priority: 'HIGH', status: 'OPEN' });
    expect(target.comments).toHaveLength(1);
    expect(target.comments[0]).toMatchObject({ issueGuid: issue.guid, text: 'Confirmed', author: 'Structural' });
  });

  it('skips topics that are already imported', () => {
    const engine = makeEngine();
    const fixtureBuffer = readFileSync(FIXTURE);
    expect(engine.importBCF(fixtureBuffer)).toBe(1);
    expect(engine.importBCF(fixtureBuffer)).toBe(0);
    expect(engine.issues).toHaveLength(1);
  });

  it('exportToFile returns a .bcf named file with a zip body', () => {
    const engine = makeEngine();
    engine.createIssue({ title: 'x' });
    const file = engine.exportToFile();
    expect(file.filename).toMatch(/^TPT_Issues_\d{4}-\d{2}-\d{2}\.bcf$/);
    expect(Buffer.isBuffer(file.content)).toBe(true);
    expect(file.content.subarray(0, 2).toString()).toBe('PK');
  });
});

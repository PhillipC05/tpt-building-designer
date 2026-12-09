/**
 * BCF 2.1 markup: builds and reads .bcf archives (zip files of XML topics).
 *
 * Layout written:
 *   bcf.version                  BCF version declaration
 *   project.xml                  project id and name
 *   <topic-guid>/markup.bcf      one topic with its comments
 *
 * Viewpoints and snapshots are not written; a topic without a viewpoint is valid BCF.
 */

import { writeZip, readZip } from './BcfArchive.js';

const MARKUP_NS = 'http://www.buildingsmart-tech.org/bcf/markup/2.1';
const XML_DECL = '<?xml version="1.0" encoding="UTF-8"?>';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (match, body) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isNaN(code) ? match : String.fromCodePoint(code);
    }
    return ENTITIES[body] ?? match;
  });
}

// ── Minimal XML reader (elements, attributes, text, CDATA, comments, declarations) ──

function localName(qualified) {
  const colon = qualified.indexOf(':');
  return colon === -1 ? qualified : qualified.slice(colon + 1);
}

function parseAttributes(source) {
  const attrs = {};
  const pattern = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = pattern.exec(source)) !== null) {
    attrs[localName(m[1])] = decodeEntities(m[2] ?? m[3] ?? '');
  }
  return attrs;
}

/** Parse an XML document into { name, attrs, children, text } nodes. */
export function parseXml(source) {
  const root = { name: '#document', attrs: {}, children: [], text: '' };
  const stack = [root];
  let i = 0;

  while (i < source.length) {
    if (source.startsWith('<?', i)) {
      i = source.indexOf('?>', i) + 2;
    } else if (source.startsWith('<!--', i)) {
      i = source.indexOf('-->', i) + 3;
    } else if (source.startsWith('<![CDATA[', i)) {
      const end = source.indexOf(']]>', i);
      stack[stack.length - 1].text += source.slice(i + 9, end);
      i = end + 3;
    } else if (source.startsWith('<!', i)) {
      i = source.indexOf('>', i) + 1; // DOCTYPE and similar
    } else if (source[i] === '<') {
      const end = source.indexOf('>', i);
      if (end < 0) throw new Error('Malformed XML: unclosed tag');
      let tag = source.slice(i + 1, end).trim();
      i = end + 1;
      if (tag.startsWith('/')) {
        if (stack.length === 1) throw new Error(`Malformed XML: unexpected </${tag.slice(1).trim()}>`);
        stack.pop();
        continue;
      }
      const selfClosing = tag.endsWith('/');
      if (selfClosing) tag = tag.slice(0, -1).trim();
      const space = tag.search(/\s/);
      const qualified = space < 0 ? tag : tag.slice(0, space);
      const node = {
        name: localName(qualified),
        attrs: parseAttributes(space < 0 ? '' : tag.slice(space)),
        children: [],
        text: '',
      };
      stack[stack.length - 1].children.push(node);
      if (!selfClosing) stack.push(node);
    } else {
      const next = source.indexOf('<', i);
      const end = next < 0 ? source.length : next;
      stack[stack.length - 1].text += decodeEntities(source.slice(i, end));
      i = end;
    }
  }

  if (stack.length !== 1) throw new Error(`Malformed XML: unclosed <${stack[stack.length - 1].name}>`);
  return root;
}

function child(node, name) {
  return node?.children.find(c => c.name === name);
}

function childText(node, name) {
  return child(node, name)?.text.trim() ?? '';
}

// ── BCF topic markup ──────────────────────────────────────────────────────

const capitalise = s => (s ? s.charAt(0) + s.slice(1).toLowerCase() : '');

/**
 * @param {object} topic
 * @param {string} topic.guid
 * @param {string} topic.title
 * @param {string} topic.status
 * @param {string} topic.priority
 * @param {string} topic.creationDate - ISO 8601
 * @param {string} topic.author
 * @param {string} topic.description
 * @param {{guid: string, author: string, date: string, text: string}[]} topic.comments
 */
export function buildTopicXml(topic) {
  const lines = [
    XML_DECL,
    `<Markup xmlns="${MARKUP_NS}">`,
    `  <Topic Guid="${escapeXml(topic.guid)}" TopicType="Issue" TopicStatus="${escapeXml(capitalise(topic.status))}">`,
    `    <Title>${escapeXml(topic.title)}</Title>`,
    `    <Priority>${escapeXml(capitalise(topic.priority))}</Priority>`,
    `    <CreationDate>${escapeXml(topic.creationDate)}</CreationDate>`,
    `    <CreationAuthor>${escapeXml(topic.author)}</CreationAuthor>`,
    `    <Description>${escapeXml(topic.description)}</Description>`,
    '  </Topic>',
  ];
  for (const comment of topic.comments ?? []) {
    lines.push(
      `  <Comment Guid="${escapeXml(comment.guid)}">`,
      `    <Date>${escapeXml(comment.date)}</Date>`,
      `    <Author>${escapeXml(comment.author)}</Author>`,
      `    <Comment>${escapeXml(comment.text)}</Comment>`,
      '  </Comment>',
    );
  }
  lines.push('</Markup>', '');
  return lines.join('\n');
}

/** Read one markup.bcf document back into a topic object. */
export function parseTopicXml(xml) {
  const root = parseXml(xml);
  const markup = root.children.find(c => c.name === 'Markup');
  const topicNode = child(markup, 'Topic');
  if (!topicNode) throw new Error('markup.bcf has no Topic element');

  return {
    guid: topicNode.attrs.Guid ?? '',
    status: (topicNode.attrs.TopicStatus ?? 'Open').toUpperCase(),
    title: childText(topicNode, 'Title'),
    priority: (childText(topicNode, 'Priority') || 'Normal').toUpperCase(),
    creationDate: childText(topicNode, 'CreationDate'),
    author: childText(topicNode, 'CreationAuthor'),
    description: childText(topicNode, 'Description'),
    comments: (markup?.children ?? [])
      .filter(c => c.name === 'Comment')
      .map(c => ({
        guid: c.attrs.Guid ?? '',
        date: childText(c, 'Date'),
        author: childText(c, 'Author'),
        text: childText(c, 'Comment'),
      })),
  };
}

// ── Archive ───────────────────────────────────────────────────────────────

/**
 * @param {object} project
 * @param {string} project.projectId
 * @param {string} project.projectName
 * @param {object[]} project.topics - topics as accepted by buildTopicXml
 * @returns {Buffer} a .bcf (zip) file
 */
export function buildBcfArchive({ projectId, projectName, topics }) {
  const entries = [
    {
      name: 'bcf.version',
      data: `${XML_DECL}\n<Version VersionId="2.1" xsi:noNamespaceSchemaLocation="version.xsd" ` +
        `xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><DetailedVersion>2.1</DetailedVersion></Version>\n`,
    },
    {
      name: 'project.xml',
      data: `${XML_DECL}\n<ProjectExtension><Project ProjectId="${escapeXml(projectId)}">` +
        `<Name>${escapeXml(projectName)}</Name></Project></ProjectExtension>\n`,
    },
  ];
  for (const topic of topics) {
    entries.push({ name: `${topic.guid}/markup.bcf`, data: buildTopicXml(topic) });
  }
  return writeZip(entries);
}

/**
 * @param {Buffer} buffer - contents of a .bcf file
 * @returns {{ projectId: string, projectName: string, topics: object[] }}
 */
export function readBcfArchive(buffer) {
  const files = readZip(buffer);
  if (!files.has('bcf.version')) throw new Error('Not a BCF file: bcf.version is missing');

  let projectId = '';
  let projectName = '';
  if (files.has('project.xml')) {
    const project = parseXml(files.get('project.xml').toString('utf8'))
      .children.find(c => c.name === 'ProjectExtension');
    const projectNode = child(project, 'Project');
    projectId = projectNode?.attrs.ProjectId ?? '';
    projectName = childText(projectNode, 'Name');
  }

  const topics = [...files.keys()]
    .filter(name => /(^|\/)markup\.bcf$/.test(name))
    .map(name => parseTopicXml(files.get(name).toString('utf8')));

  return { projectId, projectName, topics };
}

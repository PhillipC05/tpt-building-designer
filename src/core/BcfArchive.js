/**
 * Minimal zip archive reader and writer for BCF (BIM Collaboration Format) files.
 *
 * A .bcf file is an ordinary zip archive. Writing uses the "stored" method (no
 * compression), which every BCF reader accepts. Reading supports stored and
 * deflated entries, which is what other tools produce. Only Node's built-in zlib
 * is used, so no dependency is added.
 */

/**
 * Inflate a raw deflate stream. zlib is looked up at call time, not imported, so this
 * module still loads in the browser (where only stored archives can be written).
 */
function inflateRaw(data) {
  const zlib = typeof process !== 'undefined' && typeof process.getBuiltinModule === 'function'
    ? process.getBuiltinModule('zlib')
    : null;
  if (!zlib) throw new Error('Deflated BCF archives can only be read in Node.js 22.3 or newer');
  return zlib.inflateRawSync(data);
}

const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_EOCD = 0x06054b50;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// DOS date/time for 1 Jan 1980 00:00: the zip epoch used when no timestamp is needed
const DOS_TIME = 0;
const DOS_DATE = (0 << 9) | (1 << 5) | 1;
const UTF8_FLAG = 0x0800;

/**
 * @param {{ name: string, data: Buffer | string }[]} entries
 * @returns {Buffer} a zip archive containing the entries (stored, UTF-8 names)
 */
export function writeZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const data = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(SIG_LOCAL, 0);
    local.writeUInt16LE(20, 4);            // version needed
    local.writeUInt16LE(UTF8_FLAG, 6);
    local.writeUInt16LE(0, 8);             // method: stored
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);  // compressed size
    local.writeUInt32LE(data.length, 22);  // uncompressed size
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);            // extra length
    locals.push(local, name, data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(SIG_CENTRAL, 0);
    central.writeUInt16LE(20, 4);          // version made by
    central.writeUInt16LE(20, 6);          // version needed
    central.writeUInt16LE(UTF8_FLAG, 8);
    central.writeUInt16LE(0, 10);          // method
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);          // extra length
    central.writeUInt16LE(0, 32);          // comment length
    central.writeUInt16LE(0, 34);          // disk number
    central.writeUInt16LE(0, 36);          // internal attributes
    central.writeUInt32LE(0, 38);          // external attributes
    central.writeUInt32LE(offset, 42);     // local header offset
    centrals.push(central, name);

    offset += local.length + name.length + data.length;
  }

  const centralBuffer = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(SIG_EOCD, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...locals, centralBuffer, eocd]);
}

/**
 * @param {Buffer} archive
 * @returns {Map<string, Buffer>} entry name to uncompressed contents
 */
export function readZip(archive) {
  // The end-of-central-directory record is at the end, followed by at most a 64 KiB comment
  let eocdOffset = -1;
  for (let i = archive.length - 22; i >= Math.max(0, archive.length - 22 - 0xffff); i--) {
    if (archive.readUInt32LE(i) === SIG_EOCD) { eocdOffset = i; break; }
  }
  if (eocdOffset < 0) throw new Error('Not a zip archive: end of central directory not found');

  const count = archive.readUInt16LE(eocdOffset + 10);
  let pos = archive.readUInt32LE(eocdOffset + 16);
  const entries = new Map();

  for (let n = 0; n < count; n++) {
    if (archive.readUInt32LE(pos) !== SIG_CENTRAL) throw new Error('Corrupt zip: bad central directory entry');
    const method = archive.readUInt16LE(pos + 10);
    const compressedSize = archive.readUInt32LE(pos + 20);
    const nameLength = archive.readUInt16LE(pos + 28);
    const extraLength = archive.readUInt16LE(pos + 30);
    const commentLength = archive.readUInt16LE(pos + 32);
    const localOffset = archive.readUInt32LE(pos + 42);
    const name = archive.toString('utf8', pos + 46, pos + 46 + nameLength);

    if (archive.readUInt32LE(localOffset) !== SIG_LOCAL) throw new Error(`Corrupt zip: bad local header for ${name}`);
    const localNameLength = archive.readUInt16LE(localOffset + 26);
    const localExtraLength = archive.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const raw = archive.subarray(dataStart, dataStart + compressedSize);

    if (method === 0) entries.set(name, Buffer.from(raw));
    else if (method === 8) entries.set(name, inflateRaw(raw));
    else throw new Error(`Unsupported zip compression method ${method} for ${name}`);

    pos += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

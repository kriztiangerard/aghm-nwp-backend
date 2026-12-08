'use strict';
// Step Functions limits every state input and output to 256 KB. Complete plans (topology, limitations,
// materials) for six vendors can pass that, so the engine's stages hand their results to each other as
// gzip-compressed JSON in base64 (about a tenth of the size). Only the stages see this: entry.js unpacks
// the final result, so the API response is the same JSON as before.

const { gzipSync, gunzipSync } = require('node:zlib');

const pack = (value) => gzipSync(Buffer.from(JSON.stringify(value), 'utf8')).toString('base64');

const unpackText = (packed) => gunzipSync(Buffer.from(packed, 'base64')).toString('utf8');

const unpack = (packed) => JSON.parse(unpackText(packed));

module.exports = { pack, unpack, unpackText };

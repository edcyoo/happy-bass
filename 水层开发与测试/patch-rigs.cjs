'use strict';
const path = require('node:path');

module.exports = function patchRigs({ sub, read, at }) {
  const anchor = '  // src/photo-metadata.js';
  at(anchor);
  const code = read(path.join(__dirname, 'rigs.js'));
  sub(anchor, `${code}\n${anchor}`);
};

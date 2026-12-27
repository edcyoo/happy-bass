'use strict';

const path = require('node:path');

// Renderer gameplay patch: inlines D/angling.js and hooks showCatch before patch-photo.cjs runs.
module.exports = function patchAngling({ sub, read }) {
  const anglingSrc = read(path.join(__dirname, 'angling.js'));
  sub(
    '// Schools share the physical prey, lure and camera.',
    anglingSrc + '\n// Schools share the physical prey, lure and camera.'
  );
  // Hook immediately after info is assembled (untouched by patch-photo.cjs, which patches lines above this).
  sub(
    '      this.overlay.showPolaroid(null, info, () => this.releaseFish());',
    '      this.onCatchInfo?.(info);\n      this.overlay.showPolaroid(null, info, () => this.releaseFish());'
  );
};

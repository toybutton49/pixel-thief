const path = require('node:path');

function resolveGameRoot({
  isPackaged,
  devRoot,
  execPath,
  portableExecutableDir,
}) {
  if (!isPackaged) return path.resolve(devRoot);
  if (portableExecutableDir) return path.resolve(portableExecutableDir);
  return path.dirname(path.resolve(execPath));
}

function resolveSaveDirectory(options) {
  return path.join(resolveGameRoot(options), 'saves');
}

module.exports = {
  resolveGameRoot,
  resolveSaveDirectory,
};

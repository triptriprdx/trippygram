const {spawnSync} = require('child_process');
const fs = require('fs');
const path = require('path');
const keepAsset = require('../keepAsset');

const root = path.resolve(__dirname, '..');
const distPath = path.join(root, 'dist');
const publicPath = path.join(root, 'public');

const build = spawnSync('pnpm', ['exec', 'vite', 'build'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32'
});

if(build.status !== 0) {
  process.exit(build.status || 1);
}

function copyFiles(source, destination) {
  fs.mkdirSync(destination, {recursive: true});
  for(const entry of fs.readdirSync(source, {withFileTypes: true})) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if(entry.isDirectory()) copyFiles(sourcePath, destinationPath);
    else if(entry.isFile()) fs.copyFileSync(sourcePath, destinationPath);
  }
}

copyFiles(distPath, publicPath);

const builtFiles = new Set(fs.readdirSync(distPath));
for(const entry of fs.readdirSync(publicPath, {withFileTypes: true})) {
  if(entry.isDirectory() || builtFiles.has(entry.name) || keepAsset(entry.name)) continue;
  fs.unlinkSync(path.join(publicPath, entry.name));
}

console.log('TRIPPYGRAM static output prepared in public/.');

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'node_modules', 'three');
const target = path.join(root, 'renderer', 'vendor', 'three');

if (!fs.existsSync(path.join(source, 'build', 'three.module.js'))) {
  throw new Error('Three.js is not installed. Run npm install before preparing the renderer.');
}

const required = [
  'examples/jsm/controls/OrbitControls.js',
  'examples/jsm/controls/TransformControls.js',
  'examples/jsm/loaders/OBJLoader.js',
  'examples/jsm/loaders/FBXLoader.js',
  'examples/jsm/loaders/GLTFLoader.js',
  'examples/jsm/environments/RoomEnvironment.js',
  'examples/jsm/postprocessing/EffectComposer.js',
  'examples/jsm/postprocessing/RenderPass.js',
  'examples/jsm/postprocessing/UnrealBloomPass.js',
  'examples/jsm/postprocessing/OutputPass.js'
];
const missing = required.filter(file => !fs.existsSync(path.join(source, file)));
if (missing.length) {
  throw new Error('Three.js installation is incomplete: ' + missing.join(', '));
}

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(source, target, { recursive: true });

const copiedMissing = required.filter(file => !fs.existsSync(path.join(target, file)));
if (copiedMissing.length || !fs.existsSync(path.join(target, 'build', 'three.module.js'))) {
  throw new Error('Failed to copy Three.js renderer modules: ' + copiedMissing.join(', '));
}

console.log('Three.js renderer runtime copied to renderer/vendor/three');

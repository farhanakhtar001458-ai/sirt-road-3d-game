import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });

// Bundle Three.js + src/main.js
execSync(
  'npx esbuild src/main.js --bundle --format=iife --minify --outfile=dist/bundle.js',
  { stdio: 'inherit' }
);

// Build self-contained dist/index.html
const tpl = fs.readFileSync(path.join(root, 'src', 'template.html'), 'utf8');
const js = fs.readFileSync(path.join(distDir, 'bundle.js'), 'utf8');
const html = tpl.replace('/*__BUNDLE__*/', () => js.replace(/<\/script/gi, '<\\/script'));
fs.writeFileSync(path.join(distDir, 'index.html'), html);

// Copy character/ folder into dist/character/ so custom .glb/.gltf models auto-load on GitHub Pages!
const charSrc = path.join(root, 'character');
const charDst = path.join(distDir, 'character');
if (fs.existsSync(charSrc)) {
  fs.cpSync(charSrc, charDst, { recursive: true, force: true });
}

console.log(`Built dist/index.html (${(html.length / 1024).toFixed(1)} KB) and synced character/ assets.`);

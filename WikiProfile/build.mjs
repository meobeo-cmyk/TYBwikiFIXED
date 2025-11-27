#!/usr/bin/env node
import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

try {
  console.log('🔨 Building frontend with Vite...');
  execSync('vite build', { 
    cwd: __dirname,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production' }
  });
  
  console.log('\n📦 Bundling backend with esbuild...');
  const entryPoint = path.join(__dirname, 'server', 'index-prod.ts');
  const outfile = path.join(__dirname, 'dist', 'index.js');
  
  execSync(`esbuild "${entryPoint}" --platform=node --bundle --format=esm --outfile="${outfile}"`, {
    cwd: __dirname,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production' }
  });
  
  console.log('\n✅ Build completed successfully!');
} catch (error) {
  console.error('\n❌ Build failed:', error.message);
  process.exit(1);
}

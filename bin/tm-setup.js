#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');

// TypeScript로 빌드된 메인 파일 실행
const mainFile = path.join(__dirname, '..', 'dist', 'index.js');

try {
  require(mainFile);
} catch (error) {
  console.error('Error running tm-setup:', error.message);
  process.exit(1);
}

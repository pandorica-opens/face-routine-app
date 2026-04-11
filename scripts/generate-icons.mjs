// Generates placeholder PWA icons with Glowify brand colors
// Replace with real designer icons before launch
import { createCanvas } from 'canvas';
import { writeFileSync, mkdirSync } from 'fs';

mkdirSync('public/icons', { recursive: true });

function generateIcon(size, filename) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Background: warm cream
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, size, size);

  // Circle: terracotta
  ctx.fillStyle = '#C16B47';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.38, 0, Math.PI * 2);
  ctx.fill();

  // "G" letter in white
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${Math.round(size * 0.35)}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('G', size / 2, size / 2);

  writeFileSync(`public/${filename}`, canvas.toBuffer('image/png'));
  console.log(`Generated: public/${filename}`);
}

generateIcon(192, 'icons/icon-192.png');
generateIcon(512, 'icons/icon-512.png');
generateIcon(512, 'icons/icon-512-maskable.png');
console.log('Done! Replace these placeholder icons with real designer assets before launch.');

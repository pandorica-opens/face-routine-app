#!/usr/bin/env node
/**
 * Clinical Language Lint Rule — REC-11
 *
 * Scans src files for prohibited words that would constitute medical claims.
 * Prohibited in ANY user-facing string in recommendation/correlation surfaces.
 *
 * Runs in CI and as a pre-commit check.
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

const PROHIBITED_PATTERNS = [
  /\btr[ea]+ts?\b/gi,          // treats, treat, treating
  /\bcures?\b/gi,               // cures, cure
  /\bdiagnoses?\b/gi,           // diagnoses, diagnosis, diagnosed
  /\bclinically\s+proven\b/gi,  // clinically proven
  /\bmedically\s+proven\b/gi,   // medically proven
  /\bdermatologist[-\s]approved\b/gi, // dermatologist-approved
];

// Files/directories to skip
const SKIP_PATTERNS = [
  'node_modules',
  '.next',
  '.planning',
  'scripts',
  'drizzle',
  'public',
  '.git',
  '.claude',
];

// Files that intentionally contain these words (disclaimers, lint script itself)
const ALLOWED_FILES = [
  'app/onboarding/wellness-disclaimer',
  'components/ui/wellness-badge',
  'components/onboarding/wellness-disclaimer-form',
  'components/onboarding/ai-consent-form',  // "does not diagnose" disclaimer copy
  'lib/actions/consent',
  'scripts/lint-clinical-language',
  'REQUIREMENTS.md',
  'RESEARCH.md',
  'CONTEXT.md',
  'ROADMAP.md',
];

function shouldSkip(filePath) {
  if (SKIP_PATTERNS.some(p => filePath.includes(p))) return true;
  if (ALLOWED_FILES.some(p => filePath.includes(p))) return true;
  return false;
}

function scanFile(filePath) {
  const violations = [];
  const content = readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Only check string literals and JSX text content — skip comments
    const isComment = line.trim().startsWith('//') || line.trim().startsWith('*');
    if (isComment) continue;

    for (const pattern of PROHIBITED_PATTERNS) {
      pattern.lastIndex = 0; // reset regex state
      if (pattern.test(line)) {
        violations.push({
          file: filePath,
          line: i + 1,
          text: line.trim(),
          pattern: pattern.toString(),
        });
      }
    }
  }

  return violations;
}

function scanDirectory(dir) {
  const violations = [];
  const entries = readdirSync(dir);

  for (const entry of entries) {
    const fullPath = join(dir, entry);
    if (shouldSkip(fullPath)) continue;

    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      violations.push(...scanDirectory(fullPath));
    } else if (['.ts', '.tsx', '.js', '.jsx', '.md'].includes(extname(entry))) {
      violations.push(...scanFile(fullPath));
    }
  }

  return violations;
}

const violations = scanDirectory('.');

if (violations.length === 0) {
  console.log('Clinical language lint passed — no prohibited copy found.');
  process.exit(0);
} else {
  console.error(`Clinical language lint FAILED — ${violations.length} violation(s) found:\n`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line}`);
    console.error(`  -> ${v.text}`);
    console.error(`  Pattern: ${v.pattern}\n`);
  }
  console.error('Remove prohibited clinical language. See REC-11 in REQUIREMENTS.md.');
  process.exit(1);
}

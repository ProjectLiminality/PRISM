/**
 * LFS Pointer Utilities
 *
 * Foundation for future LFS integration (x-prism-* fields in pointers).
 * MVP uses .prism-meta.json sidecar; these utils prepare for Phase 3B.
 */

const fs = require('fs');
const path = require('path');

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.mkv', '.avi'];

/**
 * Check if a file is a Git LFS pointer (small text file with LFS header).
 */
function isLfsPointer(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (stat.size > 1024) return false;
    const content = fs.readFileSync(filePath, 'utf8');
    return content.startsWith('version https://git-lfs');
  } catch {
    return false;
  }
}

/**
 * Parse a Git LFS pointer file into structured data.
 * Groups x-prism-* fields under a .prism key.
 */
function readLfsPointer(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const result = { prism: {} };

  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const spaceIdx = trimmed.indexOf(' ');
    if (spaceIdx === -1) continue;
    const key = trimmed.substring(0, spaceIdx);
    const value = trimmed.substring(spaceIdx + 1);

    if (key.startsWith('x-prism-')) {
      result.prism[key.replace('x-prism-', '')] = value;
    } else {
      result[key] = value;
    }
  }

  return result;
}

/**
 * Write a Git LFS pointer file, including x-prism-* fields from .prism key.
 */
function writeLfsPointer(filePath, data) {
  const lines = [];

  // Standard LFS fields first
  for (const [key, value] of Object.entries(data)) {
    if (key === 'prism') continue;
    lines.push(`${key} ${value}`);
  }

  // x-prism-* fields
  if (data.prism) {
    for (const [key, value] of Object.entries(data.prism)) {
      lines.push(`x-prism-${key} ${value}`);
    }
  }

  fs.writeFileSync(filePath, lines.join('\n') + '\n');
}

/**
 * Scan a repo for video files that are LFS pointers.
 * Returns array of { filePath, filename, pointer } for each match.
 */
function findLfsVideos(repoPath) {
  const results = [];
  const entries = fs.readdirSync(repoPath, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!VIDEO_EXTENSIONS.includes(ext)) continue;

    const fullPath = path.join(repoPath, entry.name);
    if (isLfsPointer(fullPath)) {
      results.push({
        filePath: fullPath,
        filename: entry.name,
        pointer: readLfsPointer(fullPath),
      });
    }
  }

  return results;
}

module.exports = { isLfsPointer, readLfsPointer, writeLfsPointer, findLfsVideos, VIDEO_EXTENSIONS };

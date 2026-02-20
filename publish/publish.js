#!/usr/bin/env node
/**
 * PRISM Publisher
 *
 * Builds a static site with a carousel (DreamSong viewer + Torrent Player)
 * and deploys to gh-pages via git worktree.
 *
 * Usage:
 *   node publish.js                    # Publish the DreamNode that contains PRISM as submodule
 *   node publish.js --target <path>    # Publish a specific DreamNode
 *   node publish.js --init             # Create .prism-meta.json for video files
 *   node publish.js --init --file X    # Specify which video file for --init
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { parseCanvasToBlocks } = require('./parse-canvas');

// ── Argument parsing ──
const args = process.argv.slice(2);
const isInit = args.includes('--init');
const targetIdx = args.indexOf('--target');
const fileIdx = args.indexOf('--file');

// Default target: grandparent of publish/ (works when PRISM is submodule: DreamNode/PRISM/publish/../../ = DreamNode/)
const TARGET = targetIdx !== -1
  ? path.resolve(args[targetIdx + 1])
  : path.resolve(__dirname, '../..');
const PRISM_ROOT = path.resolve(__dirname, '..');
const PUBLISH_DIR = __dirname;
const VAULT_ROOT = path.dirname(TARGET);
const INIT_FILE = fileIdx !== -1 ? args[fileIdx + 1] : null;

const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mov', '.mkv', '.avi'];

console.log(`[publish] Target: ${TARGET}`);
console.log(`[publish] PRISM:  ${PRISM_ROOT}`);
console.log(`[publish] Vault:  ${VAULT_ROOT}`);

// ── --init flow: create .prism-meta.json ──
if (isInit) {
  runInitAsync().then(() => process.exit(0)).catch(err => {
    console.error('[init] Error:', err.message || err);
    process.exit(1);
  });
} else {
  // ── Publish flow ──
  runPublish();
}

// ════════════════════════════════════════════════════════════════════
// Init: create torrent metadata for video files
// ════════════════════════════════════════════════════════════════════

async function runInitAsync() {
  const createTorrent = (await import('create-torrent')).default;
  const parseTorrentMod = await import('parse-torrent');
  const parseTorrent = parseTorrentMod.default;
  const toMagnetURI = parseTorrentMod.toMagnetURI;

  // Scan for video files in TARGET root
  const videos = fs.readdirSync(TARGET, { withFileTypes: true })
    .filter(e => e.isFile() && VIDEO_EXTENSIONS.includes(path.extname(e.name).toLowerCase()))
    .map(e => e.name);

  if (videos.length === 0) {
    console.error('[init] No video files found in', TARGET);
    process.exit(1);
  }

  // Select video file
  let videoFile;
  if (INIT_FILE) {
    if (!videos.includes(INIT_FILE)) {
      console.error(`[init] File "${INIT_FILE}" not found. Available: ${videos.join(', ')}`);
      process.exit(1);
    }
    videoFile = INIT_FILE;
  } else if (videos.length === 1) {
    videoFile = videos[0];
  } else {
    console.error(`[init] Multiple video files found. Use --file <name> to select:`);
    videos.forEach(v => console.error(`  ${v}`));
    process.exit(1);
  }

  console.log(`[init] Creating torrent for: ${videoFile}`);

  // Check existing .prism-meta.json
  const metaPath = path.join(TARGET, '.prism-meta.json');
  let meta = {};
  if (fs.existsSync(metaPath)) {
    meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (meta[videoFile]) {
      console.log(`[init] ${videoFile} already in .prism-meta.json — skipping`);
      console.log(`  magnet: ${meta[videoFile].magnet}`);
      return;
    }
  }

  // Create torrent
  const videoPath = path.join(TARGET, videoFile);
  const torrentBuf = await new Promise((resolve, reject) => {
    createTorrent(videoPath, {
      announceList: [
        ['wss://tracker.openwebtorrent.com'],
        ['wss://tracker.webtorrent.dev'],
        ['wss://tracker.btorrent.xyz'],
      ],
    }, (err, torrent) => {
      if (err) reject(err);
      else resolve(torrent);
    });
  });

  // Parse torrent to extract infohash and magnet
  const parsed = await parseTorrent(Buffer.from(torrentBuf));
  const infohash = parsed.infoHash;
  const magnet = toMagnetURI(parsed);

  // Write .prism-meta.json
  meta[videoFile] = { infohash, magnet, mirrors: {} };
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');

  console.log(`[init] Written .prism-meta.json`);
  console.log(`  infohash: ${infohash}`);
  console.log(`  magnet: ${magnet}`);
}

// ════════════════════════════════════════════════════════════════════
// Publish: build and deploy
// ════════════════════════════════════════════════════════════════════

function runPublish() {
  const TMP = path.join('/tmp', 'prism-publish-' + Date.now());

  // ── 1. Read .udd from TARGET ──
  console.log('[publish] Reading .udd...');
  const uddPath = path.join(TARGET, '.udd');
  if (!fs.existsSync(uddPath)) {
    console.error(`[publish] No .udd found at ${uddPath}`);
    process.exit(1);
  }
  const udd = JSON.parse(fs.readFileSync(uddPath, 'utf8'));
  const dreamNodeName = udd.title;
  const dreamNodeId = udd.uuid;
  const dreamTalkFile = udd.dreamTalk;
  console.log(`  name: ${dreamNodeName}, id: ${dreamNodeId}, dreamTalk: ${dreamTalkFile}`);

  // ── 2. Read and parse DreamSong.canvas from TARGET ──
  console.log('[publish] Parsing DreamSong.canvas...');
  const canvasPath = path.join(TARGET, 'DreamSong.canvas');
  if (!fs.existsSync(canvasPath)) {
    console.error(`[publish] No DreamSong.canvas found at ${canvasPath}`);
    process.exit(1);
  }
  const canvasData = JSON.parse(fs.readFileSync(canvasPath, 'utf8'));
  const blocks = parseCanvasToBlocks(canvasData, dreamNodeId);
  console.log(`  ${blocks.length} blocks parsed`);

  // ── 3. Read .prism-meta.json for torrent metadata ──
  const prismMetaPath = path.join(TARGET, '.prism-meta.json');
  let prismMeta = {};
  if (fs.existsSync(prismMetaPath)) {
    prismMeta = JSON.parse(fs.readFileSync(prismMetaPath, 'utf8'));
    console.log(`[publish] Loaded .prism-meta.json (${Object.keys(prismMeta).length} entries)`);
  }

  // ── 4. Create build directory structure ──
  console.log('[publish] Creating build directory...');
  fs.mkdirSync(path.join(TMP, 'dreamsong', 'assets'), { recursive: true });
  fs.mkdirSync(path.join(TMP, 'dreamsong', 'media'), { recursive: true });
  fs.mkdirSync(path.join(TMP, 'player'), { recursive: true });

  // ── 5. Process media files referenced in blocks ──
  console.log('[publish] Processing media files...');
  for (const block of blocks) {
    const media = block.media || null;
    if (!media) continue;

    const srcFile = media.src;
    const basename = path.basename(srcFile);

    // Check if this is a video with torrent metadata
    const ext = path.extname(basename).toLowerCase();
    if (VIDEO_EXTENSIONS.includes(ext) && prismMeta[basename]) {
      const magnetUri = prismMeta[basename].magnet;
      const encodedMagnet = encodeURIComponent(magnetUri);

      console.log(`  ${srcFile} → torrent player iframe (${prismMeta[basename].infohash.substring(0, 8)}...)`);

      // Transform this block to use an iframe embed instead of a media file
      const iframeHtml = `<div style="position:relative;width:100%;padding-bottom:56.25%;overflow:hidden;border-radius:8px;">` +
        `<iframe src="../player/index.html?magnet=${encodedMagnet}" ` +
        `style="position:absolute;top:0;left:0;width:100%;height:100%;border:none;" ` +
        `allowfullscreen></iframe></div>`;

      if (block.type === 'media-text') {
        block.type = 'text';
        block.text = iframeHtml + (block.text || '');
        delete block.media;
        delete block.isLeftAligned;
      } else if (block.type === 'media') {
        block.type = 'text';
        block.text = iframeHtml;
        delete block.media;
      }
      continue;
    }

    // Non-video or no torrent metadata: copy the file normally
    // Resolve vault-relative paths (canvas uses e.g. "GardenByTheSea/images/foo.jpg")
    const srcPath = resolveMediaPath(srcFile);
    if (srcPath && fs.existsSync(srcPath)) {
      fs.copyFileSync(srcPath, path.join(TMP, 'dreamsong', 'media', basename));
      media.src = './media/' + basename;
      console.log(`  ${srcFile} → dreamsong/media/${basename}`);
    } else {
      console.warn(`  WARNING: media file not found: ${srcFile}`);
    }
  }

  // ── 6. Copy DreamTalk image → dreamsong/media/ ──
  console.log('[publish] Copying DreamTalk image...');
  const dreamTalkSrc = path.join(TARGET, dreamTalkFile);
  if (fs.existsSync(dreamTalkSrc)) {
    fs.copyFileSync(dreamTalkSrc, path.join(TMP, 'dreamsong', 'media', dreamTalkFile));
    console.log(`  ${dreamTalkFile} → dreamsong/media/${dreamTalkFile}`);
  } else {
    console.warn(`  WARNING: DreamTalk file not found: ${dreamTalkSrc}`);
  }

  // Detect media type for DreamTalk
  const dtExt = dreamTalkFile.split('.').pop().toLowerCase();
  let dreamTalkMediaType = 'image';
  if (['mp4', 'webm', 'mov'].includes(dtExt)) dreamTalkMediaType = 'video';

  const dreamTalkMedia = [{
    src: './media/' + dreamTalkFile,
    type: dreamTalkMediaType,
  }];

  // ── 7. Build DreamSong data payload ──
  console.log('[publish] Building DreamSong data...');
  const dreamsongData = {
    dreamNodeName,
    dreamNodeId,
    dreamTalkMedia,
    blocks,
    linkResolver: {},
  };

  // ── 8. Build dreamsong/index.html from viewer template ──
  console.log('[publish] Building DreamSong viewer page...');
  let viewerHtml = fs.readFileSync(path.join(PUBLISH_DIR, 'viewer-bundle', 'index.html'), 'utf8');
  viewerHtml = viewerHtml.replace('{{DREAMNODE_NAME}}', dreamNodeName);
  viewerHtml = viewerHtml.replace('{{DREAMSONG_DATA}}', JSON.stringify(dreamsongData));
  fs.writeFileSync(path.join(TMP, 'dreamsong', 'index.html'), viewerHtml);

  // ── 9. Copy viewer-bundle/assets/ → dreamsong/assets/ ──
  console.log('[publish] Copying viewer assets...');
  const assetsDir = path.join(PUBLISH_DIR, 'viewer-bundle', 'assets');
  for (const file of fs.readdirSync(assetsDir)) {
    fs.copyFileSync(path.join(assetsDir, file), path.join(TMP, 'dreamsong', 'assets', file));
  }

  // ── 10. Copy player files from PRISM_ROOT (not TARGET) ──
  console.log('[publish] Copying player files...');
  let playerHtml = fs.readFileSync(path.join(PRISM_ROOT, 'index.html'), 'utf8');
  // Remove the !window.frameElement guard so SW registers inside the iframe.
  playerHtml = playerHtml.replace(
    "if ('serviceWorker' in navigator && !window.frameElement) {",
    "if ('serviceWorker' in navigator) {"
  );
  fs.writeFileSync(path.join(TMP, 'player', 'index.html'), playerHtml);
  fs.copyFileSync(path.join(PRISM_ROOT, 'sw.js'), path.join(TMP, 'player', 'sw.js'));

  // ── 11. Build carousel index.html ──
  console.log('[publish] Building carousel page...');
  let carouselHtml = fs.readFileSync(path.join(PUBLISH_DIR, 'carousel-template.html'), 'utf8');
  carouselHtml = carouselHtml.replace('{{DREAMNODE_NAME}}', dreamNodeName);
  fs.writeFileSync(path.join(TMP, 'index.html'), carouselHtml);

  // ── 12. Ensure GitHub repo exists ──
  ensureGitHubRepo(udd);

  // ── 13. Deploy via git worktree in TARGET's repo ──
  console.log('[publish] Deploying to gh-pages...');
  const worktree = path.join('/tmp', 'prism-gh-pages-' + Date.now());
  const gitRemote = detectGitRemote();

  // Ensure gh-pages branch exists
  ensureGhPagesBranch(gitRemote);

  try {
    execSync(`git worktree add "${worktree}" gh-pages`, { cwd: TARGET, stdio: 'pipe' });

    // Clear worktree contents (except .git)
    const worktreeContents = fs.readdirSync(worktree);
    for (const item of worktreeContents) {
      if (item === '.git') continue;
      fs.rmSync(path.join(worktree, item), { recursive: true, force: true });
    }

    // Copy build output into worktree
    copyRecursive(TMP, worktree);

    // Commit and push
    execSync('git add -A', { cwd: worktree, stdio: 'pipe' });
    const status = execSync('git status --porcelain', { cwd: worktree, encoding: 'utf8' });
    if (status.trim()) {
      execSync(`git commit -m "Deploy ${dreamNodeName} via PRISM"`, {
        cwd: worktree,
        stdio: 'pipe',
      });
      execSync(`git push ${gitRemote} gh-pages`, { cwd: worktree, stdio: 'pipe' });
      console.log('[publish] Pushed to gh-pages');
    } else {
      console.log('[publish] No changes to deploy');
    }
  } finally {
    try {
      execSync(`git worktree remove --force "${worktree}"`, { cwd: TARGET, stdio: 'pipe' });
    } catch (e) {
      console.warn('[publish] Warning: could not remove worktree:', e.message);
    }
    fs.rmSync(TMP, { recursive: true, force: true });
  }

  // Print result
  const pagesUrl = udd.githubPagesUrl || guessGitHubPagesUrl();
  console.log(`\n[publish] Done! Site will be live at:`);
  console.log(`  ${pagesUrl}`);
}

// ════════════════════════════════════════════════════════════════════
// Helpers
// ════════════════════════════════════════════════════════════════════

/**
 * Resolve a media file path from the canvas.
 * Canvas uses vault-relative paths (e.g. "GardenByTheSea/images/foo.jpg").
 * Try vault-relative first, then target-relative for bare filenames.
 */
function resolveMediaPath(srcFile) {
  // Try vault-relative (the canvas convention)
  const vaultRelative = path.join(VAULT_ROOT, srcFile);
  if (fs.existsSync(vaultRelative)) return vaultRelative;

  // Try target-relative (bare filenames)
  const targetRelative = path.join(TARGET, srcFile);
  if (fs.existsSync(targetRelative)) return targetRelative;

  return null;
}

/**
 * Detect which git remote to use for GitHub.
 * Prefers "github" (InterBrain convention), falls back to "origin".
 */
function detectGitRemote() {
  try {
    const remotes = execSync('git remote', { cwd: TARGET, encoding: 'utf8' }).trim().split('\n');
    if (remotes.includes('github')) return 'github';
    if (remotes.includes('origin')) return 'origin';
    return remotes[0] || 'origin';
  } catch {
    return 'origin';
  }
}

/**
 * Ensure the gh-pages branch exists (create orphan if needed).
 */
function ensureGhPagesBranch(remote) {
  try {
    execSync('git rev-parse --verify gh-pages', { cwd: TARGET, stdio: 'pipe' });
    return; // branch exists locally
  } catch {
    // Not local — check remote
  }
  try {
    execSync(`git rev-parse --verify ${remote}/gh-pages`, { cwd: TARGET, stdio: 'pipe' });
    // Remote exists, create local tracking branch
    execSync(`git branch gh-pages ${remote}/gh-pages`, { cwd: TARGET, stdio: 'pipe' });
    return;
  } catch {
    // Neither — create orphan
  }
  console.log('[publish] Creating orphan gh-pages branch...');
  const tmpWorktree = path.join('/tmp', 'prism-orphan-' + Date.now());
  try {
    execSync(`git worktree add --detach "${tmpWorktree}"`, { cwd: TARGET, stdio: 'pipe' });
    execSync('git checkout --orphan gh-pages', { cwd: tmpWorktree, stdio: 'pipe' });
    execSync('git rm -rf .', { cwd: tmpWorktree, stdio: 'pipe' });
    fs.writeFileSync(path.join(tmpWorktree, '.gitkeep'), '');
    execSync('git add .gitkeep', { cwd: tmpWorktree, stdio: 'pipe' });
    execSync('git commit -m "Initialize gh-pages"', { cwd: tmpWorktree, stdio: 'pipe' });
    execSync(`git push ${remote} gh-pages`, { cwd: tmpWorktree, stdio: 'pipe' });
  } finally {
    try {
      execSync(`git worktree remove --force "${tmpWorktree}"`, { cwd: TARGET, stdio: 'pipe' });
    } catch {}
  }
}

/**
 * Ensure GitHub repo exists and has Pages configured.
 * Creates repo if .udd lacks githubRepoUrl and no 'github' remote found.
 */
function ensureGitHubRepo(udd) {
  if (udd.githubRepoUrl) {
    console.log(`[publish] GitHub repo: ${udd.githubRepoUrl}`);
    return;
  }

  const remote = detectGitRemote();
  try {
    const url = execSync(`git remote get-url ${remote}`, { cwd: TARGET, encoding: 'utf8' }).trim();
    if (url.includes('github.com')) {
      console.log(`[publish] GitHub remote found: ${url}`);
      return;
    }
  } catch {}

  // No GitHub remote — create repo
  const dirName = path.basename(TARGET);
  console.log(`[publish] Creating GitHub repo: ${dirName}...`);
  try {
    execSync(`gh repo create ${dirName} --public --source="${TARGET}" --remote=github --push`, {
      cwd: TARGET,
      stdio: 'pipe',
    });
    // Setup Pages
    const owner = execSync('gh api user -q .login', { encoding: 'utf8' }).trim();
    execSync(`gh api -X POST repos/${owner}/${dirName}/pages -f source[branch]=gh-pages -f source[path]=/`, {
      stdio: 'pipe',
    });
    // Update .udd
    udd.githubRepoUrl = `https://github.com/${owner}/${dirName}.git`;
    udd.githubPagesUrl = `https://${owner}.github.io/${dirName}`;
    fs.writeFileSync(path.join(TARGET, '.udd'), JSON.stringify(udd, null, 2) + '\n');
    console.log(`[publish] Created repo and configured Pages`);
  } catch (err) {
    console.warn(`[publish] Warning: could not create GitHub repo: ${err.message}`);
  }
}

/**
 * Guess GitHub Pages URL from the git remote.
 */
function guessGitHubPagesUrl() {
  try {
    const remote = detectGitRemote();
    const url = execSync(`git remote get-url ${remote}`, { cwd: TARGET, encoding: 'utf8' }).trim();
    // Parse: https://github.com/Owner/Repo.git or git@github.com:Owner/Repo.git
    const httpsMatch = url.match(/github\.com\/([^/]+)\/([^/.]+)/);
    if (httpsMatch) return `https://${httpsMatch[1]}.github.io/${httpsMatch[2]}`;
    const sshMatch = url.match(/github\.com:([^/]+)\/([^/.]+)/);
    if (sshMatch) return `https://${sshMatch[1]}.github.io/${sshMatch[2]}`;
  } catch {}
  return 'https://<owner>.github.io/<repo>';
}

function copyRecursive(src, dest) {
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

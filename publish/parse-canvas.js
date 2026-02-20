/**
 * DreamSong Canvas Parser — ported from InterBrain's parser.ts
 *
 * Pure functions: canvas JSON → ordered DreamSongBlock[].
 * CommonJS, no TypeScript, single dependency: marked.
 */

const { marked } = require('marked');

/**
 * Main entry: canvas data → ordered content blocks.
 */
function parseCanvasToBlocks(canvasData, sourceDreamNodeId) {
  if (!canvasData.nodes || canvasData.nodes.length === 0) return [];

  // Filter to nodes that participate in at least one edge
  const nodesWithEdges = new Set();
  for (const edge of canvasData.edges) {
    nodesWithEdges.add(edge.fromNode);
    nodesWithEdges.add(edge.toNode);
  }
  const connectedNodes = canvasData.nodes.filter(n => nodesWithEdges.has(n.id));

  // Categorise edges
  const processedEdges = processCanvasEdges(canvasData.edges);

  // Pair file+text nodes linked by undirected edges
  const mediaTextPairs = findMediaTextPairs(connectedNodes, processedEdges.undirected);

  // Text nodes consumed by pairs are excluded from topological sort
  const textNodesInPairs = new Set(mediaTextPairs.map(p => p.textNodeId));
  const nodesForSort = connectedNodes.filter(n => !textNodesInPairs.has(n.id));

  // Find connected components (islands)
  const islands = findConnectedComponents(
    nodesForSort,
    [...processedEdges.directed, ...processedEdges.undirected]
  );

  // Sort each island topologically, order islands top-to-bottom by avg y
  const sortedNodeIds = [];
  for (const island of islands) {
    const result = topologicalSort(island.nodes, processedEdges.directed);
    if (result.hasCycle) {
      throw new Error('Island contains circular dependencies: ' + (result.nodesInCycle || []).join(', '));
    }
    sortedNodeIds.push(...result.sortedNodeIds);
  }

  return createContentBlocks(connectedNodes, sortedNodeIds, mediaTextPairs, sourceDreamNodeId);
}

/**
 * Categorise edges into directed (arrow) and undirected (toEnd === 'none').
 */
function processCanvasEdges(edges) {
  const directed = [];
  const undirected = [];

  for (const edge of edges) {
    const processed = {
      fromNodeId: edge.fromNode,
      toNodeId: edge.toNode,
      isDirected: edge.toEnd !== 'none',
      edgeId: edge.id,
    };
    (processed.isDirected ? directed : undirected).push(processed);
  }
  return { directed, undirected };
}

/**
 * Find file↔text pairs connected by undirected edges.
 */
function findMediaTextPairs(nodes, undirectedEdges) {
  const pairs = [];
  const nodesMap = new Map(nodes.map(n => [n.id, n]));

  for (const edge of undirectedEdges) {
    const from = nodesMap.get(edge.fromNodeId);
    const to = nodesMap.get(edge.toNodeId);
    if (!from || !to) continue;

    let mediaNode = null;
    let textNode = null;
    if (from.type === 'file' && to.type === 'text') { mediaNode = from; textNode = to; }
    else if (from.type === 'text' && to.type === 'file') { mediaNode = to; textNode = from; }

    if (mediaNode && textNode) {
      pairs.push({ mediaNodeId: mediaNode.id, textNodeId: textNode.id, edgeId: edge.edgeId });
    }
  }
  return pairs;
}

/**
 * DFS-based connected components, ordered by average y.
 */
function findConnectedComponents(nodes, edges) {
  const adj = new Map();
  for (const n of nodes) adj.set(n.id, new Set());
  for (const e of edges) {
    const fromSet = adj.get(e.fromNodeId);
    const toSet = adj.get(e.toNodeId);
    if (fromSet && toSet) { fromSet.add(e.toNodeId); toSet.add(e.fromNodeId); }
  }

  const visited = new Set();
  const components = [];

  function dfs(id, comp) {
    if (visited.has(id)) return;
    visited.add(id);
    comp.add(id);
    const neighbors = adj.get(id);
    if (neighbors) for (const nb of neighbors) dfs(nb, comp);
  }

  for (const n of nodes) {
    if (!visited.has(n.id)) {
      const comp = new Set();
      dfs(n.id, comp);
      components.push(nodes.filter(nd => comp.has(nd.id)));
    }
  }

  const withY = components.map(cNodes => ({
    nodes: cNodes,
    averageY: cNodes.reduce((s, n) => s + n.y, 0) / cNodes.length,
  }));
  withY.sort((a, b) => a.averageY - b.averageY);
  return withY;
}

/**
 * Kahn's algorithm for topological sorting.
 */
function topologicalSort(nodes, directedEdges) {
  const nodeIds = new Set(nodes.map(n => n.id));
  const adjList = new Map();
  const inDegree = new Map();
  for (const id of nodeIds) { adjList.set(id, []); inDegree.set(id, 0); }

  for (const e of directedEdges) {
    if (nodeIds.has(e.fromNodeId) && nodeIds.has(e.toNodeId)) {
      adjList.get(e.fromNodeId).push(e.toNodeId);
      inDegree.set(e.toNodeId, inDegree.get(e.toNodeId) + 1);
    }
  }

  const queue = [];
  for (const n of nodes) {
    if (nodeIds.has(n.id) && inDegree.get(n.id) === 0) queue.push(n.id);
  }

  const sorted = [];
  while (queue.length > 0) {
    const cur = queue.shift();
    sorted.push(cur);
    for (const nb of (adjList.get(cur) || [])) {
      inDegree.set(nb, inDegree.get(nb) - 1);
      if (inDegree.get(nb) === 0) queue.push(nb);
    }
  }

  const hasCycle = sorted.length !== nodeIds.size;
  return {
    sortedNodeIds: sorted,
    hasCycle,
    nodesInCycle: hasCycle ? [...nodeIds].filter(id => !sorted.includes(id)) : undefined,
  };
}

/**
 * Build content blocks from sorted node IDs.
 */
function createContentBlocks(nodes, sortedNodeIds, mediaTextPairs, sourceDreamNodeId) {
  const blocks = [];
  const nodesMap = new Map(nodes.map(n => [n.id, n]));
  const processed = new Set();
  const pairsByMedia = new Map();
  for (const p of mediaTextPairs) pairsByMedia.set(p.mediaNodeId, p);

  let isLeftAligned = true;

  for (const nodeId of sortedNodeIds) {
    if (processed.has(nodeId)) continue;
    const node = nodesMap.get(nodeId);
    if (!node) continue;

    const pair = node.type === 'file' ? pairsByMedia.get(nodeId) : null;

    if (pair && !processed.has(pair.mediaNodeId) && !processed.has(pair.textNodeId)) {
      const mediaNode = nodesMap.get(pair.mediaNodeId);
      const textNode = nodesMap.get(pair.textNodeId);
      if (mediaNode && textNode) {
        const mediaInfo = createMediaInfo(mediaNode, sourceDreamNodeId);
        if (mediaInfo) {
          blocks.push({
            id: pair.mediaNodeId + '-' + pair.textNodeId,
            type: 'media-text',
            media: mediaInfo,
            text: processText(textNode.text || ''),
            isLeftAligned,
          });
        }
        processed.add(pair.mediaNodeId);
        processed.add(pair.textNodeId);
        isLeftAligned = !isLeftAligned;
      }
    } else {
      if (node.type === 'file') {
        const mediaInfo = createMediaInfo(node, sourceDreamNodeId);
        if (mediaInfo) blocks.push({ id: nodeId, type: 'media', media: mediaInfo });
      } else if (node.type === 'text' && node.text) {
        const text = processText(node.text);
        if (text.trim()) blocks.push({ id: nodeId, type: 'text', text });
      }
      processed.add(nodeId);
    }
  }
  return blocks;
}

function createMediaInfo(fileNode, sourceDreamNodeId) {
  if (!fileNode.file) return null;
  const filename = fileNode.file;
  const ext = (filename.split('.').pop() || '').toLowerCase();

  let type;
  if (['mp4', 'webm', 'ogg', 'mov'].includes(ext)) type = 'video';
  else if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext)) type = 'image';
  else if (['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) type = 'audio';
  else if (ext === 'pdf') type = 'pdf';
  else return null;

  return { type, src: filename, alt: createAltText(filename), sourceDreamNodeId };
}

function createAltText(filename) {
  const name = (filename.split('/').pop() || filename).split('.').slice(0, -1).join('.');
  return name.replace(/([A-Z])/g, ' $1').replace(/[-_]/g, ' ').replace(/^./, s => s.toUpperCase()).trim();
}

function processText(text) {
  return marked.parse(text);
}

module.exports = { parseCanvasToBlocks };

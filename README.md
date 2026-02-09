![](PRISM.png)

# PRISM

A decentralized media publishing and preservation system. White light through a prism — one source of truth refracted across every platform.

## The Metaphor

A prism takes white light and refracts it into the full spectrum. PRISM takes a single canonical media file and distributes it across every platform — YouTube, Rumble, X, and whatever comes next. The colors of the rainbow are the platforms. The white light is the source of truth: the uncompressed file, held in a DreamNode, seeded through a torrent swarm.

The metaphor works in both directions:

- **Creator direction (white light → rainbow)**: You make a video. The DreamNode holds the uncompressed original via Git LFS. PRISM automatically mirrors it to every linked platform account. You focus on the white light; PRISM handles the refraction.

- **Preserver direction (rainbow → white light)**: You find an important video on YouTube that might be suppressed. You pull it back into the white light — download it, seed it through the torrent swarm, and from there PRISM can mirror it to every other platform where it doesn't yet exist.

## Why This Matters

### The Source of Truth Problem

Every streaming platform is doing conceptually the same thing: hosting video content for streaming. The only meaningful differences are ownership, censorship policy, reach, and user base. But none of them are the *source of truth* for a media file. They're all just colored light — reflections.

The torrent swarm is the only thing that deserves to be called the source of truth, because:

- **No compression artifacts**: YouTube compression can ruin brilliant visuals. The torrent swarm holds the original file in full quality. Watch a 3Blue1Brown animation as it was actually rendered, not as YouTube decided to compress it.
- **No single point of failure**: No platform can take it down. No hack, no corporate decision, no advertiser pressure.
- **No dependency**: You don't need an account, an algorithm's blessing, or a platform's continued existence.

### The Preservation Problem

Accurate collective memory is inconvenient for power brokers. The Internet Archive is a noble centralized attempt at preservation, but it can be hacked, pressured, and taken down. PRISM decentralizes that effort completely:

- The actual file is held by people who find it important enough to keep and seed
- Everyone who holds the DreamNode can stream it via torrent and mirror it to legacy platforms
- If 10,000 people hold a DreamNode and 500 seed it, that video is effectively immortal
- Thousands of InterBrain users can simultaneously mirror to their linked accounts across platforms — making suppression across all platforms practically impossible

### The Creator Liberation Problem

For creators, PRISM means:

- Focus entirely on the creative work (the white light)
- Let the system handle distribution to every platform
- Never be dependent on any single platform's reach, algorithm, or policies
- Your audience can always find the original quality version through the DreamNode
- YouTube becomes a hook — a discovery channel — not a dependency

### Strengthening Legacy Platforms

PRISM doesn't fight legacy platforms. It strengthens them. "Comfort" comes from *com-fortis* — together strong. By ensuring content exists across multiple platforms simultaneously, backed by an uncensorable torrent swarm, PRISM lends resilience to the entire media ecosystem. Every platform becomes more robust because none of them is a single point of failure.

## How It Works

### The Media Player Component

A unified UI component embedded in the InterBrain that handles all playback and distribution:

1. **If you have the file locally**: Plays the original uncompressed version directly
2. **If you don't**: Streams from the torrent swarm (full quality, no compression)
3. **Platform carousel**: Cycle through the same video on YouTube, Rumble, X, etc. — see how much better it looks uncompressed and be drawn toward the torrent source
4. **Account linking**: Connect your YouTube, Rumble, X accounts — PRISM handles uploading and metadata

### The DreamNode Structure

Each media DreamNode contains:

- The Git LFS pointer to the full-quality original file
- Torrent metadata for swarm streaming and seeding
- Platform links for every mirror (YouTube URL, Rumble URL, etc.)
- The DreamTalk image and full context (source files, explanations, related DreamNodes)

### Agentic Mirroring

InterBrain users who link their platform accounts enable automated mirroring:

- When a new DreamNode enters the network, PRISM can automatically upload to all linked platforms
- Non-monetized, clearly flagged as preservation copies
- Descriptions link back to the DreamNode for full context and original quality
- This creates massive redundancy across platforms organically

## The Vision

YouTube becomes a discovery layer. You find something interesting, but want to see how it *really* looks? Follow the link to the DreamNode. Clone it. Stream the uncompressed version. Access the source files, the context, the creator's full body of work.

For creators: one upload, infinite reach, zero dependency on any platform.

For preservers: pull anything worth keeping into the white light, and it becomes immortal.

For everyone: a media ecosystem where the quality, availability, and permanence of content is determined by how much people care about it — not by which corporation controls the server.

## Submodules

- **TorrentPlayer**: The streaming video player that plays torrent magnet links — the foundational transport layer that makes PRISM's source of truth possible

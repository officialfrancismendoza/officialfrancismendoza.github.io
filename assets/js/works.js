// WORKS: research and projects in one list. Add an object; empty or missing fields are not shown.
//
//   id          unique; becomes /works/#work-<id>                     (required)
//   title       (required)
//   types       any of: research, engineering, open-source, ventures  (required)
//   year        sorts newest first; `period` overrides what is displayed
//   organization, venue, authors, summary, note
//   problem, contribution, approach, outcome
//   stack       ['Rust', ...]
//   links       [{ label, url }] supporting evidence
//   featured    true shows it on the homepage
window.WORKS = [
  {
    id: 'bouncy-castle',
    title: 'Bouncy Castle: An Open-Source Cryptography Library',
    types: ['engineering', 'open-source'],
    year: 2026,
    period: '2024 – Present',
    organization: 'Keyfactor',
    summary: 'Engineering and optimizing symmetric, AEAD and NIST-standardized post-quantum algorithms in Rust and C#, and standardizing the core Rust cryptographic APIs.',
    contribution: 'Architected and standardized core Rust cryptographic APIs; engineered and optimized algorithms in Rust and C#.',
    outcome: 'Expands the library’s cryptographic portfolio. Bouncy Castle has 100M+ cumulative downloads.',
    stack: ['Rust', 'C#', 'PQC', 'AEAD'],
    links: [
      { label: 'bouncycastle.org', url: 'https://www.bouncycastle.org/' },
      { label: 'Bouncy Castle Rust (bc-rust)', url: 'https://github.com/bcgit/bc-rust' },
    ],
    featured: true,
  },
  {
    id: 'garrison',
    title: 'Garrison: A Defensive Overlay Network for Critical SCADA Infrastructure Networks',
    types: ['research', 'engineering'],
    year: 2025,
    venue: 'IEEE International Conference on Blockchain and Cryptocurrency (ICBC)',
    authors: 'Francis Mendoza, Edward Andert, Hokeun Kim',
    summary: 'A defensive overlay network for critical SCADA infrastructure networks.',
    stack: ['Network security', 'SCADA'],
    links: [{ label: 'IEEE', url: 'https://ieeexplore.ieee.org/abstract/document/11114654' }],
    featured: true,
  },
  {
    id: 'conclave',
    title: 'CONClave: Secure and Robust Cooperative Perception for Connected Autonomous Vehicle Using Authenticated Consensus and Trust Scoring',
    types: ['research', 'engineering'],
    year: 2024,
    venue: '61st ACM/IEEE Design Automation Conference (DAC)',
    authors: 'Edward Andert, Francis Mendoza, Hans Walter Behrens, Aviral Shrivastava',
    summary: 'A decentralized sensor fusion network for autonomous vehicles.',
    approach: 'Authenticated consensus and trust scoring.',
    note: 'Provisional Patent',
    stack: ['Distributed systems', 'Sensor fusion'],
    links: [
      { label: 'arXiv', url: 'https://arxiv.org/abs/2409.02863' },
      { label: 'DOI', url: 'https://doi.org/10.1145/3649329.3658491' },
    ],
    featured: true,
  },
  {
    id: 'byzantine-swaps',
    title: 'Byzantine Swaps: Secure Cross-Chain Atomic Asset Exchange',
    types: ['engineering', 'open-source'],
    year: 2022,
    organization: 'Linux Foundation',
    summary: 'Open-source, fault-tolerant HTLC-based system for atomic cross-chain asset exchange on Hyperledger.',
    approach: 'Hashed time-locked contracts with fault tolerance, for fungible and nonfungible tokens.',
    outcome: 'Either the swap succeeds or it rolls back to a lossless stable state. 4x faster finality than existing cross-chain swap solutions.',
    stack: ['Go', 'Rust', 'Hyperledger'],
    links: [
      { label: 'Hyperledger Weaver', url: 'https://github.com/hyperledger-labs/weaver-dlt-interoperability' },
      { label: 'Talk recording', url: 'https://www.youtube.com/watch?v=0fuiwsYtUGI&t=5s' },
    ],
    featured: true,
  },
  {
    id: 'arbiter',
    title: 'Arbiter: Improved Smart City Operations through Decentralized Autonomous Organization',
    types: ['research'],
    year: 2020,
    venue: 'IEEE International Symposium on Technology and Society (ISTAS)',
    authors: 'Francis Mendoza, Hans Walter Behrens',
    links: [
      { label: 'IEEE', url: 'https://ieeexplore.ieee.org/abstract/document/9462219/' },
      { label: 'Semantic Scholar', url: 'https://www.semanticscholar.org/paper/Arbiter:-Improved-Smart-City-Operations-through-Mendoza-Behrens/3b7c47e2fa1ed1f3c27e56e9cecf321f7a288ffe' },
    ],
  },
];

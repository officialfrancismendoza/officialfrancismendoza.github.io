// SIGNALS: the single source for the timeline and the homepage. Add an object; no other edits needed.
//
//   id            unique, lowercase-with-dashes; becomes /signals/#signal-<id> (required)
//   date          'YYYY', 'YYYY-MM' or 'YYYY-MM-DD'                                (required)
//   title         (required)
//   category      Research, Engineering, Open Source, Entrepreneurship, Commercial Outcomes,
//                 Competitive Selection, External Recognition, Public Speaking, Leadership,
//                 Intellectual Property
//   description   one or two factual sentences
//   outcome       why it mattered                                                  (optional)
//   organization                                                                   (optional)
//   artifacts     [{ label, url }] the work itself: paper, code, recording         (optional)
//   verification  [{ label, url }] independent confirmation: publisher, press      (optional)
//   work          id of an entry in works.js                                       (optional)
//   featured      true shows it on the homepage
//   order         sorts within the same date, lowest first                         (optional)
window.SIGNALS = [
  {
    id: 'openssl-2026-talk',
    date: '2026',
    title: 'Talk: When Hallucinations Become Vulnerabilities',
    category: 'Public Speaking',
    organization: 'OpenSSL Conference 2026',
    description: 'Presented “When Hallucinations Become Vulnerabilities: Building Reliable AI for Cryptography”.',
    artifacts: [{ label: 'Recording', url: 'https://www.youtube.com/watch?v=seVNu2RlAn4&t=222s' }],
    featured: true,
  },
  {
    id: 'garrison-icbc-2025',
    date: '2025',
    title: 'Research: Garrison published at IEEE ICBC 2025',
    category: 'Research',
    organization: 'IEEE',
    description: 'A defensive overlay network for critical SCADA infrastructure networks, with Edward Andert and Hokeun Kim.',
    artifacts: [{ label: 'Paper (IEEE Xplore)', url: 'https://ieeexplore.ieee.org/abstract/document/11114654' }],
    verification: [{ label: 'Coverage: Newsbytes.PH', url: 'https://newsbytes.ph/2025/06/29/fil-am-programmer-creates-cybersecurity-system-to-protect-us-critical-infra/' }],
    work: 'garrison',
    featured: true,
  },
  {
    id: 'keyfactor-bouncy-castle',
    date: '2024-08',
    title: 'Project: Cryptographic engineering on Bouncy Castle',
    category: 'Open Source',
    organization: 'Keyfactor',
    description: 'Joined as a Cryptographic Software Engineer, working on symmetric, AEAD and NIST-standardized post-quantum algorithms in Rust and C#.',
    outcome: 'Contributes to a library with 100M+ cumulative downloads.',
    artifacts: [{ label: 'bc-rust repository', url: 'https://github.com/bcgit/bc-rust' }],
    verification: [{ label: 'bouncycastle.org', url: 'https://www.bouncycastle.org/' }],
    work: 'bouncy-castle',
    featured: true,
  },
  {
    id: 'conclave-dac-2024',
    date: '2024',
    title: 'Research: CONClave published at DAC 2024',
    category: 'Research',
    organization: 'ACM/IEEE Design Automation Conference',
    description: 'Secure and robust cooperative perception for connected autonomous vehicles using authenticated consensus and trust scoring.',
    outcome: 'Provisional patent.',
    artifacts: [{ label: 'arXiv', url: 'https://arxiv.org/abs/2409.02863' }],
    verification: [{ label: 'Publisher record (DOI)', url: 'https://doi.org/10.1145/3649329.3658491' }],
    work: 'conclave',
    featured: true,
  },
  {
    id: 'byzantine-swaps-2022',
    date: '2022',
    title: 'Project: Byzantine Swaps, open-source cross-chain exchange',
    category: 'Open Source',
    organization: 'Linux Foundation',
    description: 'As a Security Research Intern, engineered a fault-tolerant HTLC-based system for atomic cross-chain asset exchange on Hyperledger.',
    artifacts: [
      { label: 'Talk recording', url: 'https://www.youtube.com/watch?v=0fuiwsYtUGI&t=5s' },
      { label: 'Hyperledger Weaver', url: 'https://github.com/hyperledger-labs/weaver-dlt-interoperability' },
    ],
    work: 'byzantine-swaps',
    featured: true,
  },
  {
    id: 'hacking-for-defense-2021',
    date: '2021',
    title: 'Selected for the Hacking for Defense program',
    category: 'Competitive Selection',
    organization: 'Arizona State University',
    description: 'Joined the US Department of Defense-sponsored Hacking for Defense course.',
    verification: [{ label: 'Coverage: SunStar Iloilo', url: 'https://www.sunstar.com.ph/iloilo/filipino-abroad/young-pinoy-joins-us-intel-team-under-hacking-for-defense-program' }],
  },
  {
    id: 'arab-blockchain-week-2021',
    date: '2021',
    title: 'Talk: Cybersecurity For Autonomous Vehicles Using Blockchain',
    category: 'Public Speaking',
    organization: 'Arab Blockchain Week',
    description: 'Spoke on cybersecurity for autonomous vehicles using blockchain.',
    artifacts: [{ label: 'Recording', url: 'https://www.youtube.com/watch?v=_3-GD5vigbk&t=18s' }],
  },
  {
    id: 'state-press-2020',
    date: '2020',
    title: 'Interviewed on blockchain and the Internet of Things',
    category: 'External Recognition',
    organization: 'The State Press',
    description: 'Featured on the Arizona State University student newspaper’s “Future Now” podcast.',
    artifacts: [{ label: 'Video', url: 'https://www.youtube.com/watch?v=aeFo5nqqL4Q' }],
    verification: [{ label: 'The State Press', url: 'https://www.statepress.com/article/2020/02/sppodcast-future-now-bitcoin-and-the-internet-of-things' }],
  },
  {
    id: 'arbiter-istas-2020',
    date: '2020',
    title: 'Research: Arbiter published at IEEE ISTAS 2020',
    category: 'Research',
    organization: 'IEEE',
    description: 'Improved smart city operations through a decentralized autonomous organization, with Hans Walter Behrens.',
    verification: [{ label: 'IEEE Xplore', url: 'https://ieeexplore.ieee.org/abstract/document/9462219/' }],
    work: 'arbiter',
  },
];

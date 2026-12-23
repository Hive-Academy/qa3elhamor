/**
 * Everything about the site that is not already in `content/*.json` or in the synced feed: who
 * he is in a few words, where his work lives, and the links that lead there.
 *
 * Facts about the owner (bio, experience, projects, skills, contact links) come from the content
 * files, and the videos and open-source projects from `public/feed/feed.json`, which
 * `tools/feed/refresh.mjs` keeps up to date. The site sells nothing: every button leads to
 * something he makes or a place to follow him.
 */
import type { ShapeName } from './code-shapes.js';

export interface Action {
  readonly label: string;
  readonly href: string;
}

export type SocialKind =
  'youtube' | 'github' | 'linkedin' | 'x' | 'instagram' | 'tiktok';

export interface Social {
  readonly kind: SocialKind;
  readonly label: string;
  readonly handle: string;
  readonly href: string;
}

/** One of his own projects, with a section and a shape of its own. */
export interface Product {
  readonly id: string;
  readonly shape: ShapeName;
  readonly name: string;
  readonly nameAr?: string;
  readonly badge: string;
  readonly title: string;
  readonly lead: string;
  readonly facts: readonly string[];
  /** An Arabic line of its own, shown right to left. */
  readonly lineAr?: string;
  /** The first is the main button, the rest are quiet. */
  readonly actions: readonly [Action, ...Action[]];
  /** A repository in the feed whose stars sit on the button that links to it. */
  readonly repo?: string;
}

export interface PortfolioConfig {
  /** Public address of the site, used for canonical and social preview URLs. */
  readonly siteUrl: string;
  readonly meta: {
    readonly title: string;
    readonly description: string;
    readonly themeColor: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    /** The headline; the part wrapped in `*asterisks*` is set in the accent style. */
    readonly title: string;
    readonly lead: string;
    readonly actions: readonly [Action, ...Action[]];
  };
  readonly channel: {
    readonly url: string;
    readonly subscribeUrl: string;
    readonly title: string;
    readonly lead: string;
  };
  readonly products: readonly Product[];
  readonly openSource: {
    readonly title: string;
    readonly lead: string;
    readonly actions: readonly [Action, ...Action[]];
    /** What a repository is, for those with no description on GitHub yet. GitHub's own wins. */
    readonly notes: Readonly<Record<string, string>>;
  };
  /** Projects from the content files that already have a section above. */
  readonly work: {
    readonly title: string;
    readonly lead: string;
    readonly except: readonly string[];
  };
  readonly experience: { readonly title: string; readonly lead: string };
  readonly about: { readonly title: string };
  readonly stack: { readonly title: string };
  readonly find: { readonly title: string; readonly lead: string };
  readonly socials: readonly Social[];
}

const YOUTUBE = 'https://www.youtube.com/@abdokhalil-ai';
const SUBSCRIBE = `${YOUTUBE}?sub_confirmation=1`;
const X = 'https://x.com/AbdoK_Dev';

export const PORTFOLIO: PortfolioConfig = {
  siteUrl: 'https://abdallah-khalil.github.io/',
  meta: {
    title: 'Abdallah Khalil · I build AI tools in the open',
    description:
      'Abdallah Khalil makes Ptah, a free and open-source AI coding app, and 2hwa, an Arabic community for learning to build with AI. New videos, open-source projects and where to follow him.',
    themeColor: '#0f1412',
  },
  hero: {
    eyebrow: 'AI Solutions Architect · Open-source creator',
    title: 'I build AI tools in the open, *and film how.*',
    lead: 'I’m Abdallah. I make Ptah, a free AI coding app, and I’m opening 2hwa, an Arabic community where people learn to build with AI. Whatever I’m working on goes up on YouTube first.',
    actions: [
      { label: 'Watch on YouTube', href: YOUTUBE },
      { label: 'Get Ptah', href: '#ptah' },
      { label: 'Meet 2hwa', href: '#2hwa' },
    ],
  },
  channel: {
    url: YOUTUBE,
    subscribeUrl: SUBSCRIBE,
    title: 'Fresh from the channel',
    lead: 'Real builds on a real screen, mostly in Arabic: Ptah from the inside, local models put to work, and what went wrong on the way.',
  },
  products: [
    {
      id: 'ptah',
      shape: 'ankh',
      name: 'Ptah',
      nameAr: 'بتاح',
      badge: 'Free and open source',
      title: 'Your own AI dev team, on your own machine.',
      lead: 'Ptah is a desktop app that runs a team of AI agents on your code. Bring any model you like, and your code and keys stay with you.',
      facts: [
        'MIT licence, no account, no licence key',
        'Works with Claude, Codex, Copilot, OpenRouter and Ollama',
        'Desktop app, command line and VS Code',
      ],
      actions: [
        { label: 'Download Ptah', href: 'https://ptah.live/download' },
        {
          label: 'Star it on GitHub',
          href: 'https://github.com/Hive-Academy/PtahCode',
        },
        { label: 'Read the docs', href: 'https://docs.ptah.live' },
      ],
      repo: 'PtahCode',
    },
    {
      id: '2hwa',
      shape: 'cup',
      name: '2hwa',
      nameAr: 'قهوة',
      badge: 'Opening soon',
      title: 'A free community for learning to build with AI.',
      lineAr: 'وسط الدوشة دي، تعالى نبني سوا بالـ AI',
      lead: 'In Arabic, for beginners and builders alike. Courses, live sessions and workshops, all free, with no time limit.',
      facts: [
        'Two rooms to start: programming, and social media and video',
        'The first workshop is Ptah: set it up and work with it',
        'Then we build a full SaaS together, step by step',
      ],
      actions: [
        { label: 'Subscribe to hear when it opens', href: SUBSCRIBE },
        { label: 'Watch the videos', href: '#videos' },
      ],
    },
    {
      id: 'dar',
      shape: 'house',
      name: 'Dar AI',
      nameAr: 'دار',
      badge: 'In the works',
      title: 'A sales desk for real estate teams.',
      lead: 'With an AI assistant that speaks Arabic, on the company’s own server, so its data stays its own.',
      facts: [],
      actions: [{ label: 'Follow the build on X', href: X }],
    },
  ],
  openSource: {
    title: 'Open source',
    lead: 'What I can share, I share. This list comes straight from GitHub.',
    actions: [
      { label: 'All projects', href: 'https://github.com/Hive-Academy' },
      {
        label: 'Follow me on GitHub',
        href: 'https://github.com/Abdallah-khalil',
      },
    ],
    notes: {
      'Anubis-MCP':
        'Guides AI agents through a project’s own architecture rules, over MCP.',
      'hive-claw':
        'Runs several agents on several machines from one shared task list, on top of OpenClaw and Ptah.',
    },
  },
  work: {
    title: 'Also built',
    lead: 'Earlier products I created and architected end to end.',
    except: ['ptah'],
  },
  experience: {
    title: 'Experience',
    lead: 'Founder, lead engineer and long-time remote developer.',
  },
  about: { title: 'About' },
  stack: { title: 'Toolbox' },
  find: {
    title: 'Find me where you *already are.*',
    lead: 'Videos land on YouTube first, then travel everywhere else.',
  },
  socials: [
    {
      kind: 'youtube',
      label: 'YouTube',
      handle: '@abdokhalil-ai',
      href: YOUTUBE,
    },
    {
      kind: 'github',
      label: 'GitHub',
      handle: 'Abdallah-khalil',
      href: 'https://github.com/Abdallah-khalil',
    },
    { kind: 'x', label: 'X', handle: '@AbdoK_Dev', href: X },
    {
      kind: 'linkedin',
      label: 'LinkedIn',
      handle: 'abdallah-khalil-nada',
      href: 'https://www.linkedin.com/in/abdallah-khalil-nada',
    },
    {
      kind: 'instagram',
      label: 'Instagram',
      handle: '@ptahcode',
      href: 'https://www.instagram.com/ptahcode',
    },
    {
      kind: 'tiktok',
      label: 'TikTok',
      handle: 'Short clips',
      href: 'https://vm.tiktok.com/ZS9a7QuboHc5k-CXXRS/',
    },
  ],
};

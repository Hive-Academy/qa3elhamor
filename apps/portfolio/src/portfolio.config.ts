/**
 * The English page, and the shape both pages share. The Arabic one is `portfolio.ar.ts`.
 *
 * Everything about the site that is not already in `content/*.json` or in the synced feed: who
 * he is in a few words, where his work lives, and the links that lead there.
 *
 * Facts about the owner (bio, experience, projects, skills, contact links) come from the content
 * files, and the videos and open-source projects from `public/feed/feed.json`, which
 * `tools/feed/refresh.mjs` keeps up to date. The site sells nothing: every button leads to
 * something he makes or a place to follow him.
 */
import type { Locale } from '@qa3elhamor/content-domain';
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
  /** The same name in the other language of the site, shown beside it. */
  readonly otherName?: string;
  readonly badge: string;
  readonly title: string;
  readonly lead: string;
  readonly facts: readonly string[];
  /** An Arabic line of its own on the English page, shown right to left. */
  readonly lineAr?: string;
  /** The first is the main button, the rest are quiet. */
  readonly actions: readonly [Action, ...Action[]];
  /** A repository in the feed whose stars sit on the button that links to it. */
  readonly repo?: string;
}

/** The short words around the content: menu, labels, dates. */
export interface UiText {
  readonly skip: string;
  readonly backToTop: string;
  readonly primaryNav: string;
  readonly nav: readonly (readonly [id: string, label: string])[];
  readonly menu: string;
  readonly subscribe: string;
  readonly allVideos: string;
  readonly socialAccounts: string;
  readonly newVideo: string;
  readonly onYouTube: string;
  readonly watch: string;
  readonly dock: string;
  readonly copyEmail: string;
  readonly emailCopied: string;
  readonly stars: string;
  readonly updated: string;
  readonly publicProjects: string;
  readonly totalStars: string;
  readonly projectLinks: {
    readonly repo: string;
    readonly 'case-study': string;
    readonly live: string;
  };
  /** Read out after a project's link, before the project's name. */
  readonly linkFor: string;
  readonly writeToMe: string;
  readonly present: string;
  readonly months: readonly string[];
}

export interface Question {
  readonly question: string;
  readonly answer: string;
}

export interface PortfolioConfig {
  readonly locale: Locale;
  /** Public address of the site (the English page); the other page is `LOCALE_PATHS` below it. */
  readonly siteUrl: string;
  /**
   * The codes Google Search Console and Bing Webmaster Tools give to prove the site is his (the
   * `content` of their HTML tag). Public by nature: they end up in the page.
   */
  readonly verification: { readonly google?: string; readonly bing?: string };
  readonly meta: {
    /** The browser tab and the search result. */
    readonly title: string;
    /** The card shown when the link is shared. */
    readonly socialTitle: string;
    readonly description: string;
    readonly themeColor: string;
    /** 1200×630, in `public/`. */
    readonly image: string;
    readonly imageAlt: string;
    readonly jobTitle: string;
  };
  readonly ui: UiText;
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
    /**
     * What a repository is. In English it stands in where GitHub has no description yet; in
     * Arabic it comes first, since GitHub's own is in English.
     */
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
  /** Short, self-contained answers: what people, search engines and AI assistants ask about him. */
  readonly questions: {
    readonly title: string;
    readonly items: readonly Question[];
  };
  readonly find: { readonly title: string; readonly lead: string };
  readonly socials: readonly Social[];
  /** Skills written as a phrase rather than a product name, in this page's language. */
  readonly terms?: Readonly<Record<string, string>>;
}

/** Where each language lives under the site's address. */
export const LOCALE_PATHS: Readonly<Record<Locale, string>> = {
  en: '',
  ar: 'ar/',
};

const YOUTUBE = 'https://www.youtube.com/@abdokhalil-ai';
const SUBSCRIBE = `${YOUTUBE}?sub_confirmation=1`;
const X = 'https://x.com/AbdoK_Dev';

export const PORTFOLIO: PortfolioConfig = {
  locale: 'en',
  siteUrl: 'https://abdallah-khalil.github.io/',
  verification: { google: '0QDZRBMC_bvwBitP-ZXtlJj_NxJbDf_jOy7ASQ8TQzE' },
  meta: {
    title: 'Abdallah Khalil · AI Solutions Architect, creator of Ptah',
    socialTitle: 'Abdallah Khalil · I build AI tools in the open',
    description:
      'I’m Abdallah Khalil. I make Ptah, a free open-source AI coding app, and 2hwa, an Arabic community for building with AI. Videos, projects and where to follow.',
    themeColor: '#0f1412',
    image: 'og-image.jpg',
    imageAlt:
      'Abdallah Khalil: I build AI tools in the open, and film how. Beside it, a sphere made of code symbols.',
    jobTitle: 'AI Solutions Architect',
  },
  ui: {
    skip: 'Skip to content',
    backToTop: 'back to top',
    primaryNav: 'Primary',
    nav: [
      ['videos', 'Videos'],
      ['ptah', 'Ptah'],
      ['2hwa', '2hwa'],
      ['open-source', 'Open source'],
      ['about', 'About'],
    ],
    menu: 'Menu',
    subscribe: 'Subscribe',
    allVideos: 'All videos',
    socialAccounts: 'Social accounts',
    newVideo: 'New video',
    onYouTube: 'On YouTube',
    watch: 'Watch',
    dock: 'Newest video and contact',
    copyEmail: 'Copy email address',
    emailCopied: 'Email copied',
    stars: 'Stars: ',
    updated: 'Updated',
    publicProjects: 'public projects',
    totalStars: 'stars between them',
    projectLinks: {
      repo: 'Source on GitHub',
      'case-study': 'Read the case study',
      live: 'Visit the site',
    },
    linkFor: 'for',
    writeToMe: 'Or just write to me:',
    present: 'Present',
    months: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),
  },
  hero: {
    eyebrow: 'AI Solutions Architect · Open-source creator',
    title: 'I build AI tools in the open, *and film how.*',
    lead: 'I’m Abdallah Khalil. I make Ptah, a free AI coding app, and I’m opening 2hwa, an Arabic community where people learn to build with AI. Whatever I’m working on goes up on YouTube first.',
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
      otherName: 'بتاح',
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
      otherName: 'قهوة',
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
      otherName: 'دار',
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
      'roocode-generator':
        'A command-line tool that writes RooCode workflow files for any tech stack.',
      'angular-3d':
        'Two Angular libraries: Three.js scenes as components, and scroll animations with GSAP.',
      'nestjs-ai-saas-starter':
        'NestJS and LangGraph libraries for AI products: streaming, checkpoints, memory and several agents at once.',
      'ai-orchestration-workflow':
        'A template that gives GitHub Copilot and Claude Code a team of agents who know your project.',
    },
  },
  work: {
    title: 'Also built',
    lead: 'An earlier open-source tool I designed from end to end.',
    except: ['ptah'],
  },
  experience: {
    title: 'Experience',
    lead: 'Founder, lead engineer and long-time remote developer.',
  },
  about: { title: 'About' },
  stack: { title: 'Toolbox' },
  questions: {
    title: 'Questions people ask',
    items: [
      {
        question: 'Who is Abdallah Khalil?',
        answer:
          'That’s me: an AI solutions architect and open-source developer from Giza, Egypt, with more than 12 years in software. I created Ptah, I’m opening the 2hwa community, and I film the work on YouTube, mostly in Arabic.',
      },
      {
        question: 'What is Ptah?',
        answer:
          'Ptah is a free, open-source AI coding app that runs a team of AI agents on your code, on your own machine. It works with Claude, Codex, Copilot, OpenRouter and local models through Ollama, as a desktop app for Windows, macOS and Linux, a command-line tool and a VS Code extension.',
      },
      {
        question: 'Is Ptah really free?',
        answer:
          'Yes. It is under the MIT licence, with no account and no licence key. If you use a paid model, you pay its provider, not me.',
      },
      {
        question: 'What is 2hwa?',
        answer:
          '2hwa (قهوة, Arabic for coffee) is a free Arabic community I’m opening for people who want to learn to build with AI, beginners included. It has courses, live sessions and workshops, all free, with no time limit.',
      },
      {
        question: 'Where should I start?',
        answer:
          'With the newest video on YouTube. Everything I work on lands there first, and subscribing is how you’ll hear when 2hwa opens.',
      },
    ],
  },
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

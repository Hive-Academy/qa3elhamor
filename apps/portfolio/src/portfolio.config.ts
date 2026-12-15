/**
 * Everything about the professional site that is not already in `content/*.json`: the
 * positioning copy, how a visitor books a call, and how an engagement works.
 *
 * Facts about the owner (bio, experience, projects, services, skills, links) come from the
 * content files and are rendered as written. Only copy that sells and frames those facts lives
 * here, so it can change without touching the shared content model.
 */

export interface PortfolioConfig {
  /** Public address of the site, used for canonical and social preview URLs. */
  readonly siteUrl: string;
  readonly meta: {
    readonly title: string;
    readonly description: string;
    readonly themeColor: string;
  };
  /**
   * Where "Book a call" goes. Paste a scheduling link here (Cal.com, Calendly, SavvyCal) to
   * turn every booking button into a link to it. While it is `null`, the buttons open an email
   * to the owner with a ready subject line, so they work from day one.
   */
  readonly bookingUrl: string | null;
  readonly bookingEmailSubject: string;
  readonly availability: string;
  readonly hero: {
    readonly eyebrow: string;
    /** The headline; the part wrapped in `*asterisks*` is set in the accent style. */
    readonly title: string;
    readonly lead: string;
    readonly primaryCta: string;
    readonly secondaryCta: string;
  };
  /** Short proof points under the hero. Each must be backed by content/*.json. */
  readonly proof: readonly { readonly value: string; readonly label: string }[];
  readonly services: { readonly title: string; readonly lead: string };
  readonly engagements: {
    readonly title: string;
    readonly lead: string;
    readonly items: readonly {
      readonly name: string;
      readonly description: string;
      readonly bestFor: string;
    }[];
  };
  readonly work: { readonly title: string; readonly lead: string };
  readonly process: {
    readonly title: string;
    readonly steps: readonly {
      readonly title: string;
      readonly description: string;
    }[];
  };
  readonly experience: { readonly title: string; readonly lead: string };
  readonly about: { readonly title: string };
  readonly stack: { readonly title: string };
  readonly contact: {
    readonly title: string;
    readonly lead: string;
    readonly primaryCta: string;
    readonly note: string;
  };
}

export const PORTFOLIO: PortfolioConfig = {
  siteUrl: 'https://abdallah-khalil.github.io/',
  meta: {
    title:
      'Abdallah Khalil · AI Solutions Architect & Senior Full Stack Engineer',
    description:
      'AI Solutions Architect with 12+ years building scalable SaaS platforms and production AI systems. Consulting on multi-agent systems, MCP, and NestJS/Angular/Nx architecture.',
    themeColor: '#0f1412',
  },
  bookingUrl: null,
  bookingEmailSubject: 'Consultation call',
  availability: 'Taking on new consulting work',
  hero: {
    eyebrow: 'AI Solutions Architect · Senior Full Stack Engineer',
    title: 'I architect AI-native platforms that *hold up in production.*',
    lead: 'For 12+ years I have designed scalable SaaS platforms and led engineering teams. Today I help companies ship multi-agent AI systems, Model Context Protocol (MCP) servers and well-structured TypeScript platforms, the same work behind Pro-Estate and Ptah.',
    primaryCta: 'Book a consultation',
    secondaryCta: 'See selected work',
  },
  proof: [
    { value: '12+', label: 'years building software' },
    { value: '2', label: 'production AI platforms shipped' },
    { value: '~400K', label: 'lines in the Pro-Estate monorepo' },
    { value: '~40', label: 'tools in Ptah’s built-in MCP server' },
  ],
  services: {
    title: 'How I can help',
    lead: 'Senior, hands-on help where architecture decisions are expensive to get wrong.',
  },
  engagements: {
    title: 'Ways to work together',
    lead: 'Start small or go deep. Every engagement begins with a short call to see whether I am the right fit.',
    items: [
      {
        name: 'Architecture review',
        description:
          'A focused review of your AI or SaaS architecture, with a written report of risks and a prioritised plan.',
        bestFor: 'Teams about to scale, or about to commit to an AI approach.',
      },
      {
        name: 'Hands-on build',
        description:
          'I design and build the hard part with your team: an agent system, an MCP server, or a platform foundation.',
        bestFor: 'A defined project that needs senior engineering now.',
      },
      {
        name: 'Fractional technical lead',
        description:
          'Ongoing architecture leadership, code review and mentoring, a few days a month.',
        bestFor: 'Founders and teams without a senior architect in-house.',
      },
    ],
  },
  work: {
    title: 'Selected work',
    lead: 'Products I founded or created, and architected end to end.',
  },
  process: {
    title: 'How an engagement runs',
    steps: [
      {
        title: 'Intro call',
        description: '30 minutes on your goals, constraints and timeline.',
      },
      {
        title: 'Proposal',
        description: 'A clear scope, approach and plan, in writing.',
      },
      {
        title: 'Delivery',
        description:
          'Regular check-ins, working software and honest trade-offs.',
      },
      {
        title: 'Handover',
        description:
          'Documentation and knowledge transfer so your team owns it.',
      },
    ],
  },
  experience: {
    title: 'Experience',
    lead: 'Founder, lead engineer and long-time remote consultant.',
  },
  about: { title: 'About' },
  stack: { title: 'Toolbox' },
  contact: {
    title: 'Have a project in mind?',
    lead: 'Tell me what you are building. If I can help, we will find the right way to work together; if not, I will point you somewhere useful.',
    primaryCta: 'Book a consultation',
    note: 'Prefer email? Write to me directly.',
  },
};

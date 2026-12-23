/**
 * The Arabic page: the same sections, facts and links as `portfolio.config.ts`, in the Egyptian
 * Arabic of his videos. Every address comes from the English config, so the two pages can't
 * drift apart (a test checks it).
 */
import {
  PORTFOLIO,
  type Action,
  type PortfolioConfig,
  type Product,
} from './portfolio.config.js';

/** The same buttons, with Arabic labels in the same order. */
const relabel = (
  actions: readonly Action[],
  ...labels: readonly string[]
): readonly [Action, ...Action[]] => {
  if (actions.length !== labels.length)
    throw new Error(`Expected ${actions.length} labels, got ${labels.length}`);
  return actions.map(({ href }, index) => ({
    href,
    label: labels[index] ?? '',
  })) as unknown as readonly [Action, ...Action[]];
};

type ProductText = Pick<
  Product,
  'name' | 'otherName' | 'badge' | 'title' | 'lead' | 'facts'
> & { readonly labels: readonly string[] };

const PRODUCTS: Readonly<Record<string, ProductText>> = {
  ptah: {
    name: 'بتاح',
    otherName: 'Ptah',
    badge: 'مجاني ومفتوح المصدر',
    title: 'فريق AI بيبرمج معاك، وعلى جهازك.',
    lead: 'بتاح (Ptah) تطبيق على الكمبيوتر بيشغّل فريق من وكلاء الذكاء الاصطناعي على الكود بتاعك. هات أي موديل يعجبك، والكود والمفاتيح يفضلوا عندك.',
    facts: [
      'رخصة MIT، من غير حساب ولا مفتاح ترخيص',
      'بيشتغل مع Claude وCodex وCopilot وOpenRouter وOllama',
      'تطبيق سطح مكتب، وسطر أوامر، وإضافة VS Code',
    ],
    labels: ['نزّل بتاح', 'اديله نجمة على GitHub', 'اقرا الشرح'],
  },
  '2hwa': {
    name: 'قهوة',
    otherName: '2hwa',
    badge: 'هتفتح قريب',
    // The line he chose for 2hwa itself.
    title: 'وسط الدوشة دي، تعالى نبني سوا بالـ AI',
    lead: 'مجتمع عربي مجاني نتعلم فيه نبني بالذكاء الاصطناعي، للي لسه بيبدأ وللي بيبني من زمان. كورسات ولايفات وورش، كلها مجانية ومن غير مدة.',
    facts: [
      'قسمين في البداية: البرمجة، والسوشيال ميديا والفيديو',
      'أول ورشة عن بتاح: نجهّزه ونشتغل بيه',
      'وبعدها نبني SaaS كامل سوا، خطوة بخطوة',
    ],
    labels: ['اشترك وهتعرف أول ما تفتح', 'اتفرج على الفيديوهات'],
  },
  dar: {
    name: 'دار',
    otherName: 'Dar AI',
    badge: 'شغالين عليه',
    title: 'مكتب مبيعات لفرق العقارات.',
    lead: 'معاه مساعد ذكاء اصطناعي بيتكلم عربي، على سيرفر الشركة نفسها، فبياناتها تفضل بتاعتها.',
    facts: [],
    labels: ['تابع الشغل على X'],
  },
};

const products = PORTFOLIO.products.map((product): Product => {
  const text = PRODUCTS[product.id];
  if (text === undefined)
    throw new Error(`No Arabic text for the product ${product.id}`);
  const { labels, ...words } = text;
  return {
    ...product,
    ...words,
    // On this page the whole section is Arabic, so the extra line has nothing to add.
    lineAr: undefined,
    actions: relabel(product.actions, ...labels),
  };
});

export const PORTFOLIO_AR: PortfolioConfig = {
  ...PORTFOLIO,
  locale: 'ar',
  meta: {
    ...PORTFOLIO.meta,
    title: 'عبدالله خليل · مهندس حلول ذكاء اصطناعي وصاحب بتاح (Ptah)',
    socialTitle: 'عبدالله خليل · ببني أدوات AI قدامكم',
    description:
      'أنا عبدالله خليل. عملت بتاح (Ptah)، تطبيق مجاني مفتوح المصدر للبرمجة بالذكاء الاصطناعي، وبفتح قهوة (2hwa)، مجتمع عربي نتعلم فيه نبني بالـ AI. فيديوهات ومشاريع.',
    image: 'og-image-ar.jpg',
    imageAlt:
      'عبدالله خليل: ببني أدوات AI قدامكم، وبصوّر إزاي. وجنبها كورة من رموز الكود.',
    jobTitle: 'مهندس حلول ذكاء اصطناعي',
  },
  ui: {
    skip: 'روح للمحتوى',
    backToTop: 'ارجع لأول الصفحة',
    primaryNav: 'القائمة الرئيسية',
    nav: [
      ['videos', 'الفيديوهات'],
      ['ptah', 'بتاح'],
      ['2hwa', 'قهوة'],
      ['open-source', 'مفتوح المصدر'],
      ['about', 'عني'],
    ],
    menu: 'القائمة',
    subscribe: 'اشترك',
    allVideos: 'كل الفيديوهات',
    socialAccounts: 'حساباتي',
    newVideo: 'فيديو جديد',
    onYouTube: 'على يوتيوب',
    watch: 'اتفرج',
    dock: 'أحدث فيديو والتواصل',
    copyEmail: 'انسخ الإيميل',
    emailCopied: 'الإيميل اتنسخ',
    stars: 'النجوم: ',
    updated: 'آخر تحديث',
    publicProjects: 'مشاريع مفتوحة',
    totalStars: 'نجمة عليهم كلهم',
    projectLinks: {
      repo: 'الكود على GitHub',
      'case-study': 'اقرا دراسة الحالة',
      live: 'افتح الموقع',
    },
    linkFor: 'لمشروع',
    writeToMe: 'أو ابعتلي على طول:',
    present: 'لحد دلوقتي',
    months:
      'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(
        ' ',
      ),
  },
  hero: {
    eyebrow: 'مهندس حلول ذكاء اصطناعي · صانع مشاريع مفتوحة المصدر',
    title: 'ببني أدوات AI قدامكم، *وبصوّر\u00a0إزاي.*',
    lead: 'أنا عبدالله خليل. عملت بتاح، تطبيق مجاني للبرمجة بالذكاء الاصطناعي، وبفتح قهوة، مجتمع عربي نتعلم فيه نبني بالـ AI. وأي حاجة بشتغل عليها بتنزل على يوتيوب الأول.',
    actions: relabel(
      PORTFOLIO.hero.actions,
      'اتفرج على يوتيوب',
      'نزّل بتاح',
      'اعرف قهوة',
    ),
  },
  channel: {
    ...PORTFOLIO.channel,
    title: 'آخر فيديوهات القناة',
    lead: 'شغل حقيقي على شاشة حقيقية، ومعظمه بالعربي: بتاح من جوه، وموديلات محلية بتشتغل بجد، وإيه اللي وقع مني في السكة.',
  },
  products,
  openSource: {
    title: 'مفتوح المصدر',
    lead: 'اللي ينفع أشاركه، بشاركه. القائمة دي جاية من GitHub على طول.',
    actions: relabel(
      PORTFOLIO.openSource.actions,
      'كل المشاريع',
      'تابعني على GitHub',
    ),
    notes: {
      PtahCode:
        'بتاح نفسه: فريق وكلاء ذكاء اصطناعي بيشتغل على الكود بتاعك، كتطبيق سطح مكتب وسطر أوامر وإضافة VS Code، ومع أي مزوّد موديلات.',
      'Anubis-MCP':
        'بيمشّي وكلاء الذكاء الاصطناعي على قواعد معمارية المشروع نفسه، عن طريق MCP.',
      'hive-claw':
        'بيشغّل كذا وكيل على كذا جهاز من قائمة مهام واحدة، فوق OpenClaw وبتاح.',
      'roocode-generator':
        'أداة سطر أوامر بتكتب ملفات شغل RooCode لأي تقنيات بتستخدمها.',
      'angular-3d':
        'مكتبتين Angular: مشاهد Three.js كـ components، وحركات مع السكرول بـ GSAP.',
      'nestjs-ai-saas-starter':
        'مكتبات NestJS وLangGraph لمنتجات الذكاء الاصطناعي: بث لحظي، ونقط حفظ، وذاكرة، وكذا وكيل مع بعض.',
      'ai-orchestration-workflow':
        'قالب بيدّي GitHub Copilot وClaude Code فريق وكلاء عارفين مشروعك.',
      'nx-video':
        'إضافة Nx وClaude لعمل الفيديو بالكود: تصوير الشاشة بـ Playwright، وتعليق صوتي، ومونتاج بـ Remotion وHyperFrames.',
    },
  },
  work: {
    ...PORTFOLIO.work,
    title: 'عملت كمان',
    lead: 'أداة مفتوحة المصدر من شغلي اللي قبل كده، صممتها من الأول للآخر.',
  },
  experience: {
    title: 'الخبرة',
    lead: 'مؤسس، وقائد فريق هندسي، وبشتغل عن بُعد من سنين.',
  },
  about: { title: 'عني' },
  stack: { title: 'عدة الشغل' },
  questions: {
    title: 'أسئلة بتتسأل',
    items: [
      {
        question: 'مين عبدالله خليل؟',
        answer:
          'أنا مهندس حلول ذكاء اصطناعي ومطوّر مفتوح المصدر من الجيزة في مصر، بقالي أكتر من 12 سنة في البرمجة. عملت بتاح (Ptah)، وبفتح مجتمع قهوة (2hwa)، وبصوّر الشغل على يوتيوب، ومعظمه بالعربي.',
      },
      {
        question: 'يعني إيه بتاح (Ptah)؟',
        answer:
          'بتاح تطبيق مجاني ومفتوح المصدر للبرمجة بالذكاء الاصطناعي، بيشغّل فريق من الوكلاء على الكود بتاعك وعلى جهازك. بيشتغل مع Claude وCodex وCopilot وOpenRouter والموديلات المحلية عن طريق Ollama، كتطبيق على Windows وmacOS وLinux، وأداة سطر أوامر، وإضافة VS Code.',
      },
      {
        question: 'هو بتاح مجاني بجد؟',
        answer:
          'أيوه. رخصته MIT، ومن غير حساب ولا مفتاح ترخيص. لو استخدمت موديل بفلوس، بتدفع لصاحب الموديل مش ليا.',
      },
      {
        question: 'يعني إيه قهوة (2hwa)؟',
        answer:
          'قهوة مجتمع عربي مجاني بفتحه لأي حد عايز يتعلم يبني بالذكاء الاصطناعي، حتى لو لسه بيبدأ. فيه كورسات ولايفات وورش، كلها مجانية ومن غير مدة.',
      },
      {
        question: 'أبدأ منين؟',
        answer:
          'من أحدث فيديو على يوتيوب. أي حاجة بشتغل عليها بتنزل هناك الأول، ولو اشتركت هتعرف أول ما قهوة تفتح.',
      },
    ],
  },
  find: {
    title: 'هتلاقيني في المكان *اللي\u00a0إنت\u00a0فيه.*',
    lead: 'الفيديو بينزل على يوتيوب الأول، وبعدها بيلف على الباقي.',
  },
  socials: PORTFOLIO.socials.map((social) =>
    social.kind === 'tiktok' ? { ...social, handle: 'فيديوهات قصيرة' } : social,
  ),
  terms: {
    'RAG pipelines': 'أنظمة RAG',
    'multi-agent orchestration': 'تنسيق فرق الوكلاء',
    'provider-agnostic LLM harnesses': 'تشغيل الموديلات من أي مزوّد',
    'Hexagonal architecture': 'المعمارية السداسية',
    'multi-tenancy': 'تعدد المستأجرين',
    'event-driven architecture': 'معمارية قايمة على الأحداث',
    'Bull/Redis queues': 'طوابير Bull/Redis',
    'Nx monorepos': 'مستودعات Nx الموحّدة',
  },
};

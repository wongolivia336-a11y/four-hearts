export const collections = ["work", "research", "make", "journal"] as const;

export type Collection = (typeof collections)[number];

export const themes = ["build", "question", "play", "keep"] as const;

export type ThemeId = (typeof themes)[number];

export type ContentStatus = "published" | "prototype" | "draft" | "private";

export type ContentType = "project" | "research" | "experiment" | "object";

export interface ArchiveLink {
  label: string;
  url: string;
}

export interface ArchiveEntry {
  id: string;
  title: string;
  collection: Collection;
  primaryTheme: ThemeId;
  secondaryThemes: readonly ThemeId[];
  type: ContentType;
  status: ContentStatus;
  year: number;
  summary: string;
  links: readonly ArchiveLink[];
  cover?: string;
  detailCover?: string;
  coverKind?: "conceptual" | "documentary";
  tags: readonly string[];
  /** Stable order for the complete project index and Macintosh desktop. */
  portfolioOrder?: number;
  desktopIcon?: string;
  /** Films and series get a ticket on the desk and in the cinema. */
  screening?: { seconds: number; artwork: string; episodes?: number };
  featured?: boolean;
  /** Edit only these ranks to reorder the equal Index slots. URLs and the Mac use independent keys. */
  featuredOrder?: number;
}

export const collectionLabels: Record<Collection, string> = {
  work: "Work",
  research: "Research",
  make: "Make",
  journal: "Journal",
};

/**
 * Publicly shareable projects only. This is the single source of truth for the
 * Index, four theme worlds, and Macintosh project desk; room-only objects stay out.
 */
export const library: readonly ArchiveEntry[] = [
  {
    id: "bioaz-agent-workbench",
    title: "BioAZ Agent Workbench",
    collection: "work",
    primaryTheme: "build",
    secondaryThemes: ["question"],
    type: "project",
    status: "published",
    year: 2026,
    summary: "从报价到报告，我参与设计了 AI 工作台、知识库检索、QA 标注和自动化评测。",
    cover: "/portfolio/mono/01_bioaz-research_wide.png",
    detailCover: "/portfolio/mono/01_bioaz-research.png",
    coverKind: "conceptual",
    tags: ["AI products", "Agent workflow", "Prototype"],
    portfolioOrder: 1,
    desktopIcon: "/images/projects/icons/mac-1bit/bioaz-agent-workbench.png",
    featured: true,
    featuredOrder: 1,
    links: [
      { label: "打开原型", url: "https://prototype-bioaz-agent-workbench.vercel.app" },
      {
        label: "GitHub",
        url: "https://github.com/wongolivia336-a11y/bioaz-agent-workbench",
      },
      { label: "报价源码", url: "https://github.com/wongolivia336-a11y/dmpk-agent" },
      { label: "报告原型", url: "https://tumor-report-agent-prototype.vercel.app" },
      { label: "报告源码", url: "https://github.com/wongolivia336-a11y/tumor-report-agent-prototype-" },
      { label: "邀请函", url: "https://bio-az-invitation-template.vercel.app" },
    ],
  },
  {
    id: "healther",
    title: "Healther",
    collection: "work",
    primaryTheme: "build",
    secondaryThemes: ["question"],
    type: "project",
    status: "published",
    year: 2026,
    summary: "上一次检查是哪天，报告收在哪儿？我把提醒和历次记录放在一起，资料优先存在自己的设备上。",
    cover: "/portfolio/mono/07_healther-daily_wide.png",
    detailCover: "/portfolio/mono/07_healther-daily.png",
    coverKind: "conceptual",
    tags: ["Health", "Local-first", "Product system"],
    portfolioOrder: 12,
    desktopIcon: "/images/projects/icons/mac-1bit/healther.png",
    links: [{ label: "GitHub", url: "https://github.com/wongolivia336-a11y/healther" }],
  },
  {
    id: "meow-gallery",
    title: "meow gallery",
    collection: "make",
    primaryTheme: "play",
    secondaryThemes: ["keep"],
    type: "experiment",
    status: "published",
    year: 2026,
    summary: "桌面上还有一只多米。戳破一个泡泡，听它喵一声。",
    cover: "/portfolio/mono/04_meow-gallery-cat_wide.png",
    detailCover: "/portfolio/mono/04_meow-gallery-cat.png",
    coverKind: "conceptual",
    tags: ["Creative technology", "Sound", "Personal experiment"],
    portfolioOrder: 11,
    desktopIcon: "/images/projects/icons/mac-1bit/meow-gallery.png",
    links: [
      { label: "打开作品", url: "https://domi-meow-gallery.vercel.app" },
      {
        label: "GitHub",
        url: "https://github.com/wongolivia336-a11y/cat-meow-gallery",
      },
    ],
  },
  {
    id: "knock-knock",
    title: "KNOCK KNOCK",
    collection: "make",
    primaryTheme: "play",
    secondaryThemes: ["build"],
    type: "experiment",
    status: "published",
    year: 2026,
    summary: "一只没有五官的陪伴机器人。你敲两下，下回见面，轮到它照着你的节奏先敲。",
    cover: "/portfolio/mono/02_knock-knock-presence_wide.png",
    detailCover: "/portfolio/mono/02_knock-knock-presence.png",
    coverKind: "conceptual",
    tags: ["Sound & light", "Interaction", "Companion robot"],
    portfolioOrder: 2,
    desktopIcon: "/images/projects/icons/mac-1bit/knock-knock.png",
    featured: true,
    featuredOrder: 2,
    links: [
      { label: "打开原型", url: "/knock-demo/index.html" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/knockknock" },
    ],
  },
  {
    id: "zhang-zao",
    title: "镜子的两面",
    collection: "research",
    primaryTheme: "question",
    secondaryThemes: ["play"],
    type: "research",
    status: "published",
    year: 2026,
    summary: "我把张枣诗里的古典意象标出来，看看它们落在了怎样的现代生活里。",
    cover: "/portfolio/mono/06_mirror-two-sides_wide.png",
    detailCover: "/portfolio/mono/06_mirror-two-sides.png",
    coverKind: "conceptual",
    tags: ["Research", "Text visualization", "Culture"],
    portfolioOrder: 10,
    desktopIcon: "/images/projects/icons/mac-1bit/mirror-two-sides.png",
    links: [{ label: "打开研究", url: "https://zhangzao.vercel.app" }],
  },
  {
    id: "qiaopi",
    title: "潮来有信",
    collection: "research",
    primaryTheme: "question",
    secondaryThemes: ["keep"],
    type: "research",
    status: "published",
    year: 2026,
    summary: "家书和家用，同封寄出。我和于亚倩用三张海报画出侨批从南洋回潮汕的路。",
    cover: "/portfolio/mono/03_qiaopi-letter_wide.png",
    detailCover: "/portfolio/qiaopi/page-1.jpg",
    coverKind: "conceptual",
    tags: ["Data story", "Archive", "Geography"],
    portfolioOrder: 3,
    desktopIcon: "/images/projects/icons/mac-1bit/qiaopi-letter.png",
    featured: true,
    featuredOrder: 3,
    links: [
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/qiaopi" },
    ],
  },
  {
    id: "peekaboo",
    screening: { seconds: 120, artwork: "/portfolio/editions/peekaboo/tree-small.webp" },
    title: "PEEKABOO",
    collection: "make",
    primaryTheme: "play",
    secondaryThemes: ["question", "keep"],
    type: "project",
    status: "published",
    year: 2026,
    summary: "捉迷藏，最后一个人要躲到几时？改编自袁哲生小说《寂寞的游戏》。",
    cover: "/portfolio/editions/peekaboo/wait.webp",
    coverKind: "documentary",
    tags: ["Animation", "Literary adaptation", "Blender", "Interactive film site"],
    portfolioOrder: 4,
    desktopIcon: "/images/projects/icons/mac-1bit/peekaboo.svg",
    links: [
      { label: "原作放映室", url: "https://peekaboo-dun.vercel.app/" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/peekaboo" },
    ],
  },
  {
    id: "zhenru-temple",
    title: "Zhenru Temple",
    collection: "make",
    primaryTheme: "build",
    secondaryThemes: ["play", "question"],
    type: "project",
    status: "published",
    year: 2026,
    summary: "给真如寺大殿建模时，殿里的顶心怎么也对不上屋脊。我翻回了修缮时画的那张剖面图。",
    tags: ["Architectural history", "Archival research", "3D modeling"],
    portfolioOrder: 5,
    desktopIcon: "/images/projects/icons/mac-1bit/zhenru-temple.svg",
    links: [
      { label: "打开研究", url: "https://zhenru-temple.vercel.app" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/zhenru-temple" },
    ],
  },
  {
    id: "so-shaped",
    title: "Sown & Shaped",
    collection: "work",
    primaryTheme: "build",
    secondaryThemes: ["play", "keep"],
    type: "project",
    status: "prototype",
    year: 2026,
    summary: "在这间概念商店里，沿着一件日用品往回找，能找到平渡地里长的植物。",
    tags: ["Independent store", "Brand", "E-commerce"],
    portfolioOrder: 6,
    desktopIcon: "/images/projects/icons/mac-1bit/so-shaped.svg",
    links: [
      { label: "打开作品", url: "https://sown-shaped.vercel.app" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/Sown-Shaped" },
    ],
  },
  {
    id: "gama-qgis",
    title: "Gamma QGIS",
    collection: "research",
    primaryTheme: "question",
    secondaryThemes: ["build", "play"],
    type: "research",
    status: "published",
    year: 2026,
    summary: "把大学路画进 QGIS，再用 Grasshopper 模拟行人走过这条街。",
    tags: ["University Road", "Grasshopper", "Street agents"],
    portfolioOrder: 7,
    desktopIcon: "/images/projects/icons/mac-1bit/gamma-qgis.svg",
    links: [
      { label: "打开研究", url: "https://daxueroad.vercel.app" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/gama-QGIS" },
    ],
  },
  {
    id: "glassaha",
    title: "glassaha",
    collection: "make",
    primaryTheme: "play",
    secondaryThemes: ["build"],
    type: "experiment",
    status: "published",
    year: 2026,
    summary: "隔着毛玻璃，还能看清窗外多少？我在网页上试了几种透光的办法。",
    tags: ["Frontend", "Frosted glass", "Visual experiment"],
    portfolioOrder: 8,
    desktopIcon: "/images/projects/icons/mac-1bit/glassaha.svg",
    links: [
      { label: "打开作品", url: "https://glass-aha.vercel.app" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/glass-aha" },
    ],
  },
  {
    id: "psychologist-cafe",
    title: "Philosopher’s Café",
    collection: "make",
    primaryTheme: "question",
    secondaryThemes: ["keep", "play"],
    type: "project",
    status: "published",
    year: 2026,
    summary: "午休还剩十二分钟，手怎么又摸到了手机？我把同一个问题沿着咖啡桌传了一圈。",
    tags: ["AI", "Dialogue", "Sources"],
    portfolioOrder: 9,
    desktopIcon: "/images/projects/icons/mac-1bit/psychologist-cafe.svg",
    links: [
      { label: "打开作品", url: "https://psychologist-cafe.vercel.app" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/Psychologist-Cafe" },
    ],
  },
  {
    id: "a-box-of-days",
    title: "A Box of Days",
    collection: "make",
    primaryTheme: "keep",
    secondaryThemes: [],
    type: "experiment",
    status: "published",
    year: 2026,
    summary: "我画了一盒巧克力，一天拆一颗。糖纸里头，可以记下这一天的事。",
    tags: ["Calendar", "Drawing", "PWA"],
    portfolioOrder: 13,
    desktopIcon: "/images/projects/icons/mac-1bit/a-box-of-days.svg",
    links: [
      { label: "打开作品", url: "https://boxof-three.vercel.app" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/A-BOX-of-days" },
    ],
  },
  {
    id: "memo-garden",
    title: "MEMO Garden",
    collection: "make",
    primaryTheme: "play",
    secondaryThemes: [],
    type: "project",
    status: "prototype",
    year: 2026,
    summary: "两个人先后走过同一条街。前一个人留下的一小段录音，后一个人能听见。",
    tags: ["Sound", "Mini program", "Hardware"],
    portfolioOrder: 14,
    desktopIcon: "/images/projects/icons/mac-1bit/memo-garden.svg",
    links: [
      { label: "打开作品", url: "https://ai-builer-context.vercel.app" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/ai-builer-context" },
    ],
  },
  {
    id: "activity-atlas",
    title: "Activity Atlas",
    collection: "research",
    primaryTheme: "question",
    secondaryThemes: [],
    type: "research",
    status: "prototype",
    year: 2026,
    summary: "同济用户研究课的练习。用模拟的一天推想人们会需要什么，再留给访谈去求证。",
    tags: ["User research", "Simulation"],
    portfolioOrder: 15,
    desktopIcon: "/images/projects/icons/mac-1bit/activity-atlas.svg",
    links: [
      { label: "打开研究", url: "https://activity-atlas.vercel.app" },
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/activity-atlas" },
    ],
  },
  {
    id: "olivia-skills",
    title: "Olivia Skills",
    collection: "work",
    primaryTheme: "build",
    secondaryThemes: [],
    type: "experiment",
    status: "published",
    year: 2026,
    summary: "我把做幻灯片时常用的两套办法写成了工具，一套画橘红色的鼠绘涂鸦，一套排研究图表。",
    tags: ["Creative tools", "Editorial design"],
    portfolioOrder: 16,
    desktopIcon: "/images/projects/icons/mac-1bit/olivia-skills.svg",
    links: [
      { label: "GitHub", url: "https://github.com/wongolivia336-a11y/Olivia-skills" },
    ],
  },
  {
    id: "yugo",
    title: "YuGo",
    collection: "work",
    primaryTheme: "build",
    secondaryThemes: ["play", "question"],
    type: "project",
    status: "prototype",
    year: 2026,
    summary: "为有发展性语言障碍的孩子和家人做的普通话共练原型。挪一张图卡，小鸟就换个方向飞。",
    tags: ["DLD", "Mandarin", "Family"],
    portfolioOrder: 17,
    desktopIcon: "/images/projects/icons/mac-1bit/yugo.svg",
    links: [
      { label: "试拼故事", url: "/portfolio/editions/yugo.html#studio" },
      { label: "看设计展板", url: "/portfolio/editions/yugo.pdf" },
      { label: "接着讲", url: "/portfolio/editions/yugo.html#tell" },
    ],
  },
  {
    id: "street-stall",
    title: "Street Stall",
    collection: "make",
    primaryTheme: "play",
    secondaryThemes: ["build"],
    type: "experiment",
    status: "published",
    year: 2026,
    summary: "一条可以亲自出摊的小吃街。摊糊、颠锅、画糖画，手上的轻重和快慢都算数。",
    tags: ["Game", "Gesture", "Simulation"],
    portfolioOrder: 18,
    desktopIcon: "/images/projects/icons/mac-1bit/street-stall.svg",
    links: [{ label: "去摆摊", url: "/portfolio/editions/stall.html" }],
  },
  {
    id: "motion-studies",
    title: "Motion Studies",
    collection: "make",
    primaryTheme: "play",
    secondaryThemes: ["question"],
    type: "experiment",
    status: "prototype",
    year: 2026,
    summary: "《呼应》记录手机与手表交接的 40 秒。停在 33.54 秒，看两块屏幕如何同时接住一个蓝点。",
    tags: ["Motion", "Timing", "Interaction"],
    portfolioOrder: 19,
    desktopIcon: "/images/projects/icons/mac-1bit/motion-studies.svg",
    links: [],
  },
  {
    id: "a-dream",
    title: "A Dream on Record",
    collection: "make",
    primaryTheme: "play",
    secondaryThemes: ["keep"],
    type: "project",
    status: "published",
    year: 2026,
    summary: "刚才我还是妻子，推开门却成了远房亲戚。我把写下的梦做成动画，点一句原文就能从那里看起。",
    tags: ["Animation", "Fiction", "Sound"],
    portfolioOrder: 20,
    desktopIcon: "/images/projects/icons/mac-1bit/a-dream.svg",
    screening: { seconds: 450, artwork: "/portfolio/editions/dream/art/02-lake-open.png" },
    links: [{ label: "进入放映室", url: "/portfolio/editions/dream/index.html" }],
  },
  {
    id: "butterfly-tv",
    title: "Butterfly TV",
    collection: "make",
    primaryTheme: "play",
    secondaryThemes: ["question"],
    type: "project",
    status: "published",
    year: 2026,
    summary: "凌晨两点，一只蝴蝶接管了电视台。机器开始做梦，精卫还在打卡，女娲今晚想准时回家吃饭。",
    tags: ["Animation", "Philosophy", "Sound"],
    portfolioOrder: 21,
    desktopIcon: "/images/projects/icons/mac-1bit/butterfly-tv.svg",
    screening: { seconds: 1758, episodes: 21, artwork: "/portfolio/editions/butterfly-tv/art/station.jpg" },
    links: [{ label: "进入放映室", url: "/portfolio/editions/butterfly-tv/index.html" }],
  },
  {
    id: "film-shelf",
    title: "Film shelf / 片单",
    collection: "journal",
    primaryTheme: "keep",
    secondaryThemes: ["question"],
    type: "object",
    status: "prototype",
    year: 2026,
    summary: "Nine films by David Lynch, Edward Yang and Hou Hsiao-hsien.",
    cover: "/portfolio/mono/05_film-shelf_wide.png",
    detailCover: "/portfolio/mono/05_film-shelf.png",
    coverKind: "conceptual",
    tags: ["Cinema", "Film notes", "Room object"],
    links: [],
  },
];

export const entriesFor = (collection: Collection) =>
  library.filter((entry) => entry.collection === collection);

export const visibleEntries = library.filter(
  (entry) => entry.status === "published" || entry.status === "prototype",
);

export const featuredEntries = visibleEntries
  .filter((entry) => entry.featured)
  .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
export const allProjectEntries = visibleEntries
  .filter((entry) => entry.portfolioOrder !== undefined)
  .sort((a, b) => (a.portfolioOrder ?? 99) - (b.portfolioOrder ?? 99));

export const screenings = allProjectEntries
  .filter((entry): entry is ArchiveEntry & { screening: NonNullable<ArchiveEntry["screening"]> } => !!entry.screening)
  .reverse();

export function filmTime(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}

export type EducationFolderId = "tongji" | "zhenru" | "gamma";

type Localized = { readonly zh: string; readonly en: string };

export type EducationFile = {
  readonly id: string;
  readonly title: Localized;
  readonly meta: Localized;
  readonly cardMeta: Localized;
  readonly description: Localized;
  readonly image?: string;
};

export type EducationFolder = {
  readonly id: EducationFolderId;
  readonly title: Localized;
  readonly subtitle: Localized;
  readonly compactSubtitle: Localized;
  readonly files: readonly EducationFile[];
};

// These records are the education details already present on the Index and Quick Read pages.
export const educationFolders: readonly EducationFolder[] = [
  {
    id: "tongji",
    title: { zh: "同济大学", en: "Tongji University" },
    subtitle: { zh: "人工智能与数据设计", en: "AI & Data Design" },
    compactSubtitle: { zh: "AI 与数据设计", en: "AI & Data Design" },
    files: [
      {
        id: "ai-data-design",
        title: { zh: "人工智能与数据设计", en: "AI & Data Design" },
        meta: { zh: "同济大学 · 设计创意学院研究生", en: "Graduate study · Tongji College of Design and Innovation" },
        cardMeta: { zh: "研究生", en: "Graduate study" },
        description: { zh: "我在同济读人工智能与数据设计。做《潮来有信》时，我们把一封封信画成雨滴。按年月排，看得出哪年信多。换成按寄信人和收信人排，才看得出谁给谁写了许多年。", en: "I study AI and Data Design at Tongji. In Letters on the Tide, I kept coming back to a chart made of raindrops. Arranged by year, it showed when the most mail arrived. Grouped by writer and recipient, it showed who kept writing to whom for years." },
        image: "/visuals/quick-read/education/ai-data-design.png",
      },
      {
        id: "industrial-design",
        title: { zh: "工业设计", en: "Industrial Design" },
        meta: { zh: "本科主修", en: "Undergraduate major" },
        cardMeta: { zh: "本科主修", en: "Major" },
        description: { zh: "我本科念工业设计。看真如寺的剖面图，还是会顺着一根木头看下去。柱子把大殿分成几间，那根木头却越过了柱子，往隔壁又伸了一截。", en: "I studied industrial design as an undergraduate. Looking at the drawings of Zhenru Temple, I still find myself following a single piece of wood. The bay ends at a column. The timber goes a little farther." },
      },
      {
        id: "chinese-literature",
        title: { zh: "汉语言文学", en: "Chinese Language & Literature" },
        meta: { zh: "本科辅修", en: "Undergraduate minor" },
        cardMeta: { zh: "本科辅修", en: "Minor" },
        description: { zh: "我辅修了汉语言文学。整理侨批时，读到一位父亲写给儿子的信，有时写「我儿」，有时写「吾儿」。试着念一念，明明叫的是同一个孩子，口气却有那么一点儿不同。", en: "I minored in Chinese language and literature. In the letters we studied, one father sometimes wrote 我儿 and sometimes 吾儿. Both mean “my son”. Read them aloud and his voice changes a little." },
      },
    ],
  },
  {
    id: "zhenru",
    title: { zh: "真如寺", en: "Zhenru Temple" },
    subtitle: { zh: "错位的中心 · 建筑研究", en: "Displaced Centers" },
    compactSubtitle: { zh: "建筑研究", en: "Architecture" },
    files: [
      {
        id: "zhenru-lecture",
        title: { zh: "错位的中心", en: "Displaced Centers" },
        meta: { zh: "定性历史研究 · 讲稿", en: "Historical study · Lecture in Chinese" },
        cardMeta: { zh: "研究讲稿", en: "Lecture" },
        description: {
          zh: "起初我只想把真如寺大殿做成三维模型。等到要安放屋脊，才发觉站在佛像前抬头看见的顶心，和殿外的屋脊没对上。翻回修缮时的剖面图，殿里还藏着一座屋顶。",
          en: "I was building a model of Zhenru Temple when I ran into trouble placing the ridge. The peak I’d seen from in front of the Buddha didn’t line up with it. In the restoration drawings I found a roof inside a roof.",
        },
      },
      {
        id: "zhenru-frame",
        title: { zh: "站在柱子之间", en: "Between columns" },
        meta: { zh: "大雄宝殿 · 空间观察", en: "Main hall · spatial study" },
        cardMeta: { zh: "空间观察", en: "Space" },
        description: {
          zh: "两排柱子之间，算一间。照这么分，大殿倒是分得清清楚楚。可有一根木头，一头在明间的斗栱里收住转角，另一头越过柱位，又成了次间斗栱的一部分。",
          en: "The columns divide the hall neatly into bays. One timber crosses the line. At one end it turns the corner of a bracket set in the central bay. At the other it helps form a second set in the next bay.",
        },
        image: "/visuals/quick-read/education/zhenru.svg",
      },
      {
        id: "zhenru-evidence",
        title: { zh: "多出的一层檐", en: "The lower eaves" },
        meta: { zh: "晚清扩建 · 修缮前后", en: "Late Qing expansion · restoration" },
        cardMeta: { zh: "史料辨读", en: "Evidence" },
        description: {
          zh: "旧照片里的大殿，比今天多了一圈廊檐。1894 至 1897 年间，大殿扩成五开间重檐。1963 至 1964 年大修，拆去下檐，恢复三开间单檐。至于当年为什么要添这一圈，照片里看不出来。",
          en: "Old photographs show a second tier of eaves around the hall. The expansion of 1894–1897 added it and widened the hall to five bays. The 1963–1964 restoration removed it and brought the hall back to three bays. The photographs can’t tell us why it was added.",
        },
      },
    ],
  },
  {
    id: "gamma",
    title: { zh: "Gamma QGIS", en: "Gamma QGIS" },
    subtitle: { zh: "大学路 · 街道智能体", en: "Daxue Road · street agents" },
    compactSubtitle: { zh: "街道智能体", en: "Street agents" },
    files: [
      {
        id: "university-road",
        title: { zh: "大学路", en: "Daxue Road" },
        meta: { zh: "街道研究 · Grasshopper", en: "Street study · Grasshopper" },
        cardMeta: { zh: "街道研究", en: "Street study" },
        description: { zh: "大学路在地图上清清楚楚。要是把沿街闲逛的人走过的路也画上去，这里拐个弯，那里又折回来，同一段街就有了许多种画法。", en: "I can pick out Daxue Road on a map at a glance. If I traced the paths of people strolling along it, turning a corner here or doubling back there, I’d have a different drawing of the same street for every walker." },
        image: "/visuals/quick-read/education/university-road-agents.png",
      },
      {
        id: "street-agents",
        title: { zh: "街道智能体", en: "Street agents" },
        meta: { zh: "概念探索 · 空间研究", en: "Concept exploration · spatial research" },
        cardMeta: { zh: "概念探索", en: "Concept study" },
        description: { zh: "在 Grasshopper 里，我想试着让两个智能体从大学路的同一头出发。一个赶时间，一个闲逛，看看它们的路线从哪里开始分岔。", en: "I wanted to try drawing these walks in Grasshopper. Suppose two agents set out from the same end of Daxue Road, one in a hurry, the other out for a stroll. Where would their paths part?" },
        image: "/visuals/quick-read/education/university-road-agents.png",
      },
    ],
  },
];

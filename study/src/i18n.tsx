/* oxlint-disable react/only-export-components -- this module intentionally owns the language context and its copy helpers. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import type { ArchiveEntry, Collection, ContentStatus, ContentType, ThemeId } from "./data/library";
import { themeConfig } from "./data/themeConfig";
import { content, type Section } from "./data/content";
import type { HotspotId } from "./data/hotspots";

export type Language = "en" | "zh";

export interface Copy {
  language: string;
  switchToEnglish: string;
  switchToChinese: string;
  navigation: string;
  openNavigation: string;
  closeNavigation: string;
  navWorlds: string;
  navWork: string;
  navJournal: string;
  navAbout: string;
  contact: string;
  archiveAria: string;
  heroEyebrow: string;
  heroTitle: string;
  heroLead: string;
  socialLinkLead: string;
  socialLinksLabel: string;
  linkedinContact: string;
  officialAccountContact: string;
  wechatContact: string;
  xiaohongshuContact: string;
  phoneContact: string;
  contactLinkPending: string;
  seeSelected: string;
  startConversation: string;
  backToArchive: string;
  backToWorld: string;
  backToIndex: string;
  noPublishedEntries: string;
  practiceEyebrow: string;
  selectedWorks: string;
  selectedWorksDescription: string;
  allProjectsEyebrow: string;
  allProjects: string;
  allProjectsDescription: string;
  viewAllProjects: string;
  closeProjectArchive: string;
  aboutPathsLabel: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutBody: string;
  journalEyebrow: string;
  journalTitle: string;
  journalDescription: string;
  journalFeatured: string;
  journalIndex: string;
  journalPublishedCount: string;
  journalTopics: string;
  journalDevelopmentLabel: string;
  journalAwaiting: string;
  journalEmptyTitle: string;
  journalEmptyBody: string;
  journalNoEntries: string;
  journalPaperHint: string;
  journalBallHint: string;
  journalPaperAlt: string;
  journalPaperInstructions: string;
  journalPaperLoading: string;
  journalPaperError: string;
  journalPaperFlat: string;
  journalPaperHolding: string;
  journalPaperCreased: string;
  journalPaperCrumpled: string;
  journalSourceLabel: string;
  journalEssayLabel: string;
  journalPaperSelected: string;
  journalPaperOpen: string;
  journalPaperBack: string;
  journalArticlePending: string;
  journalOpenOriginal: string;
  journalArticleLoading: string;
  journalArticleLoadError: string;
  journalRead: string;
  journalBack: string;
  journalCollectLink: string;
  openLine: string;
  exploreRoom: string;
  projectTags: string;
  conceptualCaption: string;
  noPublicCover: string;
  overview: string;
  overviewAll: string;
  overviewAria: string;
  themeNavigation: string;
  themeGroup: string;
  selectTheme: string;
  fourThemeIndex: string;
  questionPageTitle: string;
  portfolioMapAria: string;
  privateIndex: string;
  seeProject: string;
  focusTheme: string;
  noThemeCover: string;
  exploreProject: string;
  enterWorld: string;
  worldNavigation: string;
  viewAllTheme: string;
  selectLeafHint: string;
  overviewTitle: string;
  overviewDescription: string;
  currentTheme: string;
  focusAnnouncement: string;
  overviewAnnouncement: string;
  enterRoom: string;
  returnToIndex: string;
  loadingRoom: string;
  roomLoadError: string;
  retry: string;
  loaderForming: string;
  loaderReady: string;
  loaderProgress: string;
  lampBrightness: string;
  turnLampOn: string;
  turnLampOff: string;
  tactileOn: string;
  tactileOff: string;
  closePanel: string;
  musicTitle: string;
  musicBody: string;
  play: string;
  pause: string;
  volume: string;
  audioMissing: string;
  openPlaylist: string;
  playlistMissing: string;
  musicRights: string;
  githubRateLimit: string;
  githubLoading: string;
  githubOpen: string;
  emailContact: string;
  linkedinMissing: string;
  githubRepos: string;
  githubFollowers: string;
  githubTitle: string;
  githubKicker: string;
  musicKicker: string;
  cinemaKicker: string;
  phoneKicker: string;
  portfolioKicker: string;
  resumeEyebrow: string;
  resumeTitle: string;
  experienceLabel: string;
  educationLabel: string;
  selectedWorkLabel: string;
  backToTop: string;
  experienceTitle: string;
  experienceBody: string;
  educationTitle: string;
  educationBody: string;
  selectedWorkTitle: string;
  selectedWorkBody: string;
  openExperience: string;
  openEducation: string;
  browseSelectedWork: string;
  quickReadBack: string;
  shuffleCards: string;
  cinemaBody: string;
  cinemaTitle: string;
  posterFallback: string;
  phoneLinksMissing: string;
  phoneCardReveal: string;
  phoneCardHide: string;
  phoneQrAlt: string;
  phoneSources: string;
  phoneTitle: string;
  phoneBody: string;
  portfolioTitle: string;
  portfolioLoadError: string;
  portfolioLoading: string;
  previousPage: string;
  nextPage: string;
  jumpToPage: string;
  jumpPageSuffix: string;
  themeType: Record<ContentType, string>;
  themeStatus: Record<ContentStatus, string>;
}

const translations: Record<Language, Copy> = {
  en: {
    language: "Language",
    switchToEnglish: "Switch language to English",
    switchToChinese: "切换语言为中文",
    navigation: "Main navigation",
    openNavigation: "Open navigation",
    closeNavigation: "Close navigation",
    navWorlds: "Worlds",
    navWork: "Work",
    navJournal: "Journal",
    navAbout: "About",
    contact: "Contact",
    archiveAria: "Olivia Wong / Four Hearts personal archive",
    heroEyebrow: "Olivia Wong · Tongji University",
    heroTitle: "Olivia Wong.",
    heroLead: "I studied industrial design. Now I’m at Tongji, designing and coding AI products. I’m curious about what technology can do. I care even more about what it’s like to live with it.",
    socialLinkLead: "Write to me about work, a book, or a gig you’ve just been to.",
    socialLinksLabel: "Social and contact links",
    linkedinContact: "Open LinkedIn profile",
    officialAccountContact: "Open WeChat Official Account",
    wechatContact: "Open WeChat contact",
    xiaohongshuContact: "Open Xiaohongshu profile",
    phoneContact: "Call Olivia",
    contactLinkPending: "Link not added yet",
    seeSelected: "See selected work ↓",
    startConversation: "Start a conversation ↗",
    backToArchive: "← Back to archive",
    backToWorld: "Back to world",
    backToIndex: "← Back to Living Index",
    noPublishedEntries: "No published entries for this theme yet.",
    practiceEyebrow: "Highlights",
    selectedWorks: "Selected works",
    selectedWorksDescription: "An AI workbench, a companion robot and three posters tracing a letter’s journey home.",
    allProjectsEyebrow: "Index",
    allProjects: "All projects",
    allProjectsDescription: "Choose a project to see the prototype, research notes or code.",
    viewAllProjects: "Browse all projects",
    closeProjectArchive: "Close project index",
    aboutPathsLabel: "About and archive entries",
    aboutEyebrow: "About me",
    aboutTitle: "AI native, a\u00a0little\u00a0naïve",
    aboutBody: "The factory floor gave each of us a small part of the job. We got used to introducing ourselves by the part we did. Working with AI, I find I can follow an idea further in either direction.\n\nI want to be an AI-native builder who can decide what’s worth making and see it through. I’m still naïve enough to hope technology can be kind to a body that tires, aches and grows old, and to the little time we have.",
    journalEyebrow: "Essays and short fiction",
    journalTitle: "Journal",
    journalDescription: "Some of these pieces began with a question from class or work. A few began with a dream.",
    journalFeatured: "Featured paper",
    journalIndex: "Entry index",
    journalPublishedCount: "Published",
    journalTopics: "Entry topics",
    journalDevelopmentLabel: "Development sample · Not published",
    journalAwaiting: "Journal",
    journalEmptyTitle: "No entries yet",
    journalEmptyBody: "Crumple the paper and let go to watch it unfold.",
    journalNoEntries: "No entries have been published yet.",
    journalPaperHint: "Drag the paper and let go to leave a crease.",
    journalBallHint: "Click a paper ball to read.",
    journalPaperAlt: "A blank, cold-white paper sheet",
    journalPaperInstructions: "Drag to crumple the paper. Release to unfold. Or hold Space or Enter and use the arrow keys. Press Esc to reset.",
    journalPaperLoading: "Unfolding the paper…",
    journalPaperError: "The paper won’t move right now. You can still read the entries.",
    journalPaperFlat: "resting",
    journalPaperHolding: "in hand",
    journalPaperCreased: "creased",
    journalPaperCrumpled: "gathered",
    journalSourceLabel: "WeChat original",
    journalEssayLabel: "Essay",
    journalPaperSelected: "Selected",
    journalPaperOpen: "Unfold",
    journalPaperBack: "Back to papers",
    journalArticlePending: "This piece is available at its original source.",
    journalOpenOriginal: "Open original on WeChat",
    journalArticleLoading: "Opening the page…",
    journalArticleLoadError: "This piece didn’t load. Go back to the journal and try again.",
    journalRead: "Read entry",
    journalBack: "Back to Journal",
    journalCollectLink: "See the collection",
    openLine: "Open line",
    exploreRoom: "Enter the room ↗",
    projectTags: "tags",
    conceptualCaption: "Project illustration",
    noPublicCover: "No public cover yet",
    overview: "← Overview",
    overviewAll: "Overview · 4 themes",
    overviewAria: "Return to the four-theme overview",
    themeNavigation: "Four Hearts theme navigation",
    themeGroup: "Four Hearts themes",
    selectTheme: "Select ",
    fourThemeIndex: "Four Hearts index",
    questionPageTitle: "Research",
    portfolioMapAria: "Four-theme visual index",
    privateIndex: "PRIVATE INDEX",
    seeProject: "View project: ",
    focusTheme: "Focus ",
    noThemeCover: "no public cover",
    exploreProject: "Explore project ↗",
    enterWorld: "Open collection ↗",
    worldNavigation: "Switch themes",
    viewAllTheme: "View all ",
    selectLeafHint: "Choose a leaf to see what’s inside.",
    overviewTitle: "Four Hearts",
    overviewDescription: "My name, 王心蕊, holds four hearts. Here, each one gets a leaf.",
    currentTheme: "Current theme: ",
    focusAnnouncement: " is open. Select the same leaf again to return to the overview.",
    overviewAnnouncement: "Four-theme overview is open.",
    enterRoom: "Enter the room",
    returnToIndex: "Return to Index",
    loadingRoom: "Opening the room",
    roomLoadError: "The room didn’t load. Try again or go straight to the projects.",
    retry: "Retry",
    loaderForming: "FORMING",
    loaderReady: "READY",
    loaderProgress: "Loading progress",
    lampBrightness: "Desk lamp brightness",
    turnLampOn: "Turn desk lamp on",
    turnLampOff: "Turn desk lamp off",
    tactileOn: "Enable tactile lamp feedback",
    tactileOff: "Disable tactile lamp feedback",
    closePanel: "Return to room",
    musicTitle: "Music",
    musicBody: "From the start of term in September until the wind picked up in November, it was almost all shoegaze. The night I saw The Jesus and Mary Chain, they skipped my favourite, “My Little Underground.”",
    play: "▶  Play",
    pause: "⏸  Pause",
    volume: "Volume",
    audioMissing: "No audio is available right now.",
    openPlaylist: "Open the full playlist on NetEase Cloud Music →",
    playlistMissing: "No playlist available.",
    musicRights: "Public playback of copyrighted music requires permission. Your own recordings or licensed tracks are safest.",
    githubRateLimit: "GitHub has paused requests. Please try again later.",
    githubLoading: "Loading GitHub…",
    githubOpen: "Open GitHub profile",
    emailContact: "Email Olivia",
    linkedinMissing: "No LinkedIn profile available.",
    githubRepos: "repositories",
    githubFollowers: "followers",
    githubTitle: "My code",
    githubKicker: "Web · GitHub",
    musicKicker: "Music",
    cinemaKicker: "Cinema",
    phoneKicker: "Contact",
    portfolioKicker: "Portfolio",
    resumeEyebrow: "A quick read",
    resumeTitle: "Résumé",
    experienceLabel: "Internship",
    educationLabel: "Education",
    selectedWorkLabel: "Selected work",
    backToTop: "Back to top ↑",
    experienceTitle: "BioAZ · AI product design internship",
    experienceBody: "Seven projects in one internship, from quotes and reports to search, QA annotation and automated evals.",
    educationTitle: "Tongji University · AI & Data Design",
    educationBody: "I’m a graduate student at Tongji’s College of Design and Innovation. I studied industrial design with a minor in Chinese language and literature.",
    selectedWorkTitle: "Three projects",
    selectedWorkBody: "A workbench for researchers, a robot that learns your knock and a letter home to Chaoshan.",
    openExperience: "View experience",
    openEducation: "Open research notes",
    browseSelectedWork: "Browse selected work",
    quickReadBack: "Back to quick read",
    shuffleCards: "Shuffle the cards",
    cinemaBody: "In my story Blood Sun, an old TV changes channels. The static clears and there’s Yang-Yang from Yi Yi, talking to his grandmother.",
    cinemaTitle: "Film shelf",
    posterFallback: "The nine prints on the wall stand in for the films on this list.",
    phoneLinksMissing: "Link not set",
    phoneCardReveal: "Show QR code",
    phoneCardHide: "Return to app",
    phoneQrAlt: "QR code for",
    phoneSources: "Scan a code with another device to find these accounts.",
    phoneTitle: "Find me",
    phoneBody: "Tap an icon to turn it over. My QR code is on the back.",
    portfolioTitle: "Portfolio · 2022—2026",
    portfolioLoadError: "Could not load the portfolio:",
    portfolioLoading: "Loading portfolio…",
    previousPage: "Previous page",
    nextPage: "Next page",
    jumpToPage: "Go to page ",
    jumpPageSuffix: "",
    themeType: { project: "Project", research: "Research", experiment: "Experiment", object: "Object" },
    themeStatus: { published: "Published", prototype: "Prototype", draft: "Draft", private: "Private" },
  },
  zh: {
    language: "语言",
    switchToEnglish: "Switch language to English",
    switchToChinese: "切换语言为中文",
    navigation: "主导航",
    openNavigation: "展开导航",
    closeNavigation: "收起导航",
    navWorlds: "四个世界",
    navWork: "作品",
    navJournal: "手记",
    navAbout: "关于",
    contact: "联系",
    archiveAria: "王心蕊 / Four Hearts 个人档案",
    heroEyebrow: "王心蕊 · 同济大学",
    heroTitle: "Olivia Wong.",
    heroLead: "我在同济读研，工业设计出身。做 AI 产品，也写代码。我关心技术能做什么，更关心有了它，人会怎样生活。",
    socialLinkLead: "聊工作，聊书，或是聊一场刚散场的演出，都可以写信给我。",
    socialLinksLabel: "社交平台与联系方式",
    linkedinContact: "打开 LinkedIn 主页",
    officialAccountContact: "打开微信公众号",
    wechatContact: "打开微信联系入口",
    xiaohongshuContact: "打开小红书主页",
    phoneContact: "致电 Olivia",
    contactLinkPending: "尚未设置入口",
    seeSelected: "查看精选作品 ↓",
    startConversation: "开始交流 ↗",
    backToArchive: "← 返回档案",
    backToWorld: "返回所在世界",
    backToIndex: "← 返回主题索引",
    noPublishedEntries: "这个主题暂时没有公开内容。",
    practiceEyebrow: "选作",
    selectedWorks: "精选作品",
    selectedWorksDescription: "AI 工作台、陪伴机器人，以及三张跟着侨批回家的海报。",
    allProjectsEyebrow: "作品目录",
    allProjects: "全部项目",
    allProjectsDescription: "选一件作品，看原型、研究记录或源码。",
    viewAllProjects: "浏览全部项目",
    closeProjectArchive: "收起项目索引",
    aboutPathsLabel: "关于与档案入口",
    aboutEyebrow: "关于我",
    aboutTitle: "AI native, a\u00a0little\u00a0naïve",
    aboutBody: "工业时代把一件事分给许多人做。久而久之，我们也习惯了拿一道工序来介绍自己。和 AI 一起做东西的时候，我发觉自己可以往前、往后，都多走几步。\n\n我想成为一个更全能的 AI-native builder，从判断一件事值不值得做，到亲手把它做完。也想留一点天真，相信技术可以体谅一副会累、会疼、会老的身体，和一个人有限的一生。",
    journalEyebrow: "随笔与小说",
    journalTitle: "Journal 手记",
    journalDescription: "有几篇从课上和实习时没想通的事写起。还有几篇，得从一个梦说起。",
    journalFeatured: "一张被拿起的纸",
    journalIndex: "文章索引",
    journalPublishedCount: "已发布",
    journalTopics: "文章主题",
    journalDevelopmentLabel: "开发排版样例 · 尚未发布",
    journalAwaiting: "手记",
    journalEmptyTitle: "还没有公开的手记",
    journalEmptyBody: "这张纸可以揉，松开手就会慢慢摊平。",
    journalNoEntries: "这里还没有公开的文章。",
    journalPaperHint: "按住纸张拖动，松开后会留下折痕。",
    journalBallHint: "点一下纸团，展开阅读。",
    journalPaperAlt: "一张冷白色的空白纸",
    journalPaperInstructions: "按住拖动可以揉纸，松开就会展开。也可以按住空格或回车，用方向键移动。按 Esc 复原。",
    journalPaperLoading: "正在铺开纸张…",
    journalPaperError: "暂时不能揉纸，仍可阅读。",
    journalPaperFlat: "平放",
    journalPaperHolding: "手中",
    journalPaperCreased: "留有折痕",
    journalPaperCrumpled: "揉皱",
    journalSourceLabel: "微信原文",
    journalEssayLabel: "手记",
    journalPaperSelected: "已选中",
    journalPaperOpen: "展开",
    journalPaperBack: "返回纸团",
    journalArticlePending: "这篇暂时只能读原文。",
    journalOpenOriginal: "在微信打开原文",
    journalArticleLoading: "正在展开文章…",
    journalArticleLoadError: "没能打开这篇文章。请返回手记再试一次。",
    journalRead: "阅读文章",
    journalBack: "返回手记",
    journalCollectLink: "看收藏",
    openLine: "保持联系",
    exploreRoom: "进房间 ↗",
    projectTags: "标签",
    conceptualCaption: "项目插画",
    noPublicCover: "暂无公开封面",
    overview: "← 返回概览",
    overviewAll: "概览 · 4 个主题",
    overviewAria: "返回四个主题概览",
    themeNavigation: "Four Hearts 主题导航",
    themeGroup: "Four Hearts 主题",
    selectTheme: "选择 ",
    fourThemeIndex: "四叶草目录",
    questionPageTitle: "研究",
    portfolioMapAria: "四个主题的作品视觉索引",
    privateIndex: "私人索引",
    seeProject: "查看项目：",
    focusTheme: "聚焦 ",
    noThemeCover: "暂无公开封面",
    exploreProject: "查看项目 ↗",
    enterWorld: "打开这组作品 ↗",
    worldNavigation: "切换主题",
    viewAllTheme: "查看全部 ",
    selectLeafHint: "选一片叶子，翻看这一组作品。",
    overviewTitle: "四颗心",
    overviewDescription: "名字里的四颗心，在这里长成了一株四叶草。",
    currentTheme: "当前主题：",
    focusAnnouncement: " 已展开。再次选择该叶片可返回概览。",
    overviewAnnouncement: "四主题概览已打开。",
    enterRoom: "进房间",
    returnToIndex: "返回首页",
    loadingRoom: "正在打开房间",
    roomLoadError: "房间没能打开。你可以再试一次，或直接看作品。",
    retry: "重试",
    loaderForming: "正在成形",
    loaderReady: "已就绪",
    loaderProgress: "载入进度",
    lampBrightness: "台灯亮度",
    turnLampOn: "打开台灯",
    turnLampOff: "关闭台灯",
    tactileOn: "开启台灯机械反馈",
    tactileOff: "关闭台灯机械反馈",
    closePanel: "返回房间",
    musicTitle: "音乐",
    musicBody: "从九月入学到十一月起风，我的耳机里几乎只剩下盯鞋。去听 The Jesus and Mary Chain 那晚，偏偏没听到最喜欢的《My Little Underground》。",
    play: "▶  播放",
    pause: "⏸  暂停",
    volume: "音量",
    audioMissing: "暂时没有可播放的音频。",
    openPlaylist: "在网易云音乐打开完整歌单 →",
    playlistMissing: "暂无歌单。",
    musicRights: "公开播放受版权保护的音乐需要授权。使用自己的录音或已获授权的曲目更稳妥。",
    githubRateLimit: "GitHub 暂时无法显示更多内容，稍后再试。",
    githubLoading: "正在读取 GitHub…",
    githubOpen: "打开 GitHub 主页",
    emailContact: "给 Olivia 发邮件",
    linkedinMissing: "暂无 LinkedIn 主页链接。",
    githubRepos: "个仓库",
    githubFollowers: "位关注者",
    githubTitle: "我的代码",
    githubKicker: "网页 · GitHub",
    musicKicker: "音乐",
    cinemaKicker: "电影",
    phoneKicker: "联系",
    portfolioKicker: "作品集",
    resumeEyebrow: "快速了解",
    resumeTitle: "我的简历",
    experienceLabel: "实习经历",
    educationLabel: "教育经历",
    selectedWorkLabel: "精选作品",
    backToTop: "回到顶部 ↑",
    experienceTitle: "BioAZ · AI 产品设计实习",
    experienceBody: "同一段实习，七项设计工作。从报价、报告到知识库检索、QA 标注和自动化评测。",
    educationTitle: "同济大学 · 人工智能与数据设计",
    educationBody: "我在同济大学设计创意学院读研。本科学工业设计，辅修汉语言文学。",
    selectedWorkTitle: "三件作品",
    selectedWorkBody: "给研究做报价的工作台、记得你敲门节奏的机器人，还有一封从南洋寄回潮汕的家书。",
    openExperience: "查看实习经历",
    openEducation: "展开研究资料",
    browseSelectedWork: "浏览精选作品",
    quickReadBack: "返回快速了解",
    shuffleCards: "拨动作品卡片",
    cinemaBody: "写《血日》时，我让一台老电视换了个台。沙沙声过去，是《一一》里的洋洋在跟婆婆说话。",
    cinemaTitle: "片单",
    posterFallback: "墙上那九幅小画，各替一部电影占了个位子。",
    phoneLinksMissing: "链接待补",
    phoneCardReveal: "查看二维码",
    phoneCardHide: "返回图标",
    phoneQrAlt: "用于联系的二维码",
    phoneSources: "使用另一台设备扫码，找到这些账号。",
    phoneTitle: "找到我",
    phoneBody: "点一下图标，背面有我的二维码。",
    portfolioTitle: "作品集 · 2022—2026",
    portfolioLoadError: "作品集载入失败：",
    portfolioLoading: "正在载入作品集…",
    previousPage: "上一页",
    nextPage: "下一页",
    jumpToPage: "跳到第 ",
    jumpPageSuffix: " 页",
    themeType: { project: "项目", research: "研究", experiment: "实验", object: "物件" },
    themeStatus: { published: "已发布", prototype: "原型", draft: "草稿", private: "私密" },
  },
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  copy: Copy;
}

// Copy edits in Vite can refresh lazy readers before the provider.
const LanguageContext: React.Context<LanguageContextValue | null> =
  import.meta.hot?.data.languageContext ?? createContext<LanguageContextValue | null>(null);
if (import.meta.hot) import.meta.hot.data.languageContext = LanguageContext;
const STORAGE_KEY = "four-hearts-language";

function readLanguage(): Language {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "zh" ? "zh" : "en";
  } catch {
    return "en";
  }
}

export function LanguageProvider({ children }: PropsWithChildren) {
  const [language, setLanguageState] = useState<Language>(readLanguage);
  const setLanguage = useCallback((next: Language) => setLanguageState(next), []);

  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // The switch still works for this session when storage is unavailable.
    }
  }, [language]);

  const value = useMemo(() => ({ language, setLanguage, copy: translations[language] }), [language, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used inside LanguageProvider");
  return value;
}

const chineseThemeText: Record<ThemeId, { label: string; descriptor: string; shortLabel: string; description: string; verb: string; texture: readonly string[] }> = {
  build: { label: "产品设计", descriptor: "AI 产品", shortLabel: "产品原型", description: "一份报价从谁手里来，接下来又交给谁？我沿着一项研究画工作台。", verb: "打开工作台", texture: ["草稿", "核对", "交接", "审阅", "文件"] },
  question: { label: "设计研究", descriptor: "地图与图表", shortLabel: "研究笔记", description: "摊开侨批，先读信封上的地址。要是把这些地址一一标在地图上呢？", verb: "摊开地图", texture: ["地址", "屋脊", "地图", "剖面", "家书"] },
  play: { label: "交互实验", descriptor: "创意编程", shortLabel: "交互实验", description: "让一扇窗起雾，给路过的人留一段声音，或是敲敲门。", verb: "动手试试", texture: ["雾气", "回声", "敲门", "灯光", "停顿"] },
  keep: { label: "收藏", descriptor: "电影与物件", shortLabel: "我的收藏", description: "想再看的电影，想记住的日子。日子收在一盒手绘巧克力里。", verb: "打开收藏", texture: ["镜头", "转场", "片段", "旁白", "重看"] },
};

export function themeText(theme: ThemeId, language: Language) {
  const definition = themeConfig[theme];
  return language === "zh" ? { ...definition, ...chineseThemeText[theme] } : definition;
}

interface ProjectText {
  title: string;
  summary: string;
  worldSummary?: string;
  tags: readonly string[];
}

const projectTextById: Record<string, Record<Language, ProjectText>> = {
  "bioaz-agent-workbench": {
    en: { title: "BioAZ Agent Workbench", summary: "A workbench for quotes and reports, with source retrieval, QA annotations and automated evaluation.", tags: ["AI products", "Agent workflow", "Prototype"] },
    zh: { title: "BioAZ Agent Workbench", summary: "从报价到报告，我参与设计了 AI 工作台、知识库检索、QA 标注和自动化评测。", tags: ["AI 产品", "Agent 工作流", "原型"] },
  },
  healther: {
    en: { title: "Healther", summary: "When was my last checkup? Healther keeps past reports with upcoming reminders, right on your device.", tags: ["Health", "Local-first", "Product system"] },
    zh: { title: "Healther", summary: "上一次检查是哪天，报告收在哪儿？我把提醒和历次记录放在一起，资料优先存在自己的设备上。", tags: ["健康", "本地优先", "产品系统"] },
  },
  "meow-gallery": {
    en: { title: "meow gallery", summary: "Another Domi lives on my desktop. Pop a bubble to hear her meow.", tags: ["Desktop pet", "Cat", "Creative technology"] },
    zh: { title: "meow gallery", summary: "桌面上还有一只多米。戳破一个泡泡，听它喵一声。", tags: ["桌面宠物", "猫", "创意技术"] },
  },
  "knock-knock": {
    en: { title: "KNOCK KNOCK", summary: "A companion robot with no face. Knock twice. The next time you meet, it goes first, in your rhythm.", tags: ["Sound & light", "Interaction", "Companion robot"] },
    zh: { title: "KNOCK KNOCK", summary: "一只没有五官的陪伴机器人。你敲两下，下回见面，轮到它照着你的节奏先敲。", tags: ["声光设计", "交互", "陪伴机器人"] },
  },
  "zhang-zao": {
    en: { title: "Zhang Zao / Two Sides of a Mirror", summary: "I mapped the classical images in Zhang Zao’s poems, following them into the everyday scenes of his own time.", worldSummary: "Classical images in Zhang Zao’s poems, mapped.", tags: ["Data visualization", "Research", "Culture"] },
    zh: { title: "张枣 / 镜子的两面", summary: "我把张枣诗里的古典意象标出来，看看它们落在了怎样的现代生活里。", worldSummary: "张枣诗里的镜子，映着哪些旧时的意象？", tags: ["数据可视化", "研究", "文化"] },
  },
  qiaopi: {
    en: { title: "Letters on the Tide", summary: "A letter and money for home. Yu Yaqian and I traced their route from Southeast Asia to Chaoshan in three posters.", worldSummary: "A letter and a remittance travel home to Chaoshan.", tags: ["Data story", "Archive", "Geography"] },
    zh: { title: "潮来有信", summary: "家书和家用，同封寄出。我和于亚倩用三张海报画出侨批从南洋回潮汕的路。", worldSummary: "从南洋寄回潮汕的家书和家用。", tags: ["数据叙事", "档案", "地理"] },
  },
  peekaboo: {
    en: { title: "PEEKABOO", summary: "How long does the last child stay in hiding? A two-minute animated film inspired by Yuan Zhesheng’s short story 《寂寞的游戏》.", tags: ["Animation", "Literary adaptation", "Blender", "Interactive film site"] },
    zh: { title: "寂寞的游戏", summary: "捉迷藏，最后一个人要躲到几时？受袁哲生同名小说启发的两分钟独立动画短片。", tags: ["独立动画", "文学改编", "Blender", "交互网页"] },
  },
  "zhenru-temple": {
    en: { title: "Zhenru Temple", summary: "While modelling Zhenru Temple, I couldn’t line up the inside peak with the ridge outside. I went back to the restoration drawings.", tags: ["Architectural history", "Archival research", "3D modeling"] },
    zh: { title: "真如寺", summary: "给真如寺大殿建模时，殿里的顶心怎么也对不上屋脊。我翻回了修缮时画的那张剖面图。", tags: ["建筑史", "档案研究", "3D 建模"] },
  },
  "so-shaped": {
    en: { title: "Sown & Shaped", summary: "A concept shop where you can trace a household object all the way back to a plant grown in Pingdu.", tags: ["Independent store", "Brand", "E-commerce"] },
    zh: { title: "Sown & Shaped", summary: "在这间概念商店里，沿着一件日用品往回找，能找到平渡地里长的植物。", tags: ["独立站", "品牌", "线上商店"] },
  },
  "gama-qgis": {
    en: { title: "Gamma QGIS", summary: "I mapped Daxue Road in QGIS and used Grasshopper to simulate how people might walk along it.", tags: ["University Road", "Grasshopper", "Street agents"] },
    zh: { title: "伽马 QGIS", summary: "把大学路画进 QGIS，再用 Grasshopper 模拟行人走过这条街。", tags: ["大学路", "Grasshopper", "街道智能体"] },
  },
  glassaha: {
    en: { title: "glassaha", summary: "A browser experiment in how much of the view comes through a pane of frosted glass.", tags: ["Frontend", "Frosted glass", "Visual experiment"] },
    zh: { title: "glassaha", summary: "隔着毛玻璃，还能看清窗外多少？我在网页上试了几种透光的办法。", tags: ["前端实验", "雾面玻璃", "视觉设计"] },
  },
  "psychologist-cafe": {
    en: { title: "Philosopher’s Café", summary: "Twelve minutes left on my lunch break. Why am I reaching for my phone? I passed the question around a café table.", tags: ["AI", "Dialogue", "Sources"] },
    zh: { title: "在场 · 存在主义咖啡馆", summary: "午休还剩十二分钟，手怎么又摸到了手机？我把同一个问题沿着咖啡桌传了一圈。", tags: ["AI", "对话", "溯源"] },
  },
  yugo: {
    en: { title: "YuGo", summary: "A Mandarin practice prototype for children with developmental language disorder and their families. Move a card and the bird flies the other way.", tags: ["DLD", "Mandarin", "Family"] },
    zh: { title: "语果 YuGo", summary: "为有发展性语言障碍的孩子和家人做的普通话共练原型。挪一张图卡，小鸟就换个方向飞。", tags: ["DLD", "语言设计", "亲子共练"] },
  },
  "street-stall": {
    en: { title: "Street Stall", summary: "Run a street food stand. Spread batter, toss rice or draw in hot sugar. The speed of your hand changes what you serve.", tags: ["Game", "Gesture", "Simulation"] },
    zh: { title: "摊上点事儿", summary: "一条可以亲自出摊的小吃街。摊糊、颠锅、画糖画，手上的轻重和快慢都算数。", tags: ["小游戏", "手势", "模拟经营"] },
  },
  "a-dream": {
    en: { title: "A Dream on Record", summary: "I was the wife. I opened a door and became a distant relative. Pick a line from my story to enter the film at that moment.", tags: ["Animation", "Fiction", "Sound"] },
    zh: { title: "记一场梦", summary: "刚才我还是妻子，推开门却成了远房亲戚。我把写下的梦做成动画，点一句原文就能从那里看起。", tags: ["原创动画", "小说", "声音"] },
  },
  "motion-studies": {
    en: { title: "Motion Studies", summary: "Echo, a 40-second study of a handoff. At 33.54 seconds the phone and watch are both holding the same blue dot.", tags: ["Motion", "Timing", "Interaction"] },
    zh: { title: "动效实验", summary: "《呼应》记录手机与手表交接的 40 秒。停在 33.54 秒，看两块屏幕如何同时接住一个蓝点。", tags: ["动效", "时序", "交互"] },
  },
  "a-box-of-days": {
    en: { title: "A Box of Days", summary: "I drew a box of chocolates, one for each day. Unwrap one and write about your day inside the wrapper.", tags: ["Calendar", "Drawing", "PWA"] },
    zh: { title: "一盒日子", summary: "我画了一盒巧克力，一天拆一颗。糖纸里头，可以记下这一天的事。", tags: ["日历", "手绘", "PWA"] },
  },
  "memo-garden": {
    en: { title: "MEMO Garden", summary: "Two people walk down the same street at different times. One leaves a recording for the other to find.", tags: ["Sound", "Mini program", "Hardware"] },
    zh: { title: "MEMO Garden · 声景漫游", summary: "两个人先后走过同一条街。前一个人留下的一小段录音，后一个人能听见。", tags: ["声音", "小程序", "硬件"] },
  },
  "activity-atlas": {
    en: { title: "Activity Atlas", summary: "A class exercise at Tongji. I used a simulated day to work out what I’d need to ask a real person.", tags: ["User research", "Simulation"] },
    zh: { title: "行为显微镜", summary: "同济用户研究课的练习。用模拟的一天推想人们会需要什么，再留给访谈去求证。", tags: ["用户研究", "活动模拟"] },
  },
  "olivia-skills": {
    en: { title: "Olivia Skills", summary: "Two tools I made for my slides. One draws loose orange-red lines, the other lays out research figures.", tags: ["Creative tools", "Editorial design"] },
    zh: { title: "Olivia Skills", summary: "我把做幻灯片时常用的两套办法写成了工具，一套画橘红色的鼠绘涂鸦，一套排研究图表。", tags: ["创作工具", "编辑设计"] },
  },
  "film-shelf": {
    en: { title: "Film shelf", summary: "Nine films by David Lynch, Edward Yang and Hou Hsiao-hsien.", tags: ["Cinema", "Film notes", "Room object"] },
    zh: { title: "Film shelf / 片单", summary: "我重看的九部电影。导演是林奇、杨德昌和侯孝贤。", tags: ["电影", "观影笔记", "房间物件"] },
  },
};

const linkLabels: Record<string, Record<Language, string>> = {
  进入放映室: { zh: "进入放映室", en: "Watch here" },
  接着讲: { zh: "接着讲", en: "Take turns" },
  试拼故事: { zh: "试拼故事", en: "Try the story builder" },
  看设计展板: { zh: "看设计展板", en: "View the poster" },
  去摆摊: { zh: "去摆摊", en: "Play the game" },
  "报告源码": { en: "Report code", zh: "报告源码" },
  "报价源码": { en: "Quote code", zh: "报价源码" },
  "报告原型": { en: "Report demo", zh: "报告原型" },
  "邀请函": { en: "Invitation", zh: "邀请函" },
  "打开原型": { en: "Open prototype", zh: "打开原型" },
  "原作放映室": { en: "Film website", zh: "原作放映室" },
  "打开作品": { en: "View project", zh: "打开作品" },
  "打开研究": { en: "View research", zh: "打开研究" },
};

export function projectText(entry: ArchiveEntry, language: Language) {
  const localized = projectTextById[entry.id]?.[language];
  return {
    title: localized?.title ?? entry.title,
    summary: localized?.summary ?? entry.summary,
    worldSummary: localized?.worldSummary,
    tags: localized?.tags ?? entry.tags,
    type: translations[language].themeType[entry.type],
    status: translations[language].themeStatus[entry.status],
    links: entry.links.map((link) => linkLabels[link.label]?.[language] ?? link.label),
  };
}

const englishSections: Partial<Record<HotspotId, Section>> = {
  laptop: { kicker: "Macintosh", title: "Projects on this Mac", body: "Open a desktop icon to try a project or look through the code." },
  phone: { kicker: "Contact", title: "Find me", body: "Tap an icon to turn it over. My QR code is on the back." },
  portfolio: { kicker: "Portfolio", title: "My portfolio", body: "Browse the pages here or save the PDF for later." },
  shelf: { kicker: "Reading", title: "On my shelf", body: "If you’ve been looking for The Poetics of Space in literature, try the phenomenology shelf. I put it next to Being and Time." },
  camera: { kicker: "Photography", title: "Photo album", body: "The album is still empty." },
  board: { kicker: "About", title: "Olivia Wong", body: "I study AI and Data Design at Tongji. During a lecture by Pieter Desmet, I was too nervous to ask my question in English. Then I took the group photo, and somehow it was easy to ask him after that." },
  marshall: { kicker: "Music", title: "In my headphones", body: "From the start of term in September until the wind picked up in November, it was almost all shoegaze. The night I saw The Jesus and Mary Chain, they skipped my favourite, “My Little Underground.”" },
  posters: { kicker: "Cinema", title: "On the wall", body: "In my story Blood Sun, an old TV changes channels. The static clears and there’s Yang-Yang from Yi Yi, talking to his grandmother." },
  domi: { kicker: "Domi", title: "Domi", body: "I’m Domi. I live with Olivia. Who do you want to hear about first, her or me?" },
  sketchbook: { kicker: "Sketchbook", title: "Sketchbook", body: "Original portraits, blue-ink studies and project diagrams." },
  materials: { kicker: "Materials", title: "Six samples", body: "Aluminium, oak, plastic, wool, frosted glass and glazed ceramic. Under the same lamp, the edge of the aluminium glints. The wool seems to soak up the light." },
  whiteboard: { kicker: "Research", title: "On the whiteboard", body: "How many people can you name from a single letter home? Stand inside Zhenru Temple’s main hall and look up. Which roof are you looking at?" },
};

const englishHotspots: Record<HotspotId, { label: string; blurb: string }> = {
  laptop: { label: "Macintosh", blurb: "Projects and source code" },
  phone: { label: "Phone", blurb: "WeChat, Xiaohongshu and NetEase Music" },
  portfolio: { label: "Portfolio", blurb: "Browse or download the PDF" },
  shelf: { label: "Bookshelf", blurb: "A reading list with a few notes" },
  camera: { label: "Camera", blurb: "Leaf through the photo album" },
  board: { label: "Corkboard", blurb: "About Olivia" },
  marshall: { label: "Speaker", blurb: "What I listen to" },
  posters: { label: "Film wall", blurb: "Three directors, nine films" },
  domi: { label: "Domi", blurb: "Talk to my cat" },
  sketchbook: { label: "Sketchbook", blurb: "Turn the pages" },
  materials: { label: "Materials", blurb: "Six samples under one lamp" },
  whiteboard: { label: "Whiteboard", blurb: "Research projects" },
  window: { label: "Window", blurb: "glassaha · Wipe the mist from the glass" },
  lamp: { label: "Desk lamp", blurb: "Adjust the light" },
};

export function sectionText(id: HotspotId, language: Language) {
  const base = content[id];
  if (language === "en") return { ...base, ...englishSections[id] };
  return base;
}

export function hotspotText(id: HotspotId, language: Language, fallback: { label: string; blurb: string }) {
  return language === "en" ? englishHotspots[id] : fallback;
}

export function collectionText(collection: Collection, language: Language) {
  const labels: Record<Collection, Record<Language, string>> = {
    work: { en: "Work", zh: "作品" },
    research: { en: "Research", zh: "研究" },
    make: { en: "Make", zh: "创作" },
    journal: { en: "Journal", zh: "手记" },
  };
  return labels[collection][language];
}

const englishPhoneApps: Record<string, string> = {
  wechat: "WeChat",
  xiaohongshu: "Xiaohongshu",
  netease: "NetEase Cloud Music",
};

export function phoneAppText(id: string, fallback: string, language: Language) {
  return language === "en" ? englishPhoneApps[id] ?? fallback : fallback;
}

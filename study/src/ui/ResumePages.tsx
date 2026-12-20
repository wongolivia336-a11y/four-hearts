import { CONTACT_EMAIL, GITHUB_USER } from "../data/links";
import { useLanguage } from "../i18n";
import { tactileFeedback } from "../interaction/tactile";
import { PlateReader } from "./PlateReader";
import { useReaderState } from "./useReaderState";
import "./ResumePages.css";

const original = "/visuals/resume/wang-xinrui.png";

export function ResumeSheet() {
  return <span className="resume-sheets" aria-hidden="true">
    <img width="595" height="842" src={original} alt="" draggable={false} />
  </span>;
}

export function ResumePages() {
  const { language } = useLanguage();
  const zh = language === "zh";
  const [viewing, setViewing] = useReaderState<boolean>("resumePage");
  const title = zh ? "王心蕊 · 中文简历" : "Olivia Wong · Résumé in Chinese";

  return (
    <div className="desk-resume">
      <div className="resume-intro">
        <div>
          <strong>{zh ? "AI 产品经理、体验设计、Design Engineer" : "AI Product Manager, Experience Designer, Design Engineer"}</strong>
          <p>{zh ? "同济大学 · 人工智能与数据设计硕士在读" : "Master’s student in AI & Data Design at Tongji University"}</p>
          <p>{zh ? "上海 · 每周可实习 3–4 天" : "Shanghai · Available 3–4 days a week"}</p>
          <div className="resume-links">
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <a href={`https://github.com/${GITHUB_USER}`} target="_blank" rel="noreferrer">GitHub ↗</a>
          </div>
        </div>
        <button className="resume-original" type="button" aria-haspopup="dialog" data-cursor="zoom"
          aria-label={zh ? "全屏查看中文简历原图" : "View the original Chinese résumé full screen"}
          onClick={() => { tactileFeedback("paper"); setViewing(true); }}>
          <img src={original} alt="" width="595" height="842" draggable={false} />
          <span>{zh ? "查看原图" : "Original"} ↗</span>
        </button>
      </div>
      <section>
        <h3>{zh ? "个人介绍" : "About me"}</h3>
        <p>{zh
          ? "设计背景，喜欢技术，热衷于做产品。从工业设计、汉语言文学到人工智能与数据设计，我一直享受在不同学科之间寻找联系的过程。我喜欢从混乱中梳理出秩序，尤其着迷于 AI 产品中那些尚未定型的部分。如何将充满不确定性的技术，转化为自然、稳定、值得信赖的体验，是我一直在思考和实践的事。对世界保持好奇，也习惯用作品回应自己的好奇心。"
          : "I come from design, love technology and enjoy making products. From industrial design and Chinese literature to AI and data design, I’ve always enjoyed finding connections across disciplines. I’m drawn to the parts of AI products that are still taking shape. Much of my work starts with a question. How do we give people a natural, dependable experience with a technology that can be unpredictable? I like to follow my curiosity by making things."}</p>
      </section>
      <section>
        <h3>{zh ? "实习经历" : "Experience"}</h3>
        <h4>{zh ? "BioAZ 生智数科 · 产品设计实习生" : "BioAZ · Product Design Intern"} <small>2026.04 – 2026.11</small></h4>
        <p>{zh
          ? "参与定义医药研发外包企业（CRO）的智能体工作台，梳理询价、报告撰写和审核流程，开发交互原型。团队交付定制版后，继续参与通用版设计与内测。"
          : "I helped define an agent workbench for contract research organizations, mapped quotation, report writing and review workflows, and built interactive prototypes. After the team delivered a custom version, I contributed to design and beta testing for the general release."}</p>
        <p><strong>{zh ? "工作区设计" : "Workspace design"}</strong> {zh
          ? "同一项研究的报价和报告散落在不同助手的对话里。我参与将工作区改为按项目组织。审核人从收件箱打开待办，先看到待审报告，点击右侧 AI 标记的问题就能定位到原文。"
          : "Quotes and reports for a single study were scattered across assistant conversations. I helped reorganize the workspace by project. Reviewers could open a report from their inbox and select an AI flag on the right to locate the corresponding passage."}</p>
        <p><strong>{zh ? "报价确认" : "Quote review"}</strong> {zh
          ? "模型提取委托条件，代码按规则计价。考虑到商务人员常要比较方案，我提出将勾选的参数暂存在输入框，发送后再更新台账。每笔费用可追溯到原始参数，便于核对共用采样是否重复收费。"
          : "The model extracted the request parameters and code applied the pricing rules. To let the commercial team compare options, I proposed keeping edits in the composer until submission. Reviewers could trace each charge back to its parameters and check for duplicate sampling fees."}</p>
        <p><strong>{zh ? "评测与验收" : "Evaluation and acceptance testing"}</strong> {zh
          ? "与团队编写知识库评测题和参考答案，将结论正确性与引文支持度分开核验。参与梳理报价、报告与审核中的 9 种确认场景，和研发统一确认卡的状态与操作，逐项对照原型验收。"
          : "I helped write knowledge-base test questions and reference answers, checking answer accuracy and citation support separately. Across nine confirmation scenarios, including quotes and report reviews, I worked with engineers to agree on states and actions and checked the implementation against the prototype."}</p>
      </section>
      <section>
        <h3>{zh ? "个人项目" : "Independent project"}</h3>
        <h4>{zh ? "在场 · 存在主义咖啡馆" : "Philosopher’s Café"}</h4>
        <p>{zh
          ? "我喜欢咖啡馆里随时能开始的哲学讨论。读完大部头之前，也可以先问“为什么我一闲下来就自责？”转动圆桌，听五位哲学家从不同角度回答。"
          : "I wanted to recreate the ease of starting a philosophical conversation in a café. Before finishing a whole book, you can ask why you feel guilty whenever you take a break. Turn the table to hear five philosophers approach the question from different angles."}</p>
        <p><strong>{zh ? "原文查证" : "Source checks"}</strong> {zh
          ? "用户追问“这是他的原话吗？”时，系统回查上轮实际引用的资料。点开回答下方的书本图标，就能看到哪些内容来自原著、哪些是编辑导读，还可以打开对应版本核对 AI 的解读。"
          : "Follow-up questions about a quotation use the sources cited in the previous turn. A book icon reveals passages from the original text and editorial notes, with links to the relevant edition."}</p>
        <p><strong>{zh ? "检索与重排" : "Retrieval and reranking"}</strong> {zh
          ? "用 RAG 从概念札记和 2,663 段德文原著中检索相关资料。实现可选的重排，只发送问题与候选片段，排除手记和历史回答。请求超过 2.2 秒时，系统改用本地排序继续对话。"
          : "Retrieval draws on concept notes and 2,663 passages from German originals. Optional reranking receives only the question and candidate passages. If the request takes longer than 2.2 seconds, local ranking takes over."}</p>
        <p><strong>{zh ? "回归评测" : "Regression tests"}</strong> {zh
          ? "搭建测试框架，回放换座和追问，检查引用是否来自本轮候选。固定索引测试 16 道首问，开启本地 BGE 语义排序后，选材符合预期的题数从 5 道增至 9 道。"
          : "I built scripts to replay changes of speaker and follow-up questions and to check citations against each turn’s candidates. On a fixed index of 16 opening questions, local BGE semantic ranking increased the number with the expected source selection from 5 to 9."}</p>
      </section>
      <section>
        <h3>{zh ? "设计开发" : "Design engineering"}</h3>
        <h4>{zh ? "Four Hearts · 个人网站设计与开发" : "Four Hearts · Personal website"}</h4>
        <p>{zh
          ? "给想快速看作品的人做了一份平面目录，也给愿意慢慢逛的人留了一间三维书房。目录独立加载，无需等待三维场景。用 React、TypeScript 和 Three.js 实现两种浏览路径。访客打开书房音箱后，走动时音乐继续播放，点开作品视频时自动暂停。"
          : "I built a flat index for a quick look at my work and a 3D study for slower exploration. The index loads independently of the scene. I used React, TypeScript and Three.js for both paths. Music in the study keeps playing as you move around and pauses when you open a project video."}</p>
      </section>
      <section>
        <h3>{zh ? "教育背景" : "Education"}</h3>
        <h4>{zh ? "同济大学 · 人工智能与数据设计硕士" : "Tongji University · AI & Data Design, master’s"} <small>2026.09 – 2029</small></h4>
        <p>{zh ? "初试、综合成绩第 1" : "Ranked first in both the entrance exam and the overall assessment."}</p>
        <h4>{zh ? "华侨大学 · 工业设计，辅修汉语言文学" : "Huaqiao University · Industrial Design, minor in Chinese Language and Literature"} <small>2022.09 – 2026.06</small></h4>
      </section>
      <section>
        <h3>{zh ? "技能" : "Skills"}</h3>
        <p>{zh ? "需求分析、业务流程、模型评测、Figma 交互原型与设计系统" : "Requirements analysis, workflow design, model evaluation, Figma prototypes and design systems"}</p>
        <p>React, TypeScript, Next.js, Three.js, Claude Code, Codex</p>
      </section>
      <section>
        <h3>{zh ? "荣誉与语言" : "Honors and languages"}</h3>
        <p>{zh ? "米兰设计周、未来设计师 NCDA、全国 3D 数字化创新大赛省级一等奖。国家奖学金，2023、2024 连续两年。大学英语六级 571 分、四级 624 分。" : "Provincial first prizes at Milan Design Week, NCDA and the National 3D Digital Innovation Design Competition. National Scholarship in 2023 and 2024. CET-6 571, CET-4 624."}</p>
      </section>
      {viewing !== null && (
        <PlateReader title={title} description={title} back={zh ? "返回简历" : "Résumé"}
          folio="1 / 1" full={original} aspectRatio="595 / 842"
          crop={{ x: .5, y: 0, level: 0 }} close={() => setViewing(null)} />
      )}
    </div>
  );
}

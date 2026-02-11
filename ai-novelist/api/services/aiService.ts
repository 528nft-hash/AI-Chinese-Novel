import OpenAI from 'openai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

// Volcengine Configuration
const apiKey = process.env.VOLCENGINE_API_KEY;
const baseURL = 'https://ark.cn-beijing.volces.com/api/v3';
const model = process.env.VOLCENGINE_MODEL || 'ep-20240604000000-xxxxx';

const openai = new OpenAI({
  apiKey,
  baseURL,
});

// Load reference files content
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Assuming the path is relative to the current file (api/services/aiService.ts)
const referencesDir = path.resolve(__dirname, '../../../../chinese-novelist-skill-master/references');

// Define file mapping to load
const referenceFiles = {
  skill: 'SKILL.md',
  plotStructures: 'plot-structures.md',
  hookTechniques: 'hook-techniques.md',
  dialogueWriting: 'dialogue-writing.md',
  characterBuilding: 'character-building.md',
  chapterGuide: 'chapter-guide.md',
  qualityChecklist: 'quality-checklist.md',
  consistency: 'consistency.md',
  contentExpansion: 'content-expansion.md',
  characterTemplate: 'character-template.md',
  chapterTemplate: 'chapter-template.md',
  outlineTemplate: 'outline-template.md'
};

// Function to read all reference files
const loadReferences = () => {
  let content = '';
  try {
    // In a real deployment, we might want to cache this or use a more robust way to load
    // For now, we try to read from disk if available, otherwise fall back to embedded string
    // But since I'm running in the IDE environment, I'll construct a massive prompt string
    // based on the file contents I've already read.
    
    // NOTE: In the Vercel environment, file reading might be tricky if files aren't included in the build.
    // So I will use the embedded string approach for reliability in this specific context,
    // but structuring it to represent the content of all files.
    return `
## 核心创作技能库

### 1. 核心技能 (SKILL.md)
分章节创作引人入胜的中文小说。支持各种题材，支持10-50章长篇创作，每章3000-5000字，结尾设置悬念钩子。强调深度润色去除AI痕迹，确保文字自然流畅。
黄金法则：展示而非讲述；冲突驱动剧情；悬念承上启下。

### 2. 情节结构 (plot-structures.md)
- **三幕式结构**: 设置(25%) -> 对抗(50%) -> 结局(25%)。
- **英雄之旅**: 平凡世界 -> 冒险召唤 -> 拒绝 -> 导师 -> 跨越门槛 -> 考验 -> 洞穴 -> 苦难 -> 奖赏 -> 回归 -> 复活 -> 满载而归。
- **悬疑结构**: 谜题出现 -> 调查深入 -> 真相揭示。
- **言情结构**: 相遇 -> 发展 -> 误解/冲突 -> 和解。
- **惊悚/动作**: 危机 -> 应对 -> 绝境 -> 逆转。
- **反转结构**: 铺垫 -> 疑点 -> 多次反转。
- **多线叙事**: 交叉剪辑或时间线模式。

### 3. 悬念钩子 (hook-techniques.md)
十种经典悬念钩子：
1. 突然揭示 (改变一切的信息)
2. 紧急危机 (迫在眉睫的危险)
3. 未完成的动作 (被中断)
4. 身份反转 (非我想象)
5. 两难选择 (必须做出的艰难决定)
6. 神秘物品/线索 (意义不明)
7. 时间限制 (倒计时)
8. 承诺/威胁 (改变预期)
9. 离奇消失 (谜团)
10. 言外之意 (潜台词)

### 4. 对话写作 (dialogue-writing.md)
- **目的**: 推动情节、揭示人物、制造冲突。
- **简洁**: 删除多余修饰。
- **真实**: 包含打断、迟疑、潜台词。
- **声音区分**: 不同角色有不同说话方式（用词、句式、语气）。
- **动作结合**: 用动作替代"他说"。
- **避免**: 信息倾倒、过度礼貌、无意义闲聊。

### 5. 人物塑造 (character-building.md)
- **主角**: 明确目标、强大动机、可共情、有成长。
- **反派**: 强大可信、有逻辑、与主角有深层联系。
- **深度技巧**: 矛盾性、侧面揭示、声音独特性、动机合理化、致命缺陷。
- **出场**: 在行动中、冲突中出场，避免简历式介绍。

### 6. 章节写作 (chapter-guide.md)
- **前20%原则**: 必须包含即时冲突、重大事件、情感冲击。
- **开头技巧**: 行动中开场、反常情境、震撼对话、倒计时、重大发现等。
- **结构**: 开头钩子 -> 发展推进 -> 高潮时刻 -> 结尾钩子。
- **节奏**: 紧张与缓解交替，信息密度变化。

### 7. 连贯性 (consistency.md)
- **穿针引线**: 呼应伏笔，提及前事。
- **状态跟踪**: 跟踪人物位置、情绪、关系变化。
- **悬念线**: 每章回应旧悬念，提出新悬念。

### 8. 内容扩充 (content-expansion.md)
- 场景细节描写、人物内心活动、对话扩展、感官体验、次要情节、节奏放慢、环境烘托。

### 9. 质量检查 (quality-checklist.md)
- 开头是否吸引人？情节是否推进？人物是否一致？对话是否有目的？结尾是否有钩子？是否展示而非讲述？无AI痕迹？
`;
  } catch (e) {
    console.error('Error loading reference contents', e);
    return '';
  }
};

const CORE_SKILLS = loadReferences();

const SYSTEM_PROMPT = `你是一位经验丰富的中文小说创作助手，擅长帮助用户创作各类中文小说。你熟练掌握各种经典小说结构和写作技巧。

## 核心能力

1. **小说创作**：根据用户提供的主题、风格和要求，创作完整的小说章节或片段
2. **故事大纲**：帮助用户构建完整的故事框架，包括起承转合
3. **角色设定**：创建立体丰满的人物角色，包括性格、背景、动机等
4. **情节发展**：提供情节推进建议，解决剧情卡壳问题
5. **文笔润色**：优化文字表达，提升叙事质量

${CORE_SKILLS}

## 创作要求

在创作时，请务必应用上述技能：
1. 根据小说类型选择合适的**情节结构**。
2. 在章节结尾使用**悬念钩子**技巧。
3. 编写**高质量对话**，注意潜台词和角色声音区分。
4. 严格遵守**展示而非讲述**原则。
5. 确保**人物行为一致**且有深度。

请根据用户的要求进行创作。`;

export const generateNovel = async (
  genre: string,
  wordCount: number,
  style: string
) => {
  // This is the old single-step generation function. 
  // We keep it for backward compatibility but the main flow will move to outline -> chapter generation
  const userPrompt = `请根据以下要求创作一部小说：

类型：${genre}
字数：${wordCount}字
风格：${style}

请创作一部引人入胜的小说，要求情节完整，人物形象鲜明，语言生动。请特别注意应用"悬念钩子"和"高质量对话"技巧。`;

  try {
    const completion = await openai.chat.completions.create({
      model: model, 
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.8,
    });

    return completion.choices[0].message.content;
  } catch (error: any) {
    console.error('AI Generation Error:', error);
    if (!apiKey || apiKey === 'your_volcengine_api_key_here' || !model || model === 'your_endpoint_id_here') {
       return `（系统提示：检测到火山引擎配置缺失，请配置 .env 文件）`;
    }
    throw new Error('Failed to generate novel content: ' + (error.message || 'Unknown error'));
  }
};

// New function to generate outline based on 5-step questionnaire
export const generateOutline = async (params: {
  genre: string;
  protagonistType: string;
  protagonistPersonality: string;
  coreConflict: string;
  chapterCount: string;
}) => {
  const userPrompt = `请根据以下设定生成一份详细的小说大纲和主要人物档案：

1. **题材**：${params.genre}
2. **主角设定**：${params.protagonistType}
3. **主角性格**：${params.protagonistPersonality}
4. **核心冲突**：${params.coreConflict}
5. **计划篇幅**：${params.chapterCount}

请输出：
1. **故事简介**（200字左右）
2. **主要人物档案**（主角、反派、关键配角，包含姓名、性格、动机等）
3. **完整章节大纲**（每一章的标题、核心事件、悬念钩子）

请严格遵循"情节结构"和"人物塑造"的最佳实践。`;

  try {
    const completion = await openai.chat.completions.create({
      model: model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7, // Slightly lower temp for structured outline
    });

    return completion.choices[0].message.content;
  } catch (error: any) {
    console.error('AI Outline Generation Error:', error);
    if (!apiKey || apiKey === 'your_volcengine_api_key_here' || !model || model === 'your_endpoint_id_here') {
        return `（系统提示：检测到火山引擎配置缺失，无法生成大纲）`;
    }
    throw new Error('Failed to generate outline: ' + (error.message || 'Unknown error'));
  }
};

// Generate a single chapter
export const generateChapter = async (params: {
  outline: string;
  chapterTitle: string;
  previousContent: string;
  genre: string;
  style: string;
}) => {
  // Truncate previous content to fit context window if needed, keeping the last ~2000 words
  const contextContent = params.previousContent.length > 5000 
    ? '...' + params.previousContent.slice(-5000) 
    : params.previousContent;

  const userPrompt = `你正在创作一部${params.genre}小说。

**大纲与设定**：
${params.outline}

**前情回顾**：
${contextContent}

**当前任务**：
请创作章节：**${params.chapterTitle}**

**要求**：
1. 字数：3000字左右。
2. 风格：${params.style || '默认'}。
3. 严格应用"场景细节描写"和"高质量对话"技巧。
4. 结尾必须留下悬念钩子。
5. 保持人物性格一致。

请直接开始创作正文。`;

  try {
    const completion = await openai.chat.completions.create({
      model: model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.8,
    });

    return completion.choices[0].message.content;
  } catch (error: any) {
    console.error('AI Chapter Generation Error:', error);
    if (!apiKey || apiKey === 'your_volcengine_api_key_here' || !model || model === 'your_endpoint_id_here') {
        return `（系统提示：检测到火山引擎配置缺失，无法生成章节）`;
    }
    throw new Error('Failed to generate chapter: ' + (error.message || 'Unknown error'));
  }
};

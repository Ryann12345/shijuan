import { AIConfig } from '../types';

const CONFIG_KEY = 'grading_assistant_ai_config';

const defaultConfig: AIConfig = {
  provider: 'custom',
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-3.5-turbo',
};

export const loadAIConfig = (): AIConfig => {
  const saved = localStorage.getItem(CONFIG_KEY);
  if (saved) {
    try {
      return { ...defaultConfig, ...JSON.parse(saved) };
    } catch {
      return defaultConfig;
    }
  }
  return defaultConfig;
};

export const saveAIConfig = (config: Partial<AIConfig>): void => {
  const current = loadAIConfig();
  const updated = { ...current, ...config };
  localStorage.setItem(CONFIG_KEY, JSON.stringify(updated));
};

export const callAI = async (
  systemPrompt: string,
  userMessage: string,
  config: AIConfig
): Promise<string> => {
  if (!config.apiKey) {
    throw new Error('未配置 AI API Key，请先在右上角设置中配置');
  }

  const baseUrl = config.baseUrl || 'https://api.openai.com/v1';
  const url = `${baseUrl}/chat/completions`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `API请求失败: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
};

export const getShortAnswerFeedback = async (
  question: string,
  correctAnswer: string,
  studentAnswer: string,
  maxScore: number,
  config: AIConfig
): Promise<{ score: number; feedback: string; deductedPoints: string }> => {
  const systemPrompt = `你是一个严格但公正的评卷老师。请根据标准答案给学生的简答题打分，满分${maxScore}分。

请以JSON格式输出结果，包含以下字段：
- score: 数字类型，表示学生的得分（0到${maxScore}之间的整数）
- feedback: 一句话评语，客观评价学生的回答
- deductedPoints: 字符串类型，说明扣分点（如果得满分则为"回答完整准确"）

评分原则：
1. 按要点给分，遗漏重要知识点按比例扣分
2. 表达不准确或概念模糊适当扣分
3. 完全跑题或未回答得0分
4. 回答超出标准答案但正确的要点可额外加分（但不超过满分）`;

  const userMessage = `题目：${question}

标准答案：${correctAnswer}

学生回答：${studentAnswer || '（未作答）'}

请评分并给出反馈。`;

  try {
    const result = await callAI(systemPrompt, userMessage, config);
    
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        score: Math.min(Math.max(0, Math.round(parsed.score || 0)), maxScore),
        feedback: parsed.feedback || 'AI未生成有效评语',
        deductedPoints: parsed.deductedPoints || '未分析',
      };
    }
    
    return {
      score: 0,
      feedback: 'AI返回格式异常，请重新生成',
      deductedPoints: '未分析',
    };
  } catch (error) {
    return {
      score: 0,
      feedback: `AI调用失败: ${error instanceof Error ? error.message : '未知错误'}`,
      deductedPoints: '未分析',
    };
  }
};

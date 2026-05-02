import { AIConfig } from '../types';

const CONFIG_KEY = 'grading_assistant_ai_config';

export const DEFAULT_FREE_CONFIG: AIConfig = {
  provider: 'mock',
  apiKey: 'MOCK_FREE_AI',
  baseUrl: 'mock',
  model: '内置免费评分',
};

const defaultConfig: AIConfig = {
  ...DEFAULT_FREE_CONFIG,
};

export const loadAIConfig = (): AIConfig => {
  const saved = localStorage.getItem(CONFIG_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return { ...defaultConfig, ...parsed };
    } catch {
      return { ...DEFAULT_FREE_CONFIG };
    }
  }
  return { ...DEFAULT_FREE_CONFIG };
};

export const saveAIConfig = (config: Partial<AIConfig>): void => {
  const current = loadAIConfig();
  const updated = { ...current, ...config };
  localStorage.setItem(CONFIG_KEY, JSON.stringify(updated));
};

export const resetToDefault = (): void => {
  localStorage.removeItem(CONFIG_KEY);
};

const calculateSimilarity = (text1: string, text2: string): number => {
  if (!text1 || !text2) return 0;
  
  const normalize = (str: string) => str.toLowerCase()
    .replace(/[，。？！、；：""''（）\s,.!?;:'"()\n]/g, '')
    .replace(/的|了|是|在|有|和|与|或|也|就|都|这|那|我|你|他|她|它/g, '');
  
  const n1 = normalize(text1);
  const n2 = normalize(text2);
  
  if (n1 === n2) return 1;
  
  let matches = 0;
  for (let i = 0; i < n1.length - 1; i++) {
    const bigram = n1.substring(i, i + 2);
    if (n2.includes(bigram)) {
      matches++;
    }
  }
  
  const totalPossible = Math.max(n1.length - 1, n2.length - 1, 1);
  return matches / totalPossible;
};

const extractKeyWords = (text: string): string[] => {
  const keywords: string[] = [];
  
  const commonKeyPhrases = [
    '光合作用', '光能', '二氧化碳', '氧气', '有机物', '叶绿体',
    '论语', '孔子', '谦虚', '学习', '老师', '长处', '优点',
    '水', 'H2O', '氢', '氧',
    '太阳', '东边', '升起', '东方'
  ];
  
  commonKeyPhrases.forEach(phrase => {
    if (text.includes(phrase)) {
      keywords.push(phrase);
    }
  });
  
  return keywords;
};

export const mockShortAnswerFeedback = (
  question: string,
  correctAnswer: string,
  studentAnswer: string,
  maxScore: number
): { score: number; feedback: string; deductedPoints: string } => {
  
  if (!studentAnswer || studentAnswer.trim() === '') {
    return {
      score: 0,
      feedback: '未作答，请认真完成题目。',
      deductedPoints: '未作答得0分',
    };
  }

  const similarity = calculateSimilarity(correctAnswer, studentAnswer);
  const correctKeywords = extractKeyWords(correctAnswer);
  const studentKeywords = extractKeyWords(studentAnswer);
  
  const matchedKeywords = correctKeywords.filter(k => studentKeywords.includes(k));
  const keywordMatchRate = correctKeywords.length > 0 
    ? matchedKeywords.length / correctKeywords.length 
    : similarity;
  
  const combinedScore = (similarity * 0.4 + keywordMatchRate * 0.6);
  let score = Math.round(combinedScore * maxScore);
  
  score = Math.min(Math.max(score, 0), maxScore);
  
  let feedback = '';
  let deductedPoints = '';
  
  if (score >= maxScore * 0.9) {
    feedback = '回答完整准确，知识点掌握牢固！';
    deductedPoints = '回答完整准确，得满分';
  } else if (score >= maxScore * 0.7) {
    feedback = '回答基本正确，部分表述可进一步完善。';
    const missingKeywords = correctKeywords.filter(k => !studentKeywords.includes(k));
    if (missingKeywords.length > 0) {
      deductedPoints = '缺少关键词：' + missingKeywords.slice(0, 3).join('、');
    } else {
      deductedPoints = '表述不够完整准确';
    }
  } else if (score >= maxScore * 0.4) {
    feedback = '回答涉及部分相关知识点，但理解不够全面。';
    deductedPoints = '仅答出部分要点，核心概念阐述不完整';
  } else {
    feedback = '回答偏离题意，需要重新学习相关知识点。';
    deductedPoints = '答案与题目关联度较低，建议重新审题';
  }

  return {
    score,
    feedback,
    deductedPoints,
  };
};

export const callAI = async (
  systemPrompt: string,
  userMessage: string,
  config: AIConfig
): Promise<string> => {
  
  if (config.provider === 'mock' || config.apiKey === 'MOCK_FREE_AI') {
    return JSON.stringify({
      score: 10,
      feedback: '模拟 AI 测试成功',
      deductedPoints: '连接正常'
    });
  }
  
  if (!config.apiKey) {
    throw new Error('未配置 AI API Key，请先在右上角设置中配置');
  }

  const baseUrl = config.baseUrl || 'https://api.openai.com/v1';
  const url = baseUrl + '/chat/completions';

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + config.apiKey,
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
    throw new Error(error.error?.message || 'API请求失败: ' + response.status);
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || '';
};

export const testConnection = async (config: AIConfig): Promise<{ success: boolean; message: string }> => {
  if (config.provider === 'mock' || config.apiKey === 'MOCK_FREE_AI') {
    return {
      success: true,
      message: '✓ 内置免费 AI 连接正常！基于关键词智能评分，无需联网即可使用。',
    };
  }

  if (!config.apiKey) {
    return {
      success: false,
      message: '请先填写 API Key',
    };
  }

  try {
    const result = await callAI(
      '你是一个测试助手，请回复"连接成功"',
      '请回复"连接成功"',
      config
    );
    
    if (result && result.length > 0) {
      return {
        success: true,
        message: '✓ 连接成功！AI 响应：' + (result.length > 50 ? result.substring(0, 50) + '...' : result),
      };
    }
    
    return {
      success: false,
      message: 'AI 返回空响应，请检查配置',
    };
  } catch (error) {
    return {
      success: false,
      message: '连接失败：' + (error instanceof Error ? error.message : '未知错误'),
    };
  }
};

export const getShortAnswerFeedback = async (
  question: string,
  correctAnswer: string,
  studentAnswer: string,
  maxScore: number,
  config: AIConfig
): Promise<{ score: number; feedback: string; deductedPoints: string }> => {
  
  if (config.provider === 'mock' || config.apiKey === 'MOCK_FREE_AI') {
    return mockShortAnswerFeedback(question, correctAnswer, studentAnswer, maxScore);
  }

  const systemPrompt = '你是一个严格但公正的评卷老师。请根据标准答案给学生的简答题打分，满分' + maxScore + '分。\n\n' +
    '请以JSON格式输出结果，包含以下字段：\n' +
    '- score: 数字类型，表示学生的得分（0到' + maxScore + '之间的整数）\n' +
    '- feedback: 一句话评语，客观评价学生的回答\n' +
    '- deductedPoints: 字符串类型，说明扣分点（如果得满分则为"回答完整准确"）\n\n' +
    '评分原则：\n' +
    '1. 按要点给分，遗漏重要知识点按比例扣分\n' +
    '2. 表达不准确或概念模糊适当扣分\n' +
    '3. 完全跑题或未回答得0分\n' +
    '4. 回答超出标准答案但正确的要点可额外加分（但不超过满分）';

  const userMessage = '题目：' + question + '\n\n' +
    '标准答案：' + correctAnswer + '\n\n' +
    '学生回答：' + (studentAnswer || '（未作答）') + '\n\n' +
    '请评分并给出反馈。';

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
      feedback: 'AI调用失败: ' + (error instanceof Error ? error.message : '未知错误'),
      deductedPoints: '未分析',
    };
  }
};

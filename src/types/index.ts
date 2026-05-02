export type QuestionType = 'choice' | 'judge' | 'short';

export interface Question {
  id: string;
  type: QuestionType;
  content: string;
  answer: string;
  score: number;
  options?: string[];
}

export interface StudentAnswer {
  questionId: string;
  answer: string;
  score: number;
  aiScore?: number;
  feedback?: string;
  deductedPoints?: string;
  manualScore?: number;
  comment?: string;
}

export interface Student {
  id: string;
  name: string;
  studentId: string;
  answers: StudentAnswer[];
  totalScore: number;
  aiTotalScore: number;
}

export interface AIConfig {
  provider: 'openai' | 'custom' | 'mock';
  apiKey: string;
  baseUrl?: string;
  model: string;
}

export interface ImportData {
  questions: Question[];
  students: Student[];
}

export interface Statistics {
  totalStudents: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  questionStats: {
    questionId: string;
    questionType: QuestionType;
    questionContent: string;
    correctRate: number;
    avgScore: number;
    wrongAnswers: string[];
  }[];
}

import { Student, Question, Statistics } from '../types';

export const calculateStatistics = (
  students: Student[],
  questions: Question[]
): Statistics => {
  if (students.length === 0 || questions.length === 0) {
    return {
      totalStudents: 0,
      averageScore: 0,
      highestScore: 0,
      lowestScore: 0,
      questionStats: [],
    };
  }

  const scores = students.map(s => s.totalScore);
  const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;
  const highestScore = Math.max(...scores);
  const lowestScore = Math.min(...scores);

  const questionStats = questions.map(question => {
    const answers = students.map(s => s.answers.find(a => a.questionId === question.id));
    
    let correctCount = 0;
    let totalScore = 0;
    const wrongAnswers: string[] = [];

    answers.forEach(answer => {
      if (!answer) return;
      
      const finalScore = answer.manualScore ?? answer.score ?? answer.aiScore ?? 0;
      totalScore += finalScore;
      
      if (question.type === 'choice' || question.type === 'judge') {
        if (answer.answer.trim() === question.answer.trim()) {
          correctCount++;
        } else if (answer.answer.trim()) {
          wrongAnswers.push(answer.answer);
        }
      } else {
        if (finalScore >= question.score * 0.8) {
          correctCount++;
        }
      }
    });

    const uniqueWrongAnswers = [...new Set(wrongAnswers)].slice(0, 10);

    return {
      questionId: question.id,
      questionType: question.type,
      questionContent: question.content,
      correctRate: students.length > 0 ? (correctCount / students.length) * 100 : 0,
      avgScore: students.length > 0 ? totalScore / students.length : 0,
      wrongAnswers: uniqueWrongAnswers,
    };
  });

  return {
    totalStudents: students.length,
    averageScore: Math.round(averageScore * 100) / 100,
    highestScore,
    lowestScore,
    questionStats,
  };
};

export const generateStudentReport = (
  student: Student,
  questions: Question[]
): string => {
  const reportLines: string[] = [];
  
  reportLines.push(`========================================`);
  reportLines.push(`          个人成绩报告`);
  reportLines.push(`========================================`);
  reportLines.push(``);
  reportLines.push(`学生姓名：${student.name}`);
  reportLines.push(`学生学号：${student.studentId}`);
  reportLines.push(`总分：${student.totalScore} 分`);
  reportLines.push(``);
  reportLines.push(`----------------------------------------`);
  reportLines.push(`          各题得分详情`);
  reportLines.push(`----------------------------------------`);
  reportLines.push(``);

  questions.forEach((question, index) => {
    const answer = student.answers.find(a => a.questionId === question.id);
    const finalScore = answer?.manualScore ?? answer?.score ?? answer?.aiScore ?? 0;
    
    reportLines.push(`【第 ${index + 1} 题】`);
    reportLines.push(`题目：${question.content}`);
    reportLines.push(`题型：${question.type === 'choice' ? '选择题' : question.type === 'judge' ? '判断题' : '简答题'}`);
    reportLines.push(`满分：${question.score} 分`);
    reportLines.push(`标准答案：${question.answer}`);
    reportLines.push(`学生答案：${answer?.answer || '（未作答）'}`);
    reportLines.push(`得分：${finalScore} 分`);
    
    if (answer?.feedback) {
      reportLines.push(`AI评语：${answer.feedback}`);
    }
    if (answer?.comment) {
      reportLines.push(`老师备注：${answer.comment}`);
    }
    reportLines.push(``);
  });

  const totalMaxScore = questions.reduce((sum, q) => sum + q.score, 0);
  reportLines.push(`----------------------------------------`);
  reportLines.push(`总分：${student.totalScore} / ${totalMaxScore} 分`);
  reportLines.push(`========================================`);

  return reportLines.join('\n');
};

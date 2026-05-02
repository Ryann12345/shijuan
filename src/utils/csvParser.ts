import { Question, Student, StudentAnswer, ImportData } from '../types';

const parseCSV = (content: string): string[][] => {
  const lines = content.split('\n');
  return lines.map(line => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  }).filter(row => row.some(cell => cell.trim() !== ''));
};

export const parseCSVData = (content: string): ImportData => {
  const rows = parseCSV(content);
  
  if (rows.length < 3) {
    throw new Error('CSV格式错误：至少需要3行数据（题型行、题目行、标准答案行、学生答题行）');
  }

  const typeRow = rows[0];
  const questionRow = rows[1];
  const answerRow = rows[2];
  const scoreRow = rows[3] || [];
  const studentRows = rows.slice(4);

  if (questionRow.length < 3) {
    throw new Error('CSV格式错误：至少需要3列数据（序号、学号、姓名、题目...）');
  }

  const questions: Question[] = [];
  
  for (let col = 3; col < questionRow.length; col++) {
    const questionText = questionRow[col];
    const typeText = (typeRow[col] || '').toLowerCase();
    const answer = answerRow[col] || '';
    const scoreText = scoreRow[col] || '10';
    
    let type: Question['type'] = 'choice';
    if (typeText.includes('判断') || typeText.includes('judge')) {
      type = 'judge';
    } else if (typeText.includes('简答') || typeText.includes('short')) {
      type = 'short';
    } else if (typeText.includes('选择') || typeText.includes('choice')) {
      type = 'choice';
    }

    let options: string[] | undefined;
    if (type === 'choice' && questionText) {
      const optionMatch = questionText.match(/([A-D][.．、]\s*[^A-D]+)/g);
      if (optionMatch) {
        options = optionMatch;
      }
    }

    questions.push({
      id: `q${col - 2}`,
      type,
      content: questionText || `题目 ${col - 2}`,
      answer,
      score: parseFloat(scoreText) || 10,
      options,
    });
  }

  const students: Student[] = [];
  
  studentRows.forEach((row, rowIndex) => {
    if (!row[1] && !row[2]) return;
    
    const studentId = row[1] || `S${rowIndex + 1}`;
    const name = row[2] || `学生${rowIndex + 1}`;
    
    const answers: StudentAnswer[] = [];
    let totalScore = 0;
    let aiTotalScore = 0;

    questions.forEach((question, qIndex) => {
      const col = qIndex + 3;
      const studentAnswer = row[col] || '';
      
      let score = 0;
      
      if (question.type === 'choice' || question.type === 'judge') {
        score = studentAnswer.trim() === question.answer.trim() ? question.score : 0;
        totalScore += score;
      }

      answers.push({
        questionId: question.id,
        answer: studentAnswer,
        score,
      });
    });

    students.push({
      id: `student${rowIndex}`,
      name,
      studentId,
      answers,
      totalScore,
      aiTotalScore: totalScore,
    });
  });

  return { questions, students };
};

export const generateSampleCSV = (): string => {
  const rows = [
    ['序号', '学号', '姓名', '选择题', '选择题', '判断题', '判断题', '简答题', '简答题'],
    ['1', 'ID', '姓名', '1. 1+1=?\nA.1 B.2 C.3 D.4', '2. 2+2=?\nA.2 B.4 C.6 D.8', '3. 太阳从东边升起', '4. 水的化学式是H2O', '5. 简述光合作用的基本过程', '6. 如何理解"三人行必有我师"?'],
    ['答案', '', '', 'B', 'B', '对', '对', '光合作用是植物利用光能将二氧化碳和水转化为有机物和氧气的过程', '出自《论语》，意思是三人同行，其中必定有我的老师，体现了谦虚好学的态度'],
    ['分值', '', '', '10', '10', '5', '5', '20', '20'],
    ['1', '2024001', '张三', 'B', 'A', '对', '错', '光合作用是植物利用阳光的过程', '三个人走在一起，一定有我的老师'],
    ['2', '2024002', '李四', 'B', 'B', '错', '对', '植物通过光合作用将光能转化为化学能，把CO2和H2O变成有机物', '孔子说的，学习别人的长处'],
    ['3', '2024003', '王五', 'A', 'B', '对', '对', '光合作用是植物用阳光、二氧化碳和水制造氧气和食物的过程', '三人行必有我师，每个人都有值得学习的地方'],
  ];

  return rows.map(row => row.map(cell => {
    if (cell.includes(',') || cell.includes('\n') || cell.includes('"')) {
      return '"' + cell.replace(/"/g, '""') + '"';
    }
    return cell;
  }).join(',')).join('\n');
};

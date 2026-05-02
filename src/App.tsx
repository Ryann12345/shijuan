import { useState, useRef, useEffect, useCallback } from 'react';
import { ImportData, Student, StudentAnswer, Question, AIConfig } from './types';
import { parseCSVData, generateSampleCSV } from './utils/csvParser';
import { loadAIConfig, getShortAnswerFeedback } from './utils/aiConfig';
import { AIConfigModal } from './components/AIConfigModal';
import { StudentList } from './components/StudentList';
import { StudentDetail } from './components/StudentDetail';
import { Statistics } from './components/Statistics';
import { Upload, Settings, Sparkles, ListTodo, BarChart3, Download } from 'lucide-react';

type TabType = 'students' | 'statistics';

function App() {
  const [importData, setImportData] = useState<ImportData | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('students');
  const [showAIConfig, setShowAIConfig] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const aiConfigRef = useRef<AIConfig>(loadAIConfig());

  useEffect(() => {
    aiConfigRef.current = loadAIConfig();
  }, [showAIConfig]);

  const handleFileUpload = useCallback(async (file: File) => {
    try {
      const text = await file.text();
      const data = parseCSVData(text);
      setImportData(data);
    } catch (error) {
      alert(error instanceof Error ? error.message : '文件解析失败，请检查格式');
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.csv') || file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      handleFileUpload(file);
    } else {
      alert('请上传 CSV 或 Excel 文件');
    }
  }, [handleFileUpload]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  }, [handleFileUpload]);

  const runAIAssessment = async () => {
    if (!importData) return;
    
    setIsProcessing(true);
    setProcessingProgress(0);
    
    const config = aiConfigRef.current;
    const { students, questions } = importData;
    const shortQuestions = questions.filter(q => q.type === 'short');
    
    if (shortQuestions.length === 0) {
      alert('没有需要 AI 评分的简答题，选择/判断题已自动评分完成');
      setIsProcessing(false);
      return;
    }

    const totalTasks = students.length * shortQuestions.length;
    let completedTasks = 0;

    const updatedStudents: Student[] = [];

    for (const student of students) {
      const updatedAnswers = [...student.answers];
      let aiTotalScore = student.aiTotalScore;
      let totalScore = student.totalScore;

      for (const question of shortQuestions) {
        const answerIndex = updatedAnswers.findIndex(a => a.questionId === question.id);
        if (answerIndex === -1) continue;

        const answer = updatedAnswers[answerIndex];
        
        try {
          const result = await getShortAnswerFeedback(
            question.content,
            question.answer,
            answer.answer,
            question.score,
            config
          );

          updatedAnswers[answerIndex] = {
            ...answer,
            aiScore: result.score,
            feedback: result.feedback,
            deductedPoints: result.deductedPoints,
            score: answer.score !== 0 ? answer.score : result.score,
          };

          aiTotalScore += result.score;
          totalScore += result.score;
        } catch (error) {
          console.error('AI评分失败:', error);
        }

        completedTasks++;
        setProcessingProgress(Math.round((completedTasks / totalTasks) * 100));
      }

      updatedStudents.push({
        ...student,
        answers: updatedAnswers,
        aiTotalScore,
        totalScore,
      });
    }

    setImportData({
      questions: importData.questions,
      students: updatedStudents,
    });

    setIsProcessing(false);
    setProcessingProgress(100);
    setTimeout(() => setProcessingProgress(0), 1000);
  };

  const handleUpdateAnswer = (studentId: string, questionId: string, updates: Partial<StudentAnswer>) => {
    if (!importData) return;

    const updatedStudents = importData.students.map(student => {
      if (student.id !== studentId) return student;

      const updatedAnswers = student.answers.map(answer => {
        if (answer.questionId !== questionId) return answer;
        return { ...answer, ...updates };
      });

      const totalScore = updatedAnswers.reduce((sum, a) => {
        return sum + (a.manualScore ?? a.score ?? a.aiScore ?? 0);
      }, 0);

      return {
        ...student,
        answers: updatedAnswers,
        totalScore,
      };
    });

    setImportData({
      ...importData,
      students: updatedStudents,
    });

    const updatedSelectedStudent = updatedStudents.find(s => s.id === studentId);
    if (updatedSelectedStudent) {
      setSelectedStudent(updatedSelectedStudent);
    }
  };

  const downloadSampleCSV = () => {
    const csv = generateSampleCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '答题导入模板.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getUploadAreaClass = () => {
    return dragOver ? 'upload-area drag-over' : 'upload-area';
  };

  const getTabClass = (tab: TabType) => {
    return activeTab === tab ? 'tab active' : 'tab';
  };

  const getProgressStyle = () => {
    return { width: processingProgress + '%' } as React.CSSProperties;
  };

  const hasShortQuestions = importData && importData.questions.some(q => q.type === 'short');
  const hasAutoGradedQuestions = importData && importData.questions.some(q => q.type === 'choice' || q.type === 'judge');

  return (
    <div className="App">
      <header className="header">
        <div className="container header-content">
          <h1 className="header-title">批卷助手</h1>
          <div className="header-actions">
            <button 
              className="btn btn-secondary"
              onClick={downloadSampleCSV}
            >
              <Download size={16} />
              下载模板
            </button>
            <button 
              className="btn btn-secondary"
              onClick={() => setShowAIConfig(true)}
            >
              <Settings size={16} />
              AI 配置
            </button>
          </div>
        </div>
      </header>

      <main className="container" style={{ padding: '24px 20px' }}>
        {!importData ? (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 28, marginBottom: 8, color: '#1f2937' }}>
                欢迎使用批卷助手
              </h2>
              <p style={{ color: '#6b7280' }}>
                导入学生答题 CSV，AI 初评 + 人工复核，高效批卷
              </p>
            </div>

            <div
              className={getUploadAreaClass()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                style={{ display: 'none' }}
                onChange={handleInputChange}
              />
              <div className="upload-icon">📤</div>
              <div className="upload-text" style={{ fontSize: 18, fontWeight: 500 }}>
                点击或拖拽上传答题文件
              </div>
              <div className="upload-hint">
                支持 .csv, .xlsx, .xls 格式
              </div>
            </div>

            <div style={{ marginTop: 32, textAlign: 'left', background: '#f9fafb', padding: 24, borderRadius: 12 }}>
              <h3 style={{ marginBottom: 16, color: '#374151' }}>CSV 格式说明</h3>
              <div style={{ fontSize: 14, color: '#6b7280', lineHeight: 2 }}>
                <p><strong>第1行（题型）：</strong> 选择题 / 判断题 / 简答题</p>
                <p><strong>第2行（题目）：</strong> 题目内容</p>
                <p><strong>第3行（答案）：</strong> 标准答案</p>
                <p><strong>第4行（分值）：</strong> 每题分数</p>
                <p><strong>第5行起：</strong> 学生答题数据</p>
              </div>
              <div style={{ marginTop: 16, padding: 12, background: '#dbeafe', borderRadius: 8, fontSize: 13, color: '#1e40af' }}>
                <strong>提示：</strong>选择题和判断题导入后自动评分，简答题可用内置免费 AI 初评
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="tabs">
              <div 
                className={getTabClass('students')}
                onClick={() => setActiveTab('students')}
              >
                <ListTodo size={18} style={{ display: 'inline', marginRight: 8 }} />
                学生列表
              </div>
              <div 
                className={getTabClass('statistics')}
                onClick={() => setActiveTab('statistics')}
              >
                <BarChart3 size={18} style={{ display: 'inline', marginRight: 8 }} />
                统计报告
              </div>
            </div>

            {activeTab === 'students' && (
              <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                  <div>
                    <h3 style={{ marginBottom: 4 }}>
                      <Upload size={20} style={{ display: 'inline', marginRight: 8, verticalAlign: 'middle' }} />
                      数据已导入
                    </h3>
                    <p style={{ color: '#6b7280', fontSize: 14 }}>
                      共 {importData.questions.length} 道题
                      {hasAutoGradedQuestions && '（选择/判断已自动评分）'}
                      {hasShortQuestions && '（简答题待 AI 初评）'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    {isProcessing && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div className="loading" />
                        <div style={{ width: 200 }}>
                          <div className="progress-container">
                            <div 
                              className="progress-bar" 
                              style={getProgressStyle()}
                            />
                          </div>
                          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4, textAlign: 'center' }}>
                            AI 评分中... {processingProgress}%
                          </div>
                        </div>
                      </div>
                    )}
                    {hasShortQuestions && (
                      <button
                        className="btn btn-primary"
                        onClick={runAIAssessment}
                        disabled={isProcessing}
                      >
                        <Sparkles size={16} />
                        {isProcessing ? '评分中...' : 'AI 初评简答题'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'students' ? (
              <StudentList
                students={importData.students}
                questions={importData.questions}
                onSelectStudent={setSelectedStudent}
                selectedStudentId={selectedStudent?.id}
              />
            ) : (
              <Statistics
                students={importData.students}
                questions={importData.questions}
              />
            )}
          </>
        )}
      </main>

      <AIConfigModal
        isOpen={showAIConfig}
        onClose={() => setShowAIConfig(false)}
      />

      {selectedStudent && importData && (
        <StudentDetail
          student={selectedStudent}
          questions={importData.questions}
          onUpdateAnswer={(questionId, updates) => 
            handleUpdateAnswer(selectedStudent.id, questionId, updates)
          }
          onClose={() => setSelectedStudent(null)}
        />
      )}
    </div>
  );
}

export default App;

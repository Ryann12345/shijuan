import { useState } from 'react';
import { Student, Question, StudentAnswer } from '../types';

interface StudentDetailProps {
  student: Student;
  questions: Question[];
  onUpdateAnswer: (questionId: string, updates: Partial<StudentAnswer>) => void;
  onClose: () => void;
}

export const StudentDetail = ({ 
  student, 
  questions, 
  onUpdateAnswer,
  onClose 
}: StudentDetailProps) => {
  const totalMaxScore = questions.reduce((sum, q) => sum + q.score, 0);

  const getTypeLabel = (type: Question['type']) => {
    switch (type) {
      case 'choice': return '选择题';
      case 'judge': return '判断题';
      case 'short': return '简答题';
    }
  };

  const getTypeClass = (type: Question['type']) => {
    switch (type) {
      case 'choice': return 'type-choice';
      case 'judge': return 'type-judge';
      case 'short': return 'type-short';
    }
  };

  const getFinalScore = (answer: StudentAnswer, question: Question) => {
    return answer.manualScore ?? answer.score ?? answer.aiScore ?? 0;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 1000 }}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{student.name} 的答题详情</h2>
            <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>
              学号：{student.studentId} | 
              总分：<strong style={{ color: '#667eea' }}>{student.totalScore}</strong> / {totalMaxScore} 分
            </p>
          </div>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          {questions.map((question, index) => {
            const answer = student.answers.find(a => a.questionId === question.id);
            if (!answer) return null;

            const finalScore = getFinalScore(answer, question);
            const isCorrect = (question.type === 'choice' || question.type === 'judge') && 
              answer.answer.trim() === question.answer.trim();

            return (
              <div 
                key={question.id} 
                className="question-card"
                style={{ 
                  borderLeft: `4px solid ${isCorrect ? '#10b981' : finalScore > 0 ? '#f59e0b' : '#ef4444'}` 
                }}
              >
                <div className="question-header">
                  <div>
                    <span className={`question-type ${getTypeClass(question.type)}`}>
                      {getTypeLabel(question.type)}
                    </span>
                    <span style={{ fontWeight: 600 }}>第 {index + 1} 题</span>
                    <span style={{ color: '#6b7280', marginLeft: 8, fontSize: 13 }}>
                      （满分 {question.score} 分）
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 24, fontWeight: 700, color: isCorrect ? '#10b981' : '#ef4444' }}>
                      {finalScore}
                    </div>
                    <div style={{ fontSize: 12, color: '#9ca3af' }}>得分</div>
                  </div>
                </div>

                <div className="question-content">
                  <strong>题目：</strong>{question.content}
                </div>

                <div className="answer-row">
                  <div className="answer-box">
                    <div className="answer-label">标准答案</div>
                    <div className="answer-text" style={{ color: '#10b981', fontWeight: 500 }}>
                      {question.answer || '（无）'}
                    </div>
                  </div>
                  <div className="answer-box">
                    <div className="answer-label">学生答案</div>
                    <div className="answer-text" style={{ 
                      color: isCorrect ? '#10b981' : (answer.answer ? '#ef4444' : '#9ca3af') 
                    }}>
                      {answer.answer || '（未作答）'}
                    </div>
                  </div>
                </div>

                {answer.aiScore !== undefined && (
                  <div className="ai-feedback">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <strong style={{ color: '#065f46' }}>🤖 AI 初评结果</strong>
                      <span style={{ fontSize: 12, color: '#065f46' }}>
                        AI 评分：{answer.aiScore} 分
                      </span>
                    </div>
                    {answer.feedback && (
                      <div style={{ marginBottom: 8, fontSize: 14 }}>
                        <strong>评语：</strong>{answer.feedback}
                      </div>
                    )}
                    {answer.deductedPoints && (
                      <div style={{ fontSize: 13, color: '#065f46' }}>
                        <strong>扣分点：</strong>{answer.deductedPoints}
                      </div>
                    )}
                  </div>
                )}

                <div className="manual-edit">
                  <h4 style={{ marginBottom: 12, color: '#374151' }}>
                    ✏️ 人工复核（修改后自动保存）
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div>
                      <label className="form-label">
                        最终得分（满分 {question.score} 分）
                      </label>
                      <input
                        type="number"
                        className="score-input"
                        min={0}
                        max={question.score}
                        step={0.5}
                        value={finalScore}
                        onChange={e => {
                          const newScore = Math.min(
                            Math.max(0, parseFloat(e.target.value) || 0),
                            question.score
                          );
                          onUpdateAnswer(question.id, { manualScore: newScore });
                        }}
                      />
                    </div>
                    <div>
                      <label className="form-label">老师备注</label>
                      <textarea
                        className="form-input form-textarea"
                        placeholder="输入评语或备注..."
                        value={answer.comment || ''}
                        onChange={e => {
                          onUpdateAnswer(question.id, { comment: e.target.value });
                        }}
                        style={{ minHeight: 60 }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>关闭</button>
        </div>
      </div>
    </div>
  );
};

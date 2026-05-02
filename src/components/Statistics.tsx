import { useState } from 'react';
import { Student, Question } from '../types';
import { calculateStatistics, generateStudentReport } from '../utils/statistics';

interface StatisticsProps {
  students: Student[];
  questions: Question[];
}

export const Statistics = ({ students, questions }: StatisticsProps) => {
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);

  const stats = calculateStatistics(students, questions);

  const getTypeLabel = (type: Question['type']) => {
    switch (type) {
      case 'choice': return '选择题';
      case 'judge': return '判断题';
      case 'short': return '简答题';
    }
  };

  const downloadReport = (student: Student) => {
    const report = generateStudentReport(student, questions);
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = student.name + '_成绩报告.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAllReports = () => {
    const allReports = students.map(student => generateStudentReport(student, questions)).join('\n\n\n');
    const blob = new Blob([allReports], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '全班成绩报告.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (students.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📊</div>
        <h3>暂无统计数据</h3>
        <p>请先导入答题 CSV 文件后查看统计</p>
      </div>
    );
  }

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">总人数</div>
          <div className="stat-value">{stats.totalStudents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">平均分</div>
          <div className="stat-value">{stats.averageScore}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">最高分</div>
          <div className="stat-value">{stats.highestScore}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">最低分</div>
          <div className="stat-value">{stats.lowestScore}</div>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">📈 各题正确率统计</h3>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>题号</th>
                <th>题型</th>
                <th>题目</th>
                <th>正确率</th>
                <th>平均分</th>
                <th>典型错误答案</th>
              </tr>
            </thead>
            <tbody>
              {stats.questionStats.map((qStat, index) => {
                const question = questions.find(q => q.id === qStat.questionId);
                const correctRate = qStat.correctRate;
                const rateColor = correctRate >= 70 ? '#10b981' : correctRate >= 40 ? '#f59e0b' : '#ef4444';
                
                return (
                  <tr key={qStat.questionId}>
                    <td>
                      <strong>{index + 1}</strong>
                    </td>
                    <td>
                      <span className="badge badge-info">{getTypeLabel(qStat.questionType)}</span>
                    </td>
                    <td style={{ maxWidth: 300 }}>
                      <div style={{ 
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {question?.content || qStat.questionContent}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-container" style={{ width: 100, height: 8 }}>
                          <div 
                            className="progress-bar" 
                            style={{ width: correctRate + '%', background: rateColor }}
                          />
                        </div>
                        <span style={{ fontWeight: 600, color: rateColor }}>
                          {correctRate.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600 }}>
                        {qStat.avgScore.toFixed(1)}
                      </span>
                      <span style={{ color: '#9ca3af', fontSize: 12 }}>
                        /{question?.score || 0}
                      </span>
                    </td>
                    <td style={{ maxWidth: 200 }}>
                      {qStat.wrongAnswers.length > 0 ? (
                        <div style={{ fontSize: 12, color: '#ef4444' }}>
                          {qStat.wrongAnswers.slice(0, 3).join('、')}
                          {qStat.wrongAnswers.length > 3 && ' 等 ' + qStat.wrongAnswers.length + ' 种'}
                        </div>
                      ) : (
                        <span style={{ color: '#9ca3af', fontSize: 12 }}>无典型错误</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 className="card-title" style={{ marginBottom: 0 }}>📄 个人报告</h3>
          <button className="btn btn-success" onClick={downloadAllReports}>
            📥 下载全班报告
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>序号</th>
                <th>学号</th>
                <th>姓名</th>
                <th>总分</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student, index) => (
                <tr key={student.id}>
                  <td>{index + 1}</td>
                  <td>{student.studentId}</td>
                  <td>{student.name}</td>
                  <td>
                    <strong style={{ color: '#667eea' }}>{student.totalScore}</strong>
                  </td>
                  <td>
                    <button
                      className="btn btn-primary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      onClick={() => downloadReport(student)}
                    >
                      📥 下载报告
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedStudent && (
        <div className="modal-overlay" onClick={() => setSelectedStudent(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
          </div>
        </div>
      )}
    </div>
  );
};

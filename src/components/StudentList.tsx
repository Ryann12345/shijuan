import { Student, Question } from '../types';

interface StudentListProps {
  students: Student[];
  questions: Question[];
  onSelectStudent: (student: Student) => void;
  selectedStudentId?: string;
}

export const StudentList = ({ 
  students, 
  questions, 
  onSelectStudent, 
  selectedStudentId 
}: StudentListProps) => {
  if (students.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📋</div>
        <h3>暂无学生数据</h3>
        <p>请先导入答题 CSV 文件</p>
      </div>
    );
  }

  const totalMaxScore = questions.reduce((sum, q) => sum + q.score, 0);

  return (
    <div className="card">
      <h3 className="card-title">学生列表（共 {students.length} 人）</h3>
      <div style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>序号</th>
              <th>学号</th>
              <th>姓名</th>
              <th>总分</th>
              <th>AI总分</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student, index) => {
              const hasAIComment = student.answers.some(a => a.aiScore !== undefined);
              const hasManualEdit = student.answers.some(a => a.manualScore !== undefined || a.comment);
              
              let status = '待评阅';
              let statusClass = 'badge-warning';
              
              if (hasManualEdit) {
                status = '已复核';
                statusClass = 'badge-success';
              } else if (hasAIComment) {
                status = 'AI已评';
                statusClass = 'badge-info';
              }

              return (
                <tr 
                  key={student.id} 
                  style={{ 
                    background: selectedStudentId === student.id ? '#f5f3ff' : undefined 
                  }}
                >
                  <td>{index + 1}</td>
                  <td>{student.studentId}</td>
                  <td>{student.name}</td>
                  <td>
                    <strong style={{ color: '#667eea' }}>
                      {student.totalScore}
                    </strong>
                    <span style={{ color: '#9ca3af' }}>/{totalMaxScore}</span>
                  </td>
                  <td style={{ color: '#6b7280' }}>
                    {student.aiTotalScore}/{totalMaxScore}
                  </td>
                  <td>
                    <span className={`badge ${statusClass}`}>{status}</span>
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      onClick={() => onSelectStudent(student)}
                    >
                      查看详情
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

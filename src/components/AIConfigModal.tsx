import { useState, useEffect } from 'react';
import { AIConfig } from '../types';
import { loadAIConfig, saveAIConfig, resetToDefault, testConnection, DEFAULT_FREE_CONFIG } from '../utils/aiConfig';

interface AIConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AIConfigModal = ({ isOpen, onClose }: AIConfigModalProps) => {
  const [config, setConfig] = useState<AIConfig>(loadAIConfig());
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const isUsingDefault = config.provider === 'mock' || config.apiKey === DEFAULT_FREE_CONFIG.apiKey;

  useEffect(() => {
    if (isOpen) {
      setConfig(loadAIConfig());
      setSaved(false);
      setTestResult(null);
    }
  }, [isOpen]);

  const handleSave = () => {
    saveAIConfig(config);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    resetToDefault();
    setConfig({ ...DEFAULT_FREE_CONFIG });
    setTestResult({
      success: true,
      message: '✓ 已恢复默认配置（内置免费 AI）',
    });
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    
    const result = await testConnection(config);
    setTestResult(result);
    setTesting(false);
  };

  const handleClose = () => {
    onClose();
  };

  const handleProviderChange = (value: string) => {
    if (value === 'mock') {
      setConfig({
        ...DEFAULT_FREE_CONFIG,
      });
    } else {
      setConfig({
        ...config,
        provider: value as 'openai' | 'custom' | 'mock',
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">AI 配置</h2>
            <p style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
              {isUsingDefault ? (
                <span style={{ color: '#10b981', fontWeight: 500 }}>
                  ✓ 当前使用：内置免费 AI（基于关键词智能评分，无需联网）
                </span>
              ) : (
                <span style={{ color: '#667eea' }}>
                  当前使用：自定义 AI 接口
                </span>
              )}
            </p>
          </div>
          <button className="modal-close" onClick={handleClose}>&times;</button>
        </div>
        <div className="modal-body">
          <p style={{ marginBottom: 20, color: '#6b7280', fontSize: 14 }}>
            配置您的 AI 接口用于简答题自动评分。内置免费 AI 可直接使用，也可配置自定义 OpenAI 兼容接口。
          </p>

          <div className="form-group">
            <label className="form-label">AI 模式</label>
            <select
              className="form-input"
              value={isUsingDefault ? 'mock' : config.provider}
              onChange={e => handleProviderChange(e.target.value)}
            >
              <option value="mock">内置免费 AI（推荐，无需配置）</option>
              <option value="openai">OpenAI 官方</option>
              <option value="custom">自定义（兼容 OpenAI 接口）</option>
            </select>
          </div>

          {!isUsingDefault && (
            <>
              <div className="form-group">
                <label className="form-label">API Key</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="请输入您的 API Key"
                  value={config.apiKey}
                  onChange={e => setConfig({ ...config, apiKey: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Base URL（自定义时必填）</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="例如：https://api.openai.com/v1"
                  value={config.baseUrl || ''}
                  onChange={e => setConfig({ ...config, baseUrl: e.target.value })}
                />
                <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
                  如果使用其他平台（如 SiliconFlow、OpenRouter、通义千问等），请填写对应平台的 API 地址
                </p>
              </div>

              <div className="form-group">
                <label className="form-label">模型名称</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="例如：gpt-3.5-turbo, claude-3-opus, qwen-max"
                  value={config.model}
                  onChange={e => setConfig({ ...config, model: e.target.value })}
                />
              </div>
            </>
          )}

          {testResult && (
            <div style={{ 
              padding: 12, 
              borderRadius: 8, 
              marginBottom: 16,
              background: testResult.success ? '#dcfce7' : '#fee2e2',
              color: testResult.success ? '#166534' : '#991b1b',
              fontSize: 13,
            }}>
              {testResult.message}
            </div>
          )}

          {isUsingDefault && (
            <div style={{ 
              background: '#f0fdf4', 
              padding: 16, 
              borderRadius: 12, 
              fontSize: 13, 
              color: '#166534',
              marginBottom: 16,
            }}>
              <strong>🎯 内置免费 AI 说明：</strong>
              <ul style={{ marginTop: 8, paddingLeft: 20, lineHeight: 1.8 }}>
                <li><strong>工作原理：</strong>基于文本相似度和关键词匹配进行智能评分</li>
                <li><strong>优点：</strong>无需联网、无需 API Key、完全免费、即时可用</li>
                <li><strong>适用：</strong>常规考试简答题评分，按关键词和要点给分</li>
                <li><strong>提示：</strong>需要更精准的语义理解可切换到自定义 AI 接口</li>
              </ul>
            </div>
          )}

          {!isUsingDefault && (
            <div style={{ 
              background: '#fef3c7', 
              padding: 12, 
              borderRadius: 8, 
              fontSize: 13, 
              color: '#92400e' 
            }}>
              <strong>💡 提示：</strong>
              <ul style={{ marginTop: 8, paddingLeft: 20 }}>
                <li>数据安全：您的 API Key 仅保存在本地浏览器中，不会上传到其他服务器</li>
                <li>费用提醒：使用第三方 AI 接口可能产生费用，请确认您的账户余额</li>
                <li>免费平台推荐：SiliconFlow、OpenRouter 等提供免费额度</li>
              </ul>
            </div>
          )}
        </div>
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <button 
              className="btn btn-secondary" 
              onClick={handleReset}
              style={{ background: '#f3f4f6', color: '#4b5563', borderColor: '#d1d5db' }}
            >
              ↩️ 恢复默认
            </button>
            <button 
              className="btn btn-warning" 
              onClick={handleTest}
              disabled={testing}
            >
              {testing ? '测试中...' : '🔍 测试连接'}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn btn-secondary" onClick={handleClose}>取消</button>
            <button className="btn btn-primary" onClick={handleSave}>
              {saved ? '✓ 已保存' : '保存配置'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

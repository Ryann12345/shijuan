import { useState, useEffect } from 'react';
import { AIConfig } from '../types';
import { loadAIConfig, saveAIConfig } from '../utils/aiConfig';

interface AIConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AIConfigModal = ({ isOpen, onClose }: AIConfigModalProps) => {
  const [config, setConfig] = useState<AIConfig>(loadAIConfig());
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setConfig(loadAIConfig());
      setSaved(false);
    }
  }, [isOpen]);

  const handleSave = () => {
    saveAIConfig(config);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClose = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">AI 配置</h2>
          <button className="modal-close" onClick={handleClose}>&times;</button>
        </div>
        <div className="modal-body">
          <p style={{ marginBottom: 20, color: '#6b7280', fontSize: 14 }}>
            配置您的 AI 接口用于简答题自动评分。支持 OpenAI 兼容接口。
          </p>

          <div className="form-group">
            <label className="form-label">API 提供商</label>
            <select
              className="form-input"
              value={config.provider}
              onChange={e => setConfig({ ...config, provider: e.target.value as 'openai' | 'custom' })}
            >
              <option value="openai">OpenAI</option>
              <option value="custom">自定义（兼容 OpenAI 接口）</option>
            </select>
          </div>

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
            <label className="form-label">Base URL（可选，自定义时必填）</label>
            <input
              type="text"
              className="form-input"
              placeholder="例如：https://api.openai.com/v1"
              value={config.baseUrl || ''}
              onChange={e => setConfig({ ...config, baseUrl: e.target.value })}
            />
            <p style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
              如果使用其他平台（如通义千问、文心一言等），请填写对应平台的 API 地址
            </p>
          </div>

          <div className="form-group">
            <label className="form-label">模型名称</label>
            <input
              type="text"
              className="form-input"
              placeholder="例如：gpt-3.5-turbo, gpt-4, claude-3-opus"
              value={config.model}
              onChange={e => setConfig({ ...config, model: e.target.value })}
            />
          </div>

          <div style={{ 
            background: '#fef3c7', 
            padding: 12, 
            borderRadius: 8, 
            fontSize: 13, 
            color: '#92400e' 
          }}>
            <strong>💡 提示：</strong>
            <ul style={{ marginTop: 8, paddingLeft: 20 }}>
              <li>免费使用：可以使用一些提供免费额度的平台，如 SiliconFlow、OpenRouter 等</li>
              <li>数据安全：您的 API Key 仅保存在本地浏览器中，不会上传到其他服务器</li>
              <li>费用提醒：使用 AI 接口可能产生费用，请确认您的账户余额</li>
            </ul>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={handleClose}>取消</button>
          <button className="btn btn-primary" onClick={handleSave}>
            {saved ? '✓ 已保存' : '保存配置'}
          </button>
        </div>
      </div>
    </div>
  );
};

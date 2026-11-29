import { Keyboard, SlidersHorizontal, X } from 'lucide-react';
import type React from 'react';
import { useGameStore } from '../../state/useGameStore';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

interface ToggleRowProps {
  title: string;
  desc: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ title, desc, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="w-full flex items-center justify-between gap-4 py-2.5 text-left cursor-pointer"
  >
    <div>
      <div className="text-xs sm:text-sm font-semibold">{title}</div>
      <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
        {desc}
      </div>
    </div>
    <span
      className="w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center"
      style={{
        backgroundColor: checked ? 'var(--accent-safe)' : 'var(--border-strong)',
      }}
    >
      <span
        className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </span>
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="关闭游戏设置"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="游戏设置"
        className="relative z-10 ceramic-card w-full max-w-md max-h-[86vh] overflow-y-auto rounded-3xl p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5" style={{ color: 'var(--accent-amber)' }} />
            <h2 className="text-base sm:text-lg font-bold">游戏偏好设置</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Experience Mode Selector: Kids vs Standard */}
        <div className="flex flex-col gap-2">
          <div className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
            游玩模式
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => updateSettings({ experienceMode: 'kids' })}
              className="text-left rounded-2xl p-3 cursor-pointer transition-all"
              style={{
                backgroundColor:
                  settings.experienceMode === 'kids'
                    ? 'var(--accent-amber-soft)'
                    : 'var(--bg-canvas)',
                border: `1.5px solid ${
                  settings.experienceMode === 'kids'
                    ? 'var(--accent-amber)'
                    : 'var(--border-subtle)'
                }`,
              }}
            >
              <div
                className="text-xs sm:text-sm font-bold"
                style={{
                  color:
                    settings.experienceMode === 'kids'
                      ? 'var(--accent-amber)'
                      : 'var(--text-primary)',
                }}
              >
                儿童推理模式
              </div>
              <p
                className="text-[11px] mt-1 leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                九宫格高亮、心算提示、猫头鹰问答、算式卡、道馆与踩雷撤回
              </p>
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ experienceMode: 'standard' })}
              className="text-left rounded-2xl p-3 cursor-pointer transition-all"
              style={{
                backgroundColor:
                  settings.experienceMode === 'standard'
                    ? 'var(--accent-safe-soft)'
                    : 'var(--bg-canvas)',
                border: `1.5px solid ${
                  settings.experienceMode === 'standard'
                    ? 'var(--accent-safe)'
                    : 'var(--border-subtle)'
                }`,
              }}
            >
              <div
                className="text-xs sm:text-sm font-bold"
                style={{
                  color:
                    settings.experienceMode === 'standard'
                      ? 'var(--accent-safe)'
                      : 'var(--text-primary)',
                }}
              >
                标准经典模式
              </div>
              <p
                className="text-[11px] mt-1 leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                关闭推理提示、心算与撤回，纯净经典扫雷体验与速通挑战
              </p>
            </button>
          </div>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
          <ToggleRow
            title="纯逻辑无猜模式（推荐）"
            desc="保证首击打开安全区且整盘可纯推理通关，拒绝二选一靠猜"
            checked={settings.boardMode === 'no-guess'}
            onChange={(checked) => updateSettings({ boardMode: checked ? 'no-guess' : 'classic' })}
          />
          {settings.experienceMode === 'kids' && (
            <ToggleRow
              title="踩雷学习保护（允许撤回一步）"
              desc="儿童模式下误触地雷后可撤回并就近查看推理提示"
              checked={settings.allowUndoOnMine}
              onChange={(checked) => updateSettings({ allowUndoOnMine: checked })}
            />
          )}
          <ToggleRow
            title="触感合成音效"
            desc="陶瓷轻叩、五声音阶涟漪展开与温柔胜负提示音"
            checked={settings.soundEnabled}
            onChange={(checked) => updateSettings({ soundEnabled: checked })}
          />
          <ToggleRow
            title="启用「?」疑问标记"
            desc="右键插旗后再点一次切换为问号，默认关闭保持界面简洁"
            checked={settings.enableQuestionMark}
            onChange={(checked) => updateSettings({ enableQuestionMark: checked })}
          />
          <ToggleRow
            title="深炭夜间主题"
            desc="低蓝光护眼深色瓷块，适合夜晚或暗光环境游玩"
            checked={settings.theme === 'dark'}
            onChange={(checked) => updateSettings({ theme: checked ? 'dark' : 'light' })}
          />
        </div>

        {/* Long press sensitivity */}
        <div className="flex flex-col gap-1.5 pt-1">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>触屏长按插旗时长</span>
            <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {settings.longPressMs} ms
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { ms: 240, label: '灵敏 (240ms)' },
              { ms: 320, label: '舒适 (320ms)' },
              { ms: 450, label: '稳重 (450ms)' },
            ].map((opt) => (
              <button
                key={opt.ms}
                type="button"
                onClick={() => updateSettings({ longPressMs: opt.ms })}
                className={`py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  settings.longPressMs === opt.ms ? 'ceramic-btn' : ''
                }`}
                style={{
                  backgroundColor: settings.longPressMs === opt.ms ? undefined : 'var(--bg-canvas)',
                  color:
                    settings.longPressMs === opt.ms ? 'var(--accent-amber)' : 'var(--text-muted)',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Keyboard shortcuts reference */}
        <div
          className="rounded-2xl p-3.5 flex flex-col gap-2"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Keyboard className="w-3.5 h-3.5" style={{ color: 'var(--accent-amber)' }} />
            <span>键盘快捷键</span>
          </div>
          <div
            className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <div>
              <kbd className="font-mono font-bold">↑↓←→ / WASD</kbd> 移动格子
            </div>
            <div>
              <kbd className="font-mono font-bold">Space / Enter</kbd> 翻开或快开
            </div>
            <div>
              <kbd className="font-mono font-bold">F</kbd> 插旗 / 拔旗
            </div>
            <div>
              <kbd className="font-mono font-bold">P</kbd> 铅笔草稿模式（儿童模式）
            </div>
            <div>
              <kbd className="font-mono font-bold">H</kbd> 推理提示 / 看结论
            </div>
            <div>
              <kbd className="font-mono font-bold">R</kbd> 重新开始一局
            </div>
            <div>
              <kbd className="font-mono font-bold">Esc</kbd> 关闭提示或弹窗
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

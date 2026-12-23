import React, { useEffect, useRef } from 'react';
import { Terminal, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { LogMessage } from '../types';

interface LogDrawerProps {
  logs: LogMessage[];
  open: boolean;
  onToggle: () => void;
  onClear: () => void;
}

const LEVEL_STYLES: Record<LogMessage['level'], string> = {
  info: 'text-slate-200',
  success: 'text-emerald-400',
  warn: 'text-amber-300',
  error: 'text-rose-400',
};

export const LogDrawer: React.FC<LogDrawerProps> = ({ logs, open, onToggle, onClear }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, open]);

  return (
    <div className="border-t border-slate-200 bg-slate-950 text-slate-100 shrink-0">
      <div
        onClick={onToggle}
        className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-slate-900 transition-colors"
      >
        <div className="flex items-center gap-2 text-xs font-medium">
          <Terminal className="w-4 h-4 text-sky-400" />
          <span>Nhật ký thực thi trực tiếp (PowerShell / Winget)</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">
            {logs.length} dòng
          </span>
        </div>
        <div className="flex items-center gap-2">
          {logs.length > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white"
              title="Xóa nhật ký"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Xóa
            </button>
          )}
          {open ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
        </div>
      </div>

      {open && (
        <div className="h-44 overflow-y-auto px-4 py-2 font-mono text-xs space-y-1 bg-slate-950 border-t border-slate-800 select-text">
          {logs.length === 0 ? (
            <div className="text-slate-500 italic">
              Chưa có tác vụ nào chạy. Kết quả thực thi lệnh hệ thống sẽ hiện trực tiếp tại đây.
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex gap-2 leading-relaxed">
                <span className="text-slate-500 shrink-0">[{log.timestamp}]</span>
                <span className="text-sky-400 shrink-0">[{log.source}]</span>
                <span className={`break-all ${LEVEL_STYLES[log.level]}`}>{log.text}</span>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
};

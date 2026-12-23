import React, { useEffect, useRef, useState } from 'react';
import { Monitor, Keyboard, Volume2, Mic, Camera, RotateCcw } from 'lucide-react';

const SCREEN_COLORS = [
  { name: 'Đỏ (Dead Pixel)', bg: '#ef4444' },
  { name: 'Xanh lá', bg: '#22c55e' },
  { name: 'Xanh dương', bg: '#2563eb' },
  { name: 'Trắng tinh (Kiểm tra ố vàng)', bg: '#ffffff' },
  { name: 'Đen tuyền (Kiểm tra hở sáng)', bg: '#000000' },
  { name: 'Xám 50%', bg: '#64748b' },
];

const KEY_ROWS = [
  ['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
  ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace'],
  ['Tab', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', 'Backslash'],
  ['CapsLock', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Enter'],
  ['ShiftLeft', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', 'ShiftRight'],
  ['ControlLeft', 'MetaLeft', 'AltLeft', 'Space', 'AltRight', 'ControlRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'],
];

function shortKeyLabel(code: string): string {
  return code
    .replace('Key', '')
    .replace('Digit', '')
    .replace('Arrow', '')
    .replace('Left', 'L')
    .replace('Right', 'R')
    .replace('Control', 'Ctrl')
    .replace('Backquote', '`')
    .replace('Backspace', 'Bksp')
    .replace('Bracket', '[')
    .replace('Backslash', '\\')
    .replace('Semicolon', ';')
    .replace('Quote', "'")
    .replace('Comma', ',')
    .replace('Period', '.')
    .replace('Slash', '/')
    .replace('Minus', '-')
    .replace('Equal', '=');
}

export const HardwareTestPage: React.FC = () => {
  const [subTab, setSubTab] = useState<'screen' | 'keyboard' | 'audio' | 'webcam'>('screen');

  // Screen test
  const [fullScreenIdx, setFullScreenIdx] = useState<number | null>(null);

  // Keyboard test
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(new Set());
  const [lastKey, setLastKey] = useState('');

  // Mic test
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);

  // Webcam test
  const [camActive, setCamActive] = useState(false);
  const [camInfo, setCamInfo] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (fullScreenIdx !== null) {
        if (e.key === 'Escape') {
          setFullScreenIdx(null);
        } else {
          setFullScreenIdx((prev) => (prev === null ? null : (prev + 1) % SCREEN_COLORS.length));
        }
        return;
      }
      if (subTab === 'keyboard') {
        e.preventDefault();
        setPressedKeys((prev) => new Set(prev).add(e.code));
        setLastKey(`${e.key} (${e.code})`);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subTab, fullScreenIdx]);

  useEffect(() => {
    return () => {
      stopMic();
      stopCam();
    };
  }, []);

  const playTone = (pan: -1 | 0 | 1) => {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const panner = ctx.createStereoPanner();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = pan === -1 ? 440 : pan === 1 ? 587.33 : 523.25;
    panner.pan.value = pan;
    gain.gain.value = 0.25;
    osc.connect(panner).connect(gain).connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, 900);
  };

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        micRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      alert('Không thể truy cập Microphone. Hãy kiểm tra quyền truy cập Mic trong Windows.');
    }
  };

  const stopMic = () => {
    if (micRafRef.current) cancelAnimationFrame(micRafRef.current);
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    setMicActive(false);
    setMicLevel(0);
  };

  const startCam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      camStreamRef.current = stream;
      setCamActive(true);
      const track = stream.getVideoTracks()[0];
      const settings = track.getSettings();
      setCamInfo(`${track.label} · ${settings.width ?? '?'}x${settings.height ?? '?'}`);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 50);
    } catch {
      alert('Không tìm thấy Webcam hoặc chưa cấp quyền Camera.');
    }
  };

  const stopCam = () => {
    camStreamRef.current?.getTracks().forEach((t) => t.stop());
    camStreamRef.current = null;
    setCamActive(false);
    setCamInfo('');
  };

  return (
    <div className="space-y-4">
      {fullScreenIdx !== null && (
        <div
          onClick={() => setFullScreenIdx((fullScreenIdx + 1) % SCREEN_COLORS.length)}
          style={{ backgroundColor: SCREEN_COLORS[fullScreenIdx].bg }}
          className="fixed inset-0 z-50 cursor-pointer flex items-end justify-center pb-8"
        >
          <div className="px-4 py-2 rounded-full bg-black/60 text-white text-xs font-medium backdrop-blur">
            {SCREEN_COLORS[fullScreenIdx].name} — Click để đổi màu · Bấm ESC để thoát
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Test Phần Cứng Toàn Diện</h2>
          <p className="text-xs text-slate-500">
            Kiểm tra nhanh màn hình (điểm chết/hở sáng), bàn phím, loa trái/phải, microphone và webcam cho laptop/PC.
          </p>
        </div>

        <div className="flex bg-slate-200/80 p-1 rounded-xl">
          {[
            { id: 'screen', label: 'Màn hình', icon: <Monitor className="w-3.5 h-3.5" /> },
            { id: 'keyboard', label: 'Bàn phím', icon: <Keyboard className="w-3.5 h-3.5" /> },
            { id: 'audio', label: 'Loa & Mic', icon: <Volume2 className="w-3.5 h-3.5" /> },
            { id: 'webcam', label: 'Webcam', icon: <Camera className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                subTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'screen' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="text-sm font-semibold text-slate-900">
            Chọn màu toàn màn hình để kiểm tra điểm chết (Dead Pixel) & hở sáng:
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {SCREEN_COLORS.map((c, idx) => (
              <button
                key={c.name}
                onClick={() => setFullScreenIdx(idx)}
                className="p-4 rounded-2xl border border-slate-200 hover:shadow-md transition-all flex items-center gap-3 text-left"
              >
                <span
                  className="w-8 h-8 rounded-lg border border-slate-300 shrink-0"
                  style={{ backgroundColor: c.bg }}
                />
                <span className="text-xs font-semibold text-slate-800">{c.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {subTab === 'keyboard' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-600">
              Hãy bấm lần lượt các phím trên bàn phím. Phím gần nhất:{' '}
              <strong className="font-mono text-blue-600">{lastKey || 'Chưa bấm'}</strong> · Đã test:{' '}
              <strong>{pressedKeys.size} phím</strong>
            </div>
            <button
              onClick={() => {
                setPressedKeys(new Set());
                setLastKey('');
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          <div className="space-y-1.5 overflow-x-auto pb-2">
            {KEY_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex gap-1.5">
                {row.map((code) => {
                  const hit = pressedKeys.has(code);
                  return (
                    <div
                      key={code}
                      className={`h-10 min-w-[40px] px-2 rounded-lg border text-[11px] font-mono font-semibold flex items-center justify-center transition-colors ${
                        code === 'Space' ? 'flex-1 min-w-[180px]' : ''
                      } ${
                        hit
                          ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-300'
                      }`}
                    >
                      {shortKeyLabel(code)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'audio' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-blue-600" /> Kiểm tra Loa Trái / Phải
            </div>
            <p className="text-xs text-slate-500">
              Phát tín hiệu âm thanh chuẩn riêng từng kênh để kiểm tra loa rè hoặc mất tiếng 1 bên.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => playTone(-1)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Phát Loa Trái (L)
              </button>
              <button
                onClick={() => playTone(1)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Phát Loa Phải (R)
              </button>
              <button
                onClick={() => playTone(0)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Cả 2 Loa (Stereo)
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
              <Mic className="w-4 h-4 text-rose-600" /> Kiểm tra Microphone
            </div>
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-75"
                style={{ width: `${micLevel}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">Mức tín hiệu: {micLevel}%</span>
              {!micActive ? (
                <button
                  onClick={startMic}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                >
                  Bật test Mic
                </button>
              ) : (
                <button
                  onClick={stopMic}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold"
                >
                  Tắt Mic
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'webcam' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-600">
              {camInfo || 'Bấm nút bên phải để bật kiểm tra Webcam trực tiếp.'}
            </div>
            {!camActive ? (
              <button
                onClick={startCam}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Bật Webcam
              </button>
            ) : (
              <button
                onClick={stopCam}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                Tắt Webcam
              </button>
            )}
          </div>
          <div className="bg-slate-950 rounded-2xl overflow-hidden aspect-video max-h-96 flex items-center justify-center">
            {camActive ? (
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-contain" />
            ) : (
              <div className="text-slate-500 text-xs">Chưa bật camera</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

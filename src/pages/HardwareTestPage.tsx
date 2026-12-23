import React, { useEffect, useRef, useState } from 'react';
import {
  Monitor,
  Keyboard,
  Mouse,
  Volume2,
  Mic,
  Camera,
  BatteryCharging,
  Gauge,
  RotateCcw,
  RefreshCw,
  Play,
  Square,
} from 'lucide-react';
import { BatteryHealthInfo } from '../types';

const SCREEN_TESTS = [
  { name: 'Đỏ (Dead Pixel)', bg: '#ef4444', gradient: '' },
  { name: 'Xanh lá', bg: '#22c55e', gradient: '' },
  { name: 'Xanh dương', bg: '#2563eb', gradient: '' },
  { name: 'Trắng tinh (Kiểm tra ố vàng)', bg: '#ffffff', gradient: '' },
  { name: 'Đen tuyền (Kiểm tra hở sáng)', bg: '#000000', gradient: '' },
  { name: 'Dải chuyển màu (Gradient)', bg: '#000000', gradient: 'linear-gradient(90deg, #000000 0%, #ef4444 25%, #22c55e 50%, #2563eb 75%, #ffffff 100%)' },
  { name: 'Tương phản xám (Contrast)', bg: '#000000', gradient: 'linear-gradient(90deg, #000 0%, #222 14%, #444 28%, #666 42%, #888 57%, #aaa 71%, #ccc 85%, #fff 100%)' },
];

const KEY_ROWS_FULL = [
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
  const [subTab, setSubTab] = useState<
    'keyboard' | 'mouse' | 'screen' | 'webcam' | 'mic' | 'speaker' | 'battery' | 'fps'
  >('keyboard');

  // 1. Keyboard
  const [kbLayout, setKbLayout] = useState<'full' | 'tkl' | '60'>('full');
  const [pressedKeys, setPressedKeys] = useState<Set<string>>(new Set());
  const [keyHistory, setKeyHistory] = useState<string[]>([]);
  const [keyTimestamps, setKeyTimestamps] = useState<number[]>([]);

  // 2. Mouse & Switch
  const [mouseCounts, setMouseCounts] = useState({ left: 0, middle: 0, right: 0, wheelUp: 0, wheelDown: 0 });
  const [debounceMs, setDebounceMs] = useState(80);
  const [doubleClickCount, setDoubleClickCount] = useState(0);
  const [mouseCps, setMouseCps] = useState(0);
  const [holding, setHolding] = useState(false);
  const [holdBrokenCount, setHoldBrokenCount] = useState(0);
  const lastClickRef = useRef<number>(0);
  const clickTimesRef = useRef<number[]>([]);

  // 3. Screen
  const [fullScreenIdx, setFullScreenIdx] = useState<number | null>(null);

  // 4. Webcam
  const [camDevices, setCamDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCamId, setSelectedCamId] = useState('');
  const [camActive, setCamActive] = useState(false);
  const [camInfo, setCamInfo] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);

  // 5. Mic (VU + Gain + Record/Playback)
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micGain, setMicGain] = useState(1.0);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // 6. Speaker Synth
  const [sweepRunning, setSweepRunning] = useState(false);

  // 7. Battery
  const [battery, setBattery] = useState<BatteryHealthInfo | null>(null);
  const [loadingBat, setLoadingBat] = useState(false);

  // 8. Display FPS & Ghosting
  const [fps, setFps] = useState(0);
  const [jankCount, setJankCount] = useState(0);
  const [ghostPos, setGhostPos] = useState(0);

  // Keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (fullScreenIdx !== null) {
        if (e.key === 'Escape') setFullScreenIdx(null);
        else setFullScreenIdx((prev) => (prev === null ? null : (prev + 1) % SCREEN_TESTS.length));
        return;
      }
      if (subTab === 'keyboard') {
        e.preventDefault();
        const now = Date.now();
        setPressedKeys((prev) => new Set(prev).add(e.code));
        setKeyHistory((prev) => [`${e.key} (${e.code})`, ...prev.slice(0, 14)]);
        setKeyTimestamps((prev) => [...prev.filter((t) => now - t < 60000), now]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subTab, fullScreenIdx]);

  // FPS & Ghosting loop
  useEffect(() => {
    if (subTab !== 'fps') return;
    let raf = 0;
    let last = performance.now();
    let frames = 0;
    let secStart = last;
    let pos = 0;
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      if (dt > 34) setJankCount((c) => c + 1);
      frames++;
      if (now - secStart >= 500) {
        setFps(Math.round((frames * 1000) / (now - secStart)));
        frames = 0;
        secStart = now;
      }
      pos = (pos + dt * 0.25) % 100;
      setGhostPos(pos);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [subTab]);

  // Battery load
  const loadBattery = async () => {
    setLoadingBat(true);
    try {
      setBattery(await window.winkit.sysadmin.getBatteryHealth());
    } finally {
      setLoadingBat(false);
    }
  };

  useEffect(() => {
    if (subTab === 'battery' && !battery) loadBattery();
    if (subTab === 'webcam' && navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then((devs) => {
        const cams = devs.filter((d) => d.kind === 'videoinput');
        setCamDevices(cams);
        if (cams.length > 0 && !selectedCamId) setSelectedCamId(cams[0].deviceId);
      });
    }
  }, [subTab]);

  useEffect(() => {
    return () => {
      stopMic();
      stopCam();
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    const now = performance.now();
    if (e.button === 0) {
      setHolding(true);
      if (lastClickRef.current > 0 && now - lastClickRef.current < debounceMs) {
        setDoubleClickCount((c) => c + 1);
      }
      lastClickRef.current = now;
      clickTimesRef.current = [...clickTimesRef.current.filter((t) => now - t < 1000), now];
      setMouseCps(clickTimesRef.current.length);
      setMouseCounts((m) => ({ ...m, left: m.left + 1 }));
    } else if (e.button === 1) {
      setMouseCounts((m) => ({ ...m, middle: m.middle + 1 }));
    } else if (e.button === 2) {
      setMouseCounts((m) => ({ ...m, right: m.right + 1 }));
    }
  };

  const playFreq = (freq: number, pan: -1 | 0 | 1, durationMs = 900) => {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const panner = ctx.createStereoPanner();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    panner.pan.value = pan;
    gain.gain.value = 0.25;
    osc.connect(panner).connect(gain).connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, durationMs);
  };

  const playSweep = () => {
    if (sweepRunning) return;
    setSweepRunning(true);
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(20, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(16000, ctx.currentTime + 4);
    gain.gain.value = 0.2;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
      setSweepRunning(false);
    }, 4100);
  };

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const gainNode = ctx.createGain();
      gainNode.gain.value = micGain;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(gainNode).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100 * micGain)));
        micRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      alert('Không thể truy cập Microphone.');
    }
  };

  const stopMic = () => {
    if (micRafRef.current) cancelAnimationFrame(micRafRef.current);
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    setMicActive(false);
    setMicLevel(0);
  };

  const toggleRecordMic = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = micStreamRef.current || (await navigator.mediaDevices.getUserMedia({ audio: true }));
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioUrl(URL.createObjectURL(blob));
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(true);
    } catch {
      alert('Không thể ghi âm Microphone.');
    }
  };

  const startCam = async () => {
    try {
      stopCam();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: selectedCamId ? { deviceId: { exact: selectedCamId } } : true,
      });
      camStreamRef.current = stream;
      setCamActive(true);
      const track = stream.getVideoTracks()[0];
      const s = track.getSettings();
      setCamInfo(`${track.label} · ${s.width ?? '?'}x${s.height ?? '?'} @ ${s.frameRate ? Math.round(s.frameRate) : '?'} FPS`);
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

  const visibleKeyRows = kbLayout === '60' ? KEY_ROWS_FULL.slice(1) : KEY_ROWS_FULL;
  const apm = keyTimestamps.length;

  return (
    <div className="space-y-4">
      {fullScreenIdx !== null && (
        <div
          onClick={() => setFullScreenIdx((fullScreenIdx + 1) % SCREEN_TESTS.length)}
          style={{
            backgroundColor: SCREEN_TESTS[fullScreenIdx].bg,
            backgroundImage: SCREEN_TESTS[fullScreenIdx].gradient || undefined,
          }}
          className="fixed inset-0 z-50 cursor-pointer flex items-end justify-center pb-8"
        >
          <div className="px-4 py-2 rounded-full bg-black/70 text-white text-xs font-medium backdrop-blur">
            {SCREEN_TESTS[fullScreenIdx].name} — Click để đổi màu · Bấm ESC để thoát
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Bộ Chẩn Đoán Phần Cứng Toàn Diện (8 Công Cụ)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Kiểm tra Bàn phím (APM/CPS), Chuột (Double-Click/Hold), Màn hình (Dead Pixel/Gradient), Webcam, Mic (Ghi âm/Gain), Loa (Bass/Mid/Treble/Sweep), Pin Laptop & Tần số quét FPS/Hz.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-slate-200/80 dark:bg-slate-800 p-1.5 rounded-xl">
        {[
          { id: 'keyboard', label: '1. Bàn phím', icon: <Keyboard className="w-3.5 h-3.5" /> },
          { id: 'mouse', label: '2. Chuột & Switch', icon: <Mouse className="w-3.5 h-3.5" /> },
          { id: 'screen', label: '3. Màn hình', icon: <Monitor className="w-3.5 h-3.5" /> },
          { id: 'webcam', label: '4. Webcam', icon: <Camera className="w-3.5 h-3.5" /> },
          { id: 'mic', label: '5. Microphone', icon: <Mic className="w-3.5 h-3.5" /> },
          { id: 'speaker', label: '6. Loa Synth', icon: <Volume2 className="w-3.5 h-3.5" /> },
          { id: 'battery', label: '7. Pin Laptop', icon: <BatteryCharging className="w-3.5 h-3.5" /> },
          { id: 'fps', label: '8. FPS & Ghosting', icon: <Gauge className="w-3.5 h-3.5" /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              subTab === t.id
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* 1. KEYBOARD */}
      {subTab === 'keyboard' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-3">
              <span>Đã test: <strong>{pressedKeys.size} phím</strong></span>
              <span>Tốc độ: <strong className="text-[#0052CC]">{apm} APM</strong> ({(apm / 60).toFixed(1)} CPS)</span>
              <span>Gần nhất: <strong className="font-mono text-emerald-600">{keyHistory[0] || '—'}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={kbLayout}
                onChange={(e) => setKbLayout(e.target.value as 'full' | 'tkl' | '60')}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
              >
                <option value="full">Fullsize 100%</option>
                <option value="tkl">TKL 80%</option>
                <option value="60">Compact 60%</option>
              </select>
              <button
                onClick={() => {
                  setPressedKeys(new Set());
                  setKeyHistory([]);
                  setKeyTimestamps([]);
                }}
                className="flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
          </div>

          <div className="space-y-1.5 overflow-x-auto pb-2">
            {visibleKeyRows.map((row, rIdx) => (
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
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {shortKeyLabel(code)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {keyHistory.length > 0 && (
            <div className="text-[11px] text-slate-500 flex flex-wrap gap-1.5">
              <span>Lịch sử:</span>
              {keyHistory.map((k, i) => (
                <span key={i} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                  {k}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. MOUSE & SWITCH TEST */}
      {subTab === 'mouse' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs">
              <span>Ngưỡng Double-Click: <strong>{debounceMs} ms</strong></span>
              <input
                type="range"
                min={20}
                max={200}
                value={debounceMs}
                onChange={(e) => setDebounceMs(Number(e.target.value))}
                className="w-32"
              />
            </div>
            <button
              onClick={() => {
                setMouseCounts({ left: 0, middle: 0, right: 0, wheelUp: 0, wheelDown: 0 });
                setDoubleClickCount(0);
                setHoldBrokenCount(0);
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          <div
            onMouseDown={handleMouseDown}
            onMouseUp={() => setHolding(false)}
            onMouseLeave={() => {
              if (holding) {
                setHolding(false);
                setHoldBrokenCount((c) => c + 1);
              }
            }}
            onContextMenu={(e) => e.preventDefault()}
            onWheel={(e) =>
              setMouseCounts((m) => ({
                ...m,
                wheelUp: m.wheelUp + (e.deltaY < 0 ? 1 : 0),
                wheelDown: m.wheelDown + (e.deltaY > 0 ? 1 : 0),
              }))
            }
            className={`h-44 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer select-none transition-colors ${
              holding
                ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40'
            }`}
          >
            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {holding ? 'Đang GIỮ chuột trái (Hold Test OK)...' : 'Click Trái / Phải / Giữa hoặc Cuộn con lăn tại đây'}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Tốc độ: <strong>{mouseCps} CPS</strong> · Phát hiện lỗi Double-Click:{' '}
              <strong className={doubleClickCount > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                {doubleClickCount} lần
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
            {[
              ['Chuột Trái', mouseCounts.left],
              ['Chuột Giữa', mouseCounts.middle],
              ['Chuột Phải', mouseCounts.right],
              ['Cuộn Lên', mouseCounts.wheelUp],
              ['Cuộn Xuống', mouseCounts.wheelDown],
            ].map(([lbl, val]) => (
              <div key={String(lbl)} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-slate-500">{lbl}</div>
                <div className="text-lg font-extrabold mt-0.5">{val}</div>
              </div>
            ))}
          </div>
          {holdBrokenCount > 0 && (
            <div className="text-xs text-amber-600">
              Cảnh báo: Đã nhả giữa chừng khi đang giữ chuột {holdBrokenCount} lần.
            </div>
          )}
        </div>
      )}

      {/* 3. SCREEN */}
      {subTab === 'screen' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Chọn chế độ toàn màn hình (Dead Pixel, Hở sáng, Gradient & Contrast):
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {SCREEN_TESTS.map((c, idx) => (
              <button
                key={c.name}
                onClick={() => setFullScreenIdx(idx)}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:shadow-md transition-all flex items-center gap-3 text-left"
              >
                <span
                  className="w-9 h-9 rounded-lg border border-slate-300 shrink-0"
                  style={{ backgroundColor: c.bg, backgroundImage: c.gradient || undefined }}
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{c.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 4. WEBCAM */}
      {subTab === 'webcam' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {camDevices.length > 0 && (
                <select
                  value={selectedCamId}
                  onChange={(e) => setSelectedCamId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-800 text-xs"
                >
                  {camDevices.map((d, i) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || `Camera #${i + 1}`}
                    </option>
                  ))}
                </select>
              )}
              <span className="text-xs text-slate-500">{camInfo || 'Chưa bật camera'}</span>
            </div>
            {!camActive ? (
              <button onClick={startCam} className="px-4 py-2 rounded-xl bg-[#0052CC] text-white text-xs font-semibold">
                Bật Webcam
              </button>
            ) : (
              <button onClick={stopCam} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold">
                Tắt Webcam
              </button>
            )}
          </div>
          <div className="bg-slate-950 rounded-2xl overflow-hidden aspect-video max-h-96 flex items-center justify-center">
            {camActive ? (
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-contain" />
            ) : (
              <div className="text-slate-500 text-xs">Bấm "Bật Webcam" để xem luồng video trực tiếp</div>
            )}
          </div>
        </div>
      )}

      {/* 5. MICROPHONE */}
      {subTab === 'mic' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-w-2xl">
          <div className="font-bold text-sm flex items-center gap-1.5">
            <Mic className="w-4 h-4 text-rose-600" /> Phân tích VU Meter, Gain Control & Ghi âm phát lại
          </div>
          <div className="w-full h-4 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 transition-all duration-75" style={{ width: `${micLevel}%` }} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span>Gain: <strong>{micGain.toFixed(1)}x</strong></span>
              <input
                type="range"
                min={0.5}
                max={3}
                step={0.1}
                value={micGain}
                onChange={(e) => setMicGain(Number(e.target.value))}
              />
            </div>
            <div className="flex gap-2">
              {!micActive ? (
                <button onClick={startMic} className="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-semibold">
                  Bật VU Meter
                </button>
              ) : (
                <button onClick={stopMic} className="px-3.5 py-2 rounded-xl bg-slate-800 text-white font-semibold">
                  Tắt Mic
                </button>
              )}
              <button
                onClick={toggleRecordMic}
                className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-white font-semibold ${
                  recording ? 'bg-amber-600' : 'bg-[#0052CC]'
                }`}
              >
                {recording ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {recording ? 'Dừng ghi âm' : 'Ghi âm thử'}
              </button>
            </div>
          </div>
          {audioUrl && (
            <div className="pt-2">
              <div className="text-xs text-slate-500 mb-1">Phát lại bản ghi âm kiểm tra độ rè / lọc nhiễu:</div>
              <audio controls src={audioUrl} className="w-full" />
            </div>
          )}
        </div>
      )}

      {/* 6. SPEAKER SYNTHESIZER */}
      {subTab === 'speaker' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="font-bold text-sm flex items-center gap-1.5">
            <Volume2 className="w-4 h-4 text-blue-600" /> Bộ Tổng Hợp Âm Thanh Loa (Bass · Mid · Treble · Sweep · L/R)
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            <button onClick={() => playFreq(80, 0)} className="p-3 rounded-xl bg-slate-900 text-white text-xs font-semibold">
              Bass (80 Hz)
            </button>
            <button onClick={() => playFreq(1000, 0)} className="p-3 rounded-xl bg-blue-600 text-white text-xs font-semibold">
              Mid (1 KHz)
            </button>
            <button onClick={() => playFreq(8000, 0)} className="p-3 rounded-xl bg-violet-600 text-white text-xs font-semibold">
              Treble (8 KHz)
            </button>
            <button
              onClick={playSweep}
              disabled={sweepRunning}
              className="p-3 rounded-xl bg-amber-600 text-white text-xs font-semibold disabled:opacity-50"
            >
              {sweepRunning ? 'Đang quét 20Hz-16kHz...' : 'Frequency Sweep (20Hz-16kHz)'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button onClick={() => playFreq(440, -1)} className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold">
              Loa Trái (Left)
            </button>
            <button onClick={() => playFreq(587.33, 1)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
              Loa Phải (Right)
            </button>
            <button onClick={() => playFreq(523.25, 0)} className="px-4 py-2 rounded-xl bg-slate-700 text-white text-xs font-semibold">
              Cả 2 Loa (Stereo)
            </button>
          </div>
        </div>
      )}

      {/* 7. BATTERY HEALTH */}
      {subTab === 'battery' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sm flex items-center gap-1.5">
              <BatteryCharging className="w-4 h-4 text-emerald-600" /> Sức Khỏe Pin Laptop (Wear Level & Cycle Count)
            </div>
            <button
              onClick={loadBattery}
              disabled={loadingBat}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingBat ? 'animate-spin' : ''}`} /> Quét lại
            </button>
          </div>
          {battery && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-slate-500">Nguồn điện / Mức pin</div>
                <div className="text-base font-extrabold mt-0.5">
                  {battery.present ? `${battery.chargePercent}% (${battery.acOnline ? 'Cắm sạc AC' : 'Dùng Pin'})` : 'Desktop PC (Không có Pin)'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-slate-500">Dung lượng thiết kế (Design)</div>
                <div className="text-base font-extrabold mt-0.5">
                  {battery.designCapacityMWh ? `${battery.designCapacityMWh.toLocaleString()} mWh` : 'N/A'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-slate-500">Dung lượng sạc đầy thực tế</div>
                <div className="text-base font-extrabold mt-0.5">
                  {battery.fullChargeCapacityMWh ? `${battery.fullChargeCapacityMWh.toLocaleString()} mWh` : 'N/A'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-slate-500">Mức độ chai pin (Wear Level)</div>
                <div className={`text-base font-extrabold mt-0.5 ${battery.wearPercent !== null && battery.wearPercent > 30 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {battery.wearPercent !== null ? `${battery.wearPercent}%` : 'N/A'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-slate-500">Số chu kỳ sạc (Cycle Count)</div>
                <div className="text-base font-extrabold mt-0.5">{battery.cycleCount ?? 'N/A'}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                <div className="text-slate-500">Điện áp (Voltage)</div>
                <div className="text-base font-extrabold mt-0.5">{battery.voltageMv ? `${(battery.voltageMv / 1000).toFixed(2)} V` : 'N/A'}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 8. FPS & GHOSTING */}
      {subTab === 'fps' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold text-sm">Đo Tần Số Quét (Hz / FPS) & Bài Test Bóng Ma (Ghosting)</div>
              <div className="text-xs text-slate-500">
                Số khung hình thực tế: <strong className="text-[#0052CC] text-base">{fps} Hz / FPS</strong> · Độ giật (Jank frames): <strong>{jankCount}</strong>
              </div>
            </div>
            <button
              onClick={() => setJankCount(0)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold"
            >
              Reset Jank
            </button>
          </div>
          <div className="relative h-28 rounded-2xl bg-slate-950 overflow-hidden border border-slate-800">
            <div
              style={{ left: `${ghostPos}%` }}
              className="absolute top-1/2 -translate-y-1/2 w-12 h-16 rounded-lg bg-cyan-400 shadow-lg shadow-cyan-500/40 flex items-center justify-center text-[10px] font-bold text-slate-950"
            >
              UFO
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

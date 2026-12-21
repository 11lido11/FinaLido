import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BREAK_NUDGE_SECONDS,
  SNAKE_GRID_SIZE,
  createInitialSnake,
  enqueueDirection,
  formatBreakTimer,
  getTickIntervalMs,
  loadSnakeHighScore,
  saveSnakeHighScore,
  spawnFoodOnFreeTile,
  stepSnake,
  type GridPoint,
  type SnakeDirection,
  type SnakeFood,
} from '../engine/snakeEngine';
import { useAnimatedMount } from '../hooks/useAnimatedMount';
import { useLanguage } from '../i18n/LanguageContext';
import { useTheme } from '../context/ThemeContext';

interface BreakSnakeModalProps {
  open: boolean;
  onClose: () => void;
}

type GamePhase = 'start' | 'playing' | 'paused' | 'gameover';

const GAME_OVER_LINES = {
  ar: [
    'خسرت؟ طب يلا نرجع للمذاكرة بقى',
    'فصلة لطيفة! جاهز تكمل؟',
    'أحسن من إنك تفتح تيك توك!',
    'مخك فاق كده؟ نكمّل فاينل؟',
  ],
  en: [
    'Game over — back to studying?',
    'Nice reset! Ready to lock in?',
    'Still better than doomscrolling!',
    'Brain refreshed? Back to finals!',
  ],
} as const;

let snakeAudioCtx: AudioContext | null = null;
function playBlip(kind: 'eat' | 'over'): void {
  try {
    if (typeof window === 'undefined') return;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    if (!snakeAudioCtx || snakeAudioCtx.state === 'closed') {
      snakeAudioCtx = new Ctor();
    }
    if (snakeAudioCtx.state === 'suspended') {
      void snakeAudioCtx.resume().catch(() => {});
    }
    const now = snakeAudioCtx.currentTime;
    const osc = snakeAudioCtx.createOscillator();
    const gain = snakeAudioCtx.createGain();
    if (kind === 'eat') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.07);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain);
      gain.connect(snakeAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      osc.connect(gain);
      gain.connect(snakeAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  } catch {
    // Never throw if audio is blocked or unsupported
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function BreakSnakeModal({ open, onClose }: BreakSnakeModalProps) {
  const { lang, isRTL } = useLanguage();
  const { isDark } = useTheme();
  const isDarkRef = useRef(isDark);
  const { rendered, closing } = useAnimatedMount(open, 180);

  const [phase, setPhase] = useState<GamePhase>('start');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => loadSnakeHighScore());
  const [isNewHigh, setIsNewHigh] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [gameOverLineIdx, setGameOverLineIdx] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardWrapperRef = useRef<HTMLDivElement | null>(null);
  const snakeRef = useRef<GridPoint[]>(createInitialSnake());
  const directionRef = useRef<SnakeDirection>('right');
  const queueRef = useRef<SnakeDirection[]>([]);
  const foodRef = useRef<SnakeFood | null>(spawnFoodOnFreeTile(snakeRef.current));
  const scoreRef = useRef(0);
  const highScoreRef = useRef(highScore);
  const soundOnRef = useRef(soundOn);
  const phaseRef = useRef<GamePhase>('start');
  const touchStartRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);
  const tickAccumulatorRef = useRef(0);

  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const stopLoop = useCallback(() => {
    lastFrameTimeRef.current = null;
    tickAccumulatorRef.current = 0;
  }, []);

  const drawBoard = useCallback((pulseTime = 0) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssSize = Math.max(180, Math.round(rect.width || 340));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssSize * dpr);
    const targetH = Math.round(cssSize * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dark = isDarkRef.current;

    // Board background (deep obsidian in dark mode, crisp slate-ice in light mode)
    ctx.fillStyle = dark ? '#060b14' : '#E9EFF6';
    ctx.fillRect(0, 0, cssSize, cssSize);

    const cell = cssSize / SNAKE_GRID_SIZE;

    // Subtle grid lines & intersection dots
    ctx.strokeStyle = dark ? 'rgba(34, 211, 238, 0.055)' : 'rgba(8, 145, 178, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < SNAKE_GRID_SIZE; i += 1) {
      const pos = Math.round(i * cell) + 0.5;
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, cssSize);
      ctx.moveTo(0, pos);
      ctx.lineTo(cssSize, pos);
    }
    ctx.stroke();

    ctx.fillStyle = dark ? 'rgba(34, 211, 238, 0.09)' : 'rgba(8, 145, 178, 0.18)';
    for (let y = 1; y < SNAKE_GRID_SIZE; y += 2) {
      for (let x = 1; x < SNAKE_GRID_SIZE; x += 2) {
        ctx.fillRect(x * cell - 1, y * cell - 1, 2, 2);
      }
    }

    // Glowing pulsing food orb (fast fake glow: soft translucent halo circle, zero shadowBlur)
    const food = foodRef.current;
    if (food) {
      const pulse = 0.88 + 0.14 * Math.sin(pulseTime / 210);
      const cx = food.x * cell + cell / 2;
      const cy = food.y * cell + cell / 2;
      const r = cell * 0.34 * pulse;

      ctx.globalAlpha = 0.24;
      ctx.fillStyle = food.color;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = food.color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(cx - r * 0.28, cy - r * 0.28, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Snake segments (Cyan -> Emerald neon gradient with zero-blur fake halo glow)
    const snake = snakeRef.current;
    const len = snake.length;
    for (let i = len - 1; i >= 0; i -= 1) {
      const seg = snake[i];
      const t = len <= 1 ? 0 : i / (len - 1);
      // Interpolate #22d3ee (34,211,238) -> #10b981 (16,185,129)
      const rr = Math.round(34 + (16 - 34) * t);
      const gg = Math.round(211 + (185 - 211) * t);
      const bb = Math.round(238 + (129 - 238) * t);

      const pad = i === 0 ? 1.2 : 1.8;
      const sx = seg.x * cell + pad;
      const sy = seg.y * cell + pad;
      const sw = cell - pad * 2;
      const sh = cell - pad * 2;

      if (i === 0) {
        ctx.fillStyle = `rgba(${rr}, ${gg}, ${bb}, 0.24)`;
        drawRoundedRect(ctx, sx - 2.5, sy - 2.5, sw + 5, sh + 5, cell * 0.44);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(${rr}, ${gg}, ${bb}, 0.14)`;
        drawRoundedRect(ctx, sx - 1.5, sy - 1.5, sw + 3, sh + 3, cell * 0.34);
        ctx.fill();
      }

      ctx.fillStyle = `rgb(${rr}, ${gg}, ${bb})`;
      drawRoundedRect(ctx, sx, sy, sw, sh, i === 0 ? cell * 0.34 : cell * 0.28);
      ctx.fill();
    }

    // Two tiny eyes on the head facing current travel direction
    if (snake.length > 0) {
      const head = snake[0];
      const dir = directionRef.current;
      const cx = head.x * cell + cell / 2;
      const cy = head.y * cell + cell / 2;
      const offset = cell * 0.19;
      const forward = cell * 0.17;
      let e1 = { x: cx, y: cy };
      let e2 = { x: cx, y: cy };
      if (dir === 'right') {
        e1 = { x: cx + forward, y: cy - offset };
        e2 = { x: cx + forward, y: cy + offset };
      } else if (dir === 'left') {
        e1 = { x: cx - forward, y: cy - offset };
        e2 = { x: cx - forward, y: cy + offset };
      } else if (dir === 'up') {
        e1 = { x: cx - offset, y: cy - forward };
        e2 = { x: cx + offset, y: cy - forward };
      } else {
        e1 = { x: cx - offset, y: cy + forward };
        e2 = { x: cx + offset, y: cy + forward };
      }

      const eyeR = Math.max(1.8, cell * 0.11);
      const pupilR = Math.max(0.9, eyeR * 0.5);
      for (const eye of [e1, e2]) {
        ctx.fillStyle = dark ? '#f8fafc' : '#ffffff';
        ctx.beginPath();
        ctx.arc(eye.x, eye.y, eyeR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = dark ? '#060b14' : '#0f172a';
        ctx.beginPath();
        ctx.arc(eye.x, eye.y, pupilR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, []);

  useEffect(() => {
    isDarkRef.current = isDark;
    drawBoard(performance.now());
  }, [isDark, drawBoard]);

  const resetRoundState = useCallback(() => {
    const initSnake = createInitialSnake();
    snakeRef.current = initSnake;
    directionRef.current = 'right';
    queueRef.current = [];
    foodRef.current = spawnFoodOnFreeTile(initSnake);
    scoreRef.current = 0;
    setScore(0);
    setIsNewHigh(false);
    drawBoard(performance.now());
  }, [drawBoard]);

  const startGame = useCallback(() => {
    stopLoop();
    resetRoundState();
    phaseRef.current = 'playing';
    setPhase('playing');
  }, [resetRoundState, stopLoop]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'playing') {
      stopLoop();
      phaseRef.current = 'paused';
      setPhase('paused');
    } else if (phaseRef.current === 'paused') {
      phaseRef.current = 'playing';
      setPhase('playing');
    }
  }, [stopLoop]);

  const queueDirection = useCallback((dir: SnakeDirection) => {
    if (phaseRef.current !== 'playing') return;
    queueRef.current = enqueueDirection(directionRef.current, queueRef.current, dir);
  }, []);

  // Reset cleanly whenever modal opens/closes
  useEffect(() => {
    if (open) {
      stopLoop();
      const loadedHigh = loadSnakeHighScore();
      setHighScore(loadedHigh);
      highScoreRef.current = loadedHigh;
      setElapsedSeconds(0);
      phaseRef.current = 'start';
      setPhase('start');
      resetRoundState();
    } else {
      stopLoop();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    }
  }, [open, resetRoundState, stopLoop]);

  const advanceOneTick = useCallback(() => {
    if (phaseRef.current !== 'playing') return;

    const result = stepSnake(
      snakeRef.current,
      directionRef.current,
      queueRef.current,
      foodRef.current,
      SNAKE_GRID_SIZE
    );

    directionRef.current = result.direction;
    queueRef.current = result.directionQueue;

    if (result.gameOver) {
      stopLoop();
      phaseRef.current = 'gameover';
      if (soundOnRef.current) playBlip('over');
      if (scoreRef.current > highScoreRef.current) {
        const saved = saveSnakeHighScore(scoreRef.current);
        highScoreRef.current = saved;
        setHighScore(saved);
        setIsNewHigh(true);
      }
      setGameOverLineIdx(Math.floor(Math.random() * GAME_OVER_LINES.en.length));
      setPhase('gameover');
      return;
    }

    snakeRef.current = result.snake;

    if (result.ateFood) {
      const nextScore = scoreRef.current + 1;
      scoreRef.current = nextScore;
      setScore(nextScore);
      if (soundOnRef.current) playBlip('eat');

      if (nextScore > highScoreRef.current) {
        const saved = saveSnakeHighScore(nextScore);
        highScoreRef.current = saved;
        setHighScore(saved);
        setIsNewHigh(true);
      }

      const nextFood = spawnFoodOnFreeTile(snakeRef.current, SNAKE_GRID_SIZE);
      foodRef.current = nextFood;
      if (!nextFood) {
        stopLoop();
        phaseRef.current = 'gameover';
        setGameOverLineIdx(Math.floor(Math.random() * GAME_OVER_LINES.en.length));
        setPhase('gameover');
      }
    }
  }, [stopLoop]);

  // Unified requestAnimationFrame loop runs STRICTLY while modal is open AND phase === 'playing'.
  // When idle/paused/gameover/closed, draw once and consume 0% CPU/GPU.
  useEffect(() => {
    if (!rendered || !open) return;
    if (phase !== 'playing') {
      drawBoard(0);
      return;
    }

    lastFrameTimeRef.current = null;
    tickAccumulatorRef.current = 0;

    const frame = (time: number) => {
      if (phaseRef.current !== 'playing') {
        lastFrameTimeRef.current = null;
        tickAccumulatorRef.current = 0;
        rafRef.current = null;
        return;
      }

      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = time;
      }
      const delta = Math.min(250, Math.max(0, time - lastFrameTimeRef.current));
      lastFrameTimeRef.current = time;
      tickAccumulatorRef.current += delta;

      const tickMs = getTickIntervalMs(scoreRef.current);
      if (tickAccumulatorRef.current >= tickMs) {
        tickAccumulatorRef.current %= tickMs;
        advanceOneTick();
      }

      drawBoard(time);
      if (phaseRef.current === 'playing') {
        rafRef.current = window.requestAnimationFrame(frame);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(frame);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameTimeRef.current = null;
      tickAccumulatorRef.current = 0;
    };
  }, [rendered, open, phase, drawBoard, advanceOneTick]);

  // Break elapsed timer (counts while actively playing)
  useEffect(() => {
    if (!open || phase !== 'playing') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, phase]);

  // Auto-pause when tab becomes hidden
  useEffect(() => {
    if (!open) return;
    const onVisibility = () => {
      if (document.hidden && phaseRef.current === 'playing') {
        stopLoop();
        phaseRef.current = 'paused';
        setPhase('paused');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [open, stopLoop]);

  // Keyboard controls using physical e.code (works with Arabic & English OS keyboard layouts)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;

      if (code === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space' ||
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD'
      ) {
        e.preventDefault();
      }

      if (code === 'Enter') {
        if (phaseRef.current === 'start' || phaseRef.current === 'gameover') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      if (code === 'Space' || code === 'KeyP') {
        if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (code === 'ArrowUp' || code === 'KeyW') queueDirection('up');
      else if (code === 'ArrowDown' || code === 'KeyS') queueDirection('down');
      else if (code === 'ArrowLeft' || code === 'KeyA') queueDirection('left');
      else if (code === 'ArrowRight' || code === 'KeyD') queueDirection('right');
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, queueDirection, startGame, togglePause]);

  // Native non-passive swipe listener on board wrapper: instant mid-gesture & chainable zig-zag turns
  useEffect(() => {
    if (!rendered || !open) return;
    const wrapper = boardWrapperRef.current;
    if (!wrapper) return;

    const SWIPE_THRESHOLD = 18;

    const onTouchStart = (e: TouchEvent) => {
      if (phaseRef.current !== 'playing') return;
      const touch = e.touches[0];
      if (!touch) return;
      touchStartRef.current = { x: touch.clientX, y: touch.clientY, id: touch.identifier };
    };

    const onTouchMove = (e: TouchEvent) => {
      if (phaseRef.current !== 'playing') return;
      e.preventDefault();

      const start = touchStartRef.current;
      const touch = start
        ? Array.from(e.touches).find((t) => t.identifier === start.id) ?? e.touches[0]
        : e.touches[0];
      if (!touch) return;
      if (!start) {
        touchStartRef.current = { x: touch.clientX, y: touch.clientY, id: touch.identifier };
        return;
      }

      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;

      if (Math.abs(dx) > Math.abs(dy)) {
        queueDirection(dx > 0 ? 'right' : 'left');
      } else {
        queueDirection(dy > 0 ? 'down' : 'up');
      }
      // Reset anchor immediately so player can chain turns without lifting their finger
      touchStartRef.current = { x: touch.clientX, y: touch.clientY, id: touch.identifier };
    };

    const onTouchEnd = () => {
      touchStartRef.current = null;
    };

    wrapper.addEventListener('touchstart', onTouchStart, { passive: false });
    wrapper.addEventListener('touchmove', onTouchMove, { passive: false });
    wrapper.addEventListener('touchend', onTouchEnd);
    wrapper.addEventListener('touchcancel', onTouchEnd);

    return () => {
      wrapper.removeEventListener('touchstart', onTouchStart);
      wrapper.removeEventListener('touchmove', onTouchMove);
      wrapper.removeEventListener('touchend', onTouchEnd);
      wrapper.removeEventListener('touchcancel', onTouchEnd);
      touchStartRef.current = null;
    };
  }, [rendered, open, queueDirection]);

  const handleDpadPointerDown = useCallback(
    (dir: SnakeDirection) => (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      queueDirection(dir);
    },
    [queueDirection]
  );

  if (!rendered) return null;

  const isFiveMinNudge = elapsedSeconds >= BREAK_NUDGE_SECONDS;
  const gameOverLine = GAME_OVER_LINES[lang][gameOverLineIdx] ?? GAME_OVER_LINES[lang][0];

  return createPortal(
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      data-testid="break-snake-modal"
      className={`modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/90 ${
        closing ? 'animate-modal-backdrop-out' : 'animate-modal-backdrop-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="break-snake-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div
        className={`snake-modal-surface relative z-10 w-full max-w-[420px] max-h-[100dvh] rounded-2xl border border-cyan-500/25 bg-[#0B1220] shadow-2xl shadow-black/75 overflow-hidden ${
          closing ? 'animate-modal-spring-out' : 'animate-modal-spring-in'
        }`}
      >
        <div className="p-3 sm:p-4 space-y-2 sm:space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <h2
              id="break-snake-title"
              className="text-sm sm:text-base font-bold text-[#F8FAFC] tracking-tight"
            >
              {lang === 'ar' ? 'فصلة سريعة • Snake' : 'Quick Break • Snake'}
            </h2>

            <div className="flex items-center gap-1.5 shrink-0">
              {(phase === 'playing' || phase === 'paused') && (
                <button
                  type="button"
                  onClick={togglePause}
                  aria-label={
                    phase === 'paused'
                      ? lang === 'ar'
                        ? 'كمّل لعب'
                        : 'Resume'
                      : lang === 'ar'
                      ? 'إيقاف مؤقت'
                      : 'Pause'
                  }
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.1] bg-[#070B14]/85 text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-cyan-400/50 transition-colors cursor-pointer"
                >
                  {phase === 'paused' ? (
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setSoundOn((s) => !s)}
                aria-label={
                  soundOn
                    ? lang === 'ar'
                      ? 'كتم الصوت'
                      : 'Mute sound'
                    : lang === 'ar'
                    ? 'تشغيل الصوت'
                    : 'Enable sound'
                }
                aria-pressed={soundOn}
                className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer ${
                  soundOn
                    ? 'border-cyan-500/30 bg-[#070B14]/85 text-[#22D3EE] hover:border-cyan-400/60'
                    : 'border-white/[0.08] bg-[#070B14]/65 text-[#64748B] hover:text-[#CBD5E1]'
                }`}
              >
                {soundOn ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.1] bg-[#070B14]/85 text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/[0.25] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Compact HUD Stats */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-white/[0.08] bg-[#060b14]/90 px-2 py-1.5">
              <p className="text-[10px] font-medium text-[#94A3B8]">
                {lang === 'ar' ? 'السكور' : 'Score'}
              </p>
              <p
                data-testid="snake-score"
                className="ltr-isolate font-mono text-sm font-bold text-[#22D3EE] tabular-nums"
              >
                {score}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#060b14]/90 px-2 py-1.5">
              <p className="inline-flex items-center justify-center gap-1 text-[10px] font-medium text-[#94A3B8]">
                <Trophy className="w-2.5 h-2.5 text-[#FBBF24]" aria-hidden="true" />
                <span>{lang === 'ar' ? 'أعلى سكور' : 'Best'}</span>
              </p>
              <p
                data-testid="snake-best"
                className="ltr-isolate font-mono text-sm font-bold text-[#FBBF24] tabular-nums"
              >
                {highScore}
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#060b14]/90 px-2 py-1.5">
              <p className="inline-flex items-center justify-center gap-1 text-[10px] font-medium text-[#94A3B8]">
                <Clock className="w-2.5 h-2.5 text-[#10B981]" aria-hidden="true" />
                <span>{lang === 'ar' ? 'الوقت' : 'Break'}</span>
              </p>
              <p className="ltr-isolate font-mono text-sm font-bold text-[#E2E8F0] tabular-nums">
                {formatBreakTimer(elapsedSeconds)}
              </p>
            </div>
          </div>

          {/* 5-Minute Non-Blocking Break Nudge */}
          {isFiveMinNudge && (
            <div className="rounded-full border border-amber-500/35 bg-amber-500/12 px-3 py-1 text-center text-[11px] font-semibold text-amber-300">
              {lang === 'ar'
                ? 'فصلت 5 دقايق.. نرجع نلمّ المنهج؟'
                : '5 min break hit — back to the grind?'}
            </div>
          )}

          {/* Canvas Container (handles non-passive touch swipe gestures) */}
          <div
            ref={boardWrapperRef}
            className="relative max-w-[min(315px,44dvh)] sm:max-w-[min(360px,52dvh)] w-full aspect-square mx-auto rounded-xl border border-cyan-500/30 bg-[#060b14] overflow-hidden shadow-[0_0_28px_-12px_rgba(34,211,238,0.45)] select-none"
            style={{
              touchAction: 'none',
              overscrollBehavior: 'contain',
              userSelect: 'none',
              WebkitUserSelect: 'none',
            }}
          >
            <canvas
              ref={canvasRef}
              className="block w-full h-full touch-none select-none"
              style={{
                touchAction: 'none',
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
              aria-label={lang === 'ar' ? 'لوحة لعبة الثعبان' : 'Snake game board'}
            />

            {/* Start Overlay */}
            {phase === 'start' && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#060b14]/78 p-4 text-center">
                <p className="text-xs text-[#CBD5E1] max-w-[265px] leading-relaxed text-balance">
                  {lang === 'ar'
                    ? 'استخدم الأسهم أو WASD، أو اسحب على الشاشة للتحكم.'
                    : 'Use Arrow keys / WASD, or swipe on the board to steer.'}
                </p>
                <button
                  type="button"
                  onClick={startGame}
                  className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{lang === 'ar' ? 'ابدأ الفصلة' : 'Start'}</span>
                </button>
              </div>
            )}

            {/* Paused Overlay */}
            {phase === 'paused' && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#060b14]/84 p-4 text-center">
                <p className="text-sm font-bold text-[#F8FAFC]">
                  {lang === 'ar' ? 'اللعبة واقفة مؤقتاً' : 'Paused'}
                </p>
                <button
                  type="button"
                  onClick={togglePause}
                  className="btn-primary-tech active:scale-[0.97] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{lang === 'ar' ? 'كمّل لعب' : 'Resume'}</span>
                </button>
              </div>
            )}

            {/* Game Over Overlay */}
            {phase === 'gameover' && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#060b14]/88 p-4 text-center">
                {isNewHigh && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/20 px-3 py-0.5 text-[11px] font-bold text-amber-200">
                    <Trophy className="w-3 h-3" aria-hidden="true" />
                    <span>{lang === 'ar' ? 'رقم قياسي جديد!' : 'New High Score!'}</span>
                  </span>
                )}

                <div className="space-y-1">
                  <p className="ltr-isolate font-mono text-2xl font-extrabold text-[#22D3EE] tabular-nums">
                    {score}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] tabular-nums">
                    {lang === 'ar' ? `أعلى سكور: ${highScore}` : `Best: ${highScore}`}
                  </p>
                </div>

                <p className="text-xs font-medium text-[#E2E8F0] max-w-[240px] leading-relaxed">
                  {gameOverLine}
                </p>

                <div className="grid grid-cols-2 gap-2 w-full max-w-[280px] pt-1">
                  <button
                    type="button"
                    onClick={startGame}
                    className="btn-primary-tech active:scale-[0.97] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'ar' ? 'العب تاني' : 'Play Again'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="active:scale-[0.97] inline-flex items-center justify-center px-3 py-2 rounded-xl text-xs font-semibold border border-white/[0.14] bg-slate-900/90 text-[#E2E8F0] hover:border-cyan-400/50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'ar' ? 'رجّعني للمذاكرة' : 'Back to Studying'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Touch / Mobile D-Pad Controls (explicit LTR 3x2 cross grid, instant onPointerDown) */}
          <div
            dir="ltr"
            data-testid="snake-dpad"
            className="flex lg:hidden [@media(pointer:coarse)]:flex justify-center pt-0.5 select-none"
            style={{
              userSelect: 'none',
              WebkitUserSelect: 'none',
            }}
            aria-label={lang === 'ar' ? 'أزرار التحكم' : 'Directional controls'}
          >
            <div className="grid grid-cols-3 gap-2">
              <div aria-hidden="true" />
              <button
                type="button"
                onPointerDown={handleDpadPointerDown('up')}
                aria-label={lang === 'ar' ? 'أعلى' : 'Up'}
                style={{
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
                className="min-w-[60px] min-h-[54px] rounded-xl border border-cyan-500/30 bg-slate-900/85 text-cyan-200 hover:border-cyan-400/55 active:bg-cyan-500/30 active:scale-95 flex items-center justify-center cursor-pointer transition-transform select-none"
              >
                <ArrowUp className="w-5 h-5" aria-hidden="true" />
              </button>
              <div aria-hidden="true" />

              <button
                type="button"
                onPointerDown={handleDpadPointerDown('left')}
                aria-label={lang === 'ar' ? 'يسار' : 'Left'}
                style={{
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
                className="min-w-[60px] min-h-[54px] rounded-xl border border-cyan-500/30 bg-slate-900/85 text-cyan-200 hover:border-cyan-400/55 active:bg-cyan-500/30 active:scale-95 flex items-center justify-center cursor-pointer transition-transform select-none"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onPointerDown={handleDpadPointerDown('down')}
                aria-label={lang === 'ar' ? 'أسفل' : 'Down'}
                style={{
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
                className="min-w-[60px] min-h-[54px] rounded-xl border border-cyan-500/30 bg-slate-900/85 text-cyan-200 hover:border-cyan-400/55 active:bg-cyan-500/30 active:scale-95 flex items-center justify-center cursor-pointer transition-transform select-none"
              >
                <ArrowDown className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onPointerDown={handleDpadPointerDown('right')}
                aria-label={lang === 'ar' ? 'يمين' : 'Right'}
                style={{
                  touchAction: 'manipulation',
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
                className="min-w-[60px] min-h-[54px] rounded-xl border border-cyan-500/30 bg-slate-900/85 text-cyan-200 hover:border-cyan-400/55 active:bg-cyan-500/30 active:scale-95 flex items-center justify-center cursor-pointer transition-transform select-none"
              >
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Subtle desktop keyboard hint */}
          <p className="hidden lg:block text-center text-[10px] text-[#64748B]">
            {lang === 'ar'
              ? 'الأسهم / WASD للتحكم · Space أو P للإيقاف المؤقت · Esc للإغلاق'
              : 'Arrows / WASD to move · Space or P to pause · Esc to close'}
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}

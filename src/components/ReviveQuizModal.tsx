import { Timer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { pickRandomQuestion, QuizQuestion } from '../game/quiz';

interface ReviveQuizModalProps {
  active: boolean;
  onResult: (success: boolean) => void;
}

const QUIZ_DURATION_SECONDS = 20;
const OPTION_LABELS = ['A', 'B', 'C'] as const;

export function ReviveQuizModal({ active, onResult }: ReviveQuizModalProps) {
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [timeLeft, setTimeLeft] = useState(QUIZ_DURATION_SECONDS);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const lastIdRef = useRef<number | undefined>(undefined);
  const resolvedRef = useRef(false);

  useEffect(() => {
    if (!active) return;

    const nextQ = pickRandomQuestion(lastIdRef.current);
    lastIdRef.current = nextQ.id;
    resolvedRef.current = false;
    setQuestion(nextQ);
    setSelectedIndex(null);
    setTimeLeft(QUIZ_DURATION_SECONDS);

    const startedAt = performance.now();
    const interval = window.setInterval(() => {
      if (resolvedRef.current) return;
      const elapsed = (performance.now() - startedAt) / 1000;
      const remaining = Math.max(0, QUIZ_DURATION_SECONDS - elapsed);
      setTimeLeft(remaining);
      if (remaining <= 0) {
        resolvedRef.current = true;
        window.clearInterval(interval);
        onResult(false);
      }
    }, 80);

    return () => window.clearInterval(interval);
  }, [active, onResult]);

  const handleChoose = (idx: number) => {
    if (!active || !question || resolvedRef.current) return;
    resolvedRef.current = true;
    setSelectedIndex(idx);
    const isCorrect = idx === question.correctIndex;
    window.setTimeout(() => {
      onResult(isCorrect);
    }, 450);
  };

  useEffect(() => {
    if (!active || !question) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Digit1' || e.code === 'KeyA') handleChoose(0);
      if (e.code === 'Digit2' || e.code === 'KeyB') handleChoose(1);
      if (e.code === 'Digit3' || e.code === 'KeyC') handleChoose(2);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!active || !question) return null;

  const pct = Math.max(0, (timeLeft / QUIZ_DURATION_SECONDS) * 100);
  const urgent = timeLeft <= 6;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070B14]/88">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono-tabular text-amber-400 font-semibold">
              Emergency Hotfix · Programming Revive (1/1)
            </div>
            <h2 className="font-display text-xl font-bold text-white mt-0.5">
              Solve to Revive
            </h2>
          </div>

          <div
            className={`flex items-center gap-1.5 font-mono-tabular text-lg font-bold ${
              urgent ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            <Timer className="w-5 h-5" />
            <span>{timeLeft.toFixed(1)}s</span>
          </div>
        </div>

        <div className="mt-3 h-2 w-full bg-slate-800 rounded-sm overflow-hidden">
          <div
            className={`h-full transition-[width] duration-75 ${
              urgent ? 'bg-rose-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-5">
          <div className="text-xs text-slate-400 font-medium">{question.topic}</div>
          <p className="text-base font-medium text-slate-100 mt-1 leading-snug">
            {question.prompt}
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {question.options.map((opt, idx) => {
            const isPicked = selectedIndex === idx;
            const isCorrect = idx === question.correctIndex;
            let stateStyle =
              'bg-slate-800/90 border-slate-700 hover:border-emerald-400 text-slate-100';
            if (selectedIndex !== null) {
              if (isPicked && isCorrect) {
                stateStyle = 'bg-emerald-500/20 border-emerald-400 text-emerald-200';
              } else if (isPicked && !isCorrect) {
                stateStyle = 'bg-rose-500/20 border-rose-400 text-rose-200';
              } else if (isCorrect) {
                stateStyle = 'bg-emerald-500/10 border-emerald-500/60 text-emerald-300';
              }
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={selectedIndex !== null}
                onClick={() => handleChoose(idx)}
                className={`w-full min-h-[46px] flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${stateStyle}`}
              >
                <span className="font-mono-tabular font-bold text-xs px-2 py-0.5 rounded bg-slate-950/70 text-slate-300 shrink-0">
                  {OPTION_LABELS[idx]}
                </span>
                <span className="leading-snug">{opt}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono-tabular">Press A, B, or C (or 1, 2, 3)</span>
          <button
            type="button"
            onClick={() => {
              if (!resolvedRef.current) {
                resolvedRef.current = true;
                onResult(false);
              }
            }}
            className="text-slate-400 hover:text-rose-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Give Up
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import type { ObjectType } from './ShadowScene';

const ShadowScene = dynamic(() => import('./ShadowScene'), { ssr: false });

interface PuzzleStage {
  answer: ObjectType;
  choices: ObjectType[];
}

const ALL_OBJECTS: { type: ObjectType; label: string; emoji: string }[] = [
  { type: 'cube',      label: 'サイコロ',       emoji: '🎲' },
  { type: 'sphere',    label: 'ボール',          emoji: '⚽' },
  { type: 'torus',     label: 'ドーナツ',        emoji: '🍩' },
  { type: 'torusknot', label: 'ティーポット',    emoji: '🫖' },
  { type: 'cone',      label: 'ピラミッド',      emoji: '🔺' },
  { type: 'cylinder',  label: '円柱',            emoji: '🥫' },
  { type: 'heart',     label: 'ハート',          emoji: '❤️' },
  { type: 'star',      label: '星',              emoji: '⭐' },
  { type: 'chair',     label: '椅子',            emoji: '🪑' },
  { type: 'fish',      label: '魚',              emoji: '🐟' },
];

const TOTAL_STAGES = 10;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateStages(): PuzzleStage[] {
  const order = shuffle(ALL_OBJECTS).slice(0, TOTAL_STAGES);
  return order.map((obj) => {
    const others = ALL_OBJECTS.filter((o) => o.type !== obj.type);
    const wrong = shuffle(others).slice(0, 3).map((o) => o.type);
    const choices = shuffle([obj.type, ...wrong]);
    return { answer: obj.type, choices };
  });
}

type GamePhase = 'playing' | 'correct' | 'wrong' | 'result';

export default function ShadowPuzzle() {
  const [stages, setStages] = useState<PuzzleStage[]>(() => generateStages());
  const [stageIndex, setStageIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('playing');
  const [selected, setSelected] = useState<ObjectType | null>(null);
  const [hasRotated, setHasRotated] = useState(false);
  const [particles, setParticles] = useState<{ id: number; x: number; y: number; color: string }[]>([]);

  const current = stages[stageIndex];

  const spawnParticles = (correct: boolean) => {
    const colors = correct
      ? ['#a78bfa', '#60a5fa', '#34d399', '#fbbf24']
      : ['#f87171', '#fb923c', '#fbbf24'];
    const newP = Array.from({ length: 16 }, (_, i) => ({
      id: Date.now() + i,
      x: 40 + Math.random() * 20,
      y: 40 + Math.random() * 20,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    setParticles(newP);
    setTimeout(() => setParticles([]), 1000);
  };

  const handleChoice = useCallback(
    (choice: ObjectType) => {
      if (phase !== 'playing') return;
      setSelected(choice);
      const correct = choice === current.answer;
      if (correct) setScore((s) => s + 1);
      setPhase(correct ? 'correct' : 'wrong');
      spawnParticles(correct);
    },
    [phase, current]
  );

  const handleNext = useCallback(() => {
    if (stageIndex + 1 >= TOTAL_STAGES) {
      setPhase('result');
    } else {
      setStageIndex((i) => i + 1);
      setSelected(null);
      setPhase('playing');
      setHasRotated(false);
    }
  }, [stageIndex]);

  const handleRestart = useCallback(() => {
    setStages(generateStages());
    setStageIndex(0);
    setScore(0);
    setPhase('playing');
    setSelected(null);
    setHasRotated(false);
  }, []);

  const getLabel = (type: ObjectType) => ALL_OBJECTS.find((o) => o.type === type)!.label;
  const getEmoji = (type: ObjectType) => ALL_OBJECTS.find((o) => o.type === type)!.emoji;

  if (phase === 'result') {
    const pct = Math.round((score / TOTAL_STAGES) * 100);
    return (
      <div className="flex flex-col items-center justify-center h-dvh bg-[#0d0d2b] text-white px-4">
        <div className="text-6xl mb-6">{pct >= 80 ? '🏆' : pct >= 50 ? '🌟' : '💫'}</div>
        <h1 className="text-3xl font-bold mb-2 text-violet-300">ゲームクリア！</h1>
        <p className="text-lg text-slate-300 mb-6">
          {TOTAL_STAGES}問中 <span className="text-4xl font-bold text-yellow-300">{score}</span> 問正解
        </p>
        <p className="text-slate-400 mb-8 text-center">
          {pct === 100
            ? '完璧！影だけで全部当てるなんてすごい！'
            : pct >= 80
            ? 'ほぼ完璧！影読みの天才かも。'
            : pct >= 50
            ? 'なかなかの腕前！もう一度挑戦してみて。'
            : '影は難しいね。練習あるのみ！'}
        </p>
        <button
          onClick={handleRestart}
          className="px-8 py-4 bg-violet-600 hover:bg-violet-500 rounded-2xl text-xl font-bold transition-all active:scale-95 shadow-lg shadow-violet-900"
        >
          もう一度プレイ
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-dvh bg-[#0d0d2b] text-white overflow-hidden">
      {/* Particles */}
      <div className="fixed inset-0 pointer-events-none z-50">
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute w-3 h-3 rounded-full animate-ping"
            style={{ left: `${p.x}%`, top: `${p.y}%`, background: p.color }}
          />
        ))}
      </div>

      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-violet-900/50 shrink-0">
        <div>
          <h1 className="text-lg font-bold text-violet-300 leading-tight">Shadow Puzzle</h1>
          <p className="text-xs text-slate-500">影絵パズル</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="text-xs text-slate-500">問題</p>
            <p className="text-base font-bold text-white">
              {stageIndex + 1}<span className="text-slate-500 text-xs">/{TOTAL_STAGES}</span>
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-slate-500">スコア</p>
            <p className="text-base font-bold text-yellow-300">{score}</p>
          </div>
        </div>
      </header>

      {/* 3D Scene */}
      <div className="relative flex-1 min-h-0">
        <ShadowScene
          objectType={current.answer}
          onRotate={() => setHasRotated(true)}
        />

        {/* Hint overlay */}
        {!hasRotated && phase === 'playing' && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-slate-300 text-sm px-4 py-2 rounded-full border border-violet-800/50 pointer-events-none animate-pulse">
            ドラッグ / スワイプで回転
          </div>
        )}

        {/* Answer overlay */}
        {phase !== 'playing' && (
          <div
            className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-all`}
          >
            <div
              className={`text-5xl font-black px-8 py-4 rounded-2xl ${
                phase === 'correct'
                  ? 'bg-green-500/20 text-green-300 border-2 border-green-400'
                  : 'bg-red-500/20 text-red-300 border-2 border-red-400'
              }`}
            >
              {phase === 'correct' ? `✓ 正解！ ${getEmoji(current.answer)}` : `✗ 不正解`}
            </div>
          </div>
        )}
      </div>

      {/* Bottom panel */}
      <div className="shrink-0 px-4 pb-safe-bottom pb-4 pt-3 border-t border-violet-900/50 bg-[#0a0a20]">
        {phase === 'playing' ? (
          <>
            <p className="text-center text-slate-300 text-base mb-3 font-medium">
              この影は何の物体でしょう？
            </p>
            <div className="grid grid-cols-2 gap-2">
              {current.choices.map((choice) => (
                <button
                  key={choice}
                  onClick={() => handleChoice(choice)}
                  className="flex items-center justify-center gap-2 py-4 px-3 rounded-xl bg-violet-900/40 hover:bg-violet-800/60 active:bg-violet-700/60 border border-violet-700/50 hover:border-violet-500 transition-all active:scale-95 text-base font-semibold"
                >
                  <span className="text-xl">{getEmoji(choice)}</span>
                  <span>{getLabel(choice)}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3">
            {phase === 'wrong' && (
              <p className="text-slate-400 text-sm">
                正解は <span className="text-yellow-300 font-bold">{getEmoji(current.answer)} {getLabel(current.answer)}</span> でした
              </p>
            )}
            <button
              onClick={handleNext}
              className="w-full py-4 bg-violet-600 hover:bg-violet-500 rounded-xl text-lg font-bold transition-all active:scale-95 shadow-lg shadow-violet-900"
            >
              {stageIndex + 1 >= TOTAL_STAGES ? '結果を見る' : '次の問題へ →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

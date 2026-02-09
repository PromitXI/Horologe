import React, { useState } from 'react';

interface ScorePromptProps {
  date: string;
  isPrevious?: boolean;
  onScore: (score: number) => void;
}

const ScorePrompt: React.FC<ScorePromptProps> = ({ date, isPrevious, onScore }) => {
  const [selected, setSelected] = useState(0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white border border-slate-100 rounded-3xl p-8 max-w-md w-full shadow-2xl">
        <div className="mb-4 inline-flex p-3 bg-indigo-50 rounded-full border border-indigo-100">
          <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold mb-2 text-slate-900">Performance Check-in</h2>
        <p className="text-slate-500 mb-8 leading-relaxed">
          {isPrevious 
            ? `You didn't score your performance for yesterday (${date}). How productive were you?`
            : `How did today (${date}) go? Rate your discipline and accomplishments.`}
        </p>
        
        <div className="flex justify-between gap-2 mb-8">
          {[1, 2, 3, 4, 5].map(s => (
            <button
              key={s}
              onClick={() => setSelected(s)}
              className={`w-12 h-12 rounded-xl border flex items-center justify-center text-lg font-bold transition-all ${
                selected === s 
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg scale-110' 
                  : 'bg-white border-slate-200 text-slate-400 hover:border-indigo-300 hover:text-indigo-600'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          disabled={selected === 0}
          onClick={() => onScore(selected)}
          className="w-full py-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-2xl font-bold transition shadow-lg"
        >
          Submit Daily Score
        </button>
      </div>
    </div>
  );
};

export default ScorePrompt;
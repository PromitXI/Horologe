import React from 'react';
import { DailyScore } from '../types';

interface HeatmapProps {
  scores: DailyScore[];
}

const Heatmap: React.FC<HeatmapProps> = ({ scores }) => {
  // Generate last 28 days
  const days = Array.from({ length: 28 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    const dateStr = d.toISOString().split('T')[0];
    const scoreObj = scores.find(s => s.date === dateStr);
    return { date: dateStr, score: scoreObj?.score || 0 };
  });

  const getColor = (score: number) => {
    if (score === 0) return 'bg-slate-100'; // Light grey for empty
    if (score <= 1) return 'bg-emerald-100';
    if (score <= 2) return 'bg-emerald-300';
    if (score <= 3) return 'bg-emerald-400';
    if (score <= 4) return 'bg-emerald-500';
    return 'bg-emerald-600'; // Darker emerald for high score
  };

  return (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex items-center justify-between mb-4">
         <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Consistency</h3>
         <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">Last 28 Days</span>
      </div>
      
      <div className="grid grid-cols-7 gap-3">
        {days.map((day, i) => (
          <div
            key={i}
            title={`${day.date}: Score ${day.score}`}
            className={`w-full aspect-square rounded-lg ${getColor(day.score)} transition-all duration-300 hover:scale-105 cursor-help border border-transparent hover:border-slate-300`}
          />
        ))}
      </div>
      <div className="flex justify-between mt-6 text-[10px] text-slate-400 font-medium">
        <span>Less</span>
        <div className="flex gap-1.5 items-center">
          <div className="w-2.5 h-2.5 bg-slate-100 rounded-sm" />
          <div className="w-2.5 h-2.5 bg-emerald-300 rounded-sm" />
          <div className="w-2.5 h-2.5 bg-emerald-600 rounded-sm" />
        </div>
        <span>More</span>
      </div>
    </div>
  );
};

export default Heatmap;
import React from 'react';
import { DayPlan, TaskType } from '../types';

interface DailyScheduleProps {
  dayPlan: DayPlan;
  loginTime: string;
  onToggle: (index: number) => void;
}

const DailySchedule: React.FC<DailyScheduleProps> = ({ dayPlan, loginTime, onToggle }) => {
  const baseTime = new Date(`2000-01-01T${loginTime}`);
  
  const calculateRealTime = (hourOffset: number) => {
    const time = new Date(baseTime);
    time.setHours(time.getHours() + hourOffset);
    return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Today's Protocol</h2>
          <p className="text-slate-500 text-sm mt-1 font-medium">{dayPlan.focus}</p>
        </div>
        <div className="flex items-center gap-3">
             <div className="text-right hidden sm:block">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Target</p>
                 <p className="text-sm font-bold text-slate-900">12H Productive</p>
             </div>
             <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
             </div>
        </div>
      </div>

      <div className="relative flex-1">
        {/* Timeline Line */}
        <div className="absolute left-[85px] top-4 bottom-4 w-px bg-slate-200 border-l border-dashed border-slate-300" />

        <div className="space-y-4">
          {dayPlan.schedule.map((item, idx) => {
            const isProductive = item.type === 'productive';
            const offset = parseInt(item.time.replace('+','').replace('h',''));
            const displayTime = calculateRealTime(offset);
            const isCompleted = item.completed || false;

            return (
              <div key={idx} className="relative flex items-center group">
                {/* Time Indicator */}
                <div className="w-[70px] text-right pr-4">
                  <span className={`text-xs font-bold font-mono transition-colors ${isCompleted ? 'text-slate-400' : 'text-slate-500'}`}>
                    {displayTime}
                  </span>
                </div>

                {/* Timeline Node */}
                <div className={`z-10 w-8 h-8 rounded-full border-4 border-white shadow-sm flex items-center justify-center transition-all duration-300 ${
                  isCompleted 
                    ? 'bg-emerald-500 text-white scale-110' 
                    : isProductive ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'
                }`}>
                    {isCompleted ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                        </svg>
                    ) : (
                        <div className="w-2 h-2 bg-white rounded-full opacity-50"></div>
                    )}
                </div>

                {/* Content Card */}
                <div 
                  onClick={() => onToggle(idx)}
                  className={`flex-1 ml-6 p-4 rounded-2xl border transition-all duration-200 cursor-pointer select-none relative overflow-hidden group-hover:shadow-md ${
                    isCompleted
                      ? 'bg-slate-50 border-slate-200 opacity-60'
                      : 'bg-white border-slate-100 shadow-sm hover:-translate-y-0.5'
                  }`}
                >
                  {/* Decorative Left Border for Productive tasks */}
                  {isProductive && !isCompleted && (
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500"></div>
                  )}

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col">
                        <h4 className={`text-sm font-semibold transition-all ${
                            isCompleted ? 'text-slate-500 line-through' : 'text-slate-900'
                        }`}>
                            {item.activity}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                             <span className="text-[10px] text-slate-400 font-mono">{item.duration}h</span>
                             {!isProductive && <span className="text-[10px] text-amber-500 font-bold uppercase tracking-wide">• Break</span>}
                        </div>
                    </div>
                    
                    <div className="flex items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                            isCompleted ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-50 text-slate-300 group-hover:text-indigo-400'
                        }`}>
                             {isCompleted ? (
                                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                             ) : (
                                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                             )}
                        </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DailySchedule;
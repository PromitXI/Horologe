import React, { useState, useEffect } from 'react';
import { QuizResults } from '../types';
import { generatePlanningImage } from '../services/geminiService';

interface QuizProps {
  onComplete: (results: QuizResults | string) => void;
  onSkip: () => void;
  onHome: () => void;
}

const QUOTES = [
  { text: "Give me six hours to chop down a tree and I will spend the first four sharpening the axe.", author: "Abraham Lincoln" },
  { text: "The key is in not spending time, but in investing it.", author: "Stephen R. Covey" },
  { text: "It is not enough to be busy. So are the ants. The question is: What are we busy about?", author: "Henry David Thoreau" },
  { text: "Ordinary people think merely of spending time, great people think of using it.", author: "Arthur Schopenhauer" },
  { text: "Productivity is never an accident. It is always the result of a commitment to excellence, intelligent planning, and focused effort.", author: "Paul J. Meyer" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "Until we can manage time, we can manage nothing else.", author: "Peter Drucker" },
  { text: "You may delay, but time will not.", author: "Benjamin Franklin" },
  { text: "Action is the foundational key to all success.", author: "Pablo Picasso" },
  { text: "Amateurs sit and wait for inspiration, the rest of us just get up and go to work.", author: "Stephen King" }
];

const Quiz: React.FC<QuizProps> = ({ onComplete, onSkip, onHome }) => {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<'quiz' | null>(null);
  const [manualGoal, setManualGoal] = useState('');
  const [results, setResults] = useState<Partial<QuizResults>>({});
  const [planningImage, setPlanningImage] = useState<string | null>(null);
  const [quote, setQuote] = useState(QUOTES[0]);

  useEffect(() => {
    // Randomize quote on mount
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);

    // Generate AI image for the left panel
    const cached = localStorage.getItem('horologe_planning_img_einstein');
    const sessionFailed = sessionStorage.getItem('horologe_planning_failed');

    if (cached) {
      setPlanningImage(cached);
    } else if (sessionFailed) {
      setPlanningImage("failed");
    } else {
      generatePlanningImage().then(img => {
        if (img) {
          setPlanningImage(img);
          localStorage.setItem('horologe_planning_img_einstein', img);
        } else {
          setPlanningImage("failed");
          sessionStorage.setItem('horologe_planning_failed', 'true');
        }
      });
    }
  }, []);

  const questions = [
    // PART A: THE GRIND (5 Questions)
    { 
      key: 'mainTrack', 
      label: 'Main Track + Proof of Work', 
      description: 'What is your #1 study track this week, and what 3 deliverables will prove you actually completed it by Sunday night? (Not "I studied X" — what did you BUILD, WRITE, or SOLVE?)',
      placeholder: 'e.g. Building Agents with LangGraph. Deliverables: 1. Working graph state, 2. Tool node implementation, 3. Deployment on LangSmith.' 
    },
    { 
      key: 'secondaryTrack', 
      label: 'Secondary Track + Exit Criteria', 
      description: 'What is your #2 focus area this week, and what is the minimum output that makes it "done"? (One project? One working script? One concept fully implemented?)',
      placeholder: 'e.g. Python AsyncIO. Exit Criteria: A script that fetches 50 URLs concurrently using aiohttp.' 
    },
    { 
      key: 'technicalDebt', 
      label: 'Technical Debt from Last Week', 
      description: 'What did you study last week (bullet list), and which specific parts are still unclear? Write them as questions you cannot answer yet.',
      placeholder: 'e.g. 1. Vector Stores (Clear), 2. RAG (Unclear on chunking strategies). Question: How to handle cross-document context?' 
    },
    { 
      key: 'painPoints', 
      label: 'Pain Points (LLM + Agentic)', 
      description: 'List your top 3-5 pain points right now in LLM/Agentic AI. Where do you get stuck when building? Be surgical.',
      placeholder: 'e.g. 1. Managing conversation history in complex chains, 2. Reliable tool selection, 3. Debugging async tool calls.' 
    },
    { 
      key: 'revisionTargets', 
      label: 'Revision Targets + Method', 
      description: 'What specific topics from previous weeks are fading and need spaced repetition this week? And how will you revise — re-read, re-implement, or teach-back?',
      placeholder: 'e.g. Prompt Engineering. Method: Re-implement "Chain of Thought" from scratch without looking at docs.' 
    },
    
    // PART B: THE OPERATING SYSTEM (5 Questions)
    { 
      key: 'focusFailure', 
      label: 'Focus Failure Mode', 
      description: 'When you derail during a session, what is the primary culprit — context switching, phone, fatigue, boredom, or rabbit holes?',
      placeholder: 'e.g. Context switching. I tend to check Slack/Twitter while waiting for code to run/compile.' 
    },
    { 
      key: 'energyMap', 
      label: 'Cognitive Peak + Energy Map', 
      description: 'In a normal day, when are your top 2 high-energy windows (best for hard debugging) and your top 2 low-energy windows (best for revision/docs)?',
      placeholder: 'e.g. High: 9am-12pm & 8pm-11pm. Low: 2pm-4pm (Post-lunch slump).' 
    },
    { 
      key: 'driftTrigger', 
      label: 'The Drift Trigger', 
      description: 'When you drift off or jump tabs — does it happen more when the material is too hard (avoidance) or too boring (under-stimulation)?',
      placeholder: 'e.g. Too hard (Avoidance). When I hit a bug I can\'t solve in 5 mins, I open YouTube.' 
    },
    { 
      key: 'stressReset', 
      label: 'Stress Level + Fastest Reset', 
      description: 'Rate your stress 1-10 this week. What are your top 2 stress triggers, and what is your fastest reliable reset (10-20 mins)?',
      placeholder: 'e.g. Level: 7. Triggers: Unclear documentation, tight deadlines. Reset: 15 min walk with no phone.' 
    },
    { 
      key: 'hardStop', 
      label: 'Hard Stop + Recovery', 
      description: 'To sustain 12 hours for 7 days: What is your protected sleep window (bedtime + wake time), and what is the ONE non-negotiable daily activity?',
      placeholder: 'e.g. Sleep: 12am - 7am. Non-negotiable: 1 hour gym session at 6pm.' 
    }
  ];

  const handleNext = () => {
    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      onComplete(results as QuizResults);
    }
  };

  // ---------------------------------------------------------
  // MODE: SELECTION SCREEN (Split Layout)
  // ---------------------------------------------------------
  if (!mode) {
    return (
      <div className="flex flex-col md:flex-row min-h-screen bg-white relative">
        <button 
            onClick={onHome}
            className="absolute top-6 left-6 z-50 p-2 bg-black/10 hover:bg-black/20 backdrop-blur-md rounded-full text-white md:text-black transition-all border border-transparent hover:border-black/10 shadow-lg"
            title="Home"
        >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
        </button>
        
        {/* LEFT PANEL: Neural Grid & Quiz Option */}
        <div className="md:w-1/2 relative bg-black overflow-hidden flex flex-col justify-center items-center p-8 border-r border-slate-800">
          {/* Blue Neural Grid Background */}
          <div 
            className="absolute inset-0 z-0 opacity-40 pointer-events-none"
            style={{
              backgroundImage: 'linear-gradient(#3b82f6 1px, transparent 1px), linear-gradient(90deg, #3b82f6 1px, transparent 1px)',
              backgroundSize: '40px 40px',
              maskImage: 'radial-gradient(circle at center, black 60%, transparent 100%)'
            }}
          ></div>
          
          {/* 3D Card Content */}
          <div className="relative z-10 w-full max-w-xl perspective-1000">
            <div className="bg-[#0f172a] rounded-3xl border border-slate-700 shadow-[0_0_50px_rgba(59,130,246,0.2)] overflow-hidden transition-transform hover:scale-[1.01] duration-500 flex flex-col md:h-[85vh]">
               {/* Image Area - 30% */}
               <div className="h-[250px] md:h-[30%] bg-slate-900 relative shrink-0 overflow-hidden">
                  {planningImage && planningImage !== "failed" ? (
                    <img src={planningImage} alt="AI Planning" className="w-full h-full object-cover opacity-90" />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-900 to-slate-900">
                        {planningImage === null && <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>}
                        {planningImage === "failed" && (
                             <div className="text-white/20">
                                 <svg className="w-20 h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                             </div>
                        )}
                    </div>
                  )}
                  {/* Overlay Logo */}
                  <div className="absolute bottom-4 left-4 w-10 h-10 bg-black rounded-full flex items-center justify-center border border-slate-700">
                     <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                     </svg>
                  </div>
               </div>
               
               {/* Section for Quiz & Motivational Quotes - 70% */}
               <div className="md:h-[70%] p-8 bg-[#0f172a] border-t border-slate-800 flex flex-col relative">
                  <div className="flex-1 flex flex-col justify-center items-center text-center p-4">
                      <svg className="w-10 h-10 text-slate-700 mb-6" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M14.017 21L14.017 18C14.017 16.8954 13.1216 16 12.017 16H6.01703C4.91246 16 4.01703 16.8954 4.01703 18V21H2.01703V18C2.01703 15.7909 3.80789 14 6.01703 14H12.017C14.2262 14 16.017 15.7909 16.017 18V21H14.017ZM21.017 21L21.017 18C21.017 16.8954 20.1216 16 19.017 16H15.017V14H19.017C21.2262 14 23.017 15.7909 23.017 18V21H21.017ZM11.017 12C11.017 14.7614 8.77845 17 6.01703 17C3.25561 17 1.01703 14.7614 1.01703 12C1.01703 9.23858 3.25561 7 6.01703 7C8.77845 7 11.017 9.23858 11.017 12ZM19.017 12C19.017 13.6569 17.6739 15 16.017 15C14.3602 15 13.017 13.6569 13.017 12C13.017 10.3431 14.3602 9 16.017 9C17.6739 9 19.017 10.3431 19.017 12Z" />
                      </svg>
                      <p className="text-2xl md:text-3xl text-slate-200 italic font-serif leading-relaxed mb-6">"{quote.text}"</p>
                      <p className="text-sm text-indigo-400 font-bold uppercase tracking-wider">— {quote.author}</p>
                  </div>
                  
                  <div className="mt-auto pt-8 border-t border-slate-800/50">
                       <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                           <div>
                              <h3 className="text-white font-bold text-xl">Architect Your Week</h3>
                              <p className="text-slate-400 text-sm mt-1">AI-Powered Schedule</p>
                           </div>
                           <button 
                                onClick={() => setMode('quiz')}
                                className="w-full md:w-auto px-8 py-4 bg-white hover:bg-zinc-200 text-black font-bold rounded-xl transition-all shadow-lg hover:shadow-blue-500/20 whitespace-nowrap text-lg"
                           >
                                Take the Quiz
                           </button>
                       </div>
                  </div>
               </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Manual Plan */}
        <div className="md:w-1/2 bg-white flex flex-col justify-center p-8 md:p-16 lg:p-24 text-slate-900">
            <div className="max-w-lg mx-auto w-full">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-8">
                   Power Mode
                </div>
                
                <h1 className="text-5xl md:text-6xl font-serif text-slate-900 mb-8 leading-[1.1]">
                    Chalk Out<br/>the Plan.
                </h1>
                
                <p className="text-lg text-slate-500 mb-10 leading-relaxed">
                    Blow the minds of your future self. Tell us exactly what needs to be done, and we'll construct the Daily Routine.
                </p>

                <div className="relative group">
                    <textarea 
                        value={manualGoal}
                        onChange={(e) => setManualGoal(e.target.value)}
                        placeholder="I want to master Rust async programming and finish my project documentation..."
                        className="w-full h-96 p-6 bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:ring-0 text-lg resize-none transition-all shadow-inner"
                    />
                    <div className="absolute bottom-4 right-4">
                        <button 
                             onClick={() => onComplete(manualGoal)}
                             disabled={!manualGoal.trim()}
                             className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-full p-3 shadow-lg hover:shadow-blue-500/30 transition-all transform hover:scale-105"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                            </svg>
                        </button>
                    </div>
                </div>
                
                <div className="mt-8 flex items-center gap-4">
                    <div className="flex -space-x-2">
                         <div className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white"></div>
                         <div className="w-8 h-8 rounded-full bg-slate-300 border-2 border-white"></div>
                         <div className="w-8 h-8 rounded-full bg-slate-400 border-2 border-white"></div>
                    </div>
                    <span className="text-sm font-medium text-slate-400">Join 2,000+ scholars</span>
                </div>
            </div>
        </div>

      </div>
    );
  }

  // ---------------------------------------------------------
  // MODE: QUIZ (Overlay / Full Screen)
  // ---------------------------------------------------------
  const q = questions[step];
  
  return (
    <div className="min-h-screen bg-[#f8f5f2] flex items-center justify-center p-6 relative">
      <button 
            onClick={onHome}
            className="absolute top-6 left-6 z-50 p-2 bg-white/50 hover:bg-white backdrop-blur-md rounded-full text-slate-600 hover:text-slate-900 transition-all border border-slate-200 shadow-lg"
            title="Home"
      >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
      </button>

      <div className="max-w-4xl w-full">
        {/* Progress Bar */}
        <div className="mb-12">
            <div className="flex justify-between text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">
                <span>{step < 5 ? "Part A: The Grind" : "Part B: The Operating System"}</span>
                <span>{step + 1} / {questions.length}</span>
            </div>
            <div className="h-1 bg-slate-200 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-slate-900 transition-all duration-500 ease-out" 
                    style={{ width: `${((step + 1) / questions.length) * 100}%` }} 
                />
            </div>
        </div>

        {/* Question Card */}
        <div className="bg-transparent">
             <h2 className="text-4xl md:text-6xl font-medium tracking-tighter text-slate-900 mb-6 leading-tight">
                {q.label}
             </h2>
             <p className="text-lg md:text-xl text-slate-600 mb-12 font-light leading-relaxed max-w-3xl">
                {q.description}
             </p>
             
             <div className="relative group">
                <input
                    autoFocus
                    value={results[q.key as keyof QuizResults] as string || ''}
                    onChange={(e) => setResults({ ...results, [q.key]: e.target.value })}
                    placeholder={q.placeholder}
                    className="w-full bg-transparent border-b-2 border-slate-300 py-6 text-2xl md:text-3xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 transition-colors font-light tracking-tight"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && (results[q.key as keyof QuizResults])) {
                            handleNext();
                        }
                    }}
                />
                <div className="absolute right-0 bottom-6 opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 text-sm font-mono pointer-events-none duration-300">
                    Press Enter ↵
                </div>
             </div>
        </div>

        {/* Navigation */}
        <div className="mt-16 flex gap-6">
            <button 
                onClick={() => step === 0 ? setMode(null) : setStep(step - 1)}
                className="px-6 py-3 text-slate-500 hover:text-slate-900 transition font-medium"
            >
                Back
            </button>
            <button
                onClick={handleNext}
                disabled={!results[q.key as keyof QuizResults]}
                className="px-8 py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-slate-900 text-white rounded-full font-bold transition-all shadow-lg hover:shadow-xl hover:scale-105"
            >
                {step === questions.length - 1 ? 'Generate Protocol' : 'Next'}
            </button>
        </div>
      </div>
    </div>
  );
};

export default Quiz;
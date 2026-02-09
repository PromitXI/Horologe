import React, { useState, useEffect, useMemo } from 'react';
import { AppState, WeeklyPlan, DailyScore, QuizResults, UserProfile } from './types';
import { generateWeeklyPlan, generateHeroImage } from './services/geminiService';
import { getTodayStr, getYesterdayStr } from './utils/dateUtils';
import { auth, loginWithGoogle, logoutUser, syncUserProfile, saveCloudState, loadCloudState, onAuthStateChanged } from './services/firebase';
import Quiz from './components/Quiz';
import DailySchedule from './components/DailySchedule';
import Heatmap from './components/Heatmap';
import ScorePrompt from './components/ScorePrompt';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const TAGLINES = [
  "Turn moments into momentum.",
  "Log the hours. Find the truth.",
  "Make time visible.",
  "Your day, distilled.",
  "Proof of time well spent.",
  "Keep the pulse of your day.",
  "Let time leave footprints.",
  "A ledger for your minutes.",
  "Catch time in the act.",
  "Where days become data."
];

const App: React.FC = () => {
  // 'landing' = Home Page, 'app' = Dashboard/Quiz
  const [view, setView] = useState<'landing' | 'app'>('landing');

  const [state, setState] = useState<AppState>({
    userPlan: null,
    scores: [],
    isLoggedIn: false,
    userProfile: null,
    loginTime: null,
    integrateCalendar: false
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [showScoreToday, setShowScoreToday] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [heroTagline, setHeroTagline] = useState("");
  const [heroImage, setHeroImage] = useState<string | null>(null);

  // Select random tagline on mount
  useEffect(() => {
    setHeroTagline(TAGLINES[Math.floor(Math.random() * TAGLINES.length)]);
    
    const cachedHero = localStorage.getItem('horologe_hero_bg');
    const sessionFailed = sessionStorage.getItem('horologe_hero_failed');

    if (cachedHero) {
      setHeroImage(cachedHero);
    } else if (sessionFailed) {
      setHeroImage("failed");
    } else {
      generateHeroImage().then(img => {
        if (img) {
          setHeroImage(img);
          localStorage.setItem('horologe_hero_bg', img);
        } else {
          setHeroImage("failed");
          sessionStorage.setItem('horologe_hero_failed', 'true');
        }
      });
    }
  }, []);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // User detected. Load data, but do NOT automatically switch view.
        // User stays on Landing until they click a button.
        try {
          const basicProfile: UserProfile = {
            id: user.uid,
            name: user.displayName || "Scholar",
            email: user.email || "",
            avatar: user.photoURL || `https://api.dicebear.com/7.x/notionists/svg?seed=${user.uid}&backgroundColor=e0e7ff`
          };

          let profile = basicProfile;
          let cloudData = null;

          try {
             profile = await syncUserProfile(user);
          } catch (e) {
             console.warn("Profile sync failed", e);
          }

          try {
             cloudData = await loadCloudState(user.uid);
             console.log("Cloud data loaded:", cloudData);
          } catch (e) {
             console.warn("Cloud data load failed", e);
          }
          
          const now = new Date();
          const timeStr = now.toTimeString().split(' ')[0].substring(0, 5);

          setState(prev => ({
            ...prev,
            isLoggedIn: true,
            userProfile: profile,
            loginTime: timeStr,
            userPlan: cloudData?.userPlan || null,
            scores: cloudData?.scores || [],
            integrateCalendar: cloudData?.integrateCalendar || false
          }));
        } catch (error) {
          console.error("Critical error in auth flow:", error);
          setState(prev => ({ ...prev, isLoggedIn: false }));
        }
      } else {
        setState(prev => ({
          ...prev,
          isLoggedIn: false,
          userProfile: null,
          userPlan: null,
          scores: []
        }));
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sync state changes to Firebase when logged in
  useEffect(() => {
    if (state.isLoggedIn && state.userProfile) {
      setSaveStatus('saving');
      const dataToSave = {
        userPlan: state.userPlan,
        scores: state.scores,
        integrateCalendar: state.integrateCalendar
      };

      const savePromise = state.userProfile.id === 'demo-user' 
        ? Promise.resolve(localStorage.setItem('horologe_demo_data', JSON.stringify(dataToSave)))
        : saveCloudState(state.userProfile.id, dataToSave)
            .catch(err => {
              console.warn("Cloud save failed, falling back to local:", err);
              // Fallback
              localStorage.setItem(`horologe_backup_${state.userProfile.id}`, JSON.stringify(dataToSave));
              throw err; 
            });

      savePromise
        .then(() => {
          setSaveStatus('saved');
          setTimeout(() => setSaveStatus('idle'), 3000);
        })
        .catch(() => {
          setSaveStatus('error');
        });
    }
  }, [state.userPlan, state.scores, state.integrateCalendar, state.isLoggedIn, state.userProfile]);

  const today = getTodayStr();
  const yesterday = getYesterdayStr();

  const enableDemoMode = () => {
    const demoUser: UserProfile = {
      id: 'demo-user',
      name: 'Demo User',
      email: 'demo@horologe.app',
      avatar: `https://api.dicebear.com/7.x/notionists/svg?seed=demo&backgroundColor=e0e7ff`
    };

    const localData = localStorage.getItem('horologe_demo_data');
    let loadedState = { userPlan: null, scores: [], integrateCalendar: false };
    if (localData) {
      try {
        loadedState = JSON.parse(localData);
      } catch (e) { console.error("Failed to parse local demo data"); }
    }

    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0].substring(0, 5);

    setState(prev => ({
      ...prev,
      isLoggedIn: true,
      userProfile: demoUser,
      loginTime: timeStr,
      userPlan: loadedState.userPlan,
      scores: loadedState.scores,
      integrateCalendar: loadedState.integrateCalendar
    }));
    setView('app');
  };

  const handleLogin = async () => {
    setIsAuthLoading(true);
    try {
      await loginWithGoogle();
      // On successful login, the onAuthStateChanged listener will fire.
      // We will switch view to 'app' then.
      setView('app'); 
    } catch (error: any) {
      setIsAuthLoading(false);
      if (error?.code === 'auth/unauthorized-domain' || error?.message?.includes('unauthorized-domain')) {
        enableDemoMode();
        return;
      }
      if (error?.code !== 'auth/popup-closed-by-user') {
        alert(`Failed to sign in: ${error.message || "Unknown error"}`);
      }
    }
  };

  const handleLogout = async () => {
    if (state.userProfile?.id === 'demo-user') {
      setState(prev => ({
        ...prev,
        isLoggedIn: false,
        userProfile: null,
        userPlan: null,
        scores: []
      }));
    } else {
      await logoutUser();
    }
    setView('landing');
    setShowProfileMenu(false);
  };

  const handleGoToApp = () => {
    if (state.isLoggedIn) {
        setView('app');
    } else {
        handleLogin();
    }
  };
  
  const handleStartNewWeek = async () => {
    if (state.isLoggedIn) {
        if (state.userPlan && !window.confirm("Are you sure you want to start a new week? This will archive your current plan.")) {
            return;
        }
        // Clear the plan. UseEffect will sync this null to Firebase.
        setState(prev => ({ ...prev, userPlan: null }));
        setView('app');
    } else {
        await handleLogin();
        // After login, if they clicked Start New Week, ideally we'd want to clear the plan too, 
        // but let's just take them to the app.
        setView('app');
    }
  };

  const handleQuizComplete = async (results: QuizResults | string) => {
    setIsLoading(true);
    try {
      const plan = await generateWeeklyPlan(results);
      setState(prev => ({
        ...prev,
        userPlan: plan
      }));
    } catch (error) {
      console.error("Failed to generate plan:", error);
      alert("Something went wrong generating your plan. Please check your API key.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleScore = (score: number, date: string) => {
    setState(prev => ({
      ...prev,
      scores: [...prev.scores.filter(s => s.date !== date), { date, score }]
    }));
    setShowScoreToday(false);
  };

  const handleToggleTask = (taskIndex: number) => {
    setState(prev => {
      if (!prev.userPlan) return prev;
      
      const newDays = prev.userPlan.days.map(d => {
        if (d.date !== today) return d;
        const newSchedule = [...d.schedule];
        newSchedule[taskIndex] = {
          ...newSchedule[taskIndex],
          completed: !newSchedule[taskIndex].completed
        };
        return { ...d, schedule: newSchedule };
      });

      return {
        ...prev,
        userPlan: { ...prev.userPlan, days: newDays }
      };
    });
  };

  const currentDayPlan = useMemo(() => {
    return state.userPlan?.days.find(d => d.date === today);
  }, [state.userPlan, today]);

  const missingScoreYesterday = useMemo(() => {
    if (!state.userPlan) return null;
    const planForYesterday = state.userPlan.days.find(d => d.date === yesterday);
    const scoreForYesterday = state.scores.find(s => s.date === yesterday);
    return (planForYesterday && !scoreForYesterday) ? yesterday : null;
  }, [state.userPlan, state.scores, yesterday]);

  const topicChartData = useMemo(() => {
    if (!state.userPlan) return [];
    const topics: Record<string, number> = {};
    state.userPlan.days.forEach(d => {
      d.schedule.forEach(s => {
        if (s.type === 'productive') {
          const key = s.activity.split(' ')[0] || 'General';
          topics[key] = (topics[key] || 0) + s.duration;
        }
      });
    });
    return Object.entries(topics).map(([name, value]) => ({ name, value }));
  }, [state.userPlan]);

  // Loading Screen (Auth Only)
  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#f8f5f2] text-slate-900">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin mb-4"></div>
        <p className="text-slate-500 font-mono text-sm tracking-widest uppercase">Initializing</p>
      </div>
    );
  }

  // ----------------------------------------------------------------------
  // VIEW: LANDING PAGE
  // ----------------------------------------------------------------------
  if (view === 'landing') {
    return (
      <div className="min-h-screen text-slate-900 relative selection:bg-indigo-500/30 font-sans overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-[#f8f5f2]">
            {heroImage && heroImage !== "failed" ? (
                <div 
                    className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out" 
                    style={{ backgroundImage: `url(${heroImage})` }}
                />
            ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#f0f0f0] to-[#e0e0e0] flex items-center justify-center">
                    {heroImage === null && (
                      <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-500 rounded-full animate-spin"></div>
                    )}
                </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-white/90 via-white/50 to-white/90"></div>
        </div>

        {/* Navbar */}
        <header className="relative z-10 flex items-center justify-between px-6 py-8 md:px-12 max-w-7xl mx-auto">
            <div className="flex items-center gap-2">
                 {/* Only show home button/icon if we want */}
            </div>
            <div className="flex gap-3">
               {state.isLoggedIn ? (
                  <>
                     <div className="flex items-center gap-3 bg-white/50 backdrop-blur px-3 py-1 rounded-full border border-slate-200/50">
                         <div className="w-6 h-6 rounded-full overflow-hidden">
                             <img src={state.userProfile?.avatar} alt="" className="w-full h-full object-cover"/>
                         </div>
                         <span className="text-sm font-semibold text-slate-700 hidden sm:inline">{state.userProfile?.name}</span>
                     </div>
                     <button 
                      onClick={handleLogout}
                      className="text-slate-900 px-4 py-2 text-sm font-semibold hover:bg-white/50 rounded-full transition"
                     >
                      Sign Out
                     </button>
                  </>
               ) : (
                   <button 
                    onClick={handleLogin}
                    className="bg-slate-900 text-white px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-slate-800 transition"
                   >
                    Login
                   </button>
               )}
            </div>
        </header>

        {/* Main Content */}
        <main className="relative z-10 flex flex-col items-center justify-center pt-32 px-4 text-center">
            <h2 className="text-2xl md:text-3xl font-bold italic text-slate-900 mb-4 tracking-tight">Horologe</h2>
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-medium tracking-tight text-slate-900 mb-8 max-w-6xl mx-auto leading-[1.05]">
                {heroTagline}
            </h1>
            
            <p className="text-xl md:text-2xl text-slate-600 max-w-2xl mx-auto mb-12 leading-relaxed font-light">
               The single platform to iterate, evaluate, deploy, and monitor your personal productivity protocols.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4">
                {state.isLoggedIn ? (
                    <>
                        <button
                            onClick={handleGoToApp}
                            className="flex items-center gap-3 bg-white text-slate-900 px-8 py-4 rounded-full font-semibold transition-all hover:scale-105 hover:bg-slate-50 shadow-lg"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>Show My Week</span>
                        </button>
                        
                        <button
                            onClick={handleStartNewWeek}
                            title="Start New Week"
                            className="flex items-center justify-center w-14 h-14 bg-slate-900 text-white rounded-full transition-all hover:scale-110 shadow-lg hover:bg-indigo-600"
                        >
                             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                             </svg>
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            onClick={handleLogin}
                            className="flex items-center gap-3 bg-slate-900 text-white px-8 py-4 rounded-full font-semibold transition-all hover:scale-105 hover:shadow-xl shadow-lg"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <path fill="currentColor" d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
                            </svg>
                            <span>Get Started</span>
                        </button>
                        <button
                            onClick={handleLogin}
                            className="flex items-center gap-3 bg-white text-slate-900 px-8 py-4 rounded-full font-semibold transition-all hover:scale-105 hover:bg-slate-50 shadow-lg"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>Show My Week</span>
                        </button>
                    </>
                )}
            </div>
        </main>
      </div>
    );
  }

  // ----------------------------------------------------------------------
  // VIEW: APP (Loading Plan, Quiz, or Dashboard)
  // ----------------------------------------------------------------------

  // Generating Plan State
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#f8f5f2] text-slate-900">
        <div className="relative w-24 h-24 mb-8">
          <div className="absolute inset-0 border-4 border-slate-200 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Architecting Protocol...</h2>
        <div className="flex flex-col items-center space-y-2 mt-4 text-slate-500 text-sm">
           <p className="animate-pulse">Gemini 3 Pro: Analyzing Psychometric Profile...</p>
           <p className="animate-pulse delay-75">Gemini 3 Flash: Constructing 91-Hour Schedule...</p>
        </div>
      </div>
    );
  }

  // Quiz / Plan Creation
  // If userPlan is null, we show the Quiz.
  if (!state.userPlan) {
    return <Quiz onComplete={handleQuizComplete} onSkip={() => {}} onHome={() => setView('landing')} />;
  }

  // Main Dashboard
  return (
    <div className="min-h-screen bg-[#f8f5f2] text-slate-900 pb-20">
      {/* Navbar */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setView('landing')} className="p-2 text-slate-400 hover:text-slate-900 transition mr-2" title="Home">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                </svg>
            </button>
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-lg font-bold text-slate-900 leading-none">Horologe</h1>
              <div className="flex items-center gap-2 mt-1">
                 <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Status: Productive</p>
                 {state.userProfile?.id === 'demo-user' && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-200 text-[9px] font-bold text-amber-600 uppercase">Demo Mode</span>
                 )}
              </div>
            </div>
            {/* Start New Week Button in Navbar (Desktop) */}
            <div className="hidden md:block ml-4 border-l border-slate-200 pl-4">
                 <button onClick={handleStartNewWeek} className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-indigo-600 transition uppercase tracking-wider group">
                    <svg className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    Start New Week
                 </button>
            </div>
          </div>
          <div className="flex items-center gap-4 md:gap-6">
            <div className="hidden md:flex flex-col items-end">
              <div className="flex items-center gap-2 mb-0.5">
                 {saveStatus === 'saving' && <span className="text-[10px] text-indigo-600 font-medium">Syncing...</span>}
                 {saveStatus === 'saved' && <span className="text-[10px] text-emerald-600 font-medium">Saved</span>}
              </div>
              <div className="flex items-center gap-2">
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Wake Time</p>
                 <p className="text-sm font-mono text-slate-900">{state.loginTime}</p>
              </div>
            </div>
            
            <button 
              onClick={() => setShowScoreToday(true)}
              className="hidden md:flex px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold transition items-center gap-2 shadow-sm"
            >
              Complete Day
            </button>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 focus:outline-none"
              >
                <div className="w-10 h-10 rounded-full bg-slate-100 border-2 border-white overflow-hidden shadow-md transition hover:border-indigo-500">
                  <img src={state.userProfile?.avatar} alt="User" className="w-full h-full object-cover" />
                </div>
              </button>
              
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-100 rounded-xl shadow-xl overflow-hidden z-50">
                  <div className="p-4 border-b border-slate-100">
                    <p className="text-slate-900 font-bold text-sm truncate">{state.userProfile?.name}</p>
                    <button 
                       onClick={handleStartNewWeek}
                       className="mt-2 w-full text-left text-sm text-slate-600 hover:text-indigo-600 md:hidden"
                    >
                       Start New Week
                    </button>
                    <button 
                      onClick={handleLogout}
                      className="mt-2 w-full text-left text-sm text-red-500 hover:text-red-600"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column - Analytics & Week Overview */}
          <div className="lg:col-span-4 space-y-8">
            <Heatmap scores={state.scores} />

            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
              <h3 className="text-sm font-semibold text-slate-400 mb-6 uppercase tracking-wider">Topic Distribution (Hrs)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={topicChartData}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {topicChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4f46e5' : '#10b981'} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                      itemStyle={{ color: '#0f172a' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 space-y-2">
                {topicChartData.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-xs border-b border-slate-50 pb-2 last:border-0">
                    <span className="text-slate-500">{item.name}</span>
                    <span className="text-slate-900 font-mono font-bold">{item.value}h</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Psychometric Report Card */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                  <svg className="w-24 h-24 text-indigo-600" fill="currentColor" viewBox="0 0 24 24">
                     <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
                  </svg>
               </div>
               
               <div className="relative z-10">
                   <h3 className="text-xs font-bold text-indigo-600 mb-3 uppercase tracking-widest flex items-center gap-2">
                      <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></span>
                      Analysis
                   </h3>
                   
                   <h2 className="text-lg font-bold text-slate-900 mb-3 leading-tight">"{state.userPlan.mainGoal}"</h2>
                   
                   <p className="text-slate-500 text-sm leading-relaxed mb-6">
                      {state.userPlan.psychometricReport?.strategy || "No strategy generated."}
                   </p>

                   <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                       <div>
                          <span className="text-[10px] text-slate-400 uppercase tracking-wide font-bold">Primary Track</span>
                          <p className="text-xl font-mono text-slate-900 font-bold">{state.userPlan.psychometricReport?.mainTrackHours}h</p>
                       </div>
                       <div>
                          <span className="text-[10px] text-slate-400 uppercase tracking-wide font-bold">Burnout Risk</span>
                          <p className={`text-xl font-mono font-bold ${
                              state.userPlan.psychometricReport?.burnoutRisk === 'High' ? 'text-red-500' :
                              state.userPlan.psychometricReport?.burnoutRisk === 'Moderate' ? 'text-amber-500' : 'text-emerald-500'
                          }`}>
                             {state.userPlan.psychometricReport?.burnoutRisk}
                          </p>
                       </div>
                   </div>
               </div>
            </div>
          </div>

          {/* Right Column - Daily Schedule */}
          <div className="lg:col-span-8">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 min-h-[600px]">
              {currentDayPlan ? (
                <DailySchedule 
                  dayPlan={currentDayPlan} 
                  loginTime={state.loginTime!} 
                  onToggle={handleToggleTask}
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full py-20 text-center">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">Plan Completed</h3>
                  <p className="text-slate-500 max-w-xs mt-2">Your 7-day architected week has concluded. Ready for a new mission?</p>
                  <button 
                    onClick={handleStartNewWeek}
                    className="mt-8 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 transition rounded-xl text-white font-bold shadow-lg shadow-indigo-200"
                  >
                    Start New Week
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>

      {/* Floating Action Button for Mobile Completion */}
      <div className="fixed bottom-6 right-6 md:hidden">
        <button 
          onClick={() => setShowScoreToday(true)}
          className="w-14 h-14 bg-indigo-600 text-white rounded-full shadow-2xl flex items-center justify-center"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
        </button>
      </div>

      {/* Overlays */}
      {missingScoreYesterday && (
        <ScorePrompt date={yesterday} isPrevious onScore={(s) => handleScore(s, yesterday)} />
      )}
      {showScoreToday && (
        <ScorePrompt date={today} onScore={(s) => handleScore(s, today)} />
      )}
    </div>
  );
};

export default App;
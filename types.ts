
export type TaskType = 'productive' | 'break';

export interface ScheduleItem {
  time: string;
  activity: string;
  type: TaskType;
  duration: number; // in hours
  completed?: boolean;
}

export interface DayPlan {
  date: string;
  schedule: ScheduleItem[];
  focus: string;
}

export interface PsychometricReport {
  analysis: string;
  burnoutRisk: 'Low' | 'Moderate' | 'High';
  mainTrackHours: number;
  secondaryTrackHours: number;
  strategy: string;
}

export interface WeeklyPlan {
  id: string;
  startDate: string;
  days: DayPlan[];
  mainGoal: string;
  psychometricReport?: PsychometricReport;
}

export interface DailyScore {
  date: string;
  score: number; // 1-5
  notes?: string;
}

export interface QuizResults {
  mainTrack: string;
  secondaryTrack: string;
  technicalDebt: string;
  painPoints: string;
  revisionTargets: string;
  focusFailure: string;
  energyMap: string;
  driftTrigger: string;
  stressReset: string;
  hardStop: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar: string;
}

export interface AppState {
  userPlan: WeeklyPlan | null;
  scores: DailyScore[];
  isLoggedIn: boolean;
  userProfile: UserProfile | null;
  loginTime: string | null;
  integrateCalendar?: boolean;
}
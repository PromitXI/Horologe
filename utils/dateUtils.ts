
export const getTodayStr = () => new Date().toISOString().split('T')[0];

export const getYesterdayStr = () => {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().split('T')[0];
};

export const formatTime = (date: Date) => {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const generateTimeSlots = (startTimeStr: string): string[] => {
  const slots: string[] = [];
  let current = new Date(`2000-01-01T${startTimeStr}`);
  
  for (let i = 0; i < 16; i++) {
    slots.push(formatTime(current));
    current.setHours(current.getHours() + 1);
  }
  return slots;
};

export const isSameDay = (d1: string, d2: string) => d1 === d2;

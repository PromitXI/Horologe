import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { QuizResults, WeeklyPlan, PsychometricReport } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

// Helper to extract base64 image from response
function extractImage(response: GenerateContentResponse): string | null {
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
                return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
            }
        }
    }
    return null;
}

export async function generateHeroImage(): Promise<string | null> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          {
            text: 'Painting with style from any ancient civilization, medieval times, or modern times about time, timekeeping, and Working Hard. High resolution, 4k, cinematic lighting, wide angle, suitable for web background.',
          },
        ],
      },
      config: {
        imageConfig: {
          imageSize: '2K'
        }
      }
    });

    return extractImage(response);

  } catch (e: any) {
    // Check for Permission Denied (403) or Not Found (404) -> Fallback to Flash
    const isPermissionError = e.status === 403 || e.message?.includes('PERMISSION_DENIED') || e.toString().includes('403');
    const isNotFoundError = e.status === 404 || e.message?.includes('not found') || e.toString().includes('404');

    if (isPermissionError || isNotFoundError) {
        console.warn("Gemini 3 Pro Image failed (Access/Permission). Falling back to Gemini 2.5 Flash Image.");
        try {
             const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash-image',
              contents: {
                parts: [
                  {
                    text: 'Painting with style from any ancient civilization, medieval times, or modern times about time, timekeeping, and Working Hard. High resolution, 4k, cinematic lighting, wide angle, suitable for web background.',
                  },
                ],
              },
            });
            return extractImage(response);
        } catch (fallbackError: any) {
             if (fallbackError.status === 429 || fallbackError.message?.includes('quota')) {
                 console.warn("Fallback Hero Image Generation: Quota exceeded.");
                 return null;
             }
             console.error("Fallback hero image generation failed", fallbackError);
             return null;
        }
    }

    // Check for quota exceeded error (429)
    if (e.status === 429 || e.toString().includes('429') || e.message?.includes('quota')) {
        console.warn("Hero Image Generation: Quota exceeded. Using default background.");
        return null;
    }
    console.error("Failed to generate hero image", e);
    return null;
  }
}

export async function generatePlanningImage(): Promise<string | null> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          {
            text: 'Albert Einstein working at a desk with several computer monitors creating a master plan, surrounded by piles of books and sticky notes. Cinematic lighting, hyper-detailed, photorealistic, 4k, high-tech study environment, cyberpunk meets academia.',
          },
        ],
      },
    });

    return extractImage(response);

  } catch (e: any) {
    const isPermissionError = e.status === 403 || e.message?.includes('PERMISSION_DENIED') || e.toString().includes('403');
    const isNotFoundError = e.status === 404 || e.message?.includes('not found') || e.toString().includes('404');

    if (isPermissionError || isNotFoundError) {
        console.warn("Gemini 3 Pro Image failed (Access/Permission). Falling back to Gemini 2.5 Flash Image.");
        try {
             const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash-image',
              contents: {
                parts: [
                  {
                    text: 'Albert Einstein working at a desk with several computer monitors creating a master plan, surrounded by piles of books and sticky notes. Cinematic lighting, hyper-detailed, photorealistic, 4k, high-tech study environment, cyberpunk meets academia.',
                  },
                ],
              },
            });
            return extractImage(response);
        } catch (fallbackError: any) {
             if (fallbackError.status === 429 || fallbackError.message?.includes('quota')) {
                 console.warn("Fallback Planning Image Generation: Quota exceeded.");
                 return null;
             }
             console.error("Fallback planning image generation failed", fallbackError);
             return null;
        }
    }

    if (e.status === 429 || e.toString().includes('429') || e.message?.includes('quota')) {
        console.warn("Planning Image Generation: Quota exceeded. Using default visualization.");
        return null;
    }
    console.error("Failed to generate planning image", e);
    return null;
  }
}

export async function generateWeeklyPlan(quiz: QuizResults | string): Promise<WeeklyPlan> {
  const isQuiz = typeof quiz !== 'string';
  
  const userContext = isQuiz 
    ? `
       1. Main Track + Proof of Work: ${(quiz as QuizResults).mainTrack}
       2. Secondary Track + Exit Criteria: ${(quiz as QuizResults).secondaryTrack}
       3. Technical Debt from Last Week: ${(quiz as QuizResults).technicalDebt}
       4. LLM/Agentic Pain Points: ${(quiz as QuizResults).painPoints}
       5. Revision Targets + Method: ${(quiz as QuizResults).revisionTargets}
       6. Focus Failure Mode: ${(quiz as QuizResults).focusFailure}
       7. Cognitive Peak + Energy Map: ${(quiz as QuizResults).energyMap}
       8. The Drift Trigger: ${(quiz as QuizResults).driftTrigger}
       9. Stress Level + Reset: ${(quiz as QuizResults).stressReset}
       10. Hard Stop + Recovery (Sleep & Non-negotiable): ${(quiz as QuizResults).hardStop}`
    : `Goal: ${quiz}`;

  // ---------------------------------------------------------
  // STEP 1: PSYCHOMETRIC ANALYSIS (Gemini 3 Pro)
  // ---------------------------------------------------------
  // This model reasons about priorities, burnout, and hour allocation.
  
  const analysisPrompt = `
    You are a Lead Psychometrician and Productivity Strategist. Analyze this student's profile to build a high-volume study protocol.
    
    CONSTRAINTS:
    - Total Study Load: 91 Hours per week (approx 13 hours/day).
    - Main Track Goal: Must be allocated 35-40 hours total.
    - Secondary Track Goal: Must be allocated 35-40 hours total.
    - Remaining hours (~11-21h) must be distributed to Revision/Pain Points.
    - Block Strategy: Consolidate work. Do not fragment. Maximum 3 major topic blocks per day.
    
    USER PROFILE:
    ${userContext}

    Perform a deep analysis of their constraints (failure modes, drift triggers, energy map). 
    Determine the optimal split of hours.
    Assess burnout risk based on their "Stress Level" and "Energy Map" vs the 91-hour requirement.
    Create a one-sentence strategic mantra.
  `;

  const analysisResponse = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: analysisPrompt,
    config: {
      thinkingConfig: { thinkingBudget: 4096 }, // Enable deep thinking for analysis
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          analysis: { type: Type.STRING, description: "Psychometric analysis of user's strengths/weaknesses" },
          burnoutRisk: { type: Type.STRING, enum: ["Low", "Moderate", "High"] },
          mainTrackHours: { type: Type.NUMBER },
          secondaryTrackHours: { type: Type.NUMBER },
          strategy: { type: Type.STRING, description: "A strategic advice paragraph" },
          mainGoal: { type: Type.STRING, description: "A punchy title for this week's mission" }
        },
        required: ["analysis", "burnoutRisk", "mainTrackHours", "secondaryTrackHours", "strategy", "mainGoal"]
      }
    }
  });

  const analysisData = JSON.parse(analysisResponse.text);

  // ---------------------------------------------------------
  // STEP 2: SCHEDULING (Gemini 3 Flash)
  // ---------------------------------------------------------
  // This model executes the instructions from Step 1 into a JSON calendar.

  const schedulePrompt = `
    Act as a Master Scheduler. Create a 7-day timetable based on this Psychometric Report.

    REPORT & INSTRUCTIONS:
    - Mission: ${analysisData.mainGoal}
    - Strategy: ${analysisData.strategy}
    - Main Track Target: ${analysisData.mainTrackHours} hours/week.
    - Secondary Track Target: ${analysisData.secondaryTrackHours} hours/week.
    - Total Daily Load: ~13 hours of scheduled activity per day.
    
    USER PROFILE CONTEXT:
    ${userContext}
    
    RULES:
    1. Each day must contain roughly 13 hours of items.
    2. Use "productive" for study and "break" for meals/gym/reset.
    3. Ensure the weekly sum of Main Track items equals approx ${analysisData.mainTrackHours}.
    4. Ensure the weekly sum of Secondary Track items equals approx ${analysisData.secondaryTrackHours}.
    5. Prioritize Main Track during the user's High Energy windows (see 'Energy Map').
    6. Schedule Revision/Light work during Low Energy windows.
    7. Determine the Wake Up time from the 'Hard Stop + Recovery' answer (look for sleep end time). If unclear, default to 7:00 AM.
    8. Schedule the 'Non-negotiable' activity explicitly every day.
  `;

  const scheduleResponse = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: schedulePrompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          days: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                focus: { type: Type.STRING, description: "Main theme of the day" },
                schedule: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      hourOffset: { type: Type.INTEGER, description: "Hours since wake up (0-15)" },
                      activity: { type: Type.STRING },
                      type: { type: Type.STRING, enum: ["productive", "break"] },
                      duration: { type: Type.NUMBER, description: "Duration in hours" }
                    },
                    required: ["hourOffset", "activity", "type", "duration"]
                  }
                }
              },
              required: ["focus", "schedule"]
            }
          }
        },
        required: ["days"]
      }
    }
  });

  const scheduleData = JSON.parse(scheduleResponse.text);
  
  // Map the generated relative plan to a structure with real dates
  const startDate = new Date().toISOString().split('T')[0];
  
  return {
    id: Math.random().toString(36).substr(2, 9),
    startDate,
    mainGoal: analysisData.mainGoal,
    psychometricReport: {
      analysis: analysisData.analysis,
      burnoutRisk: analysisData.burnoutRisk,
      mainTrackHours: analysisData.mainTrackHours,
      secondaryTrackHours: analysisData.secondaryTrackHours,
      strategy: analysisData.strategy
    },
    days: scheduleData.days.map((day: any, index: number) => {
      const date = new Date();
      date.setDate(date.getDate() + index);
      return {
        date: date.toISOString().split('T')[0],
        focus: day.focus,
        schedule: day.schedule.map((item: any) => ({
          time: `+${item.hourOffset}h`,
          activity: item.activity,
          type: item.type,
          duration: item.duration
        }))
      };
    })
  };
}
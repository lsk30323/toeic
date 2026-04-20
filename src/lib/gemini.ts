import { GoogleGenAI, Type, Modality } from "@google/genai";
import { SYSTEM_PROMPTS } from "./prompts";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface Question {
  type: "LC" | "RC";
  question: string;
  script?: string;
  options: string[];
  answer: number;
  explanation: string;
}

export async function generateQuestion(type: "LC" | "RC"): Promise<Question> {
  const prompt = SYSTEM_PROMPTS.QUESTION_GENERATOR(type);

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      temperature: 0, // Deterministic output
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: "LC or RC" },
          question: { type: Type.STRING, description: "The question text or sentence with a blank" },
          script: { type: Type.STRING, description: "The listening script (only for LC)" },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "4 multiple choice options"
          },
          answer: { type: Type.INTEGER, description: "Index of the correct option (0-3)" },
          explanation: { type: Type.STRING, description: "Explanation in Korean" }
        },
        required: ["type", "question", "options", "answer", "explanation"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("Failed to generate question");
  
  try {
    return JSON.parse(text) as Question;
  } catch (e) {
    console.error("JSON Parsing Error:", e);
    throw new Error("Invalid AI response format");
  }
}

function pcmToWavUrl(base64Pcm: string, sampleRate = 24000): string {
  const binaryString = atob(base64Pcm);
  const pcmData = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    pcmData[i] = binaryString.charCodeAt(i);
  }

  const wavHeader = new ArrayBuffer(44);
  const view = new DataView(wavHeader);

  const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + pcmData.length, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, pcmData.length, true);

  const wavBytes = new Uint8Array(44 + pcmData.length);
  wavBytes.set(new Uint8Array(wavHeader), 0);
  wavBytes.set(pcmData, 44);

  const blob = new Blob([wavBytes], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

export async function generateTTS(text: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("Failed to generate TTS");
  
  return pcmToWavUrl(base64Audio);
}

export async function generateQuestionFromVideo(
  title: string,
  channel: string,
  description: string
): Promise<Question> {
  const prompt = SYSTEM_PROMPTS.VIDEO_QUESTION(title, channel, description);

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      temperature: 0.3,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING, description: "Always LC" },
          question: { type: Type.STRING, description: "The question text" },
          script: { type: Type.STRING, description: "The listening script" },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "4 multiple choice options"
          },
          answer: { type: Type.INTEGER, description: "Index of the correct option (0-3)" },
          explanation: { type: Type.STRING, description: "Explanation in Korean" }
        },
        required: ["type", "question", "options", "answer", "explanation", "script"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("Failed to generate question from video");

  try {
    return JSON.parse(text) as Question;
  } catch (e) {
    console.error("JSON Parsing Error:", e);
    throw new Error("Invalid AI response format");
  }
}

export async function getAICoachFeedback(score: number, total: number): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: SYSTEM_PROMPTS.AI_COACH(score, total),
    config: {
      temperature: 0.7, // Keep some variety for feedback
    }
  });
  return response.text || "수고하셨습니다! 계속해서 꾸준히 연습하세요.";
}


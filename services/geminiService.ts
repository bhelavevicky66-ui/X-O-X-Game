
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini API using the environment variable directly as per the coding guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getAiTaunt = async (situation: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are a smug AI opponent in a futuristic neon Tic-Tac-Toe game. 
      The current situation is: ${situation}. 
      Give a short (max 15 words), cybernetic, and slightly arrogant taunt or commentary.`,
    });
    // Access the .text property directly as it is a getter, not a method.
    return response.text?.trim() || "Initializing tactical superiority...";
  } catch (err) {
    return "Your defeat is calculated.";
  }
};

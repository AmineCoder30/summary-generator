
import dotenv from 'dotenv';
dotenv.config();

export const config = {
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY,
};

import { GoogleGenAI } from "@google/genai";
import { AnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function analyzeStatement(base64Pdf: string): Promise<AnalysisResult> {
  const model = "gemini-3.1-pro-preview";
  
  const prompt = `
    Analyze this South African bank statement PDF. 
    Extract the bank name, account holder, period, and all transactions.
    
    Categorize each transaction into one of these categories: 
    Food, Transport, Utilities, Subscriptions, Shopping, Cash, Fees, Income, Health, Education, or Other.
    
    Return the data in the following JSON format:
    {
      "summary": {
        "bankName": "string",
        "accountHolder": "string",
        "period": "string",
        "currency": "ZAR",
        "totalIn": number,
        "totalOut": number,
        "openingBalance": number,
        "closingBalance": number
      },
      "transactions": [
        {
          "date": "YYYY-MM-DD",
          "description": "string",
          "amount": number,
          "type": "credit" | "debit",
          "category": "string",
          "fees": number (optional)
        }
      ]
    }
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "application/pdf",
              data: base64Pdf,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
    },
  });

  const text = response.text;
  if (!text) throw new Error("No response from Gemini");
  
  return JSON.parse(text) as AnalysisResult;
}

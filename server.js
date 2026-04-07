require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Groq = require('groq-sdk');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Setup Groq AI
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

app.post('/api/analyze', async (req, res) => {
    try {
        const { text, demographic, pastHistory } = req.body;
        if (!text) {
            return res.status(400).json({ error: 'Text is required for analysis.' });
        }
        
        // Build Contextual Prompt Additions
        let demographicContext = demographic && demographic !== 'Not Specified' 
            ? `\nThe user identifies their current demographic/life-stage as a: ${demographic}. Please tailor your insights and recommendations to perfectly suit someone in this demographic.` 
            : '';
            
        let historyContext = pastHistory && pastHistory.length > 0
            ? `\n\nHISTORICAL CONTEXT:\nIn the past, the user submitted the following thoughts (ordered from most recent):\n${pastHistory.map((h, i) => `Past Entry ${i+1}: "${h.text}" (Risk Score was ${h.risk}).`).join('\n')}\nPay close attention to whether they are improving, declining, or showing chronic recurring issues compared to this history. Acknowledge this trajectory subtly in your insights.`
            : '';

        const prompt = `
        You are a supportive, objective, and clinical AI mental health assistant.
        Analyze the following text from a user's social media post to detect early signs of mental health issues like depression, anxiety, or high stress.${demographicContext}${historyContext}
        
        Text to analyze: "${text}"
        
        Return your analysis strictly in the following JSON format:
        {
          "risk_score": <number from 1 to 100 representing overall risk>,
          "anxiety_probability": <number from 1 to 100 representing probability of anxiety>,
          "depression_probability": <number from 1 to 100 representing probability of depression>,
          "stress_level": <number from 1 to 100 representing current stress level>,
          "insights": ["<insight 1>", "<insight 2>", "<insight 3>"],
          "recommendations": ["<recommendation 1>", "<recommendation 2>"],
          "primary_emotion": "<dominant emotion detected>"
        }
        `;

        const response = await groq.chat.completions.create({
            messages: [{ role: "user", content: prompt }],
            model: "llama-3.3-70b-versatile",
            temperature: 0.1,
            response_format: { type: "json_object" }
        });

        const jsonAnalysis = JSON.parse(response.choices[0]?.message?.content);
        res.json(jsonAnalysis);
    } catch (error) {
        console.error('Error analyzing text:', error);
        res.status(500).json({ error: 'Failed to analyze text. Please check the server logs.' });
    }
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});

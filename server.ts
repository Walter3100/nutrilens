import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json({ limit: '10mb' }));

  // API endpoint to analyze food photo
  app.post('/api/analyze-food', async (req, res) => {
    try {
      const { image, mealType } = req.body;
      if (!image) {
        return res.status(400).json({ error: 'No image provided' });
      }

      // Remove data url prefix if present
      const base64Data = image.replace(/^data:image\/[a-z]+;base64,/, '');

      const prompt = `Analiza esta imagen de comida para una aplicación de nutrición enfocada en pérdida de peso (${mealType || 'Comida'}). 
      Identifica los alimentos presentes, estima las porciones, el total de calorías (kcal), y los macronutrientes (proteínas en gramos, carbohidratos en gramos, grasas en gramos).
      Proporciona también un puntaje de salud del 1 al 10 para pérdida de peso y 3 consejos breves y prácticos para mejorar este plato o integrarlo en una dieta de déficit calórico.
      Devuelve el resultado estrictamente en formato JSON.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Data,
            },
          },
          { text: prompt },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dishName: { type: Type.STRING, description: 'Nombre descriptivo del plato' },
              calories: { type: Type.INTEGER, description: 'Calorías totales estimadas en kcal' },
              protein: { type: Type.NUMBER, description: 'Proteínas en gramos' },
              carbs: { type: Type.NUMBER, description: 'Carbohidratos en gramos' },
              fat: { type: Type.NUMBER, description: 'Grasas en gramos' },
              healthScore: { type: Type.INTEGER, description: 'Puntaje de salud del 1 al 10' },
              itemsDetected: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    estimatedWeight: { type: Type.STRING },
                    calories: { type: Type.INTEGER }
                  }
                },
                description: 'Lista de alimentos detectados'
              },
              tips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Consejos para pérdida de peso'
              }
            },
            required: ['dishName', 'calories', 'protein', 'carbs', 'fat', 'healthScore', 'itemsDetected', 'tips']
          }
        }
      });

      const text = response.text || '{}';
      const result = JSON.parse(text);
      res.json(result);
    } catch (error: any) {
      console.error('Error analyzing food:', error);
      res.status(500).json({ error: error.message || 'Error al analizar la comida' });
    }
  });

  // API endpoint for AI nutrition coach chat
  app.post('/api/chat-coach', async (req, res) => {
    try {
      const { messages } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'Invalid messages format' });
      }

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        config: {
          systemInstruction: 'Eres NutriLens Coach, un experto amigable y motivador en nutrición, pérdida de peso saludable y déficit calórico. Da respuestas concisas, prácticas, empáticas y basadas en evidencia científica.',
        },
      });

      // Replay previous messages if any
      const history = messages.slice(0, -1);
      const lastMessage = messages[messages.length - 1].content;

      for (const msg of history) {
        // We can prime chat or just send message
      }

      const response = await chat.sendMessage({
        message: lastMessage,
      });

      res.json({ reply: response.text });
    } catch (error: any) {
      console.error('Error in chat coach:', error);
      res.status(500).json({ error: error.message || 'Error en el chat de nutrición' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

import { GoogleGenAI, Type } from '@google/genai';

const MODELS_TO_TRY = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'];
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isTemporaryOverload(err: any): boolean {
  const text = JSON.stringify(err || '').toLowerCase();
  return (
    err?.status === 503 ||
    err?.code === 503 ||
    text.includes('503') ||
    text.includes('unavailable') ||
    text.includes('high demand') ||
    text.includes('overloaded')
  );
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const apiKey = process.env.NUTRILENS_API_KEY?.trim();

    if (!apiKey) {
      return res.status(500).json({
        error: 'Falta configurar NUTRILENS_API_KEY en las variables de entorno de Vercel.',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const { image, mealType } = req.body || {};

    if (!image || typeof image !== 'string') {
      return res.status(400).json({ error: 'No se recibió ninguna imagen válida' });
    }

    const match = image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    const mimeType = match ? match[1] : 'image/jpeg';
    const base64Data = match ? match[2] : image;

    const contents = [
      {
        inlineData: {
          mimeType,
          data: base64Data,
        },
      },
      `Analiza este plato para ${mealType || 'comida'} enfocado en pérdida de peso y déficit calórico. Responde en español con estimaciones realistas.`,
    ];

    const config = {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          dishName: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          protein: { type: Type.NUMBER },
          carbs: { type: Type.NUMBER },
          fat: { type: Type.NUMBER },
          healthScore: { type: Type.NUMBER },
          itemsDetected: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                estimatedWeight: { type: Type.STRING },
                calories: { type: Type.NUMBER },
              },
            },
          },
          tips: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['dishName', 'calories', 'protein', 'carbs', 'fat', 'healthScore'],
      },
    };

    let lastError: any = null;

    for (const model of MODELS_TO_TRY) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents,
            config,
          });

          const data = JSON.parse(response.text || '{}');
          if (!data.dishName) {
            data.dishName = 'Plato analizado';
          }
          return res.status(200).json(data);
        } catch (err: any) {
          lastError = err;
          if (isTemporaryOverload(err) && attempt < 2) {
            await sleep(1500 * attempt);
            continue;
          }
          break;
        }
      }
    }

    throw lastError || new Error('Servicio de IA temporalmente saturado');
  } catch (error: any) {
    console.error('Error en /api/analyze-food:', error);
    const message = isTemporaryOverload(error)
      ? 'Los servidores de IA están muy ocupados en este momento. Intenta de nuevo en unos segundos.'
      : error?.message || 'Error interno al analizar';
    return res.status(500).json({ error: message });
  }
}
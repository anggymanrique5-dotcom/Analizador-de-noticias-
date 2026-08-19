import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '5mb' }));

// Initialize GoogleGenAI
const getAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

app.post('/api/analyze-news', async (req, res) => {
  try {
    const { text, url, topicHint } = req.body;
    if (!text && !url) {
      return res.status(400).json({ error: 'Debes proporcionar un texto, titular o enlace de la noticia.' });
    }

    const ai = getAI();
    if (!ai) {
      return res.status(503).json({
        error: 'La clave GEMINI_API_KEY no está disponible en las variables de entorno.',
        needsKey: true,
      });
    }

    const prompt = `Eres un analista de relaciones internacionales, geopolítica, comercio exterior y economía global.
Analiza la siguiente noticia o información y genera una síntesis estructurada, profunda y rigurosa en español:

${url ? `Enlace/Fuente original: ${url}\n` : ''}
${text ? `Contenido / Titular / Resumen: ${text}\n` : ''}
${topicHint ? `Tema sugerido: ${topicHint}\n` : ''}

Requisitos de extracción y síntesis:
- country: País, región o bloque multinacional protagonista (ej. "Unión Europea - Mercosur", "Estados Unidos - China", "Brasil").
- date: Fecha de la noticia en formato YYYY-MM-DD (si no se especifica, usa la fecha actual: ${new Date().toISOString().split('T')[0]}).
- relevance: Nivel de relevancia ("Crítica", "Alta", "Media" o "Baja").
- impactScore: Puntuación numérica de impacto del 1 al 5 (1=Bajo, 2=Moderado, 3=Medio, 4=Alto, 5=Crítico/Máximo).
- scope: Alcance geográfico/diplomático ("Global", "Regional", "Bilateral").
- topics: Array de temas aplicables de la lista: ["Política", "Comercio", "Economía", "Derecho Internacional", "Cultura"].
- title: Titular informativo y descriptivo.
- link: La URL de la noticia (usa "${url || ''}" si fue dada, o un enlace de referencia fiable).
- authorName: Nombre del periodista/autor (si se identifica o infiere, de lo contrario "Agencia de Noticias / Redacción").
- authorBio: Trayectoria profesional del autor o perfil de cobertura de la agencia.
- context: Circunstancias y trasfondo histórico, geopolítico, institucional o estructural que originan la noticia.
- actors: Actores clave involucrados (gobiernos, líderes, organismos, tribunales, empresas).
- facts: Hechos concretos y cronología sustancial de lo ocurrido.
- causes: Causas y factores detonantes del acontecimiento.
- consequences: Consecuencias directas a corto y mediano plazo.
- impact: Impacto en la realidad internacional, el equilibrio geopolítico y las relaciones multilaterales.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        systemInstruction: 'Eres un analista senior de geopolítica y comercio internacional. Responde siempre con JSON estrictamente válido.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            country: { type: Type.STRING, description: 'País o bloque' },
            date: { type: Type.STRING, description: 'Fecha YYYY-MM-DD' },
            relevance: { type: Type.STRING, enum: ['Crítica', 'Alta', 'Media', 'Baja'] },
            impactScore: { type: Type.INTEGER, description: 'Puntuación de 1 a 5' },
            scope: { type: Type.STRING, enum: ['Global', 'Regional', 'Bilateral'], description: 'Alcance geopolítico' },
            topics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Temas de la noticia',
            },
            title: { type: Type.STRING, description: 'Titular de la noticia' },
            link: { type: Type.STRING, description: 'URL de la fuente' },
            authorName: { type: Type.STRING, description: 'Nombre del autor' },
            authorBio: { type: Type.STRING, description: 'Trayectoria del autor' },
            context: { type: Type.STRING, description: 'Contexto y trasfondo' },
            actors: { type: Type.STRING, description: 'Actores clave' },
            facts: { type: Type.STRING, description: 'Hechos concretos' },
            causes: { type: Type.STRING, description: 'Causas y detonantes' },
            consequences: { type: Type.STRING, description: 'Consecuencias directas' },
            impact: { type: Type.STRING, description: 'Impacto internacional' },
          },
          required: ['country', 'date', 'relevance', 'impactScore', 'scope', 'topics', 'title', 'context', 'actors', 'facts', 'causes', 'consequences', 'impact'],
        },
      },
    });

    const jsonText = response.text ? response.text.trim() : '{}';
    const parsedData = JSON.parse(jsonText);

    return res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error('Error al analizar noticia con Gemini:', error);
    return res.status(500).json({ error: error.message || 'Error al procesar la noticia con IA' });
  }
});

// Helper to decode XML entities and clean HTML tags
function cleanHtmlText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssXml(xmlText: string, defaultSource = 'Google News'): any[] {
  const items: any[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xmlText)) !== null) {
    const itemBlock = match[1];

    const titleMatch = itemBlock.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = itemBlock.match(/<link>([\s\S]*?)<\/link>/i);
    const pubDateMatch = itemBlock.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const descMatch = itemBlock.match(/<description>([\s\S]*?)<\/description>/i);
    const sourceMatch = itemBlock.match(/<source[^>]*>([\s\S]*?)<\/source>/i);

    let rawTitle = titleMatch ? cleanHtmlText(titleMatch[1]) : '';
    const rawLink = linkMatch ? cleanHtmlText(linkMatch[1]) : '';
    const rawPubDate = pubDateMatch ? cleanHtmlText(pubDateMatch[1]) : '';
    const rawDesc = descMatch ? cleanHtmlText(descMatch[1]) : '';
    let publisher = sourceMatch ? cleanHtmlText(sourceMatch[1]) : defaultSource;

    if (rawTitle.includes(' - ') && (!sourceMatch || publisher === defaultSource)) {
      const parts = rawTitle.split(' - ');
      if (parts.length > 1) {
        publisher = parts[parts.length - 1].trim();
        rawTitle = parts.slice(0, -1).join(' - ').trim();
      }
    }

    if (rawTitle) {
      items.push({
        id: 'news-' + Math.random().toString(36).substring(2, 9),
        title: rawTitle,
        link: rawLink,
        pubDate: rawPubDate,
        description: rawDesc,
        source: publisher || defaultSource,
      });
    }
  }
  return items;
}

// Endpoint to explore live news from Google News and BBC Mundo
app.get('/api/explore-news', async (req, res) => {
  try {
    const topic = (req.query.topic as string) || 'Todos';
    const customQuery = (req.query.q as string) || '';

    let googleNewsUrl = '';
    let bbcUrl = 'https://feeds.bbci.co.uk/mundo/rss.xml';

    if (customQuery.trim()) {
      googleNewsUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(customQuery.trim())}&hl=es-419&gl=US&ceid=US:es-419`;
    } else {
      switch (topic) {
        case 'Política':
          googleNewsUrl = 'https://news.google.com/rss/search?q=política+internacional+diplomacia+gobierno&hl=es-419&gl=US&ceid=US:es-419';
          break;
        case 'Comercio':
          googleNewsUrl = 'https://news.google.com/rss/search?q=comercio+internacional+aranceles+tratados+exportaciones&hl=es-419&gl=US&ceid=US:es-419';
          break;
        case 'Economía':
          googleNewsUrl = 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=es-419&gl=US&ceid=US:es-419';
          break;
        case 'Derecho Internacional':
        case 'Derecho':
          googleNewsUrl = 'https://news.google.com/rss/search?q=derecho+internacional+corte+penal+tratados+onu+disputas&hl=es-419&gl=US&ceid=US:es-419';
          break;
        case 'Cultura':
          googleNewsUrl = 'https://news.google.com/rss/search?q=cultura+internacional+patrimonio+arte+sociedad&hl=es-419&gl=US&ceid=US:es-419';
          break;
        default:
          googleNewsUrl = 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=es-419&gl=US&ceid=US:es-419';
          break;
      }
    }

    const fetchedItems: any[] = [];
    const sourcesAttempted: string[] = [];
    let googleNewsSuccess = false;
    let bbcSuccess = false;

    // Fetch Google News RSS
    try {
      sourcesAttempted.push('Google News (es-419)');
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 7000);

      const gResponse = await fetch(googleNewsUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
        }
      });
      clearTimeout(timeoutId);

      if (gResponse.ok) {
        const xmlText = await gResponse.text();
        const parsed = parseRssXml(xmlText, 'Google News');
        if (parsed.length > 0) {
          googleNewsSuccess = true;
          fetchedItems.push(...parsed);
        }
      }
    } catch (e: any) {
      console.warn('Advertencia al consultar Google News RSS:', e.message);
    }

    // Fetch BBC Mundo RSS if topic is Todos, Política, Cultura, or if query matches
    if (topic === 'Todos' || topic === 'Política' || topic === 'Cultura' || !customQuery) {
      try {
        sourcesAttempted.push('BBC Mundo');
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);

        const bbcResponse = await fetch(bbcUrl, {
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
          }
        });
        clearTimeout(timeoutId);

        if (bbcResponse.ok) {
          const xmlText = await bbcResponse.text();
          const parsed = parseRssXml(xmlText, 'BBC Mundo');
          if (parsed.length > 0) {
            bbcSuccess = true;
            fetchedItems.push(...parsed);
          }
        }
      } catch (e: any) {
        console.warn('Advertencia al consultar BBC Mundo RSS:', e.message);
      }
    }

    // Deduplicate by title similarity
    const uniqueItems: any[] = [];
    const seenTitles = new Set<string>();

    for (const item of fetchedItems) {
      const normalizedTitle = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
      if (!seenTitles.has(normalizedTitle)) {
        seenTitles.add(normalizedTitle);
        uniqueItems.push(item);
      }
    }

    return res.json({
      success: true,
      serviceUrl: 'https://news.google.com/home?hl=es-419&gl=US&ceid=US%3Aes-419',
      bbcUrl: 'https://www.bbc.com/mundo',
      topic,
      query: customQuery,
      count: uniqueItems.length,
      items: uniqueItems,
      sourcesAttempted,
      googleNewsConnected: googleNewsSuccess,
      bbcConnected: bbcSuccess,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Error en /api/explore-news:', error);
    return res.status(502).json({
      success: false,
      error: 'No se pudo conectar con el servicio web de noticias externas.',
      details: error.message || 'Error de red o tiempo de espera agotado.',
      serviceUrl: 'https://news.google.com/home?hl=es-419&gl=US&ceid=US%3Aes-419',
      bbcUrl: 'https://www.bbc.com/mundo'
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

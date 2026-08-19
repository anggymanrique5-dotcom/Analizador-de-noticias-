import { Topic, RelevanceLevel, Scope } from '../types';

export interface AIAnalysisResult {
  country: string;
  date: string;
  relevance: RelevanceLevel;
  impactScore: number;
  scope: Scope;
  topics: Topic[];
  title: string;
  link: string;
  authorName?: string;
  authorBio?: string;
  context: string;
  actors: string;
  facts: string;
  causes: string;
  consequences: string;
  impact: string;
}

export async function analyzeNewsWithAI(input: {
  text?: string;
  url?: string;
  topicHint?: string;
}): Promise<AIAnalysisResult> {
  const response = await fetch('/api/analyze-news', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({ error: 'Error de conexión con el servidor' }));
    throw new Error(errData.error || `Error en el análisis (${response.status})`);
  }

  const result = await response.json();
  if (!result.success || !result.data) {
    throw new Error(result.error || 'No se pudo generar la síntesis estructurada.');
  }

  const data = result.data;

  // Normalize topics
  const validTopics: Topic[] = ['Política', 'Comercio', 'Economía', 'Derecho Internacional', 'Cultura'];
  const mappedTopics: Topic[] = Array.isArray(data.topics)
    ? data.topics.map((t: string) => {
        const clean = t.trim();
        if (clean.includes('Pol') || clean.includes('pol')) return 'Política' as Topic;
        if (clean.includes('Comerc') || clean.includes('comerc')) return 'Comercio' as Topic;
        if (clean.includes('Econ') || clean.includes('econ')) return 'Economía' as Topic;
        if (clean.includes('Derech') || clean.includes('derech') || clean.includes('Juríd')) return 'Derecho Internacional' as Topic;
        if (clean.includes('Cult') || clean.includes('cult')) return 'Cultura' as Topic;
        return validTopics.includes(clean as Topic) ? (clean as Topic) : ('Política' as Topic);
      })
    : ['Política'];

  // Normalize relevance
  const validRelevances: RelevanceLevel[] = ['Crítica', 'Alta', 'Media', 'Baja'];
  const relevance: RelevanceLevel = validRelevances.includes(data.relevance) ? data.relevance : 'Alta';

  // Normalize impactScore (1 to 5)
  let impactScore = typeof data.impactScore === 'number' ? Math.round(data.impactScore) : 4;
  if (impactScore < 1) impactScore = 1;
  if (impactScore > 5) impactScore = 5;
  if (!data.impactScore) {
    impactScore = relevance === 'Crítica' ? 5 : relevance === 'Alta' ? 4 : relevance === 'Media' ? 3 : 2;
  }

  // Normalize scope
  const validScopes: Scope[] = ['Global', 'Regional', 'Bilateral'];
  let scope: Scope = 'Global';
  if (data.scope && validScopes.includes(data.scope as Scope)) {
    scope = data.scope as Scope;
  } else if (data.scope && typeof data.scope === 'string') {
    const s = data.scope.toLowerCase();
    if (s.includes('bilateral') || s.includes('bi-')) scope = 'Bilateral';
    else if (s.includes('region') || s.includes('bloque')) scope = 'Regional';
    else scope = 'Global';
  }

  return {
    country: data.country || 'Internacional',
    date: data.date || new Date().toISOString().split('T')[0],
    relevance,
    impactScore,
    scope,
    topics: mappedTopics.length > 0 ? mappedTopics : ['Política'],
    title: data.title || '',
    link: data.link || input.url || '',
    authorName: data.authorName || 'Agencia de Noticias / Redacción',
    authorBio: data.authorBio || 'Cobertura periodística internacional y análisis de relaciones diplomáticas.',
    context: data.context || '',
    actors: data.actors || '',
    facts: data.facts || '',
    causes: data.causes || '',
    consequences: data.consequences || '',
    impact: data.impact || '',
  };
}

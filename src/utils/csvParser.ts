import { NewsItem, RelevanceLevel, Scope, Topic } from '../types';

/**
 * Robust CSV string parser that handles:
 * - RFC 4180 quoted fields with embedded newlines, commas, and escaped quotes ("")
 * - Automatic delimiter detection (comma ',' or semicolon ';')
 * - BOM marker stripping
 */
export function parseCSVText(csvText: string): string[][] {
  // Strip BOM if present
  let cleanText = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) return [];

  // Determine delimiter by looking at the first non-empty header line
  const firstLine = cleanText.split(/\r\n|\n|\r/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semicolonCount > commaCount ? ';' : ',';

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let insideQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        // Escaped quote: "" -> "
        currentField += '"';
        i++; // skip next quote
      } else {
        // Toggle quote state
        insideQuotes = !insideQuotes;
      }
    } else if (char === delimiter && !insideQuotes) {
      // End of field
      currentRow.push(currentField.trim());
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      // End of line
      if (char === '\r' && nextChar === '\n') {
        i++; // skip \n
      }
      currentRow.push(currentField.trim());
      if (currentRow.some(cell => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  // Push last field & row if present
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some(cell => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Normalizes a header string for fuzzy matching
 */
function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[^a-z0-9]/g, ''); // remove symbols/spaces
}

/**
 * Converts parsed CSV rows into typed NewsItem array
 */
export function convertCSVToNewsItems(rows: string[][]): { items: NewsItem[]; errors: string[] } {
  const errors: string[] = [];
  if (!rows || rows.length < 2) {
    return { items: [], errors: ['El archivo CSV no contiene filas de datos válidas o está vacío.'] };
  }

  const rawHeaders = rows[0];
  const normalizedHeaders = rawHeaders.map(h => normalizeHeader(h));

  // Find column indexes
  const getColIndex = (keywords: string[]): number => {
    for (const kw of keywords) {
      const normKw = normalizeHeader(kw);
      const idx = normalizedHeaders.findIndex(h => h.includes(normKw) || normKw.includes(h));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const titleIdx = getColIndex(['titular', 'titulo', 'title', 'encabezado']);
  const countryIdx = getColIndex(['pais', 'region', 'paisregion', 'country', 'nacion']);
  const dateIdx = getColIndex(['fecha', 'date', 'publicacion']);
  const scopeIdx = getColIndex(['alcance', 'scope']);
  const relevanceIdx = getColIndex(['relevancia', 'nivelrelevancia', 'relevance', 'prioridad']);
  const scoreIdx = getColIndex(['puntuacionimpacto', 'puntuacion', 'impactscore', 'score', 'escala']);
  const topicsIdx = getColIndex(['temas', 'topics', 'tema', 'categorias', 'etiquetas']);
  const authorNameIdx = getColIndex(['autor', 'periodista', 'author', 'authorname', 'nombreautor']);
  const authorBioIdx = getColIndex(['trayectoria', 'trayectoriaautor', 'bio', 'biografia', 'authorbio']);
  const contextIdx = getColIndex(['contexto', 'trasfondo', 'context', 'antecedentes']);
  const actorsIdx = getColIndex(['actores', 'actoresclave', 'actors', 'protagonistas']);
  const factsIdx = getColIndex(['hechos', 'hechosconcretos', 'facts', 'acontecimientos']);
  const causesIdx = getColIndex(['causas', 'causasdetonantes', 'causes', 'detonantes', 'origen']);
  const consequencesIdx = getColIndex(['consecuencias', 'consequences', 'efectos', 'resultados']);
  const impactIdx = getColIndex(['impactointernacional', 'impacto', 'impact', 'realidadinternacional']);
  const notesIdx = getColIndex(['notas', 'apuntes', 'notaspersonales', 'personalnotes', 'observaciones']);
  const linkIdx = getColIndex(['enlace', 'fuente', 'link', 'url', 'fuentelink']);

  const items: NewsItem[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length === 0 || row.every(cell => !cell.trim())) continue;

    const getValue = (idx: number, fallbackPos: number): string => {
      if (idx !== -1 && row[idx] !== undefined) return row[idx].trim();
      if (row[fallbackPos] !== undefined) return row[fallbackPos].trim();
      return '';
    };

    const title = getValue(titleIdx, 0);
    const country = getValue(countryIdx, 1);
    const date = getValue(dateIdx, 2) || new Date().toISOString().split('T')[0];

    // If practically all major fields are blank, skip row
    if (!title && !country && row.join('').trim().length < 5) {
      continue;
    }

    const rawScope = getValue(scopeIdx, 3);
    let scope: Scope = 'Global';
    if (rawScope.toLowerCase().includes('reg')) scope = 'Regional';
    else if (rawScope.toLowerCase().includes('bilat')) scope = 'Bilateral';
    else if (rawScope.toLowerCase().includes('glob')) scope = 'Global';

    const rawRelevance = getValue(relevanceIdx, 4);
    let relevance: RelevanceLevel = 'Alta';
    if (rawRelevance.toLowerCase().includes('crit')) relevance = 'Crítica';
    else if (rawRelevance.toLowerCase().includes('alt')) relevance = 'Alta';
    else if (rawRelevance.toLowerCase().includes('med')) relevance = 'Media';
    else if (rawRelevance.toLowerCase().includes('baj')) relevance = 'Baja';

    const rawScore = getValue(scoreIdx, 5);
    let impactScore = 4;
    const parsedScore = parseInt(rawScore.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(parsedScore) && parsedScore >= 1 && parsedScore <= 5) {
      impactScore = parsedScore;
    } else if (relevance === 'Crítica') impactScore = 5;
    else if (relevance === 'Alta') impactScore = 4;
    else if (relevance === 'Media') impactScore = 3;
    else impactScore = 2;

    const VALID_TOPICS: Topic[] = ['Política', 'Comercio', 'Economía', 'Derecho Internacional', 'Cultura'];
    const rawTopics = getValue(topicsIdx, 6);
    const splitTopics = rawTopics
      ? rawTopics.split(/[;,|]/).map(t => t.trim()).filter(Boolean)
      : [];

    const mappedTopics: Topic[] = [];
    for (const t of splitTopics) {
      const lower = t.toLowerCase();
      if (lower.includes('comerc')) mappedTopics.push('Comercio');
      else if (lower.includes('econ')) mappedTopics.push('Economía');
      else if (lower.includes('derech') || lower.includes('juríd') || lower.includes('legal')) mappedTopics.push('Derecho Internacional');
      else if (lower.includes('cultur')) mappedTopics.push('Cultura');
      else mappedTopics.push('Política');
    }

    const finalTopics: Topic[] = mappedTopics.length > 0 ? Array.from(new Set(mappedTopics)) : ['Política'];

    const authorName = getValue(authorNameIdx, 7);
    const authorBio = getValue(authorBioIdx, 8);
    const context = getValue(contextIdx, 9);
    const actors = getValue(actorsIdx, 10) || 'Actores no especificados';
    const facts = getValue(factsIdx, 11) || 'Hechos registrados en el informe.';
    const causes = getValue(causesIdx, 12) || 'Causas en análisis.';
    const consequences = getValue(consequencesIdx, 13) || 'Consecuencias en desarrollo.';
    const impact = getValue(impactIdx, 14) || 'Impacto geopolítico y regional.';
    const personalNotes = getValue(notesIdx, 15);
    const link = getValue(linkIdx, 16);

    const item: NewsItem = {
      id: `news-imp-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
      title: title || `Noticia Importada #${i}`,
      country: country || 'Internacional',
      date,
      scope,
      relevance,
      impactScore,
      topics: finalTopics,
      authorName: authorName || undefined,
      authorBio: authorBio || undefined,
      context: context || undefined,
      actors,
      facts,
      causes,
      consequences,
      impact,
      personalNotes: personalNotes || undefined,
      link: link || '',
      createdAt: Date.now() - (rows.length - i) * 1000
    };

    items.push(item);
  }

  if (items.length === 0) {
    errors.push('No se pudieron extraer noticias del archivo CSV. Verifica el formato de las columnas.');
  }

  return { items, errors };
}

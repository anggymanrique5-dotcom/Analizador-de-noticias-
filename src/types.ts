export type Topic = 'Política' | 'Comercio' | 'Economía' | 'Derecho Internacional' | 'Cultura';

export type RelevanceLevel = 'Crítica' | 'Alta' | 'Media' | 'Baja';

export type Scope = 'Global' | 'Regional' | 'Bilateral';

export interface NewsItem {
  id: string;
  country: string;
  date: string;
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
  relevance: RelevanceLevel;
  impactScore?: number; // 1 to 5
  scope?: Scope; // Global, Regional, Bilateral
  personalNotes?: string; // Tus notas y apuntes personales
  createdAt: number;
}

export type SortField = 'relevance' | 'date' | 'country' | 'impactScore';
export type SortOrder = 'asc' | 'desc';

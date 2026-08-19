import React, { useState, useMemo } from 'react';
import { NewsItem, Topic, RelevanceLevel, SortField, SortOrder, Scope } from '../types';
import { verifyNewsSource } from '../utils/sourceVerifier';
import { 
  Search, 
  ArrowUpDown, 
  ExternalLink, 
  Eye, 
  Edit3, 
  Trash2, 
  Download, 
  Copy, 
  Check, 
  Globe, 
  Calendar,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  Award,
  ChevronDown,
  ChevronUp,
  LayoutList,
  Table as TableIcon,
  Layers,
  History,
  Users,
  FileText,
  HelpCircle,
  TrendingUp,
  AlertTriangle,
  Maximize2,
  Minimize2,
  Star,
  Target,
  Zap,
  Share2,
  UploadCloud,
  Printer
} from 'lucide-react';

interface SynthesisTableProps {
  items: NewsItem[];
  onSelectItem: (item: NewsItem) => void;
  onEditItem: (item: NewsItem) => void;
  onDeleteItem: (id: string) => void;
  onExportCSV: () => void;
  onOpenImportModal?: () => void;
  onOpenExplorer?: () => void;
  onPrintPDF?: () => void;
  onClearAll?: () => void;
  onOpenExportModal?: () => void;
}

const RELEVANCE_WEIGHT: Record<RelevanceLevel, number> = {
  'Crítica': 4,
  'Alta': 3,
  'Media': 2,
  'Baja': 1
};

export const SynthesisTable: React.FC<SynthesisTableProps> = ({
  items,
  onSelectItem,
  onEditItem,
  onDeleteItem,
  onExportCSV,
  onOpenImportModal,
  onOpenExplorer,
  onPrintPDF,
  onClearAll,
  onOpenExportModal
}) => {
  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('Todos');
  const [selectedRelevance, setSelectedRelevance] = useState<string>('Todos');
  const [selectedScope, setSelectedScope] = useState<string>('Todos');
  const [selectedImpactScore, setSelectedImpactScore] = useState<string>('Todos');
  const [sortField, setSortField] = useState<SortField>('relevance');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // View mode: 'combined' (adaptive table + mobile cards), 'table' (strict table), 'cards' (deep expandable cards)
  const [displayMode, setDisplayMode] = useState<'combined' | 'table' | 'cards'>('combined');

  // Set of expanded item IDs for card / deep breakdown view
  const [expandedItemIds, setExpandedItemIds] = useState<Set<string>>(new Set());

  const toggleExpandItem = (id: string) => {
    setExpandedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const expandAll = () => {
    setExpandedItemIds(new Set(items.map(i => i.id)));
  };

  const collapseAll = () => {
    setExpandedItemIds(new Set());
  };

  const filteredAndSortedItems = useMemo(() => {
    let result = [...items];

    // Filter by topic
    if (selectedTopic !== 'Todos') {
      result = result.filter(item => item.topics.includes(selectedTopic as Topic));
    }

    // Filter by relevance
    if (selectedRelevance !== 'Todos') {
      result = result.filter(item => item.relevance === selectedRelevance);
    }

    // Filter by scope (Global, Regional, Bilateral)
    if (selectedScope !== 'Todos') {
      result = result.filter(item => (item.scope || 'Global') === selectedScope);
    }

    // Filter by impact score (1 to 5)
    if (selectedImpactScore !== 'Todos') {
      const targetScore = parseInt(selectedImpactScore, 10);
      result = result.filter(item => {
        const itemScore = item.impactScore || (item.relevance === 'Crítica' ? 5 : item.relevance === 'Alta' ? 4 : item.relevance === 'Media' ? 3 : 2);
        return itemScore === targetScore;
      });
    }

    // Filter by search query
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(item => 
        item.country.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        (item.authorName && item.authorName.toLowerCase().includes(q)) ||
        (item.authorBio && item.authorBio.toLowerCase().includes(q)) ||
        (item.context && item.context.toLowerCase().includes(q)) ||
        (item.scope && item.scope.toLowerCase().includes(q)) ||
        item.actors.toLowerCase().includes(q) ||
        item.facts.toLowerCase().includes(q) ||
        item.causes.toLowerCase().includes(q) ||
        item.consequences.toLowerCase().includes(q) ||
        item.impact.toLowerCase().includes(q)
      );
    }

    // Sorting
    result.sort((a, b) => {
      let comparison = 0;
      if (sortField === 'relevance') {
        const scoreA = a.impactScore || RELEVANCE_WEIGHT[a.relevance];
        const scoreB = b.impactScore || RELEVANCE_WEIGHT[b.relevance];
        comparison = scoreA - scoreB;
      } else if (sortField === 'date') {
        comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (sortField === 'country') {
        comparison = a.country.localeCompare(b.country);
      }

      return sortOrder === 'desc' ? -comparison : comparison;
    });

    return result;
  }, [items, selectedTopic, selectedRelevance, selectedScope, selectedImpactScore, search, sortField, sortOrder]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const getRelevanceBadge = (relevance: RelevanceLevel) => {
    switch (relevance) {
      case 'Crítica':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'Alta':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Media':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const getScopeBadge = (scope?: Scope) => {
    switch (scope) {
      case 'Global':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Regional':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'Bilateral':
        return 'bg-teal-100 text-teal-800 border-teal-200';
      default:
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    }
  };

  const copyRowSummary = (item: NewsItem) => {
    const verification = verifyNewsSource(item.link);
    const score = item.impactScore || (item.relevance === 'Crítica' ? 5 : item.relevance === 'Alta' ? 4 : item.relevance === 'Media' ? 3 : 2);
    const scope = item.scope || 'Global';
    const authorLine = item.authorName 
      ? `\nAutor: ${item.authorName}${item.authorBio ? ` (${item.authorBio})` : ''}` 
      : '';
    const sourceLine = item.link 
      ? `\nFuente (${verification.isTrusted ? 'Confiable / ' + verification.sourceName : verification.domain || 'Enlace'}): ${item.link}` 
      : '';

    const text = `[IMPACTO ${score}/5 - ${item.relevance.toUpperCase()} | ALCANCE: ${scope.toUpperCase()}] ${item.country} (${item.date}): ${item.title}${authorLine}${sourceLine}
Temas: ${item.topics.join(', ')}
Contexto (Circunstancias y Trasfondo): ${item.context || 'N/A'}
Actores: ${item.actors}
Hechos: ${item.facts}
Causas: ${item.causes}
Consecuencias: ${item.consequences}
Impacto Internacional: ${item.impact}`;

    navigator.clipboard.writeText(text);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div id="tabla-sintesis-container" className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
      {/* HEADER & FILTERS */}
      <div className="p-5 sm:p-6 border-b border-slate-200/80 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <span>Síntesis y Análisis Geopolítico</span>
                <span className="px-2.5 py-0.5 text-xs font-semibold bg-indigo-50 text-indigo-700 rounded-full border border-indigo-100">
                  {filteredAndSortedItems.length} {filteredAndSortedItems.length === 1 ? 'noticia' : 'noticias'}
                </span>
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Clasificación de impacto (1 a 5), alcance (Global/Regional/Bilateral), tabla ejecutiva y exportación portátil.
            </p>
          </div>

          {/* VIEW MODE SWITCHER & ACTIONS */}
          <div className="flex flex-wrap items-center gap-2">
            {/* VISTA COMBINADA / TABLA / FICHAS */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-medium text-slate-700">
              <button
                type="button"
                id="btn-vista-combinada"
                onClick={() => setDisplayMode('combined')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  displayMode === 'combined'
                    ? 'bg-white text-indigo-700 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Tabla ejecutiva en pantallas grandes + fichas desplegables en celulares"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Vista Combinada</span>
              </button>

              <button
                type="button"
                id="btn-vista-tabla"
                onClick={() => setDisplayMode('table')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  displayMode === 'table'
                    ? 'bg-white text-indigo-700 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Vista tabular de alta densidad"
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>Tabla</span>
              </button>

              <button
                type="button"
                id="btn-vista-fichas"
                onClick={() => setDisplayMode('cards')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  displayMode === 'cards'
                    ? 'bg-white text-indigo-700 font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Fichas desplegables individuales"
              >
                <LayoutList className="w-3.5 h-3.5" />
                <span>Fichas</span>
              </button>
            </div>

            {/* EXPAND/COLLAPSE ALL FOR CARDS */}
            {(displayMode === 'cards' || displayMode === 'combined') && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={expandAll}
                  className="p-2 text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all text-xs flex items-center gap-1 cursor-pointer"
                  title="Desplegar todas las fichas"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Expandir</span>
                </button>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="p-2 text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all text-xs flex items-center gap-1 cursor-pointer"
                  title="Contraer todas las fichas"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Contraer</span>
                </button>
              </div>
            )}

            {/* ACCIONES PRINCIPALES SOLICITADAS */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* BOTÓN INVESTIGAR FUENTES (GOOGLE NEWS & BBC) */}
              {onOpenExplorer && (
                <button
                  type="button"
                  id="btn-investigar-fuentes-tabla"
                  onClick={onOpenExplorer}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-200 rounded-xl transition-all shadow-2xs cursor-pointer"
                  title="Investigar fuentes internacionales en Google News y BBC Mundo"
                >
                  <Globe className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Investigar Fuentes</span>
                </button>
              )}

              {/* BOTÓN EXPORTAR CSV (EXCEL COMPATIBLE) */}
              <button
                type="button"
                id="btn-exportar-csv-directo"
                onClick={onExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-2xs cursor-pointer"
                title="Descargar archivo CSV compatible con Excel en español"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Exportar CSV</span>
              </button>

              {/* BOTÓN IMPORTAR CSV */}
              {onOpenImportModal && (
                <button
                  type="button"
                  id="btn-importar-csv-tabla"
                  onClick={onOpenImportModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-2xs cursor-pointer"
                  title="Importar registros desde un archivo CSV"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Importar</span>
                </button>
              )}

              {/* BOTÓN IMPRIMIR / PDF */}
              {onPrintPDF && (
                <button
                  type="button"
                  id="btn-imprimir-pdf-tabla"
                  onClick={onPrintPDF}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-2xs cursor-pointer"
                  title="Imprimir o guardar PDF con diseño limpio de 1 página, nombre y fecha"
                >
                  <Printer className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Imprimir / PDF</span>
                </button>
              )}

              {/* BOTÓN BORRAR TODO */}
              {onClearAll && (
                <button
                  type="button"
                  id="btn-borrar-todo-tabla"
                  onClick={onClearAll}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200/80 rounded-xl transition-all shadow-2xs cursor-pointer"
                  title="Borrar todas las noticias con confirmación previa"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Borrar todo</span>
                </button>
              )}

              {/* BOTÓN EXPORTAR E INFORMES (CENTRO COMPLETO) */}
              <button
                type="button"
                id="btn-centro-exportacion"
                onClick={onOpenExportModal ? onOpenExportModal : onExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-xs shadow-indigo-600/20 cursor-pointer"
                title="Exportar a Excel (.xls), WhatsApp, Email o HTML Portátil"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Más Informes</span>
              </button>
            </div>
          </div>
        </div>

        {/* SEARCH AND FILTERS BAR */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
          {/* Búsqueda */}
          <div className="sm:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por país, titular, autor, sitio web..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all placeholder:text-slate-400 text-slate-900"
            />
          </div>

          {/* Filtro por Alcance (Global, Regional, Bilateral) */}
          <div className="sm:col-span-2">
            <select
              value={selectedScope}
              onChange={(e) => setSelectedScope(e.target.value)}
              className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all text-slate-700 font-medium cursor-pointer"
              title="Filtrar por Alcance"
            >
              <option value="Todos">🌐 Todo Alcance</option>
              <option value="Global">Global</option>
              <option value="Regional">Regional</option>
              <option value="Bilateral">Bilateral</option>
            </select>
          </div>

          {/* Filtro por Escala de Impacto (1 a 5) */}
          <div className="sm:col-span-2">
            <select
              value={selectedImpactScore}
              onChange={(e) => setSelectedImpactScore(e.target.value)}
              className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all text-slate-700 font-medium cursor-pointer"
              title="Filtrar por Puntuación de Impacto"
            >
              <option value="Todos">⭐ Todo Impacto</option>
              <option value="5">⭐⭐⭐⭐⭐ Crítico (5/5)</option>
              <option value="4">⭐⭐⭐⭐ Alto (4/5)</option>
              <option value="3">⭐⭐⭐ Medio (3/5)</option>
              <option value="2">⭐⭐ Bajo (2/5)</option>
              <option value="1">⭐ Mínimo (1/5)</option>
            </select>
          </div>

          {/* Filtro por Tema */}
          <div className="sm:col-span-2">
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all text-slate-700 font-medium cursor-pointer"
            >
              <option value="Todos">Todos los Temas</option>
              <option value="Política">Política</option>
              <option value="Comercio">Comercio</option>
              <option value="Economía">Economía</option>
              <option value="Derecho Internacional">Derecho Internacional</option>
              <option value="Cultura">Cultura</option>
            </select>
          </div>

          {/* Filtro por Relevancia */}
          <div className="sm:col-span-2">
            <select
              value={selectedRelevance}
              onChange={(e) => setSelectedRelevance(e.target.value)}
              className="w-full px-2.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all text-slate-700 font-medium cursor-pointer"
            >
              <option value="Todos">Toda Relevancia</option>
              <option value="Crítica">Crítica</option>
              <option value="Alta">Alta</option>
              <option value="Media">Media</option>
              <option value="Baja">Baja</option>
            </select>
          </div>
        </div>
      </div>

      {/* CONTENT AREA: TABLE AND/OR CARDS */}
      {filteredAndSortedItems.length === 0 ? (
        <div className="p-12 text-center">
          <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-800">No se encontraron noticias con estos filtros</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            Intenta cambiar los términos de búsqueda o restablecer los filtros de tema y relevancia.
          </p>
        </div>
      ) : (
        <>
          {/* 1. TABULAR VIEW (Visible in 'table' mode, or in 'combined' on desktop md+) */}
          <div className={`${displayMode === 'cards' ? 'hidden' : displayMode === 'combined' ? 'hidden md:block' : 'block'} overflow-x-auto`}>
            <table className="w-full text-left border-collapse min-w-[1100px]">
              <thead>
                <tr className="bg-slate-50/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider border-b border-slate-200/80">
                  <th className="py-3 px-3 w-[45px] text-center">#</th>
                  <th 
                    className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition-colors w-[140px]"
                    onClick={() => toggleSort('relevance')}
                  >
                    <div className="flex items-center gap-1">
                      <span>Impacto / Alcance</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>

                  <th 
                    className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition-colors w-[130px]"
                    onClick={() => toggleSort('country')}
                  >
                    <div className="flex items-center gap-1">
                      <span>País / Fecha</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>

                  <th className="py-3 px-4 w-[110px]">Temas</th>
                  <th className="py-3 px-4 w-[280px]">Encabezado (Titular, Sitio, Autor)</th>
                  <th className="py-3 px-4 w-[190px]">Contexto y Actores</th>
                  <th className="py-3 px-4 w-[190px]">Hechos y Causas</th>
                  <th className="py-3 px-4 w-[190px]">Consecuencias e Impacto</th>
                  <th className="py-3 px-4 text-right w-[110px]">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAndSortedItems.map((item, idx) => {
                  const verification = verifyNewsSource(item.link);
                  const isExpanded = expandedItemIds.has(item.id);
                  const score = item.impactScore || (item.relevance === 'Crítica' ? 5 : item.relevance === 'Alta' ? 4 : item.relevance === 'Media' ? 3 : 2);
                  const scope = item.scope || 'Global';

                  return (
                    <React.Fragment key={item.id}>
                      <tr 
                        id={`news-row-${item.id}`}
                        className={`hover:bg-indigo-50/30 transition-colors group ${isExpanded ? 'bg-indigo-50/20' : ''}`}
                      >
                        {/* Expand toggle */}
                        <td className="py-3.5 px-3 text-center align-top">
                          <button
                            type="button"
                            onClick={() => toggleExpandItem(item.id)}
                            className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors cursor-pointer"
                            title={isExpanded ? "Contraer desglose" : "Expandir desglose completo"}
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4 text-indigo-600" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </td>

                        {/* Impacto (Escala 1-5 + Relevancia) y Alcance */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1">
                              <span className={`inline-flex px-2 py-0.5 rounded-md font-bold text-[11px] border ${getRelevanceBadge(item.relevance)}`}>
                                {item.relevance}
                              </span>
                            </div>

                            {/* Escala Visual de Estrellas 1 a 5 */}
                            <div className="flex items-center gap-0.5" title={`Puntuación de Impacto: ${score}/5`}>
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3 h-3 ${
                                    s <= score 
                                      ? score === 5 ? 'text-rose-500 fill-rose-500' : score === 4 ? 'text-amber-500 fill-amber-500' : 'text-indigo-500 fill-indigo-500' 
                                      : 'text-slate-200'
                                  }`}
                                />
                              ))}
                              <span className="text-[10px] font-bold text-slate-600 ml-1">
                                {score}/5
                              </span>
                            </div>

                            {/* Alcance Badge */}
                            <div>
                              <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${getScopeBadge(scope)}`}>
                                <Globe className="w-2.5 h-2.5" />
                                <span>{scope}</span>
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* País y Fecha */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-semibold text-slate-900 leading-tight">
                            {item.country}
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-1 font-medium">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{item.date}</span>
                          </div>
                        </td>

                        {/* Temas */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="flex flex-wrap gap-1">
                            {item.topics.map(t => (
                              <span key={t} className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>

                        {/* Encabezado: Titular, Sitio Web Verificado, Autor y Trayectoria */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1.5">
                            {/* Titular */}
                            <div className="font-bold text-slate-900 leading-snug">
                              {item.title}
                            </div>

                            {/* Sitio Web y Verificación */}
                            {item.link ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <a
                                  href={item.link.startsWith('http') ? item.link : `https://${item.link}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-800 hover:underline font-semibold"
                                >
                                  <ExternalLink className="w-2.5 h-2.5" />
                                  <span>{verification.domain || 'Sitio web'}</span>
                                </a>

                                <span 
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold border ${
                                    verification.isTrusted 
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                      : verification.isValidUrl 
                                        ? 'bg-amber-50 text-amber-700 border-amber-200' 
                                        : 'bg-rose-50 text-rose-700 border-rose-200'
                                  }`}
                                  title={`Confiabilidad: ${verification.reliabilityScore}/100. ${verification.notes}`}
                                >
                                  {verification.isTrusted ? (
                                    <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" />
                                  ) : (
                                    <ShieldAlert className="w-2.5 h-2.5 text-amber-600" />
                                  )}
                                  <span>{verification.isTrusted ? 'Fuente Confiable' : 'Verificable'}</span>
                                </span>
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-400 italic">
                                Sin enlace web registrado
                              </div>
                            )}

                            {/* Autor y Trayectoria */}
                            {(item.authorName || item.authorBio) && (
                              <div className="mt-1 p-2 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] space-y-0.5">
                                <div className="flex items-center gap-1 font-semibold text-slate-800">
                                  <UserCheck className="w-3 h-3 text-indigo-600 shrink-0" />
                                  <span>{item.authorName || 'Autor'}</span>
                                </div>
                                {item.authorBio && (
                                  <p className="text-slate-600 leading-tight text-[10px] line-clamp-2">
                                    <span className="font-medium text-slate-500">Trayectoria: </span>
                                    {item.authorBio}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Contexto y Actores */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1.5">
                            {item.context && (
                              <div>
                                <span className="font-bold text-slate-800 text-[10px] uppercase tracking-wider block text-indigo-700">Contexto:</span>
                                <p className="text-slate-700 line-clamp-2 leading-relaxed">
                                  {item.context}
                                </p>
                              </div>
                            )}
                            <div className={item.context ? "pt-1 border-t border-slate-100" : ""}>
                              <span className="font-bold text-slate-500 text-[10px] uppercase tracking-wider block">Actores:</span>
                              <p className="text-slate-600 line-clamp-2 leading-relaxed">
                                {item.actors}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Hechos y Causas */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1">
                            <div>
                              <span className="font-bold text-slate-800 text-[10px] uppercase tracking-wider block">Hechos:</span>
                              <p className="text-slate-700 line-clamp-2 leading-relaxed">
                                {item.facts}
                              </p>
                            </div>
                            <div className="pt-1 border-t border-slate-100">
                              <span className="font-bold text-slate-500 text-[10px] uppercase tracking-wider block">Causas:</span>
                              <p className="text-slate-600 line-clamp-2 leading-relaxed">
                                {item.causes}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Consecuencias e Impacto */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1">
                            <div>
                              <span className="font-bold text-slate-800 text-[10px] uppercase tracking-wider block">Consecuencias:</span>
                              <p className="text-slate-700 line-clamp-2 leading-relaxed">
                                {item.consequences}
                              </p>
                            </div>
                            <div className="pt-1 border-t border-indigo-100/60 bg-indigo-50/40 p-1.5 rounded">
                              <span className="font-bold text-indigo-900 text-[10px] uppercase tracking-wider block">Impacto Global:</span>
                              <p className="text-indigo-950 font-medium line-clamp-2 leading-relaxed text-[11px]">
                                {item.impact}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Acciones */}
                        <td className="py-3.5 px-4 align-top text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              id={`btn-ver-detalle-${item.id}`}
                              onClick={() => onSelectItem(item)}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                              title="Ver ficha completa"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              id={`btn-copiar-resumen-${item.id}`}
                              onClick={() => copyRowSummary(item)}
                              className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                              title="Copiar texto de síntesis"
                            >
                              {copiedId === item.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                            </button>

                            <button
                              type="button"
                              id={`btn-editar-noticia-${item.id}`}
                              onClick={() => onEditItem(item)}
                              className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                              title="Editar noticia"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              id={`btn-eliminar-noticia-${item.id}`}
                              onClick={() => {
                                if (window.confirm('¿Deseas eliminar este registro de análisis?')) {
                                  onDeleteItem(item.id);
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Eliminar registro"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* IN-LINE DEEP BREAKDOWN FOR EXPANDED TABLE ROW */}
                      {isExpanded && (
                        <tr className="bg-indigo-50/30 border-b border-indigo-100">
                          <td colSpan={9} className="p-4 sm:p-5">
                            <div className="bg-white rounded-xl border border-indigo-100 p-4 shadow-xs space-y-3">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                <span className="text-xs font-bold text-indigo-900 uppercase tracking-wide flex items-center gap-1.5">
                                  <Layers className="w-4 h-4 text-indigo-600" />
                                  <span>Desglose Analítico Profundo ({item.title})</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleExpandItem(item.id)}
                                  className="text-xs text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
                                >
                                  Contraer
                                </button>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                                  <span className="font-bold text-indigo-900 text-[11px] block mb-1 flex items-center gap-1">
                                    <History className="w-3 h-3 text-indigo-600" />
                                    <span>1. Contexto y Trasfondo</span>
                                  </span>
                                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.context}</p>
                                </div>

                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                                  <span className="font-bold text-slate-900 text-[11px] block mb-1 flex items-center gap-1">
                                    <Users className="w-3 h-3 text-indigo-600" />
                                    <span>2. Actores Clave</span>
                                  </span>
                                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.actors}</p>
                                </div>

                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                                  <span className="font-bold text-slate-900 text-[11px] block mb-1 flex items-center gap-1">
                                    <FileText className="w-3 h-3 text-indigo-600" />
                                    <span>3. Hechos Concretos</span>
                                  </span>
                                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.facts}</p>
                                </div>

                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                                  <span className="font-bold text-slate-900 text-[11px] block mb-1 flex items-center gap-1">
                                    <HelpCircle className="w-3 h-3 text-indigo-600" />
                                    <span>4. Causas y Detonantes</span>
                                  </span>
                                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.causes}</p>
                                </div>

                                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/70">
                                  <span className="font-bold text-slate-900 text-[11px] block mb-1 flex items-center gap-1">
                                    <TrendingUp className="w-3 h-3 text-indigo-600" />
                                    <span>5. Consecuencias Directas</span>
                                  </span>
                                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.consequences}</p>
                                </div>

                                <div className="p-3 rounded-lg bg-indigo-50/70 border border-indigo-200">
                                  <span className="font-bold text-indigo-950 text-[11px] block mb-1 flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3 text-indigo-600" />
                                    <span>6. Impacto en la Realidad Internacional</span>
                                  </span>
                                  <p className="text-indigo-950 font-medium leading-relaxed whitespace-pre-line">{item.impact}</p>
                                </div>
                              </div>

                              {/* APARTADO FINAL DEL DESGLOSE: CLICK PARA ABRIR VENTANA DE DETALLE */}
                              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                                <div className="text-[11px] text-slate-600">
                                  <span className="font-semibold text-slate-800">Vista ampliada: </span>
                                  Consulta todos los parámetros explicados, fuentes y tus notas personales.
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onSelectItem(item)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs transition-all cursor-pointer self-end sm:self-auto"
                                >
                                  <Maximize2 className="w-3.5 h-3.5" />
                                  <span>Abrir ventana para detallar</span>
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 2. RESPONSIVE EXPANDABLE CARDS (FICHAS DESPLEGABLES) */}
          {/* Visible in 'cards' mode, or in 'combined' on mobile (<md) */}
          <div className={`${displayMode === 'table' ? 'hidden' : displayMode === 'combined' ? 'block md:hidden' : 'block'} p-4 sm:p-6 space-y-4`}>
            {filteredAndSortedItems.map((item) => {
              const verification = verifyNewsSource(item.link);
              const isExpanded = expandedItemIds.has(item.id);
              const score = item.impactScore || (item.relevance === 'Crítica' ? 5 : item.relevance === 'Alta' ? 4 : item.relevance === 'Media' ? 3 : 2);
              const scope = item.scope || 'Global';

              return (
                <div 
                  key={item.id}
                  id={`card-news-${item.id}`}
                  className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden ${
                    isExpanded 
                      ? 'border-indigo-300 shadow-md ring-1 ring-indigo-200' 
                      : 'border-slate-200/90 shadow-xs hover:border-slate-300'
                  }`}
                >
                  {/* CARD SUMMARY HEADER */}
                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex px-2 py-0.5 rounded-md font-bold text-xs border ${getRelevanceBadge(item.relevance)}`}>
                          {item.relevance}
                        </span>

                        {/* Visual Impact Stars */}
                        <div className="inline-flex items-center gap-0.5 bg-slate-50 border border-slate-200/80 px-2 py-0.5 rounded-md" title={`Impacto: ${score}/5`}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-2.5 h-2.5 ${
                                s <= score 
                                  ? score === 5 ? 'text-rose-500 fill-rose-500' : score === 4 ? 'text-amber-500 fill-amber-500' : 'text-indigo-500 fill-indigo-500' 
                                  : 'text-slate-200'
                              }`}
                            />
                          ))}
                          <span className="text-[10px] font-bold text-slate-700 ml-1">{score}/5</span>
                        </div>

                        {/* Alcance Badge */}
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md border ${getScopeBadge(scope)}`}>
                          <Globe className="w-3 h-3" />
                          <span>{scope}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          <span>{item.country}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{item.date}</span>
                        </span>
                      </div>

                      {/* QUICK ACTION BUTTONS */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => copyRowSummary(item)}
                          className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          title="Copiar síntesis"
                        >
                          {copiedId === item.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectItem(item)}
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                          title="Ver modal completo"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditItem(item)}
                          className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                          title="Editar"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('¿Deseas eliminar este registro?')) {
                              onDeleteItem(item.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* TITLE */}
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {item.title}
                    </h3>

                    {/* TOPICS & SOURCE VERIFICATION */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {item.topics.map(t => (
                        <span key={t} className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {t}
                        </span>
                      ))}

                      {item.link && (
                        <a
                          href={item.link.startsWith('http') ? item.link : `https://${item.link}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:underline font-semibold bg-indigo-50/60 px-2 py-0.5 rounded border border-indigo-100"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>{verification.domain || 'Fuente'}</span>
                        </a>
                      )}

                      {item.link && (
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                          verification.isTrusted 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {verification.isTrusted ? <ShieldCheck className="w-2.5 h-2.5 text-emerald-600" /> : <ShieldAlert className="w-2.5 h-2.5 text-amber-600" />}
                          <span>{verification.isTrusted ? 'Confiable' : 'Verificable'}</span>
                        </span>
                      )}
                    </div>

                    {/* AUTHOR SUMMARY */}
                    {(item.authorName || item.authorBio) && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <UserCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>{item.authorName || 'Autor / Corresponsal'}</span>
                        </div>
                        {item.authorBio && (
                          <span className="text-[11px] text-slate-500 sm:max-w-[60%] truncate">
                            {item.authorBio}
                          </span>
                        )}
                      </div>
                    )}

                    {/* EXPAND/COLLAPSE ACCORDION BUTTON */}
                    <div className="pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => toggleExpandItem(item.id)}
                        className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                          isExpanded 
                            ? 'bg-indigo-100/70 text-indigo-900' 
                            : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-indigo-600" />
                          <span>{isExpanded ? 'Ocultar desglose analítico' : 'Ver desglose analítico profundo (6 aspectos)'}</span>
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* COLLAPSIBLE DEEP BREAKDOWN BODY */}
                  {isExpanded && (
                    <div className="p-4 sm:p-5 bg-slate-50/70 border-t border-indigo-100 space-y-3 animate-fadeIn">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {/* 1. Contexto */}
                        <div className="p-3 rounded-xl bg-white border border-indigo-100/80 shadow-2xs">
                          <div className="flex items-center gap-1.5 font-bold text-indigo-900 mb-1">
                            <History className="w-3.5 h-3.5 text-indigo-600" />
                            <span>1. Contexto (Circunstancias y Trasfondo)</span>
                          </div>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.context}</p>
                        </div>

                        {/* 2. Actores */}
                        <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-1">
                            <Users className="w-3.5 h-3.5 text-indigo-600" />
                            <span>2. Actores Clave</span>
                          </div>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.actors}</p>
                        </div>

                        {/* 3. Hechos */}
                        <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-1">
                            <FileText className="w-3.5 h-3.5 text-indigo-600" />
                            <span>3. Hechos Concretos</span>
                          </div>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.facts}</p>
                        </div>

                        {/* 4. Causas */}
                        <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-1">
                            <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                            <span>4. Causas / Factores Detonantes</span>
                          </div>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.causes}</p>
                        </div>

                        {/* 5. Consecuencias */}
                        <div className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs sm:col-span-2">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-1">
                            <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
                            <span>5. Consecuencias Directas</span>
                          </div>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.consequences}</p>
                        </div>

                        {/* 6. Impacto Internacional */}
                        <div className="p-3.5 rounded-xl bg-indigo-50/90 border border-indigo-200 shadow-2xs sm:col-span-2">
                          <div className="flex items-center gap-1.5 font-bold text-indigo-950 mb-1">
                            <AlertTriangle className="w-3.5 h-3.5 text-indigo-600" />
                            <span>6. Impacto en la Realidad Internacional y Geopolítica</span>
                          </div>
                          <p className="text-indigo-950 font-medium leading-relaxed whitespace-pre-line text-xs">{item.impact}</p>
                        </div>

                        {/* APARTADO FINAL DEL DESGLOSE: CLICK PARA ABRIR VENTANA DE DETALLE */}
                        <div className="pt-2 border-t border-slate-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:col-span-2 bg-white p-3 rounded-xl border border-indigo-100 shadow-2xs">
                          <div className="text-xs text-slate-600">
                            <strong className="text-slate-900 block">¿Deseas consultar la ficha ampliada o redactar apuntes?</strong>
                            <span>Abre la ventana interactiva para detallar todos los parámetros explicados.</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectItem(item)}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-sm transition-all cursor-pointer shrink-0"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                            <span>Abrir ventana para detallar</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

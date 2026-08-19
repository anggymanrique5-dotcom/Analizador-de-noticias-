import React, { useState, useEffect, useCallback } from 'react';
import { 
  X, 
  Search, 
  Globe, 
  ExternalLink, 
  RefreshCw, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Compass, 
  Radio, 
  Layers,
  TrendingUp,
  Landmark,
  Scale,
  Palette,
  Ship,
  Clock,
  ChevronRight,
  WifiOff
} from 'lucide-react';
import { Topic } from '../types';

export interface ExternalNewsArticle {
  id: string;
  title: string;
  link: string;
  pubDate: string;
  description: string;
  source: string;
  topic?: string;
}

interface NewsExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectArticleForAnalysis: (article: { title: string; link: string; topicHint?: string }) => void;
}

const TOPICS_CONFIG: { id: string; label: string; topicName: Topic | 'Todos'; icon: React.ReactNode; color: string }[] = [
  { id: 'all', label: 'Todas las fuentes', topicName: 'Todos', icon: <Layers className="w-3.5 h-3.5" />, color: 'bg-slate-800 text-white' },
  { id: 'pol', label: 'Política', topicName: 'Política', icon: <Landmark className="w-3.5 h-3.5" />, color: 'bg-indigo-600 text-white' },
  { id: 'com', label: 'Comercio', topicName: 'Comercio', icon: <Ship className="w-3.5 h-3.5" />, color: 'bg-amber-600 text-white' },
  { id: 'eco', label: 'Economía', topicName: 'Economía', icon: <TrendingUp className="w-3.5 h-3.5" />, color: 'bg-emerald-600 text-white' },
  { id: 'der', label: 'Derecho Internacional', topicName: 'Derecho Internacional', icon: <Scale className="w-3.5 h-3.5" />, color: 'bg-purple-600 text-white' },
  { id: 'cul', label: 'Cultura', topicName: 'Cultura', icon: <Palette className="w-3.5 h-3.5" />, color: 'bg-rose-600 text-white' }
];

const CACHE_STORAGE_KEY = 'google_news_sources_cache_v1';

export const NewsExplorerModal: React.FC<NewsExplorerModalProps> = ({
  isOpen,
  onClose,
  onSelectArticleForAnalysis
}) => {
  const [selectedTopic, setSelectedTopic] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [articles, setArticles] = useState<ExternalNewsArticle[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isUsingCachedData, setIsUsingCachedData] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  // Load from local storage cache if available
  const getCachedArticles = (topicKey: string, queryKey: string): ExternalNewsArticle[] | null => {
    try {
      const cached = localStorage.getItem(`${CACHE_STORAGE_KEY}_${topicKey}_${queryKey}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return null;
  };

  const saveToCache = (topicKey: string, queryKey: string, data: ExternalNewsArticle[]) => {
    try {
      localStorage.setItem(`${CACHE_STORAGE_KEY}_${topicKey}_${queryKey}`, JSON.stringify(data));
    } catch {
      // ignore
    }
  };

  const fetchLiveNews = useCallback(async (topic: string, query: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    setIsUsingCachedData(false);

    const cacheKeyTopic = topic || 'Todos';
    const cacheKeyQuery = query || 'none';

    try {
      const params = new URLSearchParams();
      if (topic && topic !== 'Todos') params.append('topic', topic);
      if (query.trim()) params.append('q', query.trim());

      const res = await fetch(`/api/explore-news?${params.toString()}`);
      
      if (!res.ok) {
        throw new Error(`Servicio no disponible (código HTTP ${res.status})`);
      }

      const data = await res.json();

      if (data.success && Array.isArray(data.items)) {
        if (data.items.length > 0) {
          setArticles(data.items);
          saveToCache(cacheKeyTopic, cacheKeyQuery, data.items);
          setLastUpdated(new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        } else {
          // No items arrived
          setArticles([]);
          setErrorMessage('El servicio web no devolvió resultados para este criterio. No se han inventado datos.');
        }
      } else {
        throw new Error(data.error || 'Respuesta inválida del servicio');
      }
    } catch (err: any) {
      console.warn('Error al consultar servicio de noticias:', err);
      // Try to recover last known cached data
      const cached = getCachedArticles(cacheKeyTopic, cacheKeyQuery);
      if (cached && cached.length > 0) {
        setArticles(cached);
        setIsUsingCachedData(true);
        setErrorMessage(
          `No se pudo conectar con el servicio web en vivo (${err?.message || 'Error de conexión'}). Mostrando el último dato conocido en memoria.`
        );
      } else {
        setArticles([]);
        setErrorMessage(
          `Error de conexión con el servicio web (${err?.message || 'Sin conexión'}). No se recibieron datos y no hay caché previo disponible. No se han inventado datos.`
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchLiveNews(selectedTopic, activeQuery);
    }
  }, [isOpen, selectedTopic, activeQuery, fetchLiveNews]);

  if (!isOpen) return null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setActiveQuery(q);
    fetchLiveNews(selectedTopic, q);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setActiveQuery('');
    fetchLiveNews(selectedTopic, '');
  };

  const handleSelectTopic = (topic: string) => {
    setSelectedTopic(topic);
    fetchLiveNews(topic, activeQuery);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-fadeIn">
      <div 
        className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-4 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  Investigar Fuentes de Noticias Internacionales
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-indigo-900/80 border border-indigo-700 text-[10px] font-bold text-indigo-200">
                  Google News &bull; BBC Mundo
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Explora en tiempo real Política, Comercio, Economía, Derecho y Cultura internacional
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchLiveNews(selectedTopic, activeQuery)}
              disabled={isLoading}
              className="p-2 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              title="Actualizar fuentes en vivo"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-indigo-400' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* SERVICE CONNECTION BAR */}
        <div className="px-6 py-2.5 bg-slate-800 text-slate-200 text-xs flex flex-wrap items-center justify-between gap-3 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                isLoading ? 'bg-amber-400' : isUsingCachedData ? 'bg-amber-400' : 'bg-emerald-400'
              }`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                isLoading ? 'bg-amber-500' : isUsingCachedData ? 'bg-amber-500' : 'bg-emerald-500'
              }`}></span>
            </span>
            <span className="font-medium text-[11px]">
              {isLoading ? (
                <span className="text-amber-300">Consultando servicio de noticias en tiempo real...</span>
              ) : isUsingCachedData ? (
                <span className="text-amber-300">Modo sin conexión: Operando con último dato conocido</span>
              ) : (
                <span className="text-emerald-300">Servicio web conectado &bull; Google News (es-419) y BBC Mundo</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11px]">
            <a
              href="https://news.google.com/home?hl=es-419&gl=US&ceid=US%3Aes-419"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-300 hover:text-white underline inline-flex items-center gap-1 transition-colors"
            >
              <span>Abrir Google News</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-500">|</span>
            <a
              href="https://www.bbc.com/mundo"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-300 hover:text-white underline inline-flex items-center gap-1 transition-colors"
            >
              <span>Abrir BBC Mundo</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* CONTROLS: TOPICS AND SEARCH */}
        <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 space-y-3">
          {/* TOPICS PILLS */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-bold text-slate-700 mr-1 flex items-center gap-1">
              <Radio className="w-3.5 h-3.5 text-indigo-600" />
              Temas:
            </span>
            {TOPICS_CONFIG.map((t) => {
              const isSelected = selectedTopic === t.topicName && !activeQuery;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTopic(t.topicName)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs ${
                    isSelected
                      ? `${t.color} shadow-xs scale-[1.02]`
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* SEARCH BAR */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar cualquier acontecimiento en Google News (ej: cumbre G20, aranceles, tribunal penal, BRICS...)"
                className="w-full pl-9.5 pr-9 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-full"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading || !searchQuery.trim()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold transition-all shadow-xs shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              Buscar en Fuentes
            </button>
          </form>
        </div>

        {/* BODY FEED / RESULTS */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 bg-slate-50/50">
          {/* LOADING STATE NOTIFICATION */}
          {isLoading && (
            <div className="p-6 rounded-2xl bg-indigo-50 border border-indigo-100 flex flex-col items-center justify-center text-center space-y-3 animate-pulse">
              <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                <RefreshCw className="w-5 h-5 animate-spin" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-indigo-950">
                  Cargando noticias y fuentes internacionales en tiempo real...
                </h4>
                <p className="text-xs text-indigo-700 mt-0.5">
                  Conectando con Google News (es-419) y BBC Mundo para obtener los titulares más recientes
                </p>
              </div>
            </div>
          )}

          {/* WARNING / ERROR BANNER */}
          {errorMessage && !isLoading && (
            <div className={`p-4 rounded-xl border text-xs flex items-start gap-2.5 ${
              isUsingCachedData
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}>
              {isUsingCachedData ? (
                <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="font-semibold leading-relaxed">{errorMessage}</p>
                {isUsingCachedData && (
                  <p className="text-[11px] text-amber-700">
                    Puedes continuar analizando e integrando los registros guardados en la memoria de tu dispositivo.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ARTICLES LIST */}
          {!isLoading && articles.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                <span className="font-semibold text-slate-700">
                  {articles.length} noticias internacionales encontradas
                  {activeQuery ? ` para "${activeQuery}"` : selectedTopic !== 'Todos' ? ` en ${selectedTopic}` : ''}
                </span>
                {lastUpdated && <span>Última sincronización: {lastUpdated}</span>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {articles.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-white border border-slate-200/90 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div className="space-y-2">
                      {/* SOURCE AND DATE */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {item.source}
                        </span>
                        {item.pubDate && (
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {item.pubDate.split(' ').slice(0, 4).join(' ')}
                          </span>
                        )}
                      </div>

                      {/* TITLE */}
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors leading-snug">
                        {item.title}
                      </h4>

                      {/* SNIPPET */}
                      {item.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {/* ACTIONS */}
                    <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 transition-colors"
                      >
                        <span>Ver fuente original</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          onSelectArticleForAnalysis({
                            title: item.title,
                            link: item.link,
                            topicHint: selectedTopic !== 'Todos' ? selectedTopic : undefined
                          });
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-2xs transition-all cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Analizar e Integrar</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* EMPTY STATE (NO DATA ARRIVED AND NOT LOADING) */}
          {!isLoading && articles.length === 0 && !errorMessage && (
            <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
              <Globe className="w-8 h-8 text-slate-400 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">
                No se encontraron noticias en el servicio externo
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No se recibieron datos para este criterio y no se inventan registros. Prueba seleccionando otro tema o buscando otra palabra clave.
              </p>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 text-[11px]">
            Fuentes conectadas: Google News (es-419) y BBC Mundo en español &bull; Temas de Política, Comercio, Economía, Derecho y Cultura
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

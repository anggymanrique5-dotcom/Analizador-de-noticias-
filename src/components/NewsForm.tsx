import React, { useState, useEffect, useMemo } from 'react';
import { Topic, RelevanceLevel, Scope, NewsItem } from '../types';
import { verifyNewsSource } from '../utils/sourceVerifier';
import { analyzeNewsWithAI } from '../utils/aiAnalyzer';
import { 
  Globe, 
  Calendar, 
  Tag, 
  Link as LinkIcon, 
  Users, 
  FileText, 
  HelpCircle, 
  TrendingUp, 
  AlertTriangle, 
  Save, 
  RotateCcw,
  Sparkles,
  X,
  UserCheck,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  ExternalLink,
  History,
  Bot,
  PenTool,
  Loader2,
  ArrowRight,
  Check,
  Star,
  Target,
  Zap
} from 'lucide-react';

interface NewsFormProps {
  onSave: (newsData: Omit<NewsItem, 'id' | 'createdAt'>) => void;
  editingItem?: NewsItem | null;
  onCancelEdit?: () => void;
  onOpenExplorer?: () => void;
  externalArticleToAnalyze?: { title: string; link: string; topicHint?: string } | null;
}

const AVAILABLE_TOPICS: Topic[] = [
  'Política',
  'Comercio',
  'Economía',
  'Derecho Internacional',
  'Cultura'
];

const AVAILABLE_SCOPES: { scope: Scope; label: string; desc: string }[] = [
  { scope: 'Global', label: 'Global', desc: 'Impacto multilateral / mundial' },
  { scope: 'Regional', label: 'Regional', desc: 'Bloque continental / regional' },
  { scope: 'Bilateral', label: 'Bilateral', desc: 'Relación directa entre dos países' }
];

const RELEVANCE_OPTIONS: { level: RelevanceLevel; label: string; desc: string; color: string }[] = [
  { level: 'Crítica', label: 'Crítica (Máximo impacto)', desc: 'Afecta la estabilidad global o múltiples tratados clave', color: 'bg-rose-50 border-rose-300 text-rose-800' },
  { level: 'Alta', label: 'Alta (Impacto regional/estratégico)', desc: 'Reconfigura alianzas, mercados o regulaciones mayores', color: 'bg-amber-50 border-amber-300 text-amber-800' },
  { level: 'Media', label: 'Media (Impacto sectorial)', desc: 'Afecta sectores económicos o diplomáticos puntuales', color: 'bg-blue-50 border-blue-300 text-blue-800' },
  { level: 'Baja', label: 'Baja (Seguimiento / Menor alcance)', desc: 'Desarrollo local con baja repercusión internacional', color: 'bg-slate-50 border-slate-300 text-slate-800' }
];

export const NewsForm: React.FC<NewsFormProps> = ({
  onSave,
  editingItem,
  onCancelEdit,
  onOpenExplorer,
  externalArticleToAnalyze
}) => {
  // Hybrid mode: 'ai' (automático) or 'manual'
  const [loadMode, setLoadMode] = useState<'ai' | 'manual'>('ai');

  // AI input states
  const [aiInputText, setAiInputText] = useState('');
  const [aiTopicHint, setAiTopicHint] = useState<string>('Auto');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState<string>('');
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPreviewData, setAiPreviewData] = useState<Omit<NewsItem, 'id' | 'createdAt'> | null>(null);

  // Manual form states
  const [country, setCountry] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [topics, setTopics] = useState<Topic[]>(['Política']);
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorBio, setAuthorBio] = useState('');
  const [context, setContext] = useState('');
  const [actors, setActors] = useState('');
  const [facts, setFacts] = useState('');
  const [causes, setCauses] = useState('');
  const [consequences, setConsequences] = useState('');
  const [impact, setImpact] = useState('');
  const [relevance, setRelevance] = useState<RelevanceLevel>('Alta');
  const [impactScore, setImpactScore] = useState<number>(4);
  const [scope, setScope] = useState<Scope>('Global');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  // Verificación dinámica de la fuente original en tiempo real
  const verification = useMemo(() => {
    return verifyNewsSource(link);
  }, [link]);

  useEffect(() => {
    if (externalArticleToAnalyze) {
      setLoadMode('ai');
      const textToLoad = externalArticleToAnalyze.link 
        ? `${externalArticleToAnalyze.link}\n\n${externalArticleToAnalyze.title}`
        : externalArticleToAnalyze.title;
      setAiInputText(textToLoad);
      if (externalArticleToAnalyze.topicHint) {
        setAiTopicHint(externalArticleToAnalyze.topicHint);
      }
      setAiError(null);
      setAiPreviewData(null);
    }
  }, [externalArticleToAnalyze]);

  useEffect(() => {
    if (editingItem) {
      setLoadMode('manual');
      setCountry(editingItem.country);
      setDate(editingItem.date);
      setTopics(editingItem.topics);
      setTitle(editingItem.title);
      setLink(editingItem.link || '');
      setAuthorName(editingItem.authorName || '');
      setAuthorBio(editingItem.authorBio || '');
      setContext(editingItem.context || '');
      setActors(editingItem.actors);
      setFacts(editingItem.facts);
      setCauses(editingItem.causes);
      setConsequences(editingItem.consequences);
      setImpact(editingItem.impact);
      setRelevance(editingItem.relevance);
      setImpactScore(editingItem.impactScore || (editingItem.relevance === 'Crítica' ? 5 : editingItem.relevance === 'Alta' ? 4 : editingItem.relevance === 'Media' ? 3 : 2));
      setScope(editingItem.scope || 'Global');
    }
  }, [editingItem]);

  const toggleTopic = (topic: Topic) => {
    if (topics.includes(topic)) {
      if (topics.length > 1) {
        setTopics(topics.filter(t => t !== topic));
      }
    } else {
      setTopics([...topics, topic]);
    }
  };

  const handleAIAnalyze = async () => {
    if (!aiInputText.trim()) {
      setAiError('Por favor pega el enlace, titular o texto de la noticia para que la IA pueda sintetizarla.');
      return;
    }

    setAiError(null);
    setIsAnalyzing(true);
    setAnalysisStep('Leyendo noticia y analizando fuentes...');

    try {
      const stepTimer1 = setTimeout(() => setAnalysisStep('Extrayendo contexto histórico, actores y causas...'), 1200);
      const stepTimer2 = setTimeout(() => setAnalysisStep('Evaluando consecuencias e impacto geopolítico global...'), 2400);

      const isUrl = aiInputText.trim().startsWith('http://') || aiInputText.trim().startsWith('https://');
      const result = await analyzeNewsWithAI({
        text: isUrl ? undefined : aiInputText.trim(),
        url: isUrl ? aiInputText.trim() : undefined,
        topicHint: aiTopicHint !== 'Auto' ? aiTopicHint : undefined
      });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);

      // Pre-fill manual form states
      setCountry(result.country);
      setDate(result.date);
      setTopics(result.topics);
      setTitle(result.title);
      setLink(result.link);
      setAuthorName(result.authorName || '');
      setAuthorBio(result.authorBio || '');
      setContext(result.context);
      setActors(result.actors);
      setFacts(result.facts);
      setCauses(result.causes);
      setConsequences(result.consequences);
      setImpact(result.impact);
      setRelevance(result.relevance);
      setImpactScore(result.impactScore || 4);
      setScope(result.scope || 'Global');

      setAiPreviewData(result);
    } catch (err: any) {
      console.error('Error al analizar con IA:', err);
      setAiError(err.message || 'No se pudo completar el análisis con IA. Puedes ingresar los datos manualmente.');
    } finally {
      setIsAnalyzing(false);
      setAnalysisStep('');
    }
  };

  const handleSaveAIPreviewDirectly = () => {
    if (!aiPreviewData) return;
    onSave(aiPreviewData);
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3500);
    setAiPreviewData(null);
    setAiInputText('');
    resetForm();
  };

  const handleEditAIPreviewInManualForm = () => {
    setLoadMode('manual');
    setAiPreviewData(null);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!country.trim()) newErrors.country = 'Ingresa el país o región';
    if (!date) newErrors.date = 'Selecciona la fecha';
    if (topics.length === 0) newErrors.topics = 'Selecciona al menos un tema';
    if (!title.trim()) newErrors.title = 'Ingresa el titular o descripción breve';
    if (!context.trim()) newErrors.context = 'Describe el contexto (circunstancias y trasfondo)';
    if (!actors.trim()) newErrors.actors = 'Describe los actores principales';
    if (!facts.trim()) newErrors.facts = 'Indica los hechos ocurridos';
    if (!causes.trim()) newErrors.causes = 'Indica las causas';
    if (!consequences.trim()) newErrors.consequences = 'Indica las consecuencias';
    if (!impact.trim()) newErrors.impact = 'Explica el impacto en la realidad internacional';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      return;
    }

    onSave({
      country: country.trim(),
      date,
      topics,
      title: title.trim(),
      link: link.trim(),
      authorName: authorName.trim(),
      authorBio: authorBio.trim(),
      context: context.trim(),
      actors: actors.trim(),
      facts: facts.trim(),
      causes: causes.trim(),
      consequences: consequences.trim(),
      impact: impact.trim(),
      relevance,
      impactScore,
      scope,
      personalNotes: editingItem?.personalNotes
    });

    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3500);

    if (!editingItem) {
      resetForm();
    }
  };

  const resetForm = () => {
    setCountry('');
    setDate(new Date().toISOString().split('T')[0]);
    setTopics(['Política']);
    setTitle('');
    setLink('');
    setAuthorName('');
    setAuthorBio('');
    setContext('');
    setActors('');
    setFacts('');
    setCauses('');
    setConsequences('');
    setImpact('');
    setRelevance('Alta');
    setImpactScore(4);
    setScope('Global');
    setErrors({});
  };

  const fillTemplateExample = () => {
    setCountry('Alemania / Francia / Reino Unido');
    setDate(new Date().toISOString().split('T')[0]);
    setTopics(['Economía', 'Comercio', 'Política']);
    setTitle('Nueva directiva europea de seguridad en inversiones extranjeras estratégicas');
    setLink('https://www.reuters.com/markets/europe/new-eu-fdi-rules-2026');
    setAuthorName('Foo Yun Chee');
    setAuthorBio('Corresponsal senior de política regulatoria, competencia y antimonopolio para Reuters en Bruselas con más de 20 años de experiencia.');
    setContext('En el marco del endurecimiento geopolítico y la reconfiguración económica post-crisis energética europea, la Unión Europea busca blindar empresas tecnológicas clave frente a compras hostiles de fondos soberanos extranjeros.');
    setActors('Comisión Europea, Ministerios de Economía de la UE, inversores soberanos extranjeros.');
    setFacts('Aprobación de un marco común obligatorio de escrutinio para compras de infraestructura crítica y biotecnología.');
    setCauses('Preocupación por la vulnerabilidad de cadenas de suministro críticas y transferencia indebida de tecnología clave.');
    setConsequences('Tiempos de aprobación más rigurosos para fusiones y adquisiciones transfronterizas y mayores controles regulatorios.');
    setImpact('Modifica el flujo de capital global hacia Europa e impulsa esquemas similares en aliados occidentales.');
    setRelevance('Alta');
    setImpactScore(4);
    setScope('Regional');
    setErrors({});
  };

  return (
    <div id="analizador-formulario" className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* HEADER WITH HYBRID MODE SWITCHER */}
      <div className="p-5 sm:p-6 bg-slate-50/70 border-b border-slate-200/80">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-600 text-white shadow-xs">
                {loadMode === 'ai' ? <Bot className="w-4 h-4" /> : <PenTool className="w-4 h-4" />}
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                {editingItem ? 'Editar Noticia Analizada' : 'Registro de Noticia Internacional'}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              {loadMode === 'ai' 
                ? 'Modalidad híbrida: Ingresa un enlace o texto y la IA estructurará la síntesis analítica completa en segundos.'
                : 'Carga manual: Ingresa y evalúa cada aspecto analítico paso a paso con validación de fuentes.'}
            </p>
          </div>

          {/* HYBRID MODE TOGGLE */}
          {!editingItem && (
            <div className="flex items-center bg-slate-200/80 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                id="btn-modo-ia"
                onClick={() => setLoadMode('ai')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg transition-all cursor-pointer ${
                  loadMode === 'ai'
                    ? 'bg-indigo-600 text-white shadow-sm font-bold'
                    : 'text-slate-700 hover:text-indigo-700'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Carga con IA</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${loadMode === 'ai' ? 'bg-indigo-700 text-indigo-100' : 'bg-indigo-100 text-indigo-700'}`}>
                  Automática
                </span>
              </button>

              <button
                type="button"
                id="btn-modo-manual"
                onClick={() => setLoadMode('manual')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg transition-all cursor-pointer ${
                  loadMode === 'manual'
                    ? 'bg-white text-slate-900 shadow-sm font-bold'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Carga Manual</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* TOAST SUCCESS NOTIFICATION */}
      {showSuccessToast && (
        <div className="mx-6 mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-800 font-medium animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>¡Noticia guardada con éxito en la síntesis internacional!</span>
        </div>
      )}

      {/* MODE 1: CARGA AUTOMÁTICA CON IA */}
      {loadMode === 'ai' && !editingItem && (
        <div className="p-5 sm:p-6 space-y-6">
          {/* AI INPUT BOX */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50/60 via-slate-50 to-indigo-50/30 border border-indigo-100/90 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span className="text-sm font-bold text-slate-900">
                  Asistente Inteligente de Síntesis Geopolítica
                </span>
              </div>
              
              {onOpenExplorer && (
                <button
                  type="button"
                  onClick={onOpenExplorer}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-indigo-200 text-indigo-700 font-bold text-xs shadow-2xs transition-all cursor-pointer hover:border-indigo-300"
                >
                  <Globe className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Investigar en Google News y BBC Mundo</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="ai-input-news" className="block text-xs font-semibold text-slate-700">
                Pega el enlace web, titular o el cuerpo de la noticia:
              </label>
              <textarea
                id="ai-input-news"
                rows={4}
                value={aiInputText}
                onChange={(e) => {
                  setAiInputText(e.target.value);
                  if (aiError) setAiError(null);
                }}
                placeholder="Ejemplo: https://www.reuters.com/world/europe/eu-mercosur-trade-deal-environmental-pact-2026 &#10;o pega el texto: 'La Unión Europea y Mercosur firman protocolo comercial en Bruselas con nuevas cláusulas ambientales...'"
                className="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all resize-none shadow-inner"
              />
            </div>

            {/* AI OPTIONS & ACTION BUTTON */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Tema sugerido:</span>
                <select
                  value={aiTopicHint}
                  onChange={(e) => setAiTopicHint(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 font-medium focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="Auto">Auto-detectar</option>
                  <option value="Política Internacional">Política Internacional</option>
                  <option value="Comercio Global">Comercio Global</option>
                  <option value="Economía Internacional">Economía Internacional</option>
                  <option value="Derecho Internacional">Derecho Internacional</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAiInputText('https://www.reuters.com/world/europe/eu-mercosur-trade-deal-environmental-pact-2026\n\nBruselas y Brasilia firman un protocolo complementario para desbloquear el tratado comercial UE-Mercosur tras 25 años de negociaciones, fijando aranceles reducidos y compromisos vinculantes de deforestación cero.');
                  }}
                  className="text-xs text-indigo-600 hover:text-indigo-800 underline font-medium px-2 py-1"
                >
                  Probar con texto de ejemplo
                </button>

                <button
                  type="button"
                  id="btn-analizar-ia"
                  onClick={handleAIAnalyze}
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-indigo-600/20 transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{analysisStep || 'Analizando...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Analizar y sintetizar con IA</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ERROR MESSAGE */}
            {aiError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2 animate-fadeIn">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold">{aiError}</p>
                  <p className="text-[11px] text-rose-600 mt-0.5">
                    Puedes cambiar al modo de Carga Manual para rellenar los datos directamente.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* AI PREVIEW CARD IF GENERATED */}
          {aiPreviewData && (
            <div className="p-5 rounded-2xl bg-white border-2 border-indigo-500/40 shadow-md space-y-4 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Síntesis con IA Generada Exitosamente
                  </span>
                  <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 flex items-center gap-1">
                    <Zap className="w-3 h-3 text-rose-600" />
                    Impacto: {aiPreviewData.impactScore || 4}/5 ({aiPreviewData.relevance})
                  </span>
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 flex items-center gap-1">
                    <Target className="w-3 h-3 text-indigo-600" />
                    Alcance: {aiPreviewData.scope || 'Global'}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {aiPreviewData.country} • {aiPreviewData.date}
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  {aiPreviewData.title}
                </h3>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {aiPreviewData.topics.map(t => (
                    <span key={t} className="px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {t}
                    </span>
                  ))}
                  {aiPreviewData.authorName && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                      Autor: {aiPreviewData.authorName}
                    </span>
                  )}
                </div>
              </div>

              {/* GRID OF SYNTHESIS HIGHLIGHTS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                <div>
                  <span className="font-bold text-indigo-900 block mb-0.5">Contexto y Trasfondo:</span>
                  <p className="text-slate-700 line-clamp-3">{aiPreviewData.context}</p>
                </div>
                <div>
                  <span className="font-bold text-indigo-900 block mb-0.5">Actores Clave:</span>
                  <p className="text-slate-700 line-clamp-3">{aiPreviewData.actors}</p>
                </div>
                <div>
                  <span className="font-bold text-indigo-900 block mb-0.5">Hechos y Causas:</span>
                  <p className="text-slate-700 line-clamp-3">{aiPreviewData.facts}</p>
                </div>
                <div>
                  <span className="font-bold text-indigo-900 block mb-0.5">Impacto en Geopolítica:</span>
                  <p className="text-slate-700 line-clamp-3">{aiPreviewData.impact}</p>
                </div>
              </div>

              {/* PREVIEW ACTIONS */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleEditAIPreviewInManualForm}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Revisar y editar en formulario</span>
                </button>

                <button
                  type="button"
                  id="btn-guardar-sintesis-ia"
                  onClick={handleSaveAIPreviewDirectly}
                  className="w-full sm:w-auto px-5 py-2 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar directamente en Síntesis</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: CARGA MANUAL (COMPLETA CON TODOS LOS CAMPOS) */}
      {(loadMode === 'manual' || editingItem) && (
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
          {/* TOP HELPER BANNER FOR MANUAL MODE */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs text-slate-600">
            <span>
              <strong>Campos obligatorios marcados con (*):</strong> Incluye el contexto, hechos, actores y validación de enlace.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fillTemplateExample}
                className="text-indigo-600 hover:text-indigo-800 font-semibold underline cursor-pointer"
              >
                Cargar plantilla de ejemplo
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="text-slate-500 hover:text-slate-700 font-medium underline cursor-pointer"
              >
                Limpiar campos
              </button>
            </div>
          </div>

          {/* FILA 1: DATOS CLASIFICATORIOS */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            {/* País / Región */}
            <div className="sm:col-span-4 space-y-1.5">
              <label htmlFor="input-country" className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-indigo-600" />
                <span>País o Región principal *</span>
              </label>
              <input
                id="input-country"
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Ej. Unión Europea, China, EE. UU., Brasil..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.country ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                }`}
              />
              {errors.country && <p className="text-xs text-rose-600 font-medium">{errors.country}</p>}
            </div>

            {/* Fecha */}
            <div className="sm:col-span-3 space-y-1.5">
              <label htmlFor="input-date" className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>Fecha del hecho *</span>
              </label>
              <input
                id="input-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.date ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                }`}
              />
              {errors.date && <p className="text-xs text-rose-600 font-medium">{errors.date}</p>}
            </div>

            {/* Alcance Geopolítico */}
            <div className="sm:col-span-5 space-y-1.5">
              <label htmlFor="select-scope" className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-indigo-600" />
                <span>Alcance Geopolítico *</span>
              </label>
              <select
                id="select-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value as Scope)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all cursor-pointer"
              >
                {AVAILABLE_SCOPES.map((sc) => (
                  <option key={sc.scope} value={sc.scope}>
                    {sc.label} — {sc.desc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* FILA CLASIFICACIÓN DE IMPACTO VISUAL Y RELEVANCIA */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Zap className="w-4 h-4 text-rose-600" />
                <span>Escala Visual de Impacto (Puntuación 1 a 5 y Relevancia) *</span>
              </label>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-indigo-700">
                Puntuación seleccionada: {impactScore}/5 ({relevance})
              </span>
            </div>

            {/* 1 TO 5 SCORE VISUAL SELECTOR */}
            <div className="grid grid-cols-5 gap-2 pt-1">
              {[
                { score: 1, label: '1 - Mínimo', rel: 'Baja' as RelevanceLevel, color: 'hover:border-slate-400 hover:bg-slate-100', active: 'bg-slate-700 text-white border-slate-800' },
                { score: 2, label: '2 - Bajo', rel: 'Baja' as RelevanceLevel, color: 'hover:border-blue-300 hover:bg-blue-50', active: 'bg-blue-600 text-white border-blue-700' },
                { score: 3, label: '3 - Medio', rel: 'Media' as RelevanceLevel, color: 'hover:border-blue-400 hover:bg-blue-100', active: 'bg-blue-700 text-white border-blue-800' },
                { score: 4, label: '4 - Alto', rel: 'Alta' as RelevanceLevel, color: 'hover:border-amber-400 hover:bg-amber-100', active: 'bg-amber-600 text-white border-amber-700' },
                { score: 5, label: '5 - Crítico', rel: 'Crítica' as RelevanceLevel, color: 'hover:border-rose-400 hover:bg-rose-100', active: 'bg-rose-600 text-white border-rose-700' },
              ].map((item) => {
                const isSelected = impactScore === item.score;
                return (
                  <button
                    key={item.score}
                    type="button"
                    onClick={() => {
                      setImpactScore(item.score);
                      setRelevance(item.rel);
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                      isSelected
                        ? `${item.active} shadow-md scale-102 font-bold`
                        : `bg-white text-slate-700 border-slate-200 ${item.color}`
                    }`}
                  >
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: item.score }).map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${isSelected ? 'fill-amber-300 text-amber-300' : 'fill-slate-300 text-slate-300'}`} />
                      ))}
                    </div>
                    <span className="text-xs font-bold">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TEMAS */}
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-indigo-600" />
              <span>Temas involucrados *</span>
            </label>
            <div className="flex flex-wrap gap-2 pt-0.5">
              {AVAILABLE_TOPICS.map((topic) => {
                const isSelected = topics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleTopic(topic)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
            {errors.topics && <p className="text-xs text-rose-600 font-medium">{errors.topics}</p>}
          </div>

          {/* FILA 2: TITULAR Y ENLACE DE FUENTE CON VERIFICADOR */}
          <div className="space-y-4">
            {/* Titular */}
            <div className="space-y-1.5">
              <label htmlFor="input-title" className="block text-sm font-semibold text-slate-800">
                Titular o síntesis del acontecimiento *
              </label>
              <input
                id="input-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Ratificación del protocolo complementario del acuerdo comercial UE-Mercosur"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                  errors.title ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                }`}
              />
              {errors.title && <p className="text-xs text-rose-600 font-medium">{errors.title}</p>}
            </div>

            {/* Enlace y Verificación de Confiabilidad */}
            <div className="space-y-1.5">
              <label htmlFor="input-link" className="block text-sm font-semibold text-slate-800 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <LinkIcon className="w-4 h-4 text-indigo-600" />
                  <span>Enlace web a la noticia o fuente original</span>
                </span>
                {link && (
                  <span className={`text-xs font-semibold flex items-center gap-1 ${verification.isTrusted ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {verification.isTrusted ? <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> : <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />}
                    <span>{verification.isTrusted ? 'Fuente Confiable' : 'Verificable'}</span>
                  </span>
                )}
              </label>
              <div className="relative">
                <input
                  id="input-link"
                  type="url"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://www.reuters.com/..., https://www.ft.com/..., https://elpais.com/..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all"
                />
              </div>

              {/* Banner de Verificación de Fuente */}
              {link.trim() && (
                <div className={`mt-2 p-3 rounded-xl border text-xs flex items-start justify-between gap-3 ${
                  verification.isTrusted 
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' 
                    : verification.isValidUrl 
                      ? 'bg-amber-50/70 border-amber-200 text-amber-900' 
                      : 'bg-rose-50/70 border-rose-200 text-rose-900'
                }`}>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      {verification.isTrusted ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-amber-600" />
                      )}
                      <span>{verification.isTrusted ? `Fuente Verificada: ${verification.sourceName}` : `Dominio: ${verification.domain || 'Enlace externo'}`}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold bg-white/80 border">
                        Índice: {verification.reliabilityScore}/100
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed opacity-90">
                      {verification.notes}
                    </p>
                  </div>
                  {verification.isValidUrl && (
                    <a
                      href={verification.cleanUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white rounded-lg border shadow-2xs hover:bg-slate-50 shrink-0"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Comprobar</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* SECCIÓN DEL AUTOR Y TRAYECTORIA */}
            <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/90 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wide">
                <UserCheck className="w-4 h-4 text-indigo-600" />
                <span>Identificación del Autor y Trayectoria Profesional</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5 space-y-1">
                  <label htmlFor="input-author-name" className="block text-xs font-semibold text-slate-700">
                    Nombre del Autor / Periodista / Analista
                  </label>
                  <input
                    id="input-author-name"
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Ej. Philip Blenkinsop, Kathrin Hille..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="sm:col-span-7 space-y-1">
                  <label htmlFor="input-author-bio" className="block text-xs font-semibold text-slate-700">
                    Trayectoria profesional / Cobertura y especialidad
                  </label>
                  <input
                    id="input-author-bio"
                    type="text"
                    value={authorBio}
                    onChange={(e) => setAuthorBio(e.target.value)}
                    placeholder="Ej. Corresponsal jefe en Bruselas, 18 años cubriendo tratados de comercio y geopolítica..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* FILA 3: PROCESO ANALÍTICO - CONTEXTO */}
          <div className="space-y-1.5">
            <label htmlFor="input-context" className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
              <History className="w-4 h-4 text-indigo-600" />
              <span>1. Contexto (Circunstancias de la noticia y trasfondo) *</span>
            </label>
            <textarea
              id="input-context"
              rows={3}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="¿Bajo qué circunstancias ocurre? Describe el trasfondo histórico, político, económico o social que rodea la noticia..."
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all resize-none ${
                errors.context ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
              }`}
            />
            {errors.context && <p className="text-xs text-rose-600 font-medium">{errors.context}</p>}
          </div>

          {/* FILA 4: PROCESO ANALÍTICO - ACTORES, HECHOS, CAUSAS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Actores */}
            <div className="space-y-1.5">
              <label htmlFor="input-actors" className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>2. Actores clave involucrados *</span>
              </label>
              <textarea
                id="input-actors"
                rows={3}
                value={actors}
                onChange={(e) => setActors(e.target.value)}
                placeholder="¿Quiénes intervienen? (Gobiernos, líderes, instituciones, bloques, empresas)..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all resize-none ${
                  errors.actors ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                }`}
              />
              {errors.actors && <p className="text-xs text-rose-600 font-medium">{errors.actors}</p>}
            </div>

            {/* Hechos */}
            <div className="space-y-1.5">
              <label htmlFor="input-facts" className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>3. Hechos concretos *</span>
              </label>
              <textarea
                id="input-facts"
                rows={3}
                value={facts}
                onChange={(e) => setFacts(e.target.value)}
                placeholder="¿Qué ocurrió exactamente? (Acciones, acuerdos, resoluciones, declaraciones)..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all resize-none ${
                  errors.facts ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                }`}
              />
              {errors.facts && <p className="text-xs text-rose-600 font-medium">{errors.facts}</p>}
            </div>

            {/* Causas */}
            <div className="space-y-1.5">
              <label htmlFor="input-causes" className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-indigo-600" />
                <span>4. Causas / Detonantes *</span>
              </label>
              <textarea
                id="input-causes"
                rows={3}
                value={causes}
                onChange={(e) => setCauses(e.target.value)}
                placeholder="¿Por qué ocurrió? (Factores estructurales, crisis previas, presiones geopolíticas)..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all resize-none ${
                  errors.causes ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                }`}
              />
              {errors.causes && <p className="text-xs text-rose-600 font-medium">{errors.causes}</p>}
            </div>
          </div>

          {/* FILA 5: CONSECUENCIAS E IMPACTO INTERNACIONAL */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Consecuencias */}
            <div className="space-y-1.5">
              <label htmlFor="input-consequences" className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>5. Consecuencias directas *</span>
              </label>
              <textarea
                id="input-consequences"
                rows={3}
                value={consequences}
                onChange={(e) => setConsequences(e.target.value)}
                placeholder="¿Qué efectos inmediatos y a medio plazo genera este suceso?..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all resize-none ${
                  errors.consequences ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                }`}
              />
              {errors.consequences && <p className="text-xs text-rose-600 font-medium">{errors.consequences}</p>}
            </div>

            {/* Impacto Internacional */}
            <div className="space-y-1.5">
              <label htmlFor="input-impact" className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-indigo-600" />
                <span>6. Impacto en la realidad internacional / Geopolítica *</span>
              </label>
              <textarea
                id="input-impact"
                rows={3}
                value={impact}
                onChange={(e) => setImpact(e.target.value)}
                placeholder="¿Cómo altera el orden internacional, las alianzas globales o las dinámicas económicas mundiales?..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 transition-all resize-none ${
                  errors.impact ? 'border-rose-400 focus:ring-rose-200' : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                }`}
              />
              {errors.impact && <p className="text-xs text-rose-600 font-medium">{errors.impact}</p>}
            </div>
          </div>

          {/* BOTONES DE ACCIÓN */}
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500 font-medium">
              Al guardar, la síntesis se incluirá inmediatamente en la tabla y fichas ejecutivas.
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              {editingItem && onCancelEdit && (
                <button
                  type="button"
                  id="btn-cancelar-edicion"
                  onClick={onCancelEdit}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancelar</span>
                </button>
              )}

              <button
                type="submit"
                id="btn-guardar-noticia"
                className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{editingItem ? 'Guardar Cambios' : 'Registrar Noticia'}</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

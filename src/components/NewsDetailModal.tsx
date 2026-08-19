import React, { useState, useEffect } from 'react';
import { NewsItem } from '../types';
import { verifyNewsSource } from '../utils/sourceVerifier';
import { 
  X, 
  Globe, 
  Calendar, 
  ExternalLink, 
  Users, 
  FileText, 
  HelpCircle, 
  TrendingUp, 
  AlertTriangle,
  Copy, 
  Check,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  Award,
  History,
  Star,
  Target,
  Zap,
  BookOpen,
  Save
} from 'lucide-react';

interface NewsDetailModalProps {
  item: NewsItem | null;
  onClose: () => void;
  onEdit: (item: NewsItem) => void;
  onSaveNotes?: (id: string, notes: string) => void;
}

export const NewsDetailModal: React.FC<NewsDetailModalProps> = ({
  item,
  onClose,
  onEdit,
  onSaveNotes
}) => {
  const [copied, setCopied] = useState(false);
  const [personalNotes, setPersonalNotes] = useState('');
  const [savedNotesToast, setSavedNotesToast] = useState(false);

  useEffect(() => {
    if (item) {
      setPersonalNotes(item.personalNotes || '');
    }
  }, [item]);

  if (!item) return null;

  const verification = verifyNewsSource(item.link);
  const score = item.impactScore || (item.relevance === 'Crítica' ? 5 : item.relevance === 'Alta' ? 4 : item.relevance === 'Media' ? 3 : 2);
  const scope = item.scope || 'Global';

  const handleSaveNotes = () => {
    if (onSaveNotes) {
      onSaveNotes(item.id, personalNotes);
      setSavedNotesToast(true);
      setTimeout(() => setSavedNotesToast(false), 2500);
    }
  };

  const getRelevanceBadge = (relevance: string) => {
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

  const copyToClipboard = () => {
    const authorSection = item.authorName 
      ? `\nAUTOR: ${item.authorName}${item.authorBio ? `\nTRAYECTORIA DEL AUTOR: ${item.authorBio}` : ''}\n` 
      : '';

    const notesSection = personalNotes.trim()
      ? `\n\n7. TUS NOTAS Y APUNTES PERSONALES:\n${personalNotes.trim()}`
      : '';

    const text = `ANÁLISIS GEOPOLÍTICO Y ECONÓMICO: ${item.title}
País/Región: ${item.country} | Fecha: ${item.date} | Alcance: ${scope} | Impacto: ${score}/5 (${item.relevance})
Temas: ${item.topics.join(', ')}${authorSection}
1. CONTEXTO (CIRCUNSTANCIAS Y TRASFONDO):
${item.context || 'No especificado'}

2. ACTORES CLAVE:
${item.actors}

3. HECHOS CONCRETOS:
${item.facts}

4. CAUSAS / DETONANTES:
${item.causes}

5. CONSECUENCIAS:
${item.consequences}

6. IMPACTO EN LA REALIDAD INTERNACIONAL:
${item.impact}${notesSection}

Fuente: ${item.link || 'Sin enlace'} (${verification.isTrusted ? 'Fuente Confiable' : 'Verificable'} - ${verification.domain})`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-fade-in">
      <div 
        className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-2.5 py-1 text-xs font-bold rounded-md border ${getRelevanceBadge(item.relevance)}`}>
              Relevancia {item.relevance}
            </span>

            <span className="px-2.5 py-1 text-xs font-bold rounded-md bg-rose-50 text-rose-800 border border-rose-200 flex items-center gap-1">
              <Zap className="w-3 h-3 text-rose-600" />
              Impacto: {score}/5
            </span>

            <span className="px-2.5 py-1 text-xs font-bold rounded-md bg-indigo-50 text-indigo-800 border border-indigo-200 flex items-center gap-1">
              <Target className="w-3 h-3 text-indigo-600" />
              Alcance: {scope}
            </span>

            <span className="text-xs text-slate-400">•</span>
            <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{item.date}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyToClipboard}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              title="Copiar síntesis completa"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* ENCABEZADO DE LA SÍNTESIS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-indigo-700 text-xs font-bold uppercase tracking-wider">
                <Globe className="w-3.5 h-3.5" />
                <span>{item.country}</span>
              </div>

              {/* ESCALA VISUAL DE ESTRELLAS DE IMPACTO */}
              <div className="flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-lg">
                <span className="text-[11px] font-bold text-slate-600 mr-1">Impacto:</span>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star 
                    key={i} 
                    className={`w-3.5 h-3.5 ${
                      i < score ? 'fill-amber-400 text-amber-500' : 'fill-slate-200 text-slate-300'
                    }`} 
                  />
                ))}
              </div>
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {item.title}
            </h3>

            {/* Topics Tags y Enlace a Fuente */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {item.topics.map(topic => (
                <span key={topic} className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {topic}
                </span>
              ))}
            </div>

            {/* SECCIÓN DE VERIFICACIÓN DE FUENTE ORIGINAL */}
            {item.link && (
              <div className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                verification.isTrusted 
                  ? 'bg-emerald-50/70 border-emerald-200' 
                  : verification.isValidUrl 
                    ? 'bg-amber-50/70 border-amber-200' 
                    : 'bg-rose-50/70 border-rose-200'
              }`}>
                <div className="flex items-start gap-2.5">
                  {verification.isTrusted ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <span>Fuente Original: {verification.sourceName}</span>
                      <span className={`px-2 py-0.2 rounded text-[10px] font-semibold border ${
                        verification.isTrusted ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}>
                        {verification.isTrusted ? 'Confiable y Verificada' : 'Verificable'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {verification.notes} (Índice de Confiabilidad: {verification.reliabilityScore}/100)
                    </p>
                  </div>
                </div>

                <a 
                  href={item.link.startsWith('http') ? item.link : `https://${item.link}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-lg transition-all shadow-xs shrink-0 self-start sm:self-auto cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Visitar enlace original</span>
                </a>
              </div>
            )}

            {/* SECCIÓN DEL AUTOR Y TRAYECTORIA */}
            {(item.authorName || item.authorBio) && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <span>Autor / Periodista:</span>
                    <span className="text-indigo-700">{item.authorName || 'No especificado'}</span>
                  </div>
                  {item.authorBio && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      <span className="font-medium text-slate-700">Trayectoria: </span>
                      {item.authorBio}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ASPECTO: CONTEXTO (CIRCUNSTANCIAS Y TRASFONDO) */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90">
            <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm mb-2">
              <History className="w-4 h-4 text-indigo-600" />
              <span>Contexto (Circunstancias de la noticia y trasfondo)</span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {item.context || 'Sin contexto especificado'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Actores */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm mb-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Actores clave</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {item.actors}
              </p>
            </div>

            {/* Hechos */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm mb-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <span>Hechos concretos</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {item.facts}
              </p>
            </div>

            {/* Causas */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm mb-2">
                <HelpCircle className="w-4 h-4 text-indigo-600" />
                <span>Causas / Detonantes</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {item.causes}
              </p>
            </div>

            {/* Consecuencias */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm mb-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>Consecuencias</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {item.consequences}
              </p>
            </div>
          </div>

          {/* Impacto en la realidad internacional */}
          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100">
            <div className="flex items-center gap-2 text-indigo-950 font-bold text-sm mb-2">
              <AlertTriangle className="w-4 h-4 text-indigo-600" />
              <span>Impacto en la Realidad Internacional y Geopolítica</span>
            </div>
            <p className="text-sm text-indigo-900 leading-relaxed whitespace-pre-line">
              {item.impact}
            </p>
          </div>

          {/* 7. APARTADO FINAL: TUS NOTAS Y APUNTES PERSONALES */}
          <div className="p-5 rounded-2xl bg-amber-50/60 border-2 border-amber-200/90 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/70 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-amber-950">
                    Tus notas y apuntes personales
                  </h4>
                  <p className="text-[11px] text-amber-800">
                    Espacio para tus análisis propios, reflexiones estratégicas, fuentes complementarias o seguimiento.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                {savedNotesToast && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md animate-fadeIn">
                    <Check className="w-3.5 h-3.5" />
                    ¡Guardado!
                  </span>
                )}

                <button
                  type="button"
                  onClick={handleSaveNotes}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:bg-amber-800 rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Guardar apuntes</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <textarea
                value={personalNotes}
                onChange={(e) => setPersonalNotes(e.target.value)}
                onBlur={handleSaveNotes}
                rows={4}
                placeholder="Escribe aquí tus observaciones, puntos a discutir, fuentes adicionales o notas privadas sobre esta noticia geopolítica..."
                className="w-full p-3 rounded-xl border border-amber-300/80 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-500 transition-all placeholder:text-slate-400 leading-relaxed"
              />
              <div className="flex items-center justify-between text-[11px] text-amber-800/80 px-1">
                <span>Las notas se guardan automáticamente al desenfocar o pulsar "Guardar apuntes".</span>
                <span>{personalNotes.length} caracteres</span>
              </div>
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between">
          <button
            onClick={() => {
              onEdit(item);
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Editar esta noticia
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

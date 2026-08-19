import React from 'react';
import { NewsItem } from '../types';
import { ShieldAlert, BookOpen, Globe2, Layers } from 'lucide-react';

interface StatsBarProps {
  items: NewsItem[];
}

export const StatsBar: React.FC<StatsBarProps> = ({ items }) => {
  const criticalCount = items.filter(i => i.relevance === 'Crítica').length;
  const highCount = items.filter(i => i.relevance === 'Alta').length;

  const topicCounts = items.reduce((acc, item) => {
    item.topics.forEach(t => {
      acc[t] = (acc[t] || 0) + 1;
    });
    return acc;
  }, {} as Record<string, number>);

  const uniqueCountries = Array.from(new Set(items.map(i => i.country))).length;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
      <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Noticias Analizadas</span>
          <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
            <BookOpen className="w-4 h-4" />
          </span>
        </div>
        <div className="text-2xl font-bold text-slate-900 mt-2">
          {items.length}
        </div>
        <p className="text-[11px] text-slate-400 mt-0.5">Total en tu base de datos</p>
      </div>

      <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-rose-700">Relevancia Crítica / Alta</span>
          <span className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
            <ShieldAlert className="w-4 h-4" />
          </span>
        </div>
        <div className="text-2xl font-bold text-rose-700 mt-2">
          {criticalCount + highCount}
        </div>
        <p className="text-[11px] text-slate-400 mt-0.5">{criticalCount} críticas, {highCount} de alta prioridad</p>
      </div>

      <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Países / Regiones</span>
          <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
            <Globe2 className="w-4 h-4" />
          </span>
        </div>
        <div className="text-2xl font-bold text-slate-900 mt-2">
          {uniqueCountries}
        </div>
        <p className="text-[11px] text-slate-400 mt-0.5">Zonas geográficas seguidas</p>
      </div>

      <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Temas Clave</span>
          <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
            <Layers className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-center gap-2 mt-2 text-xs font-medium text-slate-700">
          <span className="px-1.5 py-0.5 bg-slate-100 rounded">Pol: {topicCounts['Política'] || 0}</span>
          <span className="px-1.5 py-0.5 bg-slate-100 rounded">Com: {topicCounts['Comercio'] || 0}</span>
          <span className="px-1.5 py-0.5 bg-slate-100 rounded">Econ: {topicCounts['Economía'] || 0}</span>
        </div>
        <p className="text-[11px] text-slate-400 mt-0.5">Der. Int: {topicCounts['Derecho Internacional'] || 0}</p>
      </div>
    </div>
  );
};

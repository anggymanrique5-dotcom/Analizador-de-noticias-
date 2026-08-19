import React, { useState, useEffect } from 'react';
import { NewsItem } from './types';
import { INITIAL_NEWS } from './initialData';
import { NewsForm } from './components/NewsForm';
import { SynthesisTable } from './components/SynthesisTable';
import { NewsDetailModal } from './components/NewsDetailModal';
import { ExportModal } from './components/ExportModal';
import { ImportModal } from './components/ImportModal';
import { ConfirmClearModal } from './components/ConfirmClearModal';
import { NewsExplorerModal } from './components/NewsExplorerModal';
import { StatsBar } from './components/StatsBar';
import { exportToCSV, openPrintablePDF } from './utils/exportUtils';
import { 
  Globe, 
  PlusCircle, 
  Table, 
  RotateCcw, 
  FileSpreadsheet, 
  CheckCircle2, 
  Share2,
  Download,
  UploadCloud,
  Printer,
  Trash2,
  User,
  Sparkles,
  Compass
} from 'lucide-react';

const STORAGE_KEY = 'analizador_noticias_internacionales_v1';
const ANALYST_KEY = 'analista_nombre_usuario';

export default function App() {
  // 1. RECOVER FROM LOCALSTORAGE ON LOAD
  const [newsList, setNewsList] = useState<NewsItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error al cargar datos desde localStorage:', e);
    }
    return INITIAL_NEWS;
  });

  // User / Analyst name for printable reports and dossiers
  const [analystName, setAnalystName] = useState<string>(() => {
    try {
      return localStorage.getItem(ANALYST_KEY) || 'Anggy Manrique';
    } catch {
      return 'Anggy Manrique';
    }
  });

  const [selectedItemForModal, setSelectedItemForModal] = useState<NewsItem | null>(null);
  const [editingItem, setEditingItem] = useState<NewsItem | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);
  const [isExplorerModalOpen, setIsExplorerModalOpen] = useState(false);
  const [externalArticleForAnalysis, setExternalArticleForAnalysis] = useState<{ title: string; link: string; topicHint?: string } | null>(null);
  const [isEditingAnalyst, setIsEditingAnalyst] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'form' | 'table'>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // 1. SYNC TO LOCALSTORAGE ON EVERY CHANGE
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newsList));
    } catch (e) {
      console.error('Error al guardar en localStorage:', e);
    }
  }, [newsList]);

  // Sync analyst name
  useEffect(() => {
    try {
      localStorage.setItem(ANALYST_KEY, analystName);
    } catch (e) {
      console.error('Error al guardar nombre de analista:', e);
    }
  }, [analystName]);

  const showNotification = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleSaveNews = (newsData: Omit<NewsItem, 'id' | 'createdAt'>) => {
    if (editingItem) {
      // Update existing
      setNewsList(prev => prev.map(item => 
        item.id === editingItem.id 
          ? { ...newsData, id: editingItem.id, createdAt: editingItem.createdAt }
          : item
      ));
      setEditingItem(null);
      showNotification('Noticia actualizada exitosamente y guardada en el navegador');
    } else {
      // Create new
      const newItem: NewsItem = {
        ...newsData,
        id: 'news-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        createdAt: Date.now()
      };
      setNewsList(prev => [newItem, ...prev]);
      showNotification('Nueva noticia agregada a la síntesis y guardada');
    }
  };

  const handleDeleteItem = (id: string) => {
    const itemToDelete = newsList.find(i => i.id === id);
    const confirm = window.confirm(`¿Deseas eliminar la noticia "${itemToDelete?.title || 'seleccionada'}"?`);
    if (confirm) {
      setNewsList(prev => prev.filter(item => item.id !== id));
      if (editingItem?.id === id) {
        setEditingItem(null);
      }
      showNotification('Noticia eliminada');
    }
  };

  const handleEditItem = (item: NewsItem) => {
    setEditingItem(item);
    setActiveTab('form');
    // Scroll to form smoothly
    const formEl = document.getElementById('analizador-formulario');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSavePersonalNotes = (id: string, notes: string) => {
    setNewsList(prev => prev.map(item => 
      item.id === id ? { ...item, personalNotes: notes } : item
    ));
    if (selectedItemForModal && selectedItemForModal.id === id) {
      setSelectedItemForModal(prev => prev ? { ...prev, personalNotes: notes } : null);
    }
    showNotification('Notas personales guardadas en tu navegador');
  };

  // 2. BOTÓN EXPORTAR CSV
  const handleExportCSV = () => {
    if (newsList.length === 0) {
      showNotification('No hay noticias para exportar');
      return;
    }
    exportToCSV(newsList);
    showNotification('Descargando archivo CSV compatible con Excel en español');
  };

  // 3. BOTÓN IMPORTAR CSV
  const handleImportNews = (importedItems: NewsItem[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      setNewsList(importedItems);
      showNotification(`Se reemplazó la síntesis con ${importedItems.length} noticias importadas`);
    } else {
      setNewsList(prev => [...importedItems, ...prev]);
      showNotification(`Se añadieron ${importedItems.length} nuevas noticias a tu síntesis`);
    }
    setEditingItem(null);
  };

  // 4. BOTÓN IMPRIMIR / PDF
  const handlePrintPDF = () => {
    if (newsList.length === 0) {
      showNotification('No hay noticias para generar el informe PDF');
      return;
    }
    openPrintablePDF(newsList, analystName);
  };

  // 5. BOTÓN BORRAR TODO CON CONFIRMACIÓN
  const handleConfirmClearAll = () => {
    setNewsList([]);
    setEditingItem(null);
    setSelectedItemForModal(null);
    setIsConfirmClearOpen(false);
    showNotification('Todos los registros han sido borrados');
  };

  const handleResetToDefault = () => {
    setNewsList(INITIAL_NEWS);
    setEditingItem(null);
    setIsConfirmClearOpen(false);
    showNotification('Se han restablecido los 3 ejemplos originales de prueba');
  };

  return (
    <div className="min-h-screen bg-slate-100/60 text-slate-900 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* TOP NAVIGATION BAR */}
      <header className="bg-white border-b border-slate-200/90 sticky top-0 z-30 shadow-xs backdrop-blur-md bg-white/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20 shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-tight">
                  Analizador de Noticias Internacionales
                </h1>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Síntesis semanal: Política, Comercio, Economía y Derecho Internacional
              </p>
            </div>
          </div>

          {/* VIEW SWITCHER & MAIN ACTIONS */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* VISTA TABS (DESKTOP) */}
            <div className="hidden lg:flex items-center bg-slate-100 p-1 rounded-xl text-xs font-medium text-slate-600">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === 'all' ? 'bg-white text-indigo-700 shadow-xs font-semibold' : 'hover:text-slate-900'
                }`}
              >
                Vista General
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('form')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                  activeTab === 'form' ? 'bg-white text-indigo-700 shadow-xs font-semibold' : 'hover:text-slate-900'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Formulario</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('table')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                  activeTab === 'table' ? 'bg-white text-indigo-700 shadow-xs font-semibold' : 'hover:text-slate-900'
                }`}
              >
                <Table className="w-3.5 h-3.5" />
                <span>Síntesis ({newsList.length})</span>
              </button>
            </div>

            {/* BOTÓN INVESTIGAR FUENTES EXTERNAS (GOOGLE NEWS & BBC) */}
            <button
              type="button"
              id="btn-investigar-fuentes-header"
              onClick={() => setIsExplorerModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-xs shadow-indigo-600/25 cursor-pointer"
              title="Investigar fuentes internacionales en Google News y BBC Mundo"
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Investigar Fuentes</span>
              <span className="sm:hidden">Fuentes</span>
            </button>

            {/* 2. BOTÓN EXPORTAR CSV */}
            <button
              type="button"
              id="btn-exportar-csv-header"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-2xs cursor-pointer"
              title="Descargar archivo CSV compatible con Excel en español"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Exportar CSV</span>
              <span className="sm:hidden">Exportar</span>
            </button>

            {/* 3. BOTÓN IMPORTAR CSV */}
            <button
              type="button"
              id="btn-importar-csv-header"
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-all shadow-2xs cursor-pointer"
              title="Importar archivo CSV con las mismas columnas"
            >
              <UploadCloud className="w-3.5 h-3.5 text-indigo-600" />
              <span>Importar</span>
            </button>

            {/* 4. BOTÓN IMPRIMIR / PDF */}
            <button
              type="button"
              id="btn-imprimir-pdf-header"
              onClick={handlePrintPDF}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-all shadow-2xs cursor-pointer"
              title={`Imprimir o Guardar PDF (Diseño limpio 1 página a nombre de ${analystName})`}
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden md:inline">Imprimir / PDF</span>
              <span className="md:hidden">PDF</span>
            </button>

            {/* 5. BOTÓN BORRAR TODO */}
            <button
              type="button"
              id="btn-borrar-todo-header"
              onClick={() => setIsConfirmClearOpen(true)}
              disabled={newsList.length === 0}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl border transition-all shadow-2xs ${
                newsList.length > 0
                  ? 'text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200/80 cursor-pointer'
                  : 'text-slate-300 border-slate-200 cursor-not-allowed'
              }`}
              title="Borrar todas las noticias registradas"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Borrar todo</span>
            </button>
          </div>
        </div>
      </header>

      {/* ANALYST BAR & PERSISTENCE INDICATOR */}
      <div className="bg-slate-900 text-white text-xs py-2 px-4 sm:px-8 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Almacenamiento Local Activo (localStorage) &bull; {newsList.length} {newsList.length === 1 ? 'noticia guardada' : 'noticias guardadas'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-slate-300">
            <User className="w-3.5 h-3.5 text-indigo-400" />
            <span>Analista / Firma en PDF:</span>
          </div>
          {isEditingAnalyst ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={analystName}
                onChange={(e) => setAnalystName(e.target.value)}
                onBlur={() => setIsEditingAnalyst(false)}
                onKeyDown={(e) => e.key === 'Enter' && setIsEditingAnalyst(false)}
                autoFocus
                className="bg-slate-800 text-white text-xs px-2 py-0.5 rounded border border-indigo-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsEditingAnalyst(false)}
                className="px-1.5 py-0.5 text-[10px] font-bold bg-indigo-600 rounded text-white"
              >
                OK
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingAnalyst(true)}
              className="text-white font-bold underline hover:text-indigo-200 transition-colors cursor-pointer"
              title="Haz clic para cambiar el nombre que saldrá en tu PDF e informe"
            >
              {analystName} ✎
            </button>
          )}
          <span className="text-slate-400 text-[11px] hidden sm:inline">
            &bull; {new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
      </div>

      {/* FLOATING TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2.5 text-xs font-medium animate-bounce border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 space-y-6 sm:space-y-8">
        
        {/* STATS OVERVIEW */}
        <StatsBar items={newsList} />

        {/* MOBILE VIEW TOGGLE */}
        <div className="flex lg:hidden items-center justify-center bg-slate-200/70 p-1 rounded-xl text-xs font-medium text-slate-700">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`flex-1 py-1.5 rounded-lg transition-all text-center ${
              activeTab === 'all' ? 'bg-white text-indigo-700 font-semibold shadow-xs' : ''
            }`}
          >
            Todo
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`flex-1 py-1.5 rounded-lg transition-all text-center ${
              activeTab === 'form' ? 'bg-white text-indigo-700 font-semibold shadow-xs' : ''
            }`}
          >
            + Formulario
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('table')}
            className={`flex-1 py-1.5 rounded-lg transition-all text-center ${
              activeTab === 'table' ? 'bg-white text-indigo-700 font-semibold shadow-xs' : ''
            }`}
          >
            Síntesis ({newsList.length})
          </button>
        </div>

        {/* SECTION: FORMULARIO */}
        {(activeTab === 'all' || activeTab === 'form') && (
          <section id="seccion-formulario">
            <NewsForm
              onSave={handleSaveNews}
              editingItem={editingItem}
              onCancelEdit={() => setEditingItem(null)}
              onOpenExplorer={() => setIsExplorerModalOpen(true)}
              externalArticleToAnalyze={externalArticleForAnalysis}
            />
          </section>
        )}

        {/* SECTION: TABLA DE SÍNTESIS */}
        {(activeTab === 'all' || activeTab === 'table') && (
          <section id="seccion-tabla">
            <SynthesisTable
              items={newsList}
              onSelectItem={(item) => setSelectedItemForModal(item)}
              onEditItem={handleEditItem}
              onDeleteItem={handleDeleteItem}
              onExportCSV={handleExportCSV}
              onOpenImportModal={() => setIsImportModalOpen(true)}
              onOpenExplorer={() => setIsExplorerModalOpen(true)}
              onPrintPDF={handlePrintPDF}
              onClearAll={() => setIsConfirmClearOpen(true)}
              onOpenExportModal={() => setIsExportModalOpen(true)}
            />
          </section>
        )}

        {/* INFORMATIVE FOOTER BANNER */}
        <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-indigo-950 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-slate-900 block">
                Persistencia automática, investigación en vivo y exportación universal
              </span>
              <span className="text-slate-600 text-[11px]">
                Conectado a Google News y BBC Mundo para fuentes internacionales. Todos tus cambios y notas se guardan automáticamente en tu navegador (localStorage).
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsExplorerModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-100/80 hover:bg-indigo-200/80 border border-indigo-200 text-indigo-800 font-bold text-xs shadow-2xs cursor-pointer"
            >
              Investigar Fuentes
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs shadow-2xs cursor-pointer"
            >
              Exportar CSV
            </button>
            <button
              type="button"
              onClick={handlePrintPDF}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer"
            >
              Imprimir / PDF
            </button>
          </div>
        </div>
      </main>

      {/* DETAIL MODAL WITH PERSONAL NOTES AND ALL PARAMETERS */}
      <NewsDetailModal
        item={selectedItemForModal}
        onClose={() => setSelectedItemForModal(null)}
        onEdit={(item) => {
          setSelectedItemForModal(null);
          handleEditItem(item);
        }}
        onSaveNotes={handleSavePersonalNotes}
      />

      {/* EXPLORER MODAL (GOOGLE NEWS & BBC MUNDO IN REAL-TIME) */}
      <NewsExplorerModal
        isOpen={isExplorerModalOpen}
        onClose={() => setIsExplorerModalOpen(false)}
        onSelectArticleForAnalysis={(article) => {
          setExternalArticleForAnalysis(article);
          if (activeTab === 'table') {
            setActiveTab('all');
          }
          const formEl = document.getElementById('analizador-formulario');
          if (formEl) {
            formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          showNotification(`Cargando titular seleccionado en el analizador: "${article.title.slice(0, 45)}..."`);
        }}
      />

      {/* CSV IMPORT MODAL */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportNews}
        currentCount={newsList.length}
      />

      {/* CONFIRM CLEAR ALL MODAL */}
      <ConfirmClearModal
        isOpen={isConfirmClearOpen}
        onClose={() => setIsConfirmClearOpen(false)}
        onConfirm={handleConfirmClearAll}
        onRestoreDefault={handleResetToDefault}
        count={newsList.length}
      />

      {/* EXPORT MODAL (MULTI-FORMAT) */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        items={newsList}
      />
    </div>
  );
}

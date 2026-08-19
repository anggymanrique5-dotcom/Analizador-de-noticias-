import React, { useState, useRef } from 'react';
import { NewsItem } from '../types';
import { parseCSVText, convertCSVToNewsItems } from '../utils/csvParser';
import { 
  X, 
  UploadCloud, 
  FileSpreadsheet, 
  AlertTriangle, 
  CheckCircle2, 
  HelpCircle,
  FileText,
  PlusCircle,
  RefreshCw
} from 'lucide-react';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (items: NewsItem[], mode: 'append' | 'replace') => void;
  currentCount: number;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onImport,
  currentCount
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedItems, setParsedItems] = useState<NewsItem[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handleFileProcess = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setParseErrors(['El archivo seleccionado no parece ser un archivo .CSV válido.']);
      setSelectedFile(null);
      setParsedItems([]);
      return;
    }

    setSelectedFile(file);
    setIsProcessing(true);
    setParseErrors([]);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const rows = parseCSVText(text);
        const { items, errors } = convertCSVToNewsItems(rows);
        setParsedItems(items);
        setParseErrors(errors);
      } catch (err: any) {
        setParseErrors([`Error al procesar el archivo: ${err?.message || 'Formato no reconocido'}`]);
        setParsedItems([]);
      } finally {
        setIsProcessing(false);
      }
    };
    reader.onerror = () => {
      setParseErrors(['No se pudo leer el archivo seleccionado.']);
      setIsProcessing(false);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileProcess(files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleConfirmImport = () => {
    if (parsedItems.length === 0) return;
    onImport(parsedItems, importMode);
    handleReset();
    onClose();
  };

  const handleReset = () => {
    setSelectedFile(null);
    setParsedItems([]);
    setParseErrors([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-fadeIn">
      <div 
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <UploadCloud className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Importar Noticias desde Archivo CSV
              </h3>
              <p className="text-xs text-slate-300">
                Carga registros estructurados directamente en tu síntesis
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              handleReset();
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* UPLOAD DROPZONE */}
          {!selectedFile ? (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`p-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/80 scale-[1.01]'
                  : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50/80 bg-slate-50/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-3 shadow-xs">
                <FileSpreadsheet className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-bold text-slate-900 mb-1">
                Haz clic para seleccionar o arrastra aquí tu archivo CSV
              </h4>
              <p className="text-xs text-slate-500 max-w-sm">
                Acepta archivos CSV delimitados por coma o punto y coma con las columnas de análisis geopolítico.
              </p>
              <span className="mt-4 px-4 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50">
                Examinar archivo .CSV
              </span>
            </div>
          ) : (
            <div className="space-y-4">
              {/* FILE SELECTED CARD */}
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{selectedFile.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {(selectedFile.size / 1024).toFixed(1)} KB &bull; {parsedItems.length} noticias detectadas
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-white px-3 py-1.5 rounded-lg border border-indigo-200 shadow-2xs cursor-pointer"
                >
                  Cambiar archivo
                </button>
              </div>

              {/* SUCCESS / ERROR FEEDBACK */}
              {isProcessing && (
                <div className="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-600 font-medium">
                  Procesando y validando columnas del archivo CSV...
                </div>
              )}

              {parseErrors.length > 0 && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-rose-900">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Advertencias de importación:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                    {parseErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {parsedItems.length > 0 && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>
                      ¡Excelente! Se han reconocido <strong>{parsedItems.length} noticias</strong> listas para agregarse a tu síntesis.
                    </span>
                  </div>

                  {/* IMPORT MODE OPTIONS */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-800">
                      ¿Cómo deseas integrar los nuevos registros?
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                        importMode === 'append'
                          ? 'border-indigo-600 bg-indigo-50/50 text-indigo-950 ring-1 ring-indigo-600'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}>
                        <input
                          type="radio"
                          name="importMode"
                          value="append"
                          checked={importMode === 'append'}
                          onChange={() => setImportMode('append')}
                          className="mt-0.5 text-indigo-600"
                        />
                        <div>
                          <div className="text-xs font-bold flex items-center gap-1">
                            <PlusCircle className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Añadir a las existentes</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Conservar tus {currentCount} noticias actuales y sumar las {parsedItems.length} nuevas ({currentCount + parsedItems.length} en total).
                          </p>
                        </div>
                      </label>

                      <label className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                        importMode === 'replace'
                          ? 'border-amber-600 bg-amber-50/50 text-amber-950 ring-1 ring-amber-600'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}>
                        <input
                          type="radio"
                          name="importMode"
                          value="replace"
                          checked={importMode === 'replace'}
                          onChange={() => setImportMode('replace')}
                          className="mt-0.5 text-amber-600"
                        />
                        <div>
                          <div className="text-xs font-bold flex items-center gap-1 text-amber-900">
                            <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                            <span>Reemplazar lista actual</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Sobrescribir los datos actuales por las {parsedItems.length} noticias de este archivo.
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* PREVIEW SAMPLE OF IMPORTED ITEMS */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
                      <span>Vista previa de registros detectados:</span>
                      <span className="text-[11px] font-normal text-slate-500">Mostrando hasta 3 registros</span>
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">
                      {parsedItems.slice(0, 3).map((item, idx) => (
                        <div key={idx} className="p-2 bg-white rounded-lg border border-slate-200 text-xs flex items-center justify-between gap-2">
                          <div className="truncate">
                            <strong className="text-slate-900 mr-2">#{idx + 1} {item.title}</strong>
                            <span className="text-slate-500 text-[11px]">({item.country} &bull; {item.date})</span>
                          </div>
                          <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800">
                            {item.relevance}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* COLUMN FORMAT HELP */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <HelpCircle className="w-4 h-4 text-indigo-600" />
              <span>Columnas reconocidas automáticamente:</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600">
              Titular, País/Región, Fecha, Alcance, Relevancia, Impacto (1-5), Temas, Autor, Trayectoria, Contexto, Actores Clave, Hechos Concretos, Causas, Consecuencias, Impacto Internacional, Notas Personales y Enlace Fuente.
            </p>
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              handleReset();
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            disabled={parsedItems.length === 0}
            onClick={handleConfirmImport}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs ${
              parsedItems.length > 0
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20 cursor-pointer'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Confirmar e Importar {parsedItems.length > 0 ? `(${parsedItems.length})` : ''}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

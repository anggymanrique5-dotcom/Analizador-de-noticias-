import React, { useState } from 'react';
import { NewsItem } from '../types';
import { 
  exportToCSV, 
  exportToExcel, 
  generateWhatsAppReport, 
  generateEmailReport, 
  openPrintablePDF, 
  downloadPortableHTML 
} from '../utils/exportUtils';
import { 
  X, 
  FileSpreadsheet, 
  FileText, 
  Printer, 
  Share2, 
  MessageSquare, 
  Mail, 
  Download, 
  Check, 
  Copy, 
  ExternalLink,
  Laptop
} from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: NewsItem[];
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  items
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'excel' | 'pdf' | 'whatsapp' | 'email' | 'portable'>('excel');
  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (!isOpen) return null;

  const whatsappText = generateWhatsAppReport(items);
  const emailReport = generateEmailReport(items);

  const handleCopyWhatsapp = () => {
    navigator.clipboard.writeText(whatsappText);
    setCopiedWhatsapp(true);
    setTimeout(() => setCopiedWhatsapp(false), 2500);
  };

  const handleOpenWhatsapp = () => {
    const encoded = encodeURIComponent(whatsappText);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(emailReport.body);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  const handleOpenEmail = () => {
    const mailtoUrl = `mailto:?subject=${encodeURIComponent(emailReport.subject)}&body=${encodeURIComponent(emailReport.body)}`;
    window.open(mailtoUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-fadeIn">
      <div 
        className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Centro de Exportación e Informes Ejecutivos
              </h3>
              <p className="text-xs text-slate-300">
                {items.length} noticias seleccionadas para exportar, compartir o descargar
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* TABS */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 gap-1 overflow-x-auto">
          <button
            onClick={() => setActiveSubTab('excel')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'excel'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Excel / CSV</span>
          </button>

          <button
            onClick={() => setActiveSubTab('pdf')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'pdf'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Printer className="w-4 h-4 text-indigo-600" />
            <span>Informe PDF</span>
          </button>

          <button
            onClick={() => setActiveSubTab('whatsapp')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'whatsapp'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>WhatsApp</span>
          </button>

          <button
            onClick={() => setActiveSubTab('email')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'email'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="w-4 h-4 text-blue-600" />
            <span>Email</span>
          </button>

          <button
            onClick={() => setActiveSubTab('portable')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'portable'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Laptop className="w-4 h-4 text-violet-600" />
            <span>Archivo HTML Portátil</span>
          </button>
        </div>

        {/* CONTENT BODY */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* TAB 1: EXCEL / CSV */}
          {activeSubTab === 'excel' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm mb-1">
                      <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                      <span>Descargar Formato Excel (.xls)</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Genera una hoja de cálculo con estilos, encabezados institucionales, clasificación de impacto (1 a 5) y alcance para Microsoft Excel y Google Sheets.
                    </p>
                  </div>
                  <button
                    onClick={() => exportToExcel(items)}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar archivo Excel (.xls)</span>
                  </button>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-sm mb-1">
                      <FileText className="w-5 h-5 text-indigo-600" />
                      <span>Descargar Formato CSV (.csv)</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Archivo de valores separados por coma estándar en UTF-8 con BOM compatible para bases de datos relacionales, R, Python o herramientas BI.
                    </p>
                  </div>
                  <button
                    onClick={() => exportToCSV(items)}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar archivo CSV</span>
                  </button>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
                <strong>Campos incluidos en la exportación:</strong> Titular, País/Región, Fecha, Alcance (Global/Regional/Bilateral), Nivel de Relevancia, Puntuación de Impacto (1 a 5), Temas, Autor, Trayectoria, Contexto, Actores, Hechos, Causas, Consecuencias, Impacto Internacional y Enlace Fuente.
              </div>
            </div>
          )}

          {/* TAB 2: PDF INFORME */}
          {activeSubTab === 'pdf' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-indigo-950 font-bold text-base">
                    <Printer className="w-5 h-5 text-indigo-600" />
                    <span>Generador de Dossier Ejecutivo en PDF</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
                    Abre una vista previa de alta resolución con tipografía editorial, fichas de análisis geopolítico, saltos de página inteligentes y opción de guardado directo en PDF mediante el diálogo de impresión del navegador.
                  </p>
                </div>

                <button
                  onClick={() => openPrintablePDF(items)}
                  className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shrink-0 shadow-md shadow-indigo-600/20 cursor-pointer transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>Abrir e Imprimir / Guardar PDF</span>
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2 text-xs text-slate-600">
                <h4 className="font-bold text-slate-800">Consejo para optimizar tu PDF:</h4>
                <ul className="list-disc list-inside space-y-1 text-slate-600">
                  <li>En el cuadro de diálogo de impresión, selecciona como destino <strong>"Guardar como PDF"</strong>.</li>
                  <li>Activa la casilla <strong>"Gráficos de fondo"</strong> en opciones de impresión para preservar los colores de las escalas de impacto y temas.</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 3: WHATSAPP */}
          {activeSubTab === 'whatsapp' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                <div>
                  <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-emerald-600" />
                    <span>Texto optimizado para WhatsApp</span>
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Formato compacto con negritas, emojis de impacto y estructura lista para enviar a grupos o contactos.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyWhatsapp}
                    className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    {copiedWhatsapp ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedWhatsapp ? '¡Copiado!' : 'Copiar Texto'}</span>
                  </button>

                  <button
                    onClick={handleOpenWhatsapp}
                    className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Enviar a WhatsApp</span>
                  </button>
                </div>
              </div>

              <div className="relative">
                <textarea
                  readOnly
                  rows={10}
                  value={whatsappText}
                  className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-800 focus:outline-none resize-none leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* TAB 4: EMAIL */}
          {activeSubTab === 'email' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-blue-50 p-4 rounded-xl border border-blue-200">
                <div>
                  <h4 className="text-sm font-bold text-blue-950 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-blue-600" />
                    <span>Informe estructurado para Correo Electrónico</span>
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Cuerpo de mensaje limpio con asunto sugerido para briefings corporativos y diplomáticos.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyEmail}
                    className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedEmail ? '¡Copiado!' : 'Copiar Cuerpo'}</span>
                  </button>

                  <button
                    onClick={handleOpenEmail}
                    className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Abrir en Cliente de Correo</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="p-2.5 bg-slate-100 rounded-lg border border-slate-200 text-xs text-slate-700">
                  <span className="font-bold text-slate-900">Asunto: </span>
                  {emailReport.subject}
                </div>
                <textarea
                  readOnly
                  rows={9}
                  value={emailReport.body}
                  className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-800 focus:outline-none resize-none leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* TAB 5: PORTABLE HTML */}
          {activeSubTab === 'portable' && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-violet-50/70 border border-violet-200 space-y-3">
                <div className="flex items-center gap-2 text-violet-950 font-bold text-base">
                  <Laptop className="w-5 h-5 text-violet-600" />
                  <span>Descargar Aplicación como un Único Archivo .HTML Portátil</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Esta opción empaqueta todo el analizador con su interfaz interactiva, buscador, filtros de alcance e impacto, desgloses y tus {items.length} noticias actuales en un <strong>único archivo .html autónomo</strong>.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 text-xs text-slate-700 font-medium">
                  <div className="p-2 bg-white rounded-lg border border-violet-100 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>100% Autónomo sin servidor</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-violet-100 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Abre en cualquier PC / Mac / USB</span>
                  </div>
                  <div className="p-2 bg-white rounded-lg border border-violet-100 flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Incluye tus noticias actuales</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => downloadPortableHTML(items)}
                    className="px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-violet-600/20 cursor-pointer transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar archivo .html portátil ahora</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Formato UTF-8 garantizado para caracteres especiales y acentos en español.
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

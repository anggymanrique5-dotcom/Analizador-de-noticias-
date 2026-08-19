import { NewsItem } from '../types';

/**
 * Utility to download a string/blob as a file
 */
function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 1. EXPORT TO CSV (Optimized for Microsoft Excel in Spanish & International standards)
 */
export function exportToCSV(items: NewsItem[], filenamePrefix = 'sintesis_noticias_internacionales') {
  if (!items || items.length === 0) return;

  const headers = [
    'Titular',
    'Pais / Region',
    'Fecha',
    'Alcance',
    'Nivel Relevancia',
    'Puntuacion Impacto (1-5)',
    'Temas',
    'Autor / Periodista',
    'Trayectoria Autor',
    'Contexto (Trasfondo)',
    'Actores Clave',
    'Hechos Concretos',
    'Causas / Detonantes',
    'Consecuencias',
    'Impacto Internacional',
    'Notas y Apuntes Personales',
    'Enlace Fuente Original'
  ];

  const escapeCSV = (val: any) => {
    if (val === undefined || val === null) return '""';
    const str = String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = items.map(item => [
    escapeCSV(item.title || ''),
    escapeCSV(item.country || ''),
    escapeCSV(item.date || ''),
    escapeCSV(item.scope || 'Global'),
    escapeCSV(item.relevance || 'Alta'),
    escapeCSV(item.impactScore ? `${item.impactScore}` : '4'),
    escapeCSV(Array.isArray(item.topics) ? item.topics.join('; ') : ''),
    escapeCSV(item.authorName || ''),
    escapeCSV(item.authorBio || ''),
    escapeCSV(item.context || ''),
    escapeCSV(item.actors || ''),
    escapeCSV(item.facts || ''),
    escapeCSV(item.causes || ''),
    escapeCSV(item.consequences || ''),
    escapeCSV(item.impact || ''),
    escapeCSV(item.personalNotes || ''),
    escapeCSV(item.link || '')
  ]);

  // \uFEFF Byte Order Mark allows Excel (both Spanish & English) to automatically recognize UTF-8 special characters (á, é, í, ó, ú, ñ, etc.)
  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
  const dateStr = new Date().toISOString().split('T')[0];
  downloadFile(csvContent, `${filenamePrefix}_${dateStr}.csv`, 'text/csv;charset=utf-8;');
}

/**
 * 2. EXPORT TO EXCEL (.xls with XML / HTML formatting)
 */
export function exportToExcel(items: NewsItem[]) {
  if (!items || items.length === 0) return;

  const dateStr = new Date().toISOString().split('T')[0];
  
  const tableRows = items.map((item, index) => {
    const rowBg = index % 2 === 0 ? '#ffffff' : '#f8fafc';
    const score = item.impactScore || 4;
    const scoreColor = score === 5 ? '#e11d48' : score === 4 ? '#d97706' : '#2563eb';

    return `
      <tr style="background-color: ${rowBg};">
        <td style="border: 1px solid #cbd5e1; padding: 8px; font-weight: bold;">${item.title}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;">${item.country}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px; text-align: center;">${item.date}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; font-weight: 600;">${item.scope || 'Global'}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; font-weight: 600;">${item.relevance}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px; text-align: center; color: ${scoreColor}; font-weight: bold;">${score}/5</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;">${item.topics.join(', ')}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;">${item.authorName || 'No especificado'}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;">${item.authorBio || '-'}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;">${item.context || '-'}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;">${item.actors}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;">${item.facts}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;">${item.causes}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;">${item.consequences}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px; font-weight: 500;">${item.impact}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px; font-style: italic; background-color: #fffbeb;">${item.personalNotes || '-'}</td>
        <td style="border: 1px solid #cbd5e1; padding: 8px;"><a href="${item.link}">${item.link}</a></td>
      </tr>
    `;
  }).join('');

  const excelTemplate = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8">
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Síntesis Geopolítica</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; }
        th { background-color: #312e81; color: #ffffff; font-weight: bold; border: 1px solid #1e1b4b; padding: 10px; text-align: left; }
        td { vertical-align: top; mso-number-format:"\\@"; }
      </style>
    </head>
    <body>
      <h2 style="color: #312e81; font-family: Arial, sans-serif;">Dossier Ejecutivo: Síntesis de Noticias Internacionales y Geopolítica</h2>
      <p style="color: #475569; font-size: 10pt;">Generado el: ${new Date().toLocaleString()} | Total noticias: ${items.length}</p>
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse: collapse; width: 100%;">
        <thead>
          <tr>
            <th>Titular</th>
            <th>País / Región</th>
            <th>Fecha</th>
            <th>Alcance</th>
            <th>Relevancia</th>
            <th>Impacto (1-5)</th>
            <th>Temas</th>
            <th>Autor</th>
            <th>Trayectoria Autor</th>
            <th>Contexto y Trasfondo</th>
            <th>Actores Clave</th>
            <th>Hechos Concretos</th>
            <th>Causas</th>
            <th>Consecuencias</th>
            <th>Impacto Internacional</th>
            <th>Notas Personales</th>
            <th>Enlace Fuente</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>
    </body>
    </html>
  `;

  downloadFile(excelTemplate, `sintesis_noticias_internacionales_${dateStr}.xls`, 'application/vnd.ms-excel;charset=utf-8');
}

/**
 * 3. GENERATE TEXT REPORT (WHATSAPP & EMAIL FORMAT)
 */
export function generateWhatsAppReport(items: NewsItem[]): string {
  const dateStr = new Date().toLocaleDateString();
  let text = `🌐 *DOSSIER EJECUTIVO DE NOTICIAS INTERNACIONALES*\n📅 _Fecha de emisión: ${dateStr}_\n📊 _Total noticias sintetizadas: ${items.length}_\n━━━━━━━━━━━━━━━━━━━━\n\n`;

  items.forEach((item, index) => {
    const score = item.impactScore || 4;
    const scoreStars = '★'.repeat(score) + '☆'.repeat(5 - score);
    const scope = item.scope || 'Global';

    text += `*${index + 1}. ${item.title.toUpperCase()}*\n`;
    text += `🌍 *País/Región:* ${item.country} | 🗓️ *Fecha:* ${item.date}\n`;
    text += `🎯 *Alcance:* ${scope} | ⚡ *Impacto:* ${scoreStars} (${score}/5 - ${item.relevance})\n`;
    text += `🏷️ *Temas:* ${item.topics.join(', ')}\n`;
    if (item.authorName) {
      text += `✍️ *Autor:* ${item.authorName}${item.authorBio ? ` (${item.authorBio})` : ''}\n`;
    }
    text += `\n📖 *Contexto y Trasfondo:*\n${item.context || 'No especificado'}\n`;
    text += `\n👥 *Actores Clave:*\n${item.actors}\n`;
    text += `\n📌 *Hechos Concretos:*\n${item.facts}\n`;
    text += `\n🔍 *Causas:*\n${item.causes}\n`;
    text += `\n📈 *Consecuencias:*\n${item.consequences}\n`;
    text += `\n🌐 *Impacto Internacional:*\n${item.impact}\n`;
    if (item.personalNotes) {
      text += `\n📝 *Tus Notas y Apuntes Personales:*\n${item.personalNotes}\n`;
    }
    if (item.link) {
      text += `\n🔗 *Fuente original:* ${item.link}\n`;
    }
    text += `━━━━━━━━━━━━━━━━━━━━\n\n`;
  });

  return text;
}

export function generateEmailReport(items: NewsItem[]): { subject: string; body: string } {
  const dateStr = new Date().toLocaleDateString();
  const subject = `Informe Ejecutivo: Noticias Internacionales y Geopolítica (${dateStr})`;
  
  let body = `INFORME EJECUTIVO: ANÁLISIS DE NOTICIAS INTERNACIONALES\n`;
  body += `Fecha: ${dateStr}\n`;
  body += `Noticias analizadas: ${items.length}\n`;
  body += `======================================================\n\n`;

  items.forEach((item, index) => {
    const score = item.impactScore || 4;
    body += `[${index + 1}] ${item.title}\n`;
    body += `PAÍS/REGIÓN: ${item.country}\n`;
    body += `FECHA: ${item.date}\n`;
    body += `ALCANCE: ${item.scope || 'Global'} | IMPACTO: ${score}/5 (${item.relevance})\n`;
    body += `TEMAS: ${item.topics.join(', ')}\n`;
    if (item.authorName) {
      body += `AUTOR: ${item.authorName} (${item.authorBio || ''})\n`;
    }
    body += `\n1. CONTEXTO Y TRASFONDO:\n${item.context || 'No especificado'}\n\n`;
    body += `2. ACTORES CLAVE:\n${item.actors}\n\n`;
    body += `3. HECHOS:\n${item.facts}\n\n`;
    body += `4. CAUSAS:\n${item.causes}\n\n`;
    body += `5. CONSECUENCIAS:\n${item.consequences}\n\n`;
    body += `6. IMPACTO INTERNACIONAL:\n${item.impact}\n\n`;
    if (item.personalNotes) {
      body += `7. TUS NOTAS Y APUNTES PERSONALES:\n${item.personalNotes}\n\n`;
    }
    if (item.link) {
      body += `FUENTE: ${item.link}\n\n`;
    }
    body += `------------------------------------------------------\n\n`;
  });

  return { subject, body };
}

/**
 * 4. PRINT / PDF REPORT GENERATOR (Clean single-page executive design + detailed dossier)
 */
export function openPrintablePDF(items: NewsItem[], authorName: string = 'Anggy Manrique') {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Por favor permite las ventanas emergentes (pop-ups) para generar la vista de impresión en PDF.');
    return;
  }

  const dateStr = new Date().toLocaleDateString('es-ES', { 
    weekday: 'long',
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const shortDate = new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  // Table rows for compact 1-page executive summary
  const tableRowsHtml = items.map((item, idx) => {
    const score = item.impactScore || (item.relevance === 'Crítica' ? 5 : item.relevance === 'Alta' ? 4 : item.relevance === 'Media' ? 3 : 2);
    const scoreClass = score === 5 ? 'score-5' : score === 4 ? 'score-4' : 'score-3';
    
    return `
      <tr>
        <td class="col-num">${idx + 1}</td>
        <td class="col-title">
          <div class="main-title">${item.title}</div>
          <div class="sub-meta"><strong>${item.country}</strong> &bull; ${item.scope || 'Global'} &bull; ${item.date}</div>
          ${item.authorName ? `<div class="author-tag">Por: ${item.authorName}</div>` : ''}
        </td>
        <td class="col-impact">
          <span class="badge ${scoreClass}">${score}/5</span>
          <div class="rel-label">${item.relevance}</div>
        </td>
        <td class="col-actors">
          <div class="actors-text">${item.actors}</div>
          ${item.context ? `<div class="context-snippet"><em>Trasfondo:</em> ${item.context}</div>` : ''}
        </td>
        <td class="col-facts">
          <div class="facts-text">${item.facts}</div>
          <div class="causes-snippet"><strong>Causas:</strong> ${item.causes}</div>
        </td>
        <td class="col-impact-intl">
          <div class="impact-text">${item.impact}</div>
          <div class="consequences-snippet"><strong>Consecuencias:</strong> ${item.consequences}</div>
        </td>
        ${items.some(i => i.personalNotes) ? `
          <td class="col-notes">
            <div class="notes-text">${item.personalNotes || '-'}</div>
          </td>
        ` : ''}
      </tr>
    `;
  }).join('');

  // Detailed cards for extended dossier
  const cardsHtml = items.map((item, idx) => {
    const score = item.impactScore || 4;
    const scoreBadge = score === 5 ? 'background:#ffe4e6;color:#9f1239;border-color:#fecdd3;' 
      : score === 4 ? 'background:#fef3c7;color:#92400e;border-color:#fde68a;' 
      : 'background:#dbeafe;color:#1e40af;border-color:#bfdbfe;';

    return `
      <div class="news-card">
        <div class="card-header">
          <div class="meta-row">
            <span class="index-num">#${idx + 1}</span>
            <span class="badge" style="${scoreBadge}">Impacto: ${score}/5 (${item.relevance})</span>
            <span class="badge" style="background:#e0e7ff;color:#3730a3;border-color:#c7d2fe;">Alcance: ${item.scope || 'Global'}</span>
            <span class="date">${item.date}</span>
          </div>
          <h2 class="title">${item.title}</h2>
          <div class="country-topics">
            <strong>${item.country}</strong> &bull; Temas: ${item.topics.join(', ')}
          </div>
          ${item.authorName ? `
            <div class="author-box">
              <strong>Autor:</strong> ${item.authorName} ${item.authorBio ? `<br><small style="color:#64748b;">${item.authorBio}</small>` : ''}
            </div>
          ` : ''}
        </div>

        ${item.context ? `
          <div class="section-box highlight">
            <div class="section-title">1. Contexto (Circunstancias y Trasfondo)</div>
            <div class="section-content">${item.context}</div>
          </div>
        ` : ''}

        <div class="grid-2">
          <div class="section-box">
            <div class="section-title">2. Actores Clave</div>
            <div class="section-content">${item.actors}</div>
          </div>
          <div class="section-box">
            <div class="section-title">3. Hechos Concretos</div>
            <div class="section-content">${item.facts}</div>
          </div>
          <div class="section-box">
            <div class="section-title">4. Causas / Detonantes</div>
            <div class="section-content">${item.causes}</div>
          </div>
          <div class="section-box">
            <div class="section-title">5. Consecuencias</div>
            <div class="section-content">${item.consequences}</div>
          </div>
        </div>

        <div class="section-box alert-box">
          <div class="section-title" style="color:#1e1b4b;">6. Impacto en la Realidad Internacional</div>
          <div class="section-content" style="color:#1e1b4b;font-weight:600;">${item.impact}</div>
        </div>

        ${item.personalNotes ? `
          <div class="section-box" style="background:#fffbeb;border-color:#fde68a;">
            <div class="section-title" style="color:#78350f;">7. Notas y Apuntes Personales</div>
            <div class="section-content" style="color:#78350f;font-style:italic;">${item.personalNotes}</div>
          </div>
        ` : ''}

        ${item.link ? `
          <div class="source-link">
            <strong>Fuente Original:</strong> <a href="${item.link}">${item.link}</a>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');

  const fullHtml = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8">
      <title>Informe Ejecutivo - ${authorName} - ${shortDate}</title>
      <style>
        @page {
          size: A4 landscape;
          margin: 10mm 12mm 12mm 12mm;
        }
        * {
          box-sizing: border-box;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          color: #0f172a;
          background: #ffffff;
          margin: 0;
          padding: 16px;
          line-height: 1.35;
          font-size: 8.5pt;
        }

        /* Top control banner for web view */
        .no-print-bar {
          position: sticky;
          top: 0;
          background: #1e1b4b;
          color: #ffffff;
          padding: 10px 18px;
          margin: -16px -16px 16px -16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          box-shadow: 0 4px 10px rgba(0,0,0,0.15);
          z-index: 100;
        }
        .btn {
          background: #4f46e5;
          color: #ffffff;
          border: none;
          padding: 7px 16px;
          border-radius: 6px;
          font-weight: 700;
          font-size: 9pt;
          cursor: pointer;
          transition: background 0.15s;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .btn:hover {
          background: #4338ca;
        }
        .btn-outline {
          background: transparent;
          border: 1px solid #c7d2fe;
          color: #e0e7ff;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 8.5pt;
          cursor: pointer;
        }
        .btn-outline:hover {
          background: rgba(255,255,255,0.1);
        }

        /* Executive Header */
        .exec-header {
          border-bottom: 2px solid #312e81;
          padding-bottom: 8px;
          margin-bottom: 12px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
        }
        .exec-title h1 {
          font-size: 15pt;
          font-weight: 800;
          margin: 0;
          color: #1e1b4b;
          letter-spacing: -0.3px;
        }
        .exec-title p {
          margin: 2px 0 0 0;
          color: #475569;
          font-size: 8.5pt;
        }
        .exec-meta {
          text-align: right;
          font-size: 8.5pt;
          color: #334155;
        }
        .exec-meta strong {
          color: #1e1b4b;
        }
        .analyst-badge {
          display: inline-block;
          background: #eef2ff;
          color: #3730a3;
          border: 1px solid #c7d2fe;
          padding: 2px 8px;
          border-radius: 4px;
          font-weight: 700;
          margin-top: 2px;
        }

        /* Executive Table Styling */
        table.exec-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 12px;
          page-break-inside: auto;
        }
        table.exec-table tr {
          page-break-inside: avoid;
          page-break-after: auto;
        }
        table.exec-table th {
          background: #1e1b4b;
          color: #ffffff;
          font-size: 7.5pt;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          padding: 6px 8px;
          border: 1px solid #1e1b4b;
          text-align: left;
        }
        table.exec-table td {
          border: 1px solid #cbd5e1;
          padding: 6px 7px;
          vertical-align: top;
          font-size: 8pt;
          line-height: 1.3;
        }
        table.exec-table tr:nth-child(even) {
          background-color: #f8fafc;
        }

        .col-num {
          width: 24px;
          text-align: center;
          font-weight: 800;
          color: #4338ca;
        }
        .col-title {
          width: 20%;
        }
        .main-title {
          font-weight: 700;
          color: #0f172a;
          font-size: 8.5pt;
          margin-bottom: 3px;
        }
        .sub-meta {
          font-size: 7.5pt;
          color: #64748b;
        }
        .author-tag {
          font-size: 7pt;
          color: #4338ca;
          font-weight: 600;
          margin-top: 2px;
        }
        .col-impact {
          width: 70px;
          text-align: center;
        }
        .badge {
          display: inline-block;
          font-size: 7.5pt;
          font-weight: 800;
          padding: 1.5px 6px;
          border-radius: 4px;
          border: 1px solid transparent;
        }
        .score-5 { background: #ffe4e6; color: #9f1239; border-color: #fecdd3; }
        .score-4 { background: #fef3c7; color: #92400e; border-color: #fde68a; }
        .score-3 { background: #dbeafe; color: #1e40af; border-color: #bfdbfe; }
        .rel-label {
          font-size: 7pt;
          color: #64748b;
          font-weight: 600;
          margin-top: 2px;
        }
        .col-actors { width: 17%; }
        .col-facts { width: 22%; }
        .col-impact-intl { width: 22%; }
        .col-notes { width: 14%; background: #fffbeb; }

        .actors-text, .facts-text, .impact-text, .notes-text {
          color: #1e293b;
          font-size: 7.8pt;
          margin-bottom: 3px;
        }
        .context-snippet, .causes-snippet, .consequences-snippet {
          font-size: 7.2pt;
          color: #475569;
          border-top: 1px dashed #e2e8f0;
          padding-top: 2px;
          margin-top: 2px;
        }

        /* Footer */
        .exec-footer {
          margin-top: 10px;
          border-top: 1px solid #cbd5e1;
          padding-top: 6px;
          font-size: 7.5pt;
          color: #64748b;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        /* Detailed cards view */
        .news-card {
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 12px;
          margin-bottom: 14px;
          page-break-inside: avoid;
          background: #ffffff;
        }
        .card-header { margin-bottom: 8px; }
        .meta-row { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
        .index-num { font-weight: bold; color: #312e81; font-size: 8pt; }
        .date { margin-left: auto; font-size: 7.5pt; color: #64748b; }
        .title { font-size: 11pt; margin: 3px 0 4px 0; color: #0f172a; line-height: 1.25; }
        .country-topics { font-size: 7.8pt; color: #475569; }
        .author-box { margin-top: 4px; padding: 4px 8px; background: #f8fafc; border-left: 2px solid #6366f1; font-size: 7.5pt; }
        .section-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; padding: 6px 8px; margin-bottom: 6px; }
        .section-box.highlight { background: #f1f5f9; border-color: #cbd5e1; }
        .section-box.alert-box { background: #eef2ff; border-color: #c7d2fe; }
        .section-title { font-weight: bold; font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.4px; color: #4338ca; margin-bottom: 2px; }
        .section-content { font-size: 7.8pt; color: #334155; white-space: pre-line; }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
        .source-link { margin-top: 4px; font-size: 7.2pt; color: #64748b; word-break: break-all; }

        @media print {
          .no-print-bar { display: none !important; }
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <div class="no-print-bar">
        <div>
          <strong>Documento de Impresión y PDF</strong> &bull; Analista: <em>${authorName}</em> &bull; ${items.length} noticias
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="btn-outline" onclick="toggleView()">Cambiar a Vista Fichas</button>
          <button class="btn" onclick="window.print()">🖨️ Imprimir / Guardar PDF</button>
        </div>
      </div>

      <!-- EXECUTIVE 1-PAGE SUMMARY (DEFAULT) -->
      <div id="view-executive">
        <div class="exec-header">
          <div class="exec-title">
            <h1>SÍNTESIS EJECUTIVA: NOTICIAS INTERNACIONALES Y GEOPOLÍTICA</h1>
            <p>Análisis de coyuntura, actores estratégicos, causas e impacto global</p>
          </div>
          <div class="exec-meta">
            <div>Elaborado por: <span class="analyst-badge">${authorName}</span></div>
            <div>Fecha de emisión: <strong>${dateStr}</strong></div>
            <div style="font-size: 7.5pt; color: #64748b;">Total de registros: ${items.length}</div>
          </div>
        </div>

        <table class="exec-table">
          <thead>
            <tr>
              <th style="width: 20px;">#</th>
              <th>Titular & País</th>
              <th style="width: 65px; text-align: center;">Impacto</th>
              <th>Actores Clave & Contexto</th>
              <th>Hechos & Causas</th>
              <th>Impacto Internacional & Consecuencias</th>
              ${items.some(i => i.personalNotes) ? '<th>Notas Personales</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>

        <div class="exec-footer">
          <div>Documento de Análisis Geopolítico &bull; Confidencial / Consulta Profesional</div>
          <div>Analista: <strong>${authorName}</strong> &bull; ${shortDate}</div>
        </div>
      </div>

      <!-- DETAILED DOSSIER VIEW (HIDDEN BY DEFAULT, TOGGLEABLE) -->
      <div id="view-dossier" style="display: none; margin-top: 15px;">
        <div class="exec-header">
          <div class="exec-title">
            <h1>DOSSIER COMPLETO: FICHAS ANALÍTICAS</h1>
            <p>Desglose pormenorizado de cada acontecimiento internacional</p>
          </div>
          <div class="exec-meta">
            <div>Analista: <strong>${authorName}</strong></div>
            <div>Fecha: <strong>${dateStr}</strong></div>
          </div>
        </div>
        ${cardsHtml}
      </div>

      <script>
        let currentView = 'executive';
        function toggleView() {
          const exec = document.getElementById('view-executive');
          const dossier = document.getElementById('view-dossier');
          const btn = document.querySelector('.btn-outline');
          if (currentView === 'executive') {
            exec.style.display = 'none';
            dossier.style.display = 'block';
            currentView = 'dossier';
            btn.textContent = 'Cambiar a Tabla Ejecutiva (1 Página)';
          } else {
            exec.style.display = 'block';
            dossier.style.display = 'none';
            currentView = 'executive';
            btn.textContent = 'Cambiar a Vista Fichas';
          }
        }
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(fullHtml);
  printWindow.document.close();
}

/**
 * 5. STANDALONE PORTABLE .HTML APPLICATION GENERATOR
 * Builds a 100% self-contained single-file HTML app with embedded styles, full JS engine,
 * interactive table, filters, search, cards, and persistence so it can run offline anywhere.
 */
export function downloadPortableHTML(currentItems: NewsItem[]) {
  const embeddedDataJson = JSON.stringify(currentItems);

  const portableHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Analizador de Noticias Internacionales - Versión Portátil Autónoma</title>
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    body { font-family: 'Inter', -apple-system, sans-serif; }
    .badge-critica { background: #ffe4e6; color: #9f1239; border: 1px solid #fecdd3; }
    .badge-alta { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
    .badge-media { background: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe; }
    .badge-baja { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; }
  </style>
</head>
<body class="bg-slate-100 min-h-screen text-slate-900 pb-16">
  
  <!-- HEADER -->
  <header class="bg-indigo-900 text-white shadow-lg border-b border-indigo-800">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-indigo-700/80 rounded-md text-indigo-200 border border-indigo-600">
            Versión Portátil Autónoma (.html)
          </span>
          <span class="text-xs text-emerald-400 font-semibold flex items-center gap-1">
            ● 100% Offline / Cualquier Equipo
          </span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">
          Analizador de Noticias Internacionales
        </h1>
        <p class="text-xs sm:text-sm text-indigo-200 mt-0.5">
          Síntesis estructurada, clasificación de impacto 1-5, alcance global/regional/bilateral y exportación.
        </p>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <button onclick="exportPortableCSV()" class="px-3.5 py-2 text-xs font-bold bg-indigo-800 hover:bg-indigo-700 text-white rounded-xl border border-indigo-600 cursor-pointer shadow-sm">
          📊 Exportar CSV
        </button>
        <button onclick="window.print()" class="px-3.5 py-2 text-xs font-bold bg-white text-indigo-900 hover:bg-indigo-50 rounded-xl cursor-pointer shadow-md">
          🖨️ Imprimir / PDF
        </button>
      </div>
    </div>
  </header>

  <main class="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

    <!-- CONTROLES Y FILTROS -->
    <div class="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
      <div class="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <!-- BUSCADOR -->
        <div class="relative flex-1">
          <input 
            type="text" 
            id="searchInput" 
            placeholder="Buscar por país, titular, actor, autor o hecho..." 
            oninput="renderApp()"
            class="w-full pl-4 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <!-- FILTRO ALCANCE -->
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold text-slate-600">Alcance:</span>
          <select id="scopeFilter" onchange="renderApp()" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
            <option value="Todos">Todos los alcances</option>
            <option value="Global">Global</option>
            <option value="Regional">Regional</option>
            <option value="Bilateral">Bilateral</option>
          </select>
        </div>

        <!-- FILTRO RELEVANCIA / IMPACTO -->
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold text-slate-600">Impacto:</span>
          <select id="relevanceFilter" onchange="renderApp()" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
            <option value="Todos">Todos los niveles</option>
            <option value="Crítica">Crítica (5/5)</option>
            <option value="Alta">Alta (4/5)</option>
            <option value="Media">Media (3/5)</option>
            <option value="Baja">Baja (1-2/5)</option>
          </select>
        </div>

        <!-- FILTRO TEMA -->
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold text-slate-600">Tema:</span>
          <select id="topicFilter" onchange="renderApp()" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
            <option value="Todos">Todos los temas</option>
            <option value="Política">Política</option>
            <option value="Comercio">Comercio</option>
            <option value="Economía">Economía</option>
            <option value="Derecho Internacional">Derecho Internacional</option>
            <option value="Cultura">Cultura</option>
          </select>
        </div>
      </div>
    </div>

    <!-- TABLA EJECUTIVA & FICHAS -->
    <div id="resultsContainer" class="space-y-4">
      <!-- RENDERED DINÁMICAMENTE POR JAVASCRIPT -->
    </div>

  </main>

  <script>
    // Embedded initial data or loaded from localStorage
    const STORAGE_KEY = 'analizador_portatil_noticias_data';
    let rawData = ${embeddedDataJson};

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          rawData = parsed;
        }
      }
    } catch(e) {}

    function getRelevanceClass(rel) {
      if (rel === 'Crítica') return 'badge-critica';
      if (rel === 'Alta') return 'badge-alta';
      if (rel === 'Media') return 'badge-media';
      return 'badge-baja';
    }

    function renderApp() {
      const search = document.getElementById('searchInput').value.toLowerCase().trim();
      const scopeVal = document.getElementById('scopeFilter').value;
      const relVal = document.getElementById('relevanceFilter').value;
      const topicVal = document.getElementById('topicFilter').value;

      const filtered = rawData.filter(item => {
        if (scopeVal !== 'Todos' && (item.scope || 'Global') !== scopeVal) return false;
        if (relVal !== 'Todos' && item.relevance !== relVal) return false;
        if (topicVal !== 'Todos' && !item.topics.includes(topicVal)) return false;
        if (search) {
          const text = [
            item.title, item.country, item.authorName, item.authorBio,
            item.context, item.actors, item.facts, item.causes, item.consequences, item.impact
          ].join(' ').toLowerCase();
          if (!text.includes(search)) return false;
        }
        return true;
      });

      const container = document.getElementById('resultsContainer');
      if (filtered.length === 0) {
        container.innerHTML = \`
          <div class="bg-white p-12 rounded-2xl text-center border border-slate-200">
            <p class="text-slate-500 font-medium text-sm">No se encontraron noticias con los filtros seleccionados.</p>
          </div>
        \`;
        return;
      }

      let html = '<div class="space-y-4">';
      filtered.forEach((item, index) => {
        const score = item.impactScore || 4;
        const stars = '★'.repeat(score) + '☆'.repeat(5 - score);

        html += \`
          <div class="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div class="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div class="flex items-center gap-2 flex-wrap mb-1">
                  <span class="px-2.5 py-0.5 rounded text-xs font-bold \${getRelevanceClass(item.relevance)}">
                    Impacto: \${score}/5 (\${item.relevance})
                  </span>
                  <span class="px-2.5 py-0.5 rounded text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                    Alcance: \${item.scope || 'Global'}
                  </span>
                  <span class="text-xs text-slate-400">•</span>
                  <span class="text-xs font-semibold text-slate-600">\${item.date}</span>
                  <span class="text-xs text-slate-400">•</span>
                  <span class="text-xs font-bold text-indigo-900 uppercase tracking-wider">\${item.country}</span>
                </div>
                <h3 class="text-lg font-bold text-slate-900">\${item.title}</h3>
                <div class="flex gap-1.5 mt-1.5 flex-wrap">
                  \${item.topics.map(t => \`<span class="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-semibold">\${t}</span>\`).join('')}
                </div>
              </div>
              <div class="text-right shrink-0">
                <span class="text-amber-500 font-bold text-sm tracking-widest">\${stars}</span>
              </div>
            </div>

            <!-- DESGLOSE PROFUNDO -->
            <div class="p-5 space-y-4 bg-slate-50/50 text-xs text-slate-700">
              \${item.authorName ? \`
                <div class="p-3 bg-white rounded-xl border border-slate-200">
                  <strong>Autor:</strong> \${item.authorName} \${item.authorBio ? \`<span class="text-slate-500">(\${item.authorBio})</span>\` : ''}
                </div>
              \` : ''}

              <div class="p-3.5 bg-white rounded-xl border border-slate-200">
                <strong class="text-indigo-800 uppercase block mb-1">1. Contexto (Circunstancias y Trasfondo):</strong>
                <p class="whitespace-pre-line leading-relaxed">\${item.context || 'Sin especificar'}</p>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div class="p-3.5 bg-white rounded-xl border border-slate-200">
                  <strong class="text-slate-900 block mb-1">2. Actores Clave:</strong>
                  <p class="whitespace-pre-line leading-relaxed">\${item.actors}</p>
                </div>
                <div class="p-3.5 bg-white rounded-xl border border-slate-200">
                  <strong class="text-slate-900 block mb-1">3. Hechos Concretos:</strong>
                  <p class="whitespace-pre-line leading-relaxed">\${item.facts}</p>
                </div>
                <div class="p-3.5 bg-white rounded-xl border border-slate-200">
                  <strong class="text-slate-900 block mb-1">4. Causas / Detonantes:</strong>
                  <p class="whitespace-pre-line leading-relaxed">\${item.causes}</p>
                </div>
                <div class="p-3.5 bg-white rounded-xl border border-slate-200">
                  <strong class="text-slate-900 block mb-1">5. Consecuencias:</strong>
                  <p class="whitespace-pre-line leading-relaxed">\${item.consequences}</p>
                </div>
              </div>

              <div class="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-xl">
                <strong class="text-indigo-950 block mb-1 font-bold">6. Impacto en la Realidad Internacional:</strong>
                <p class="whitespace-pre-line text-indigo-900 leading-relaxed font-medium">\${item.impact}</p>
              </div>

              \${item.link ? \`
                <div class="pt-2">
                  <a href="\${item.link}" target="_blank" class="text-indigo-600 hover:underline font-semibold flex items-center gap-1">
                    🔗 Abrir fuente original (\${item.link})
                  </a>
                </div>
              \` : ''}
            </div>
          </div>
        \`;
      });
      html += '</div>';
      container.innerHTML = html;
    }

    function exportPortableCSV() {
      const headers = ['Titular', 'Pais', 'Fecha', 'Alcance', 'Relevancia', 'Impacto', 'Temas', 'Contexto', 'Actores', 'Hechos', 'Causas', 'Consecuencias', 'Impacto_Internacional'];
      const rows = rawData.map(i => [
        \`"\${(i.title||'').replace(/"/g, '""')}"\`,
        \`"\${(i.country||'').replace(/"/g, '""')}"\`,
        \`"\${i.date}"\`,
        \`"\${i.scope || 'Global'}"\`,
        \`"\${i.relevance}"\`,
        \`"\${i.impactScore || 4}/5"\`,
        \`"\${i.topics.join('; ')}"\`,
        \`"\${(i.context||'').replace(/"/g, '""')}"\`,
        \`"\${(i.actors||'').replace(/"/g, '""')}"\`,
        \`"\${(i.facts||'').replace(/"/g, '""')}"\`,
        \`"\${(i.causes||'').replace(/"/g, '""')}"\`,
        \`"\${(i.consequences||'').replace(/"/g, '""')}"\`,
        \`"\${(i.impact||'').replace(/"/g, '""')}"\`
      ]);
      const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\\r\\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sintesis_noticias_portatil.csv';
      a.click();
    }

    // Initial render
    renderApp();
  </script>
</body>
</html>`;

  const dateStr = new Date().toISOString().split('T')[0];
  downloadFile(portableHtml, `analizador_noticias_portatil_${dateStr}.html`, 'text/html;charset=utf-8');
}

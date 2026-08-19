export interface SourceVerification {
  isValidUrl: boolean;
  isSecure: boolean;
  domain: string;
  sourceName: string;
  isTrusted: boolean;
  trustCategory: 'Agencia Global' | 'Prensa de Referencia' | 'Organismo Internacional' | 'Medio Especializado' | 'Fuente General' | 'Dominio no verificado';
  reliabilityScore: number; // 0 to 100
  notes: string;
}

const TRUSTED_SOURCES: { pattern: RegExp; name: string; category: SourceVerification['trustCategory']; score: number; desc: string }[] = [
  // Agencias globales de noticias
  { pattern: /(reuters\.com)/i, name: 'Reuters', category: 'Agencia Global', score: 98, desc: 'Agencia de noticias internacional líder con estricto código de verificación y neutralidad.' },
  { pattern: /(apnews\.com|associatedpress)/i, name: 'Associated Press (AP)', category: 'Agencia Global', score: 98, desc: 'Agencia cooperativa de noticias con estándares rigurosos de verificación global.' },
  { pattern: /(afp\.com)/i, name: 'Agence France-Presse (AFP)', category: 'Agencia Global', score: 96, desc: 'Agencia global con presencia en más de 150 países y rigurosidad periodística.' },
  { pattern: /(efe\.com)/i, name: 'Agencia EFE', category: 'Agencia Global', score: 95, desc: 'Primera agencia de noticias en español y cuarta del mundo.' },
  { pattern: /(bloomberg\.com)/i, name: 'Bloomberg News', category: 'Medio Especializado', score: 97, desc: 'Referente mundial en información económica, financiera y geopolítica.' },
  { pattern: /(ft\.com|financialtimes)/i, name: 'Financial Times', category: 'Prensa de Referencia', score: 97, desc: 'Diario internacional de referencia en política, economía y comercio global.' },
  { pattern: /(economist\.com)/i, name: 'The Economist', category: 'Prensa de Referencia', score: 96, desc: 'Publicación semanal de análisis geopolítico, diplomático y económico de alto impacto.' },
  { pattern: /(wsj\.com)/i, name: 'The Wall Street Journal', category: 'Prensa de Referencia', score: 95, desc: 'Periódico de referencia internacional en comercio, finanzas y política exterior.' },
  { pattern: /(nytimes\.com)/i, name: 'The New York Times', category: 'Prensa de Referencia', score: 94, desc: 'Diario con amplia red de corresponsales internacionales ganadores de premios Pulitzer.' },
  { pattern: /(washingtonpost\.com)/i, name: 'The Washington Post', category: 'Prensa de Referencia', score: 93, desc: 'Reconocido por investigación profunda en política exterior e instituciones.' },
  { pattern: /(theguardian\.com)/i, name: 'The Guardian', category: 'Prensa de Referencia', score: 92, desc: 'Medio internacional independiente con rigurosa cobertura diplomática y ambiental.' },
  { pattern: /(bbc\.com|bbc\.co\.uk)/i, name: 'BBC News', category: 'Prensa de Referencia', score: 96, desc: 'Servicio público de noticias con corresponsalías en todo el mundo y verificación de hechos.' },
  { pattern: /(dw\.com)/i, name: 'Deutsche Welle (DW)', category: 'Prensa de Referencia', score: 93, desc: 'Emisora internacional alemana con cobertura equilibrada de asuntos globales.' },
  { pattern: /(elpais\.com)/i, name: 'El País', category: 'Prensa de Referencia', score: 92, desc: 'Diario global en español de alta reputación en relaciones internacionales e Iberoamérica.' },
  { pattern: /(lemonde\.fr)/i, name: 'Le Monde', category: 'Prensa de Referencia', score: 93, desc: 'Diario francés de referencia en diplomacia, derecho internacional y política.' },
  
  // Organismos Internacionales y Think Tanks
  { pattern: /(un\.org|onu\.org)/i, name: 'Naciones Unidas (ONU)', category: 'Organismo Internacional', score: 99, desc: 'Fuente oficial multilateral de resoluciones, tratados y declaraciones de derecho internacional.' },
  { pattern: /(wto\.org|omc\.org)/i, name: 'Organización Mundial del Comercio (OMC)', category: 'Organismo Internacional', score: 99, desc: 'Organismo multilateral regulador de disputas y acuerdos de comercio mundial.' },
  { pattern: /(imf\.org|fmi\.org)/i, name: 'Fondo Monetario Internacional (FMI)', category: 'Organismo Internacional', score: 99, desc: 'Datos e informes oficiales sobre estabilidad macroeconómica y finanzas.' },
  { pattern: /(worldbank\.org|bancomundial\.org)/i, name: 'Banco Mundial', category: 'Organismo Internacional', score: 99, desc: 'Organismo multilateral de desarrollo y análisis económico global.' },
  { pattern: /(icj-cij\.org)/i, name: 'Corte Internacional de Justicia (CIJ)', category: 'Organismo Internacional', score: 100, desc: 'Órgano judicial principal de la ONU para diferendos entre Estados.' },
  { pattern: /(pca-cpa\.org)/i, name: 'Corte Permanente de Arbitraje (CPA)', category: 'Organismo Internacional', score: 100, desc: 'Tribunal arbitral internacional de La Haya para resolución de disputas de tratados.' },
  { pattern: /(oecd\.org|ocde\.org)/i, name: 'OCDE', category: 'Organismo Internacional', score: 98, desc: 'Organización para la Cooperación y el Desarrollo Económicos.' },
  { pattern: /(foreignaffairs\.com)/i, name: 'Foreign Affairs', category: 'Medio Especializado', score: 96, desc: 'Publicación del Council on Foreign Relations de análisis geoestratégico.' }
];

export function verifyNewsSource(url: string): SourceVerification {
  if (!url || !url.trim()) {
    return {
      isValidUrl: false,
      isSecure: false,
      domain: '',
      sourceName: 'Sin enlace',
      isTrusted: false,
      trustCategory: 'Dominio no verificado',
      reliabilityScore: 0,
      notes: 'No se ha proporcionado un enlace web.'
    };
  }

  let formattedUrl = url.trim();
  if (!/^https?:\/\//i.test(formattedUrl)) {
    formattedUrl = 'https://' + formattedUrl;
  }

  try {
    const parsed = new URL(formattedUrl);
    const domain = parsed.hostname.replace(/^www\./i, '');
    const isSecure = parsed.protocol === 'https:';

    // Match against trusted database
    const matched = TRUSTED_SOURCES.find(s => s.pattern.test(domain) || s.pattern.test(parsed.hostname));

    if (matched) {
      return {
        isValidUrl: true,
        isSecure,
        domain,
        sourceName: matched.name,
        isTrusted: true,
        trustCategory: matched.category,
        reliabilityScore: matched.score,
        notes: matched.desc
      };
    }

    // Generic valid domain
    const isLikelyGovOrEdu = /\.(gov|gob|org|edu)(\.[a-z]{2})?$/i.test(domain);
    
    return {
      isValidUrl: true,
      isSecure,
      domain,
      sourceName: domain,
      isTrusted: isLikelyGovOrEdu,
      trustCategory: isLikelyGovOrEdu ? 'Organismo Internacional' : 'Fuente General',
      reliabilityScore: isLikelyGovOrEdu ? 85 : 70,
      notes: isLikelyGovOrEdu 
        ? 'Dominio institucional u oficial con alto grado de verificación.' 
        : 'Fuente de información estándar. Se recomienda corroborar con agencias internacionales.'
    };
  } catch {
    return {
      isValidUrl: false,
      isSecure: false,
      domain: url,
      sourceName: 'URL no válida',
      isTrusted: false,
      trustCategory: 'Dominio no verificado',
      reliabilityScore: 10,
      notes: 'El formato del enlace no es una dirección web válida.'
    };
  }
}

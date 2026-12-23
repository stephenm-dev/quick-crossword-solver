import type { Language } from "./locales";

type AnalyticsCopy = {
  title: string;
  description: string;
  accept: string;
  decline: string;
};

export const analyticsCopy: Record<Language, AnalyticsCopy> = {
  en: {
    title: "Analytics cookies",
    description:
      "If you agree, Google Analytics uses cookies to track page views, device type and how you use our tools, games and settings. We never send it your clues, letters or answers.",
    accept: "Accept",
    decline: "Decline",
  },
  es: {
    title: "Cookies de análisis",
    description:
      "Con tu permiso, Google Analytics usa cookies para saber qué páginas visitas, qué tipo de dispositivo usas y cómo utilizas las herramientas, los juegos y los ajustes. Nunca le enviamos tus pistas, letras ni respuestas.",
    accept: "Aceptar",
    decline: "Rechazar",
  },
  fr: {
    title: "Cookies de mesure d’audience",
    description:
      "Avec votre accord, Google Analytics utilise des cookies pour connaître les pages consultées, votre type d’appareil et votre utilisation des outils, des jeux et des réglages. Nous ne lui envoyons jamais vos indices, lettres ou réponses.",
    accept: "Accepter",
    decline: "Refuser",
  },
  de: {
    title: "Analyse-Cookies",
    description:
      "Mit deiner Zustimmung erfasst Google Analytics über Cookies, welche Seiten du besuchst, welchen Gerätetyp du nutzt und wie du Tools, Spiele und Einstellungen verwendest. Wir senden keine Rätselhinweise, Buchstaben oder Antworten an Google Analytics.",
    accept: "Akzeptieren",
    decline: "Ablehnen",
  },
  pt: {
    title: "Cookies de análise",
    description:
      "Com a tua autorização, o Google Analytics usa cookies para saber que páginas visitas, que tipo de dispositivo usas e como utilizas as ferramentas, os jogos e as definições. Nunca lhe enviamos as tuas pistas, letras ou respostas.",
    accept: "Aceitar",
    decline: "Recusar",
  },
  it: {
    title: "Cookie di analisi",
    description:
      "Con il tuo consenso, Google Analytics usa i cookie per sapere quali pagine visiti, che tipo di dispositivo usi e come utilizzi strumenti, giochi e impostazioni. Non gli inviamo mai le tue definizioni, lettere o risposte.",
    accept: "Accetta",
    decline: "Rifiuta",
  },
  nl: {
    title: "Analytische cookies",
    description:
      "Met je toestemming gebruikt Google Analytics cookies om te zien welke pagina’s je bezoekt, welk type apparaat je gebruikt en hoe je de hulpmiddelen, spellen en instellingen gebruikt. We sturen je aanwijzingen, letters of antwoorden nooit naar Google Analytics.",
    accept: "Accepteren",
    decline: "Weigeren",
  },
  ru: {
    title: "Файлы cookie для аналитики",
    description:
      "С вашего согласия Google Analytics использует файлы cookie, чтобы узнать, какие страницы вы посещаете, с какого устройства и как пользуетесь инструментами, играми и настройками. Мы не передаём в Google Analytics ваши вопросы кроссворда, буквы или ответы.",
    accept: "Принять",
    decline: "Отклонить",
  },
  ar: {
    title: "ملفات تعريف الارتباط للتحليلات",
    description:
      "بإذنك، تستخدم خدمة Google Analytics ملفات تعريف الارتباط لمعرفة الصفحات التي تزورها ونوع جهازك وكيفية استخدامك للأدوات والألعاب والإعدادات. لا نرسل إليها التلميحات أو الحروف أو الإجابات التي تدخلها أبداً.",
    accept: "قبول",
    decline: "رفض",
  },
  zh: {
    title: "分析型 Cookie",
    description:
      "经你同意，Google Analytics 会使用 Cookie 统计页面浏览量、设备类型以及工具、游戏和设置的使用情况。我们不会向 Google Analytics 发送你的线索、字母或答案。",
    accept: "接受",
    decline: "拒绝",
  },
  "zh-hant": {
    title: "分析用 Cookie",
    description:
      "經你同意，Google Analytics 會使用 Cookie 統計網頁瀏覽次數、裝置類型，以及工具、遊戲和設定的使用情況。我們不會將你的線索、字母或答案傳送給 Google Analytics。",
    accept: "接受",
    decline: "拒絕",
  },
};

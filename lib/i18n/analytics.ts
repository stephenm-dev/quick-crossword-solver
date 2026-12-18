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
      "With your permission, Google Analytics uses cookies to count page views and tell us which devices people use. We never send your clues or letters to Google Analytics.",
    accept: "Accept",
    decline: "Decline",
  },
  es: {
    title: "Cookies de análisis",
    description:
      "Con tu permiso, Google Analytics usa cookies para contar las visitas a cada página y saber qué dispositivos se usan. Nunca enviamos tus pistas ni tus letras a Google Analytics.",
    accept: "Aceptar",
    decline: "Rechazar",
  },
  fr: {
    title: "Cookies de mesure d’audience",
    description:
      "Avec votre accord, Google Analytics utilise des cookies pour compter les pages vues et identifier les types d’appareils utilisés. Nous ne lui transmettons jamais vos indices ni vos lettres.",
    accept: "Accepter",
    decline: "Refuser",
  },
  de: {
    title: "Analyse-Cookies",
    description:
      "Mit deiner Zustimmung verwendet Google Analytics Cookies, um Seitenaufrufe zu zählen und Gerätetypen zu erfassen. Wir senden deine Rätselhinweise und Buchstaben nie an Google Analytics.",
    accept: "Akzeptieren",
    decline: "Ablehnen",
  },
  pt: {
    title: "Cookies de análise",
    description:
      "Com a tua autorização, o Google Analytics usa cookies para contar as visitas a cada página e identificar os tipos de dispositivos usados. Nunca enviamos as tuas pistas ou letras para o Google Analytics.",
    accept: "Aceitar",
    decline: "Recusar",
  },
  it: {
    title: "Cookie di analisi",
    description:
      "Con il tuo consenso, Google Analytics usa i cookie per contare le visualizzazioni delle pagine e rilevare i tipi di dispositivi usati. Non inviamo mai le tue definizioni o lettere a Google Analytics.",
    accept: "Accetta",
    decline: "Rifiuta",
  },
  nl: {
    title: "Analytische cookies",
    description:
      "Met je toestemming gebruikt Google Analytics cookies om paginaweergaven te tellen en te zien welke soorten apparaten bezoekers gebruiken. We sturen je aanwijzingen en letters nooit naar Google Analytics.",
    accept: "Accepteren",
    decline: "Weigeren",
  },
  ru: {
    title: "Файлы cookie для аналитики",
    description:
      "С вашего согласия Google Analytics использует файлы cookie для подсчёта просмотров страниц и определения типов устройств. Мы никогда не передаём в Google Analytics ваши вопросы кроссворда и буквы.",
    accept: "Принять",
    decline: "Отклонить",
  },
  ar: {
    title: "ملفات تعريف الارتباط للتحليلات",
    description:
      "بإذنك، تستخدم خدمة Google Analytics ملفات تعريف الارتباط لحساب عدد مشاهدات الصفحات ومعرفة أنواع أجهزة الزوّار. لا نرسل التلميحات أو الحروف التي تدخلها إلى هذه الخدمة أبداً.",
    accept: "قبول",
    decline: "رفض",
  },
  zh: {
    title: "分析型 Cookie",
    description:
      "经你同意，Google Analytics 会使用 Cookie 统计页面浏览量和访客使用的设备类型。我们不会向 Google Analytics 发送你输入的线索或字母。",
    accept: "接受",
    decline: "拒绝",
  },
  "zh-hant": {
    title: "分析用 Cookie",
    description:
      "經你同意，Google Analytics 會使用 Cookie 統計網頁瀏覽次數和訪客使用的裝置類型。我們不會將你輸入的線索或字母傳送給 Google Analytics。",
    accept: "接受",
    decline: "拒絕",
  },
};

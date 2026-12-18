import type { Code } from "./locales";
import es from "./messages/es";
import fr from "./messages/fr";
import de from "./messages/de";
import pt from "./messages/pt";
import it from "./messages/it";
import nl from "./messages/nl";
import ru from "./messages/ru";
import ar from "./messages/ar";
import zh from "./messages/zh";
import zhHant from "./messages/zh-hant";

// Locale pages load one translation set on the server. Client components
// receive the selected messages as props and import only this type.
export type Messages = {
  language: string;
  menu: string;
  close: string;
  skip: string;
  dark: string;
  light: string;
  large: string;

  navCrossword: string;
  navTools: string;
  navWordSolvers: string;
  navCrosswordSolvers: string;
  navGames: string;
  navGuides: string;
  navWheel: string;
  navCryptic: string;
  navCodeword: string;
  navMini: string;
  navWeekly: string;
  navSynonyms: string;
  navRhymes: string;
  navLists: string;
  navClues: string;
  navAbbreviations: string;
  navCommon: string;
  navHowTo: string;
  navTips: string;
  navIndicators: string;
  navAnagram: string;
  crossword: string;
  anagram: string;
  finder: string;
  daily: string;
  saved: string;

  englishTools: string;
  sources: string;
  privacy: string;
  cookies: string;
  terms: string;
  english: string;

  crosswordIntro: string;
  anagramIntro: string;
  finderIntro: string;
  dailyIntro: string;
  savedIntro: string;

  clue: string;
  optional: string;
  length: string;
  any: string;
  known: string;
  tile: string;

  unknown: string;
  clear: string;
  reset: string;
  submit: string;
  examples: string;
  letters: string;

  starts: string;
  ends: string;
  contains: string;
  excludes: string;
  required: string;
  available: string;

  more: string;
  recent: string;
  forget: string;
  remember: string;

  results: string;
  loading: string;
  error: string;
  invalid: string;
  noResults: string;
  empty: string;

  sort: string;
  best: string;
  alphabet: string;
  longest: string;
  clueMatch: string;
  lettersOnly: string;
  exact: string;
  shorter: string;

  save: string;
  remove: string;
  copy: string;
  copied: string;
  previous: string;
  next: string;

  check: string;
  hint: string;
  revealLetter: string;
  reveal: string;
  confirmReveal: string;
  keepPlaying: string;
  solved: string;
  retry: string;

  streak: string;
  nextPuzzle: string;
  share: string;
  revealed: string;

  help: string;
  coverage: string;
  data: string;
  otherLanguages: string;

  lengthMinus: string;
  lengthPlus: string;

  spelling: string;
  british: string;
  american: string;
  dailyLink: string;
  languageInfo: string;
  exampleShade: string;
  exampleHappy: string;
  exampleDessert: string;
  translate: string;
  languagePack: string;
  translating: string;
  translationFailed: string;
  machineTranslation: string;
  noScript: string;
  privacySettings: string;
  offline: string;
  historyClear: string;
  copyFailed: string;
  historyChoice: string;

  displaySettings: string;
  display: string;
  largeInfo: string;
  offlineInfo: string;
  removeFiles: string;
  downloadFiles: string;
  developmentOffline: string;
  unsupportedOffline: string;
  addHome: string;
  installApp: string;
  installInfo: string;
  removingFiles: string;
  savingFiles: string;
  filesRemoved: string;
  filesReady: string;
  offlineError: string;
  installFailed: string;
  historyInfo: string;
  shareMetrics: string;
  metricsInfo: string;
  adChoices: string;
  adsOff: string;
  cookieDetails: string;
  saveError: string;
  saveChoices: string;
};

const messages = {
  es,
  fr,
  de,
  pt,
  it,
  nl,
  ru,
  ar,
  zh,
  "zh-hant": zhHant,
} satisfies Record<Code, Messages>;

export function getMessages(code: string): Messages {
  if (!Object.hasOwn(messages, code)) throw new RangeError("Unknown language");
  return messages[code as keyof typeof messages];
}

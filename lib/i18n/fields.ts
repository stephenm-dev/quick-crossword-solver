import type { Code, Language } from "./locales";

import { letterCount } from "./results";
export { letterCount };

type Fields = {
  checkLength: string;
  invalidLength: string;
  invalidRack: string;
  need: string;
  noFilters: string;
  invalidPattern: string;
  double: string;
  noVowels: string;
  pattern: string;
  finderTip: string;
  resume: string;
  discard: string;
  includeOriginal: string;
  original: string;
  answers: string;
  anagrams: string;
  single: string;
  split: string;
  lengths: string;
  conflict: (clue: number, pattern: number) => string;
  useLength: string;
  keep: string;
  divided: (groups: string) => string;
  allLengths: string;
  hints: string;
  blank: string;
  blankTip: string;
  removeCross: string;
  addCross: string;
  cross: string;
  crossTip: string;
  transfer: string;
  relax: string;
  clearOne: string;
  anyLength: string;
  tryAnagram: (letters: string) => string;
  cryptic: string;
  best: string;
  first: string;
  showHint: string;
  show: string;
  check: string;
};

export function fieldCopy(code: Language) {
  return code === "en" ? undefined : translations[code];
}

const translations: Record<Code, Fields> = {
  es: {
    checkLength: "Revisa las longitudes y las letras cruzadas.",
    invalidLength:
      "Usa (6), (3,5) o (6-2-3). La respuesta debe tener entre 2 y 20 letras.",
    invalidRack: "Escribe entre 2 y 20 letras, con un máximo de dos comodines.",
    need: "Faltan letras para esa longitud. Añade letras o un comodín.",
    noFilters: "Escribe algunas letras o elige una longitud.",
    invalidPattern:
      "Usa un carácter por casilla, incluido cada ?. Revisa la longitud.",
    double: "Letras dobles",
    noVowels: "Sin vocales",
    pattern: "Patrón",
    finderTip:
      "Usa ? por cada letra desconocida. Deben aparecer todas las letras obligatorias. Si añades otras letras, solo se usarán las de ambos grupos.",
    resume: "Continuar",
    discard: "Descartar",
    includeOriginal: "Incluir la palabra original",
    original: "Palabra original",
    answers: "Buscar respuestas",
    anagrams: "Buscar anagramas",
    single: "Una palabra",
    split: "Separar palabras",
    lengths: "Longitud de cada palabra",
    conflict: (a, b) => `La pista pide ${a} letras. Tu patrón tiene ${b}.`,
    useLength: "Usar la longitud de la pista y borrar las letras",
    keep: "Conservar mis letras",
    divided: (g) =>
      `Respuesta en grupos de ${g}. Deja vacías las casillas desconocidas.`,
    allLengths:
      "Se buscan todas las longitudes. Añade (5) para buscar cinco letras.",
    hints: "Solo pistas",
    blank: "Añadir comodín",
    blankTip:
      "Puedes usar hasta dos signos de interrogación (?). Cada uno sustituye a una letra.",
    removeCross: "Quitar letras cruzadas",
    addCross: "Añadir letras cruzadas",
    cross: "Letras cruzadas del anagrama",
    crossTip: "Estas posiciones deben coincidir con las letras que tienes.",
    transfer: "Usar los cruces en el solucionador de anagramas",
    relax:
      "Cada uno de estos cambios da resultados. Revisa el cruce en la cuadrícula.",
    clearOne: "Borrar la letra",
    anyLength: "Buscar la pista sin limitar la longitud",
    tryAnagram: (s) => `Probar ${s} como anagrama`,
    cryptic: "Explorar juegos de palabras crípticos (en inglés)",
    best: "Mejor coincidencia con la pista",
    first: "Primera coincidencia por letras",
    showHint: "Ver una pista del diccionario",
    show: "Mostrar respuestas",
    check:
      "Las pistas se basan en la primera sugerencia. Comprueba cada letra en la cuadrícula.",
  },
  fr: {
    checkLength: "Vérifiez les longueurs et les lettres aux croisements.",
    invalidLength:
      "Utilisez (6), (3,5) ou (6-2-3). La réponse doit compter de 2 à 20 lettres.",
    invalidRack: "Saisissez de 2 à 20 lettres, avec deux jokers au maximum.",
    need: "Il manque des lettres pour cette longueur. Ajoutez des lettres ou un joker.",
    noFilters: "Saisissez des lettres ou choisissez une longueur.",
    invalidPattern:
      "Comptez un caractère par case, y compris chaque ?. Vérifiez la longueur.",
    double: "Lettres doubles",
    noVowels: "Sans voyelles",
    pattern: "Modèle",
    finderTip:
      "Utilisez ? pour chaque lettre inconnue. Toutes les lettres obligatoires doivent figurer dans le mot. Si vous ajoutez d’autres lettres, seules celles des deux groupes seront utilisées.",
    resume: "Reprendre",
    discard: "Ignorer",
    includeOriginal: "Inclure le mot d’origine",
    original: "Mot d’origine",
    answers: "Trouver les réponses",
    anagrams: "Trouver des anagrammes",
    single: "Un seul mot",
    split: "Plusieurs mots",
    lengths: "Longueur de chaque mot",
    conflict: (a, b) =>
      `La définition indique ${a} lettres. Votre modèle en compte ${b}.`,
    useLength: "Appliquer la longueur indiquée et effacer les lettres",
    keep: "Garder mes lettres",
    divided: (g) =>
      `Réponse en groupes de ${g}. Laissez vides les cases inconnues.`,
    allLengths:
      "Toutes les longueurs sont admises. Ajoutez (5) pour limiter la recherche à cinq lettres.",
    hints: "Indices seuls",
    blank: "Ajouter un joker",
    blankTip:
      "Utilisez jusqu’à deux points d’interrogation (?). Chacun remplace une lettre.",
    removeCross: "Retirer les lettres croisées",
    addCross: "Ajouter des lettres croisées",
    cross: "Lettres croisées de l’anagramme",
    crossTip: "Ces positions doivent correspondre aux lettres disponibles.",
    transfer: "Utiliser les croisements dans l’outil d’anagrammes",
    relax:
      "Chacune de ces modifications donne un résultat. Vérifiez le croisement dans votre grille.",
    clearOne: "Effacer la lettre",
    anyLength: "Chercher la définition sans limite de longueur",
    tryAnagram: (s) => `Essayer une anagramme de ${s}`,
    cryptic: "Examiner les jeux de mots cryptiques (en anglais)",
    best: "Meilleure réponse à la définition",
    first: "Premier mot correspondant aux lettres",
    showHint: "Voir un indice du dictionnaire",
    show: "Afficher les réponses",
    check:
      "Les indices concernent la première suggestion. Vérifiez chaque lettre dans votre grille.",
  },
  de: {
    checkLength: "Prüfe die Wortlängen und die Buchstaben an den Kreuzungen.",
    invalidLength:
      "Nutze (6), (3,5) oder (6-2-3). Insgesamt sind 2 bis 20 Buchstaben möglich.",
    invalidRack: "Gib 2 bis 20 Buchstaben mit höchstens zwei Jokern ein.",
    need: "Für diese Länge fehlen Buchstaben. Ergänze Buchstaben oder einen Joker.",
    noFilters: "Gib Buchstaben ein oder wähle eine Wortlänge.",
    invalidPattern:
      "Nutze pro Feld ein Zeichen, auch für jedes ?. Prüfe die Wortlänge.",
    double: "Doppelte Buchstaben",
    noVowels: "Ohne Vokale",
    pattern: "Buchstabenmuster",
    finderTip:
      "Setze ? für jeden unbekannten Buchstaben ein. Alle Pflichtbuchstaben müssen vorkommen. Mit weiteren Buchstaben beschränkst du die Auswahl auf beide Gruppen zusammen.",
    resume: "Weiterlösen",
    discard: "Verwerfen",
    includeOriginal: "Ausgangswort einschließen",
    original: "Ausgangswort",
    answers: "Lösungen finden",
    anagrams: "Anagramme finden",
    single: "Ein Wort",
    split: "Mehrere Wörter",
    lengths: "Wortlängen",
    conflict: (a, b) =>
      `Die Frage verlangt ${a} Buchstaben. Dein Muster hat ${b}.`,
    useLength: "Länge übernehmen und Buchstaben löschen",
    keep: "Meine Buchstaben behalten",
    divided: (g) =>
      `Aufteilung in ${g} Buchstaben. Lass unbekannte Felder leer.`,
    allLengths:
      "Alle Wortlängen sind möglich. Mit (5) suchst du nur nach fünf Buchstaben.",
    hints: "Nur Tipps",
    blank: "Joker hinzufügen",
    blankTip:
      "Du kannst bis zu zwei Fragezeichen (?) einsetzen. Jedes ersetzt einen Buchstaben.",
    removeCross: "Kreuzende Buchstaben entfernen",
    addCross: "Kreuzende Buchstaben hinzufügen",
    cross: "Kreuzende Buchstaben im Anagramm",
    crossTip:
      "Für diese Stellen brauchst du die passenden Buchstaben in deiner Auswahl.",
    transfer: "Kreuzende Buchstaben im Anagramm-Löser verwenden",
    relax:
      "Jede dieser Änderungen ergibt Treffer. Prüfe die Kreuzung im Rätsel.",
    clearOne: "Buchstaben löschen an Stelle",
    anyLength: "Frage mit beliebiger Wortlänge suchen",
    tryAnagram: (s) => `${s} als Anagramm versuchen`,
    cryptic: "Kryptische Wortspiele prüfen (auf Englisch)",
    best: "Bester Treffer zur Frage",
    first: "Erster Treffer zum Buchstabenmuster",
    showHint: "Wörterbuchhinweis anzeigen",
    show: "Lösungen anzeigen",
    check:
      "Die Tipps beziehen sich auf den ersten Vorschlag. Prüfe jeden Buchstaben im Rätsel.",
  },
  pt: {
    checkLength: "Confira o número de letras e os cruzamentos.",
    invalidLength:
      "Use (6), (3,5) ou (6-2-3). A resposta deve ter entre 2 e 20 letras.",
    invalidRack: "Digite de 2 a 20 letras, com no máximo dois curingas.",
    need: "Faltam letras para esse tamanho. Adicione letras ou um curinga.",
    noFilters: "Digite algumas letras ou escolha o número de letras.",
    invalidPattern:
      "Use um caractere por casa, incluindo cada ?. Confira o número de letras.",
    double: "Letras duplas",
    noVowels: "Sem vogais",
    pattern: "Padrão",
    finderTip:
      "Use ? para cada letra desconhecida. Todas as letras obrigatórias devem aparecer. Se adicionar outras letras, só serão usadas as letras desses dois grupos.",
    resume: "Continuar",
    discard: "Descartar",
    includeOriginal: "Incluir a palavra original",
    original: "Palavra original",
    answers: "Buscar respostas",
    anagrams: "Buscar anagramas",
    single: "Uma palavra",
    split: "Várias palavras",
    lengths: "Letras por palavra",
    conflict: (a, b) => `A pista pede ${a} letras. Seu padrão tem ${b}.`,
    useLength: "Usar o tamanho indicado e limpar as letras",
    keep: "Manter minhas letras",
    divided: (g) =>
      `Resposta em grupos de ${g}. Deixe as casas desconhecidas em branco.`,
    allLengths:
      "A busca inclui todos os tamanhos. Adicione (5) para limitar a cinco letras.",
    hints: "Só dicas",
    blank: "Adicionar curinga",
    blankTip:
      "Use até dois pontos de interrogação (?). Cada um substitui uma letra.",
    removeCross: "Remover letras cruzadas",
    addCross: "Adicionar letras cruzadas",
    cross: "Letras cruzadas do anagrama",
    crossTip: "Essas posições devem corresponder às letras disponíveis.",
    transfer: "Usar cruzamentos no solucionador de anagramas",
    relax:
      "Cada alteração a seguir gera resultados. Confira o cruzamento na grade.",
    clearOne: "Apagar a letra",
    anyLength: "Buscar a pista com qualquer número de letras",
    tryAnagram: (s) => `Testar ${s} como anagrama`,
    cryptic: "Verificar jogos de palavras enigmáticos (em inglês)",
    best: "Melhor resposta para a pista",
    first: "Primeira palavra com essas letras",
    showHint: "Mostrar uma dica do dicionário",
    show: "Mostrar respostas",
    check:
      "As dicas se referem à primeira sugestão. Confira cada letra na grade.",
  },
  it: {
    checkLength: "Controlla le lunghezze e le lettere degli incroci.",
    invalidLength:
      "Usa (6), (3,5) o (6-2-3). La risposta deve avere da 2 a 20 lettere.",
    invalidRack: "Inserisci da 2 a 20 lettere, con al massimo due jolly.",
    need: "Mancano lettere per questa lunghezza. Aggiungi lettere o un jolly.",
    noFilters: "Inserisci alcune lettere o scegli una lunghezza.",
    invalidPattern:
      "Usa un carattere per casella, compreso ogni ?. Controlla la lunghezza.",
    double: "Lettere doppie",
    noVowels: "Senza vocali",
    pattern: "Schema",
    finderTip:
      "Usa ? per ogni lettera sconosciuta. Le lettere obbligatorie devono comparire tutte. Se ne aggiungi altre, si useranno solo le lettere dei due gruppi.",
    resume: "Riprendi",
    discard: "Scarta",
    includeOriginal: "Includi la parola originale",
    original: "Parola originale",
    answers: "Trova soluzioni",
    anagrams: "Trova anagrammi",
    single: "Una parola",
    split: "Più parole",
    lengths: "Lunghezza delle parole",
    conflict: (a, b) =>
      `La definizione richiede ${a} lettere. Lo schema ne ha ${b}.`,
    useLength: "Usa la lunghezza indicata e cancella le lettere",
    keep: "Mantieni le mie lettere",
    divided: (g) =>
      `Risposta in gruppi di ${g}. Lascia vuote le caselle sconosciute.`,
    allLengths:
      "La ricerca include tutte le lunghezze. Aggiungi (5) per limitarla a cinque lettere.",
    hints: "Solo indizi",
    blank: "Aggiungi jolly",
    blankTip:
      "Puoi usare fino a due punti interrogativi (?). Ciascuno sostituisce una lettera.",
    removeCross: "Rimuovi le lettere degli incroci",
    addCross: "Aggiungi le lettere degli incroci",
    cross: "Lettere degli incroci dell’anagramma",
    crossTip:
      "Le lettere in queste posizioni devono essere tra quelle disponibili.",
    transfer: "Usa gli incroci nel risolutore di anagrammi",
    relax:
      "Ciascuna di queste modifiche dà risultati. Controlla l’incrocio nella griglia.",
    clearOne: "Cancella la lettera",
    anyLength: "Cerca la definizione senza limiti di lunghezza",
    tryAnagram: (s) => `Prova un anagramma di ${s}`,
    cryptic: "Verifica i giochi di parole criptici (in inglese)",
    best: "Migliore risposta alla definizione",
    first: "Prima corrispondenza per lettere",
    showHint: "Mostra un indizio del dizionario",
    show: "Mostra le soluzioni",
    check:
      "Gli indizi riguardano il primo suggerimento. Controlla ogni lettera nella griglia.",
  },
  nl: {
    checkLength: "Controleer de woordlengtes en kruisletters.",
    invalidLength:
      "Gebruik (6), (3,5) of (6-2-3). Het antwoord moet in totaal 2 tot 20 letters tellen.",
    invalidRack: "Vul 2 tot 20 letters in, met maximaal twee jokers.",
    need: "Je hebt te weinig letters voor die lengte. Voeg letters of een joker toe.",
    noFilters: "Vul letters in of kies een woordlengte.",
    invalidPattern:
      "Gebruik één teken per vakje, ook voor elk vraagteken. Controleer de woordlengte.",
    double: "Dubbele letters",
    noVowels: "Geen klinkers",
    pattern: "Patroon",
    finderTip:
      "Gebruik ? voor elke onbekende letter. Alle verplichte letters moeten voorkomen. Als je andere letters toevoegt, zoekt de tool alleen met de letters uit beide groepen.",
    resume: "Verder puzzelen",
    discard: "Verwijderen",
    includeOriginal: "Oorspronkelijk woord opnemen",
    original: "Oorspronkelijk woord",
    answers: "Antwoorden zoeken",
    anagrams: "Anagrammen zoeken",
    single: "Eén woord",
    split: "Woorden splitsen",
    lengths: "Woordlengtes",
    conflict: (a, b) =>
      `De omschrijving vraagt om ${a} letters. Je patroon heeft er ${b}.`,
    useLength: "Aangegeven lengte gebruiken en letters wissen",
    keep: "Mijn letters behouden",
    divided: (g) => `Antwoord in groepen van ${g}. Laat onbekende vakjes leeg.`,
    allLengths:
      "Alle woordlengtes tellen mee. Voeg (5) toe om alleen op vijf letters te zoeken.",
    hints: "Alleen hints",
    blank: "Joker toevoegen",
    blankTip:
      "Je kunt maximaal twee vraagtekens (?) gebruiken. Elk vraagteken vervangt één letter.",
    removeCross: "Kruisletters verwijderen",
    addCross: "Kruisletters toevoegen",
    cross: "Kruisletters van het anagram",
    crossTip: "De letters op deze plekken moeten in je lettervoorraad zitten.",
    transfer: "Kruisletters gebruiken in de anagrammenzoeker",
    relax:
      "Elk van deze wijzigingen levert een resultaat op. Controleer de kruisletter in je puzzel.",
    clearOne: "Wis letter",
    anyLength: "Omschrijving zoeken zonder vaste lengte",
    tryAnagram: (s) => `Probeer ${s} als anagram`,
    cryptic: "Zoek naar cryptische woordspelingen (Engels)",
    best: "Beste antwoord op de omschrijving",
    first: "Eerste woord met deze letters",
    showHint: "Toon een woordenboekhint",
    show: "Antwoorden tonen",
    check:
      "De hints horen bij de eerste suggestie. Controleer elke letter in je puzzel.",
  },
  ru: {
    checkLength: "Проверьте длину слов и буквы на пересечениях.",
    invalidLength:
      "Используйте запись (6), (3,5) или (6-2-3). Всего в ответе должно быть от 2 до 20 букв.",
    invalidRack:
      "Введите от 2 до 20 букв. Можно использовать до двух знаков вопроса.",
    need: "Не хватает букв для ответа такой длины. Добавьте буквы или знак вопроса.",
    noFilters: "Введите буквы или выберите длину слова.",
    invalidPattern:
      "Каждая клетка обозначается одним символом, включая знаки вопроса. Проверьте длину.",
    double: "Удвоенные буквы",
    noVowels: "Без гласных",
    pattern: "Шаблон",
    finderTip:
      "Замените каждую неизвестную букву знаком ?. Все обязательные буквы должны входить в слово. Если добавить другие буквы, будут использоваться только буквы из этих двух групп.",
    resume: "Продолжить",
    discard: "Удалить",
    includeOriginal: "Включить исходное слово",
    original: "Исходное слово",
    answers: "Найти ответы",
    anagrams: "Найти анаграммы",
    single: "Одно слово",
    split: "Разбить на слова",
    lengths: "Длина слов",
    conflict: (a, b) =>
      `По условию нужно ${letterCount("ru", a)}. В шаблоне — ${letterCount("ru", b)}.`,
    useLength: "Принять длину из вопроса и стереть буквы",
    keep: "Сохранить мои буквы",
    divided: (g) =>
      `Группы букв в ответе — ${g}. Оставьте пустыми клетки с неизвестными буквами.`,
    allLengths:
      "Поиск по всем длинам. Добавьте (5), чтобы найти слова из пяти букв.",
    hints: "Только подсказки",
    blank: "Добавить пропуск",
    blankTip:
      "Можно ввести до двух знаков вопроса (?). Каждый заменяет одну букву.",
    removeCross: "Убрать буквы на пересечениях",
    addCross: "Добавить буквы на пересечениях",
    cross: "Буквы на пересечениях анаграммы",
    crossTip: "Буквы на этих местах должны быть в вашем наборе.",
    transfer: "Использовать пересечения в поиске анаграмм",
    relax: "Каждое изменение даёт результат. Проверьте букву на пересечении.",
    clearOne: "Стереть букву №",
    anyLength: "Искать по вопросу без ограничения длины",
    tryAnagram: (s) => `Составить анаграмму из ${s}`,
    cryptic: "Проверить игру слов (на английском)",
    best: "Лучшее совпадение по вопросу",
    first: "Первое совпадение по буквам",
    showHint: "Показать подсказку из словаря",
    show: "Показать ответы",
    check:
      "Подсказки относятся к первому варианту. Сверьте каждую букву с сеткой.",
  },
  ar: {
    checkLength: "راجع عدد الحروف وحروف التقاطع.",
    invalidLength:
      "استخدم صيغة مثل (6) أو (3,5) أو (6-2-3). يجب أن يكون مجموع الحروف بين 2 و20.",
    invalidRack: "أدخل من 2 إلى 20 حرفًا، مع علامتَي استفهام على الأكثر.",
    need: "الحروف لا تكفي لهذا الطول. أضف حروفًا أو علامة استفهام.",
    noFilters: "أدخل بعض الحروف أو اختر عدد الحروف.",
    invalidPattern:
      "ضع رمزًا واحدًا لكل خانة بما في ذلك علامات الاستفهام. راجع عدد الحروف.",
    double: "حروف متتالية متطابقة",
    noVowels: "بلا حروف علّة",
    pattern: "النمط",
    finderTip:
      "استخدم ? لكل حرف مجهول. يجب أن تظهر جميع الحروف المطلوبة. إذا أضفت حروفًا أخرى فسيقتصر البحث على حروف المجموعتين معًا.",
    resume: "متابعة الحل",
    discard: "تجاهل",
    includeOriginal: "تضمين الكلمة الأصلية",
    original: "الكلمة الأصلية",
    answers: "ابحث عن إجابات",
    anagrams: "أعد ترتيب الحروف",
    single: "كلمة واحدة",
    split: "قسّم إلى كلمات",
    lengths: "عدد حروف كل كلمة",
    conflict: (a, b) => `عدد الحروف في السؤال ${a} وفي النمط ${b}.`,
    useLength: "اعتمد عدد حروف السؤال وامسح الحروف",
    keep: "احتفظ بحروفي",
    divided: (g) =>
      `تقسيم حروف الإجابة هو \u2066${g}\u2069. اترك الخانات المجهولة فارغة.`,
    allLengths: "البحث يشمل كل الأطوال. أضف (5) للبحث عن كلمات من خمسة حروف.",
    hints: "تلميحات فقط",
    blank: "أضف خانة فارغة",
    blankTip:
      "يمكنك استخدام علامتَي استفهام (?) على الأكثر. كل علامة تحل محل حرف واحد.",
    removeCross: "إزالة حروف التقاطع",
    addCross: "إضافة حروف التقاطع",
    cross: "حروف التقاطع عند إعادة الترتيب",
    crossTip: "يجب أن تكون الحروف في هذه المواضع من الحروف المتاحة لديك.",
    transfer: "استخدم حروف التقاطع في أداة ترتيب الحروف",
    relax:
      "كل تغيير من التغييرات التالية يعطي نتيجة. راجع حرف التقاطع في الشبكة.",
    clearOne: "امسح الحرف رقم",
    anyLength: "ابحث عن السؤال دون تحديد عدد الحروف",
    tryAnagram: (s) => `جرّب إعادة ترتيب حروف ${s}`,
    cryptic: "تحقّق من التلاعب بالألفاظ (بالإنجليزية)",
    best: "أفضل تطابق مع السؤال",
    first: "أول تطابق مع الحروف",
    showHint: "اعرض تلميحًا من القاموس",
    show: "اعرض الإجابات",
    check: "تعتمد هذه التلميحات على الاقتراح الأول. راجع كل حرف في الشبكة.",
  },
  zh: {
    checkLength: "请检查单词长度和交叉字母。",
    invalidLength:
      "请使用 (6)、(3,5) 或 (6-2-3) 等格式。答案共需 2 至 20 个字母。",
    invalidRack: "请输入 2 至 20 个字母，最多可使用两个问号。",
    need: "字母数量不够。请添加字母或问号。",
    noFilters: "请输入字母或选择单词长度。",
    invalidPattern: "每格对应一个字符，问号也算在内。请检查单词长度。",
    double: "连续相同的字母",
    noVowels: "不含元音字母",
    pattern: "字母排列",
    finderTip:
      "每个未知字母用一个 ? 表示。必要字母须全部包含在单词中。如果还填了可选字母，结果将仅使用这两组字母。",
    resume: "继续解题",
    discard: "放弃",
    includeOriginal: "包含原单词",
    original: "原单词",
    answers: "查找答案",
    anagrams: "查找变位词",
    single: "单个单词",
    split: "拆分单词",
    lengths: "各单词的长度",
    conflict: (a, b) => `题目要求 ${a} 个字母，目前有 ${b} 格。`,
    useLength: "采用题目长度并清空字母",
    keep: "保留已填字母",
    divided: (g) => `答案按 ${g} 分组。未知字母请留空。`,
    allLengths: "当前不限长度。添加 (5) 即可只查找由五个字母组成的单词。",
    hints: "只看提示",
    blank: "添加空格",
    blankTip: "最多可输入两个问号 (?)，每个代表一个未知字母。",
    removeCross: "移除交叉字母",
    addCross: "添加交叉字母",
    cross: "变位词的交叉字母",
    crossTip: "这些位置的字母必须来自已输入的字母。",
    transfer: "在变位词工具中使用交叉字母",
    relax: "以下每种改动都能找到匹配的单词。请核对填字格中的交叉字母。",
    clearOne: "清空字母位置",
    anyLength: "不限长度，按题目搜索",
    tryAnagram: (s) => `尝试重排 ${s} 的字母`,
    cryptic: "检查隐义文字游戏（英文工具）",
    best: "与题目最匹配的答案",
    first: "首个字母匹配结果",
    showHint: "显示词典提示",
    show: "显示答案",
    check: "这些提示来自第一个推荐答案。请在填字格中逐一核对字母。",
  },
  "zh-hant": {
    checkLength: "請檢查單字長度和交叉字母。",
    invalidLength:
      "請使用 (6)、(3,5) 或 (6-2-3) 等格式。答案須有 2 至 20 個字母。",
    invalidRack: "請輸入 2 至 20 個字母，最多可用兩個問號。",
    need: "字母數量不足。請再加上字母或問號。",
    noFilters: "請輸入字母或選擇單字長度。",
    invalidPattern: "每格只能填一個字母或問號。請檢查單字長度。",
    double: "連續兩個相同的字母",
    noVowels: "不含母音字母",
    pattern: "字母排列",
    finderTip:
      "每個未知字母用一個 ? 表示。每個單字都須包含所有必填字母。若也填入其他可用字母，搜尋結果只會使用這兩組字母。",
    resume: "繼續解題",
    discard: "捨棄",
    includeOriginal: "包含原單字",
    original: "原單字",
    answers: "搜尋答案",
    anagrams: "搜尋重組單字",
    single: "單一單字",
    split: "分成多個單字",
    lengths: "各單字的長度",
    conflict: (a, b) => `線索指定 ${a} 個字母，目前有 ${b} 格。`,
    useLength: "依線索調整長度並清空字母",
    keep: "保留已填的字母",
    divided: (g) => `答案按 ${g} 分組。未知的字母請留空。`,
    allLengths: "目前不限長度。加上 (5) 即可只搜尋有五個字母的單字。",
    hints: "只看提示",
    blank: "加入空格",
    blankTip: "最多可輸入兩個問號（?），各代表一個未知字母。",
    removeCross: "移除交叉字母",
    addCross: "加入交叉字母",
    cross: "重組單字的交叉字母",
    crossTip: "這些位置的字母必須取自已輸入的字母。",
    transfer: "在字母重組工具中使用交叉字母",
    relax: "以下每項調整都能找到符合的單字。請核對填字格中的交叉字母。",
    clearOne: "清空這一格",
    anyLength: "不限長度，依線索搜尋",
    tryAnagram: (s) => `嘗試重組 ${s} 的字母`,
    cryptic: "分析隱晦線索的文字遊戲（英文工具）",
    best: "最符合線索的答案",
    first: "第一個符合字母的結果",
    showHint: "顯示字典提示",
    show: "顯示答案",
    check: "這些提示來自第一個建議答案。請逐一核對填字格中的字母。",
  },
};

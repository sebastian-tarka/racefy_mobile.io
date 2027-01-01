import type { AnnouncementData, AudioCoachLanguage, AudioCoachStyle } from '../../types/audioCoach';

// ─── Pluralization helpers ───────────────────────────────────────────────────

type PluralForms = {
  one: string; // nominative singular (n = 1)
  few?: string; // 2–4 (Slavic languages)
  many: string; // 5+ (also used as simple plural for non-Slavic)
};

/**
 * Returns the correct plural form for a given count.
 * Handles both simple (one/many) and Slavic (one/few/many) grammars.
 */
function plur(n: number, f: PluralForms): string {
  if (f.few !== undefined) {
    // Polish plural rule: 1 → one; 2-4 (not 12-14) → few; rest → many
    if (n === 1) return f.one;
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return f.few;
    return f.many;
  }
  return n === 1 ? f.one : f.many;
}

type LangTimeForms = { min: PluralForms; sec: PluralForms };

/** Genitive forms — used for "X minutes Y seconds" in pace context */
const PACE_FORMS: Record<AudioCoachLanguage, LangTimeForms> = {
  en: { min: { one: 'minute', many: 'minutes' }, sec: { one: 'second', many: 'seconds' } },
  pl: {
    min: { one: 'minuta', few: 'minuty', many: 'minut' },
    sec: { one: 'sekunda', few: 'sekundy', many: 'sekund' },
  },
  de: { min: { one: 'Minute', many: 'Minuten' }, sec: { one: 'Sekunde', many: 'Sekunden' } },
  fr: { min: { one: 'minute', many: 'minutes' }, sec: { one: 'seconde', many: 'secondes' } },
  es: { min: { one: 'minuto', many: 'minutos' }, sec: { one: 'segundo', many: 'segundos' } },
  it: { min: { one: 'minuto', many: 'minuti' }, sec: { one: 'secondo', many: 'secondi' } },
  pt: { min: { one: 'minuto', many: 'minutos' }, sec: { one: 'segundo', many: 'segundos' } },
};

/** Accusative/object forms — used for "X minutes faster" in delta context (Polish differs here) */
const DELTA_FORMS: Record<AudioCoachLanguage, LangTimeForms> = {
  ...PACE_FORMS,
  pl: {
    min: { one: 'minutę', few: 'minuty', many: 'minut' },
    sec: { one: 'sekundę', few: 'sekundy', many: 'sekund' },
  },
};

// ─── Kilometer forms per language ────────────────────────────────────────────

const KM_FORMS: Record<AudioCoachLanguage, PluralForms> = {
  en: { one: 'kilometer', many: 'kilometers' },
  pl: { one: 'kilometr', few: 'kilometry', many: 'kilometrów' },
  de: { one: 'Kilometer', many: 'Kilometer' },
  fr: { one: 'kilomètre', many: 'kilomètres' },
  es: { one: 'kilómetro', many: 'kilómetros' },
  it: { one: 'chilometro', many: 'chilometri' },
  pt: { one: 'quilómetro', many: 'quilómetros' },
};

/** "Half a kilometre" — digits would be read out as "zero point five". */
const HALF_KM: Record<AudioCoachLanguage, string> = {
  en: 'half a kilometer',
  pl: 'pół kilometra',
  de: 'ein halber Kilometer',
  fr: 'un demi-kilomètre',
  es: 'medio kilómetro',
  it: 'mezzo chilometro',
  pt: 'meio quilómetro',
};

/** Format km value with the form the language uses, whole or fractional. */
function formatKm(km: number, language: AudioCoachLanguage): string {
  const f = KM_FORMS[language] ?? KM_FORMS.en;
  if (Number.isInteger(km)) return `${km} ${plur(km, f)}`;
  if (km === 0.5) return HALF_KM[language] ?? HALF_KM.en;
  const digits = language === 'en' ? String(km) : String(km).replace('.', ',');
  if (language === 'pl') {
    if (km === 1.5) return 'półtora kilometra';
    return km % 1 === 0.5 ? `${Math.floor(km)} i pół kilometra` : `${digits} kilometra`;
  }
  // French and Portuguese keep the singular up to 2.
  const singular = km < 2 && (language === 'fr' || language === 'pt');
  return `${digits} ${singular ? f.one : f.many}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ─── Formatters ──────────────────────────────────────────────────────────────

/**
 * Format decimal pace (e.g. 5.5) to spoken text per language.
 * Avoids "5:30" which TTS reads as a clock time (e.g. "piąta trzydzieści" in Polish).
 *
 * Examples:
 *   pl, 5.5  → "5 minut 30 sekund"
 *   pl, 6.0  → "6 minut"
 *   en, 5.5  → "5 minutes 30 seconds"
 *   en, 1.25 → "1 minute 15 seconds"
 */
function formatPace(paceDecimal: number, language: AudioCoachLanguage = 'en'): string {
  const total = Math.round(paceDecimal * 60);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  const f = PACE_FORMS[language] ?? PACE_FORMS.en;

  if (seconds === 0) {
    return `${minutes} ${plur(minutes, f.min)}`;
  }
  return `${minutes} ${plur(minutes, f.min)} ${seconds} ${plur(seconds, f.sec)}`;
}

/**
 * Length of a split difference as spoken text. Avoids "1:30", which TTS reads
 * as a clock time. `pl, 90 → "1 minutę 30 sekund"`.
 */
function formatDuration(totalSeconds: number, language: AudioCoachLanguage): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const f = DELTA_FORMS[language] ?? DELTA_FORMS.en;
  const parts: string[] = [];
  if (mins > 0) parts.push(`${mins} ${plur(mins, f.min)}`);
  if (secs > 0) parts.push(`${secs} ${plur(secs, f.sec)}`);
  return parts.join(' ');
}

interface Style {
  /** Opening for a whole number of kilometres; fractions are always spoken in words. */
  km: (km: string) => string;
  /** What follows a distance spoken in words ("… done!"). Default: a full stop. */
  kmTail?: string;
  pace: (pace: string) => string;
  /** Encouragement after the pace. */
  cheer?: string;
  heartRate: (hr: number) => string;
  /** Comparison with the previous split; absent = the style never makes one. */
  faster?: (duration: string) => string;
  slower?: (duration: string) => string;
}

interface LanguagePack {
  /** The split equals the previous one. */
  unchanged: string;
  styles: Record<AudioCoachStyle, Style>;
}

const PACKS: Record<AudioCoachLanguage, LanguagePack> = {
  en: {
    unchanged: 'Pace unchanged.',
    styles: {
      neutral: {
        km: (km) => `${km}.`,
        pace: (p) => `Pace ${p} per kilometer.`,
        heartRate: (hr) => `Heart rate ${hr}.`,
        faster: (d) => `${d} faster.`,
        slower: (d) => `${d} slower.`,
      },
      motivational: {
        km: (km) => `${km} K done!`,
        kmTail: ' done!',
        pace: (p) => `You're running ${p} pace.`,
        cheer: 'Keep pushing!',
        heartRate: (hr) => `Heart at ${hr} BPM.`,
        faster: (d) => `You're getting faster, ${d} faster!`,
        slower: (d) => `Stay strong, ${d} slower.`,
      },
      coach: {
        km: (km) => `Kilometer ${km}.`,
        pace: (p) => `Pace ${p}.`,
        heartRate: (hr) => `Heart rate ${hr} beats per minute.`,
        faster: (d) => `Picking up speed, ${d} faster. Good work.`,
        slower: (d) => `Slowing down, ${d} slower. Try to maintain your pace.`,
      },
      minimal: {
        km: (km) => `${km} K.`,
        pace: (p) => `${p}.`,
        heartRate: (hr) => `${hr} BPM.`,
      },
    },
  },
  pl: {
    unchanged: 'Tempo bez zmian.',
    styles: {
      neutral: {
        km: (km) => `${km}.`,
        pace: (p) => `Tempo ${p} na kilometr.`,
        heartRate: (hr) => `Tętno ${hr}.`,
        faster: (d) => `${d} szybciej.`,
        slower: (d) => `${d} wolniej.`,
      },
      motivational: {
        km: (km) => `${km} km za tobą!`,
        kmTail: ' za tobą!',
        pace: (p) => `Tempo ${p}.`,
        cheer: 'Tak trzymaj!',
        heartRate: (hr) => `Tętno ${hr}.`,
        faster: (d) => `Przyspieszasz, ${d} szybciej!`,
        slower: (d) => `Nie poddawaj się, ${d} wolniej.`,
      },
      coach: {
        km: (km) => `Kilometr ${km}.`,
        pace: (p) => `Tempo ${p}.`,
        heartRate: (hr) => `Tętno ${hr} uderzeń na minutę.`,
        faster: (d) => `Przyspieszasz o ${d}. Dobrze.`,
        slower: (d) => `Zwalniasz o ${d}. Utrzymaj tempo.`,
      },
      minimal: {
        km: (km) => `${km} km.`,
        pace: (p) => `${p}.`,
        heartRate: (hr) => `${hr}.`,
      },
    },
  },
  de: {
    unchanged: 'Tempo unverändert.',
    styles: {
      neutral: {
        km: (km) => `${km}.`,
        pace: (p) => `Tempo ${p} pro Kilometer.`,
        heartRate: (hr) => `Herzfrequenz ${hr}.`,
        faster: (d) => `${d} schneller.`,
        slower: (d) => `${d} langsamer.`,
      },
      motivational: {
        km: (km) => `${km} km geschafft!`,
        kmTail: ' geschafft!',
        pace: (p) => `Tempo ${p}.`,
        cheer: 'Weiter so!',
        heartRate: (hr) => `Puls ${hr}.`,
        faster: (d) => `Du wirst schneller, ${d} schneller!`,
        slower: (d) => `Bleib dran, ${d} langsamer.`,
      },
      coach: {
        km: (km) => `Kilometer ${km}.`,
        pace: (p) => `Tempo ${p}.`,
        heartRate: (hr) => `Herzfrequenz ${hr} Schläge pro Minute.`,
        faster: (d) => `Tempo erhöht, ${d} schneller.`,
        slower: (d) => `Tempo verlangsamt, ${d} langsamer. Versuche das Tempo zu halten.`,
      },
      minimal: {
        km: (km) => `${km} km.`,
        pace: (p) => `${p}.`,
        heartRate: (hr) => `${hr}.`,
      },
    },
  },
  fr: {
    unchanged: 'Allure inchangée.',
    styles: {
      neutral: {
        km: (km) => `${km}.`,
        pace: (p) => `Allure ${p} par kilomètre.`,
        heartRate: (hr) => `Fréquence cardiaque ${hr}.`,
        faster: (d) => `${d} plus vite.`,
        slower: (d) => `${d} plus lent.`,
      },
      motivational: {
        km: (km) => `${km} km!`,
        kmTail: '!',
        pace: (p) => `Allure ${p}.`,
        cheer: 'Continue comme ça!',
        heartRate: (hr) => `Cœur à ${hr}.`,
        faster: (d) => `Tu accélères, ${d} plus vite!`,
        slower: (d) => `Tiens bon, ${d} plus lent.`,
      },
      coach: {
        km: (km) => `Kilomètre ${km}.`,
        pace: (p) => `Allure ${p}.`,
        heartRate: (hr) => `Fréquence cardiaque ${hr}.`,
        faster: (d) => `Accélération de ${d}.`,
        slower: (d) => `Ralentissement de ${d}. Maintenez votre allure.`,
      },
      minimal: {
        km: (km) => `${km} km.`,
        pace: (p) => `${p}.`,
        heartRate: (hr) => `${hr}.`,
      },
    },
  },
  es: {
    unchanged: 'Ritmo sin cambios.',
    styles: {
      neutral: {
        km: (km) => `${km}.`,
        pace: (p) => `Ritmo ${p} por kilómetro.`,
        heartRate: (hr) => `Frecuencia cardíaca ${hr}.`,
        faster: (d) => `${d} más rápido.`,
        slower: (d) => `${d} más lento.`,
      },
      motivational: {
        km: (km) => `¡${km} km!`,
        kmTail: '!',
        pace: (p) => `Ritmo ${p}.`,
        cheer: '¡Sigue así!',
        heartRate: (hr) => `Corazón a ${hr}.`,
        faster: (d) => `¡Estás acelerando, ${d} más rápido!`,
        slower: (d) => `Aguanta, ${d} más lento.`,
      },
      coach: {
        km: (km) => `Kilómetro ${km}.`,
        pace: (p) => `Ritmo ${p}.`,
        heartRate: (hr) => `Frecuencia cardíaca ${hr}.`,
        faster: (d) => `Acelerando, ${d} más rápido.`,
        slower: (d) => `Desacelerando, ${d} más lento. Mantén el ritmo.`,
      },
      minimal: {
        km: (km) => `${km} km.`,
        pace: (p) => `${p}.`,
        heartRate: (hr) => `${hr}.`,
      },
    },
  },
  it: {
    unchanged: 'Ritmo invariato.',
    styles: {
      neutral: {
        km: (km) => `${km}.`,
        pace: (p) => `Ritmo ${p} per chilometro.`,
        heartRate: (hr) => `Frequenza cardiaca ${hr}.`,
        faster: (d) => `${d} più veloce.`,
        slower: (d) => `${d} più lento.`,
      },
      motivational: {
        km: (km) => `${km} km!`,
        kmTail: '!',
        pace: (p) => `Ritmo ${p}.`,
        cheer: 'Continua così!',
        heartRate: (hr) => `Cuore a ${hr}.`,
        faster: (d) => `Stai accelerando, ${d} più veloce!`,
        slower: (d) => `Resisti, ${d} più lento.`,
      },
      coach: {
        km: (km) => `Chilometro ${km}.`,
        pace: (p) => `Ritmo ${p}.`,
        heartRate: (hr) => `Frequenza cardiaca ${hr}.`,
        faster: (d) => `Accelerazione di ${d}.`,
        slower: (d) => `Rallentamento di ${d}. Mantieni il ritmo.`,
      },
      minimal: {
        km: (km) => `${km} km.`,
        pace: (p) => `${p}.`,
        heartRate: (hr) => `${hr}.`,
      },
    },
  },
  pt: {
    unchanged: 'Ritmo inalterado.',
    styles: {
      neutral: {
        km: (km) => `${km}.`,
        pace: (p) => `Ritmo ${p} por quilómetro.`,
        heartRate: (hr) => `Frequência cardíaca ${hr}.`,
        faster: (d) => `${d} mais rápido.`,
        slower: (d) => `${d} mais lento.`,
      },
      motivational: {
        km: (km) => `${km} km!`,
        kmTail: '!',
        pace: (p) => `Ritmo ${p}.`,
        cheer: 'Continue assim!',
        heartRate: (hr) => `Coração a ${hr}.`,
        faster: (d) => `Você está acelerando, ${d} mais rápido!`,
        slower: (d) => `Aguente firme, ${d} mais lento.`,
      },
      coach: {
        km: (km) => `Quilómetro ${km}.`,
        pace: (p) => `Ritmo ${p}.`,
        heartRate: (hr) => `Frequência cardíaca ${hr}.`,
        faster: (d) => `Acelerando, ${d} mais rápido.`,
        slower: (d) => `Desacelerando, ${d} mais lento. Mantenha o ritmo.`,
      },
      minimal: {
        km: (km) => `${km} km.`,
        pace: (p) => `${p}.`,
        heartRate: (hr) => `${hr}.`,
      },
    },
  },
};

/**
 * Build announcement text based on language, style, and activity data.
 * Pace, heart rate and split delta are only included when provided (controlled
 * by the caller, based on what the log knows and on the tier).
 */
export function buildAnnouncementText(data: AnnouncementData): string {
  const language = PACKS[data.language] ? data.language : 'en';
  const pack = PACKS[language];
  const styleName = pack.styles[data.style] ? data.style : 'neutral';
  const style = pack.styles[styleName];

  const inWords = styleName === 'neutral' || !Number.isInteger(data.km);
  const parts = [
    inWords
      ? `${capitalize(formatKm(data.km, language))}${style.kmTail ?? '.'}`
      : style.km(String(data.km)),
  ];
  if (data.pace) parts.push(style.pace(formatPace(data.pace, language)));
  if (style.cheer) parts.push(style.cheer);
  if (data.heartRate) parts.push(style.heartRate(data.heartRate));
  if (data.splitDelta !== undefined && style.faster && style.slower) {
    const duration = formatDuration(Math.abs(data.splitDelta), language);
    if (data.splitDelta === 0) parts.push(pack.unchanged);
    else parts.push(data.splitDelta < 0 ? style.faster(duration) : style.slower(duration));
  }
  return parts.join(' ');
}

// ─── Start / End / Milestone announcements ──────────────────────────────────

const startTemplates: Record<AudioCoachLanguage, string> = {
  en: 'Run started. Good luck!',
  pl: 'Bieg rozpoczęty. Powodzenia!',
  de: 'Lauf gestartet. Viel Erfolg!',
  fr: 'Course démarrée. Bonne chance!',
  es: '¡Carrera iniciada! ¡Buena suerte!',
  it: 'Corsa iniziata. Buona fortuna!',
  pt: 'Corrida iniciada. Boa sorte!',
};

export function buildStartAnnouncement(language: AudioCoachLanguage): string {
  return startTemplates[language] || startTemplates.en;
}

const endTemplates: Record<AudioCoachLanguage, (km: string, pace: string) => string> = {
  en: (km, pace) => `Run complete. ${km}, average pace ${pace} per kilometer. Great job!`,
  pl: (km, pace) => `Bieg zakończony. ${km}, tempo średnie ${pace} na kilometr. Dobra robota!`,
  de: (km, pace) => `Lauf beendet. ${km}, Durchschnittstempo ${pace} pro Kilometer. Gut gemacht!`,
  fr: (km, pace) => `Course terminée. ${km}, allure moyenne ${pace} par kilomètre. Bien joué!`,
  es: (km, pace) => `¡Carrera completada! ${km}, ritmo medio ${pace} por kilómetro. ¡Buen trabajo!`,
  it: (km, pace) => `Corsa completata. ${km}, ritmo medio ${pace} per chilometro. Ottimo lavoro!`,
  pt: (km, pace) => `Corrida concluída. ${km}, ritmo médio ${pace} por quilómetro. Bom trabalho!`,
};

export function buildEndAnnouncement(
  language: AudioCoachLanguage,
  totalKm: number,
  avgPaceMinPerKm: number,
): string {
  const builder = endTemplates[language] || endTemplates.en;
  // Round km to 1 decimal
  const km = Math.round(totalKm * 10) / 10;
  return builder(capitalize(formatKm(km, language)), formatPace(avgPaceMinPerKm, language));
}

/** "Your first 5 kilometres" — whole-kilometre milestones. */
const FIRST_KM: Record<AudioCoachLanguage, (km: number) => string> = {
  en: (km) => `Your first ${km} K!`,
  pl: (km) => `To twoje pierwsze ${km} kilometrów!`,
  de: (km) => `Deine ersten ${km} Kilometer!`,
  fr: (km) => `Tes ${km} premiers kilomètres!`,
  es: (km) => `¡Tus primeros ${km} kilómetros!`,
  it: (km) => `I tuoi primi ${km} chilometri!`,
  pt: (km) => `Seus primeiros ${km} quilómetros!`,
};

const FIRST_HALF_MARATHON: Record<AudioCoachLanguage, string> = {
  en: 'Your first half marathon!',
  pl: 'To twój pierwszy półmaraton!',
  de: 'Dein erster Halbmarathon!',
  fr: 'Ton premier semi-marathon!',
  es: '¡Tu primera media maratón!',
  it: 'La tua prima mezza maratona!',
  pt: 'Sua primeira meia maratona!',
};

const FIRST_MARATHON: Record<AudioCoachLanguage, string> = {
  en: 'Your first marathon!',
  pl: 'To twój pierwszy maraton!',
  de: 'Dein erster Marathon!',
  fr: 'Ton premier marathon!',
  es: '¡Tu primer maratón!',
  it: 'La tua prima maratona!',
  pt: 'Sua primeira maratona!',
};

const CONGRATULATIONS: Record<AudioCoachLanguage, string> = {
  en: 'Congratulations!',
  pl: 'Gratulacje!',
  de: 'Herzlichen Glückwunsch!',
  fr: 'Félicitations!',
  es: '¡Felicidades!',
  it: 'Congratulazioni!',
  pt: 'Parabéns!',
};

/**
 * Build milestone announcement. Returns null if threshold is not a known milestone.
 * The API's thresholds are exact (21.097 km), so they are matched to 100 m.
 */
export function buildMilestoneAnnouncement(
  requested: AudioCoachLanguage,
  thresholdKm: number,
): string | null {
  const language = CONGRATULATIONS[requested] ? requested : 'en';
  const km = Math.round(thresholdKm * 10) / 10;
  let achievement: string;
  if (km === 21.1) achievement = FIRST_HALF_MARATHON[language];
  else if (km === 42.2) achievement = FIRST_MARATHON[language];
  else if ([5, 10, 15, 30].includes(km)) achievement = FIRST_KM[language](km);
  else return null;
  return `${CONGRATULATIONS[language]} ${achievement}`;
}

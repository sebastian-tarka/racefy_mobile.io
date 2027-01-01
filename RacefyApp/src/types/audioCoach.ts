// ============ AUDIO COACH ============

export type AudioCoachStyle = 'neutral' | 'motivational' | 'coach' | 'minimal';

/**
 * Voice ids of the API contract. The server decides which real voice stands
 * behind each one (Google Chirp 3: HD since 2027-01), so the app shows them by
 * character — see `settings.audioCoach.voices.*` — never by these names.
 */
export type AudioCoachVoice = 'alloy' | 'echo' | 'fable' | 'nova' | 'onyx' | 'shimmer';

export type AudioCoachLanguage = 'en' | 'pl' | 'de' | 'fr' | 'es' | 'it' | 'pt';

export interface AudioCoachSettings {
  enabled: boolean;
  language: AudioCoachLanguage;
  intervalKm: number;
  style: AudioCoachStyle;
  speechRate: number;
  speechPitch: number;
  useAiVoice: boolean;
  aiVoice: AudioCoachVoice;
  announceHeartRate: boolean;
  announceSplitDelta: boolean;
}

export const DEFAULT_AUDIO_COACH_SETTINGS: AudioCoachSettings = {
  enabled: false,
  language: 'en',
  intervalKm: 1,
  style: 'motivational',
  speechRate: 1.0,
  speechPitch: 1.0,
  useAiVoice: false,
  aiVoice: 'nova',
  announceHeartRate: false,
  announceSplitDelta: false,
};

// API request/response types

export interface SynthesizeRequest {
  text: string;
  voice: AudioCoachVoice;
  language: string; // full locale: 'pl-PL', 'en-US', …
  speech_rate?: number; // 0.5–2.0, 1.0 = the voice's natural pace
}

export interface SynthesizeResponse {
  audio_base64: string; // MP3
  model: string; // informational, e.g. 'chirp3-hd'
  voice: string;
  character_count: number;
  estimated_cost_usd: number;
}

/** `GET /audio-coach/plan-info` */
export interface AudioCoachPlanInfo {
  tier: 'free' | 'plus' | 'pro';
  canUseAiTts: boolean;
  /** Voices this plan may use. Empty on the free tier. */
  allowedVoices: AudioCoachVoice[];
  usedCharacters: number;
}

export interface AudioCoachServerSettings {
  enabled: boolean;
  language: string; // Server uses full locale: 'en-US', 'pl-PL', etc.
  interval_km: number;
  voice_style: AudioCoachStyle;
  speech_rate: number;
  speech_pitch: number;
  use_ai_voice: boolean;
  ai_voice: AudioCoachVoice;
  announce_heart_rate: boolean;
  announce_split_comparison: boolean;
}

// Announcement builder input
export interface AnnouncementData {
  language: AudioCoachLanguage;
  style: AudioCoachStyle;
  km: number;
  pace?: number; // min/km as decimal (e.g. 5.5 = 5:30); absent = not announced
  heartRate?: number;
  splitDelta?: number; // seconds faster/slower than previous km
}

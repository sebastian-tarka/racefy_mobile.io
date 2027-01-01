import type {
  AnnouncementData,
  AudioCoachLanguage,
  AudioCoachStyle,
} from '../../../types/audioCoach';
import {
  buildAnnouncementText,
  buildEndAnnouncement,
  buildMilestoneAnnouncement,
} from '../templates';

const LANGS: AudioCoachLanguage[] = ['en', 'pl', 'de', 'fr', 'es', 'it', 'pt'];
const STYLES: AudioCoachStyle[] = ['neutral', 'motivational', 'coach', 'minimal'];

const say = (data: Partial<AnnouncementData>) =>
  buildAnnouncementText({ language: 'pl', style: 'neutral', km: 3, pace: 5.5, ...data });

describe('pace', () => {
  it('rounds to whole seconds before splitting into minutes', () => {
    expect(say({ pace: 5.995 })).toContain('Tempo 6 minut na kilometr');
  });

  it('never says 60 seconds, in any language or style', () => {
    for (const language of LANGS) {
      for (const style of STYLES) {
        for (let s = 290; s <= 430; s += 0.25) {
          expect(say({ language, style, pace: s / 60 })).not.toMatch(/\b60 /);
        }
      }
    }
  });

  it.each([
    [1, '1 sekunda'],
    [2, '2 sekundy'],
    [5, '5 sekund'],
    [21, '21 sekund'],
    [22, '22 sekundy'],
  ])('declines %i seconds in Polish', (sec, text) => {
    expect(say({ pace: 5 + sec / 60 })).toContain(`5 minut ${text} na kilometr`);
  });

  it('leaves the pace sentence out when there is no pace', () => {
    expect(say({ pace: undefined })).toBe('3 kilometry.');
    for (const language of LANGS) {
      for (const style of STYLES) {
        expect(say({ language, style, pace: undefined })).not.toMatch(/undefined|NaN/);
      }
    }
  });
});

describe('kilometres', () => {
  it.each([
    [0.5, 'Pół kilometra.'],
    [1, '1 kilometr.'],
    [1.5, 'Półtora kilometra.'],
    [2, '2 kilometry.'],
    [2.5, '2 i pół kilometra.'],
    [5, '5 kilometrów.'],
    [7.3, '7,3 kilometra.'],
    [22, '22 kilometry.'],
  ])('says %s km in Polish', (km, text) => {
    expect(say({ km, pace: undefined })).toBe(text);
  });

  it('says half distances in words in every style', () => {
    for (const style of STYLES) {
      expect(say({ km: 1.5, style })).toMatch(/^Półtora kilometra/);
    }
    for (const language of LANGS) {
      for (const style of STYLES) expect(say({ km: 0.5, language, style })).not.toContain('0.5');
    }
  });

  it('uses a decimal comma outside English', () => {
    expect(say({ language: 'de', km: 1.5 })).toContain('1,5 Kilometer');
    expect(say({ language: 'fr', km: 1.5 })).toContain('1,5 kilomètre.');
    expect(say({ language: 'en', km: 1.5 })).toContain('1.5 kilometers');
  });
});

describe('split comparison', () => {
  it.each([
    [1, '1 sekundę wolniej'],
    [2, '2 sekundy wolniej'],
    [5, '5 sekund wolniej'],
    [21, '21 sekund wolniej'],
    [-22, '22 sekundy szybciej'],
    [-61, '1 minutę 1 sekundę szybciej'],
  ])('declines a %i s difference in Polish', (splitDelta, text) => {
    expect(say({ splitDelta })).toContain(text);
  });

  it('calls an equal split unchanged, not "0 seconds slower"', () => {
    for (const language of LANGS) {
      for (const style of STYLES) {
        expect(say({ language, style, splitDelta: 0 })).not.toMatch(/\b0 /);
      }
    }
    expect(say({ splitDelta: 0 })).toContain('Tempo bez zmian');
  });

  it('does not double the comparison in the coach style', () => {
    expect(say({ style: 'coach', splitDelta: -1 })).toContain('Przyspieszasz o 1 sekundę.');
    expect(say({ style: 'coach', splitDelta: 5 })).toContain('Zwalniasz o 5 sekund.');
  });
});

describe('end of the run', () => {
  it('presents the pace as a pace, not as the time of the run', () => {
    expect(buildEndAnnouncement('en', 5.02, 5.5)).toBe(
      'Run complete. 5 kilometers, average pace 5 minutes 30 seconds per kilometer. Great job!',
    );
    expect(buildEndAnnouncement('pl', 7.3, 5.5)).toContain('7,3 kilometra, tempo średnie');
  });
});

describe('milestones', () => {
  it('matches the thresholds the API sends (metres / 1000)', () => {
    for (const language of LANGS) {
      for (const km of [5, 10, 15, 21.097, 30, 42.195]) {
        expect(buildMilestoneAnnouncement(language, km)).toBeTruthy();
      }
    }
    expect(buildMilestoneAnnouncement('pl', 7)).toBeNull();
  });

  it('is grammatical and gender-neutral in Polish', () => {
    expect(buildMilestoneAnnouncement('pl', 5)).toBe('Gratulacje! To twoje pierwsze 5 kilometrów!');
    expect(buildMilestoneAnnouncement('pl', 21.097)).toBe(
      'Gratulacje! To twój pierwszy półmaraton!',
    );
  });
});

import { fetchPlanInfo } from '../api';
import { api } from '../../api';

jest.mock('../../logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('../../api', () => ({
  api: { request: jest.fn(), requestWithoutTimers: jest.fn() },
}));

const request = (api as unknown as { request: jest.Mock }).request;

describe('fetchPlanInfo', () => {
  beforeEach(() => jest.clearAllMocks());

  it("reads the plan, its voices and this month's usage", async () => {
    request.mockResolvedValue({
      plan: 'plus',
      can_use_ai_tts: true,
      allowed_voices: ['alloy', 'nova', 'echo'],
      tts_model: 'chirp3-hd',
      monthly_usage: { requests: 42, characters: 3810, cost_usd: 0.1143 },
      monthly_cost_limit: 10,
    });

    await expect(fetchPlanInfo()).resolves.toEqual({
      tier: 'plus',
      canUseAiTts: true,
      allowedVoices: ['alloy', 'echo', 'nova'],
      usedCharacters: 3810,
    });
    expect(request).toHaveBeenCalledWith('/audio-coach/plan-info');
  });

  it('gives the free tier no voices', async () => {
    request.mockResolvedValue({
      plan: 'free',
      can_use_ai_tts: false,
      allowed_voices: [],
      tts_model: null,
      monthly_usage: { requests: 0, characters: 0, cost_usd: 0 },
    });

    await expect(fetchPlanInfo()).resolves.toEqual({
      tier: 'free',
      canUseAiTts: false,
      allowedVoices: [],
      usedCharacters: 0,
    });
  });

  it('drops voice ids this build cannot label', async () => {
    request.mockResolvedValue({
      plan: 'pro',
      can_use_ai_tts: true,
      allowed_voices: ['nova', 'brand-new'],
    });

    const info = await fetchPlanInfo();

    expect(info.allowedVoices).toEqual(['nova']);
    expect(info.usedCharacters).toBe(0);
  });
});

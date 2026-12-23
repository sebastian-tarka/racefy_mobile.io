import appConfig from '../../../app.config';
import type { ConfigContext } from 'expo/config';

// assetlinks.json has no path filter: whatever these filters claim, the app takes from the browser.
describe('Android App Links', () => {
  const config = appConfig({ config: {} } as ConfigContext);
  const data = [config.android?.intentFilters?.[0].data ?? []].flat();

  it('claims only the paths the app has a screen for', () => {
    expect(data.map((d) => d.path ?? `${d.pathPrefix}*`)).toEqual([
      '/messages',
      '/messages/*',
      '/event-invitations/*',
      '/login',
      '/register',
      '/forgot-password',
      '/reset-password',
    ]);
  });

  it('never claims the whole host', () => {
    expect(data.every((d) => d.scheme === 'https' && d.host && (d.path || d.pathPrefix))).toBe(
      true,
    );
  });
});

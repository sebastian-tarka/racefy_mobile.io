import { sanitizeLinkState } from '../linkingGuards';

const link = (invitationId: string) =>
  sanitizeLinkState({ routes: [{ name: 'EventInvitation', params: { invitationId } }] });

describe('event invitation link', () => {
  it('passes a numeric id to the screen', () => {
    expect(link('4')?.routes).toEqual([{ name: 'EventInvitation', params: { invitationId: 4 } }]);
  });

  it('drops a link whose id could smuggle a path', () => {
    expect(link('../../profile')?.routes).toEqual([{ name: 'Main' }]);
  });
});

import { describe, expect, it } from 'vitest';
import { resolveArtistAvatar } from '../stage/avatarRegistry';

describe('Artist Avatar Resolution', () => {
  it('resolves Hatsune Miku with teal twin-tail fallback', () => {
    const avatar = resolveArtistAvatar('Hatsune Miku');
    expect(avatar.id).toBe('hatsune-miku');
    expect(avatar.avatarShape).toBe('miku-twintail');
    expect(avatar.colorTheme).toBe('#00f5d4');
  });

  it('resolves Anirudh Ravichander & Sai Abhyankkar with stylized disclaimer', () => {
    const anirudh = resolveArtistAvatar('Anirudh Ravichander');
    expect(anirudh.id).toBe('anirudh-ravichander');
    expect(anirudh.disclaimer).toContain('Stylized fan visualization');

    const sai = resolveArtistAvatar('Sai Abhyankkar');
    expect(sai.id).toBe('sai-abhyankkar');
    expect(sai.disclaimer).toContain('Stylized fan visualization');
  });

  it('falls back to default stylized performer for unknown artists', () => {
    const unknown = resolveArtistAvatar('Some Indie Band');
    expect(unknown.id).toBe('default-performer');
    expect(unknown.name).toBe('Some Indie Band');
  });
});

import { describe, expect, it } from 'vitest';
import { exportSaveJson, importSaveJson, normalizeSettings } from '../../src/storage/save';
import { createInitialState } from '../../src/simulation/engine';
import { DEFAULT_SETTINGS } from '../../src/interfaces/types';

describe('sauvegarde locale', () => {
  it('exporte puis réimporte un profil complet', () => {
    const state = createInitialState({ id: 'profil-test', name: 'Test' });
    state.completedSituations.push('sit01');
    const restored = importSaveJson(exportSaveJson(state));
    expect(restored.profileId).toBe('profil-test');
    expect(restored.completedSituations).toEqual(['sit01']);
  });

  it('refuse un fichier qui n’est pas une sauvegarde compatible', () => {
    expect(() => importSaveJson('{"autre":"chose"}')).toThrow();
  });

  it('complète les réglages absents sans écraser les choix présents', () => {
    const settings = normalizeSettings({ textScale: 1.3, keys: { help: 'F1' } });
    expect(settings.textScale).toBe(1.3);
    expect(settings.keys.help).toBe('F1');
    expect(settings.keys.interact).toBe(DEFAULT_SETTINGS.keys.interact);
    expect(settings.music).toBe(DEFAULT_SETTINGS.music);
  });
});

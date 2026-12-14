/* eslint-disable no-magic-numbers -- Touch coordinates for the original sprites and two screen sizes. */
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { contactZone, localPoint, petPose } from './petContact';
import { petMotionPage } from './petMotionPage';

const speciesCodes = ['bach-ho', 'chu-tuoc', 'cuu-vi-ho', 'thanh-long'];

it.each(speciesCodes)(
  'matches the four original animations and face landmarks for %s',
  (species) => {
    for (const stage of ['baby', 'common', 'rare', 'shiny']) {
      const file =
        species + '-' + (stage === 'baby' ? 'newborn' : stage) + '-idle.webp';
      const pose = petPose(species + '-' + stage + '-idle');
      expect(pose.bytes).toBe(
        statSync(
          path.join(__dirname, '../../theme/assets/images/companions', file),
        ).size,
      );
      const [cx, cy, rx, ry] = pose.head;
      const [x, y] = pose.nose;
      expect(contactZone({ x, y }, pose)).toBe('nose');
      expect(contactZone({ x: cx, y: cy - ry }, pose)).toBe('crown');
      expect(contactZone({ x: cx - rx * 0.68, y: cy }, pose)).toBe('cheek');
      expect(contactZone({ x: cx, y: pose.ground - 0.07 }, pose)).toBe('belly');
      expect(contactZone({ x: 0.86, y: 0.56 }, pose)).toBe(
        pose.bird ? 'wing' : 'tail',
      );
    }
  },
);

it('uses looped WebP assets for all 16 pets and 12 eggs', () => {
  const directory = path.join(
    __dirname,
    '../../theme/assets/images/companions',
  );
  const verify = (name: string) => {
    const source = readFileSync(path.join(directory, name + '.webp'));
    expect(source.toString('ascii', 8, 12)).toBe('WEBP');
    const animation = source.indexOf('ANIM');
    expect(animation).toBeGreaterThan(0);
    expect(source.readUInt16LE(animation + 12)).toBe(0);
    const frame = source.indexOf('ANMF');
    expect(frame).toBeGreaterThan(animation);
    expect(source.indexOf('ANMF', frame + 8)).toBeGreaterThan(frame);
  };
  for (const species of speciesCodes) {
    verify(species + '-newborn-idle');
    for (const tier of ['common', 'rare', 'shiny']) {
      const key = species + '-' + tier;
      verify(key + '-idle');
      verify(key);
    }
  }
});

it('keeps the same touch position on a small companion and in the garden', () => {
  expect(localPoint(80, 28, 44)).toEqual(localPoint(240, 84, 132));
  expect(localPoint(80, -2, 90)).toEqual({ x: 0, y: 1 });
  expect(localPoint(80)).toEqual({ x: 0.5, y: 0.5 });
});

it('leaves unknown outfits alone and rejects unexpected image data', () => {
  expect(petPose('custom-outfit').bytes).toBe(0);
  expect(
    petMotionPage(petPose('bach-ho-shiny-idle'), '</script>'),
  ).toBeUndefined();
});

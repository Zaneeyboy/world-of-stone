import { describe, expect, it } from 'vitest';
import { smallPhotoNote } from './photoSize';

describe('smallPhotoNote', () => {
  it('says nothing about a big enough photo, either way round', () => {
    expect(smallPhotoNote('a.jpg', 2000, 1500)).toBeNull();
    expect(smallPhotoNote('a.jpg', 1200, 1600)).toBeNull();
  });
  it('warns about a slightly small photo', () => {
    expect(smallPhotoNote('a.jpg', 1280, 960)).toMatch(/a little small/);
  });
  it('warns more strongly about a tiny photo', () => {
    expect(smallPhotoNote('a.jpg', 640, 480)).toMatch(/blurry/);
  });
  it('says nothing when the size is unknown', () => {
    expect(smallPhotoNote('a.jpg', 0, 0)).toBeNull();
  });
});

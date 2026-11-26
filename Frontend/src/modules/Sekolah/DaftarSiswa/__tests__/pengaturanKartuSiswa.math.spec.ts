import {
  calculateScaledDragDelta,
  clampKartuSiswaBlock,
  contrastRatioWithWhite,
  createDefaultKartuSiswaLayout,
  DEFAULT_KARTU_SISWA_DARK_TEXT,
  KARTU_SISWA_WIDTH,
  MINIMUM_TEXT_CONTRAST,
  readableTextColorOnWhite,
} from '../pengaturanKartuSiswa';
import { describe, expect, it } from 'vitest';

describe('pengaturan kartu siswa layout math', () => {
  it('scales pointer deltas from the rendered preview back to 648px coordinates', () => {
    expect(calculateScaledDragDelta(30, 324)).toBe(60);
    expect(calculateScaledDragDelta(18, KARTU_SISWA_WIDTH)).toBe(18);
    expect(calculateScaledDragDelta(10, 0)).toBe(0);
  });

  it('keeps blocks inside the card and enforces the QR minimum width', () => {
    const layout = createDefaultKartuSiswaLayout();

    expect(
      clampKartuSiswaBlock({ ...layout.depan.blocks.qr!, x: 700, y: -20, width: 40 }, 'qr'),
    ).toEqual({ x: 536, y: 0, width: 112, visible: true });

    expect(clampKartuSiswaBlock({ ...layout.depan.blocks.qr!, x: 506, y: 999 }, 'qr')).toEqual({
      x: 506,
      y: 290,
      width: 118,
      visible: true,
    });

    expect(clampKartuSiswaBlock({ ...layout.depan.blocks.foto!, width: 648 }, 'foto')).toEqual({
      x: 24,
      y: 0,
      width: 306,
      visible: true,
    });
  });

  it('uses readable dark defaults for cards without a background image', () => {
    const layout = createDefaultKartuSiswaLayout();

    expect(layout.depan.textColor).toBe(DEFAULT_KARTU_SISWA_DARK_TEXT);
    expect(layout.belakang.textColor).toBe(DEFAULT_KARTU_SISWA_DARK_TEXT);
    expect(contrastRatioWithWhite(layout.depan.textColor)).toBeGreaterThanOrEqual(
      MINIMUM_TEXT_CONTRAST,
    );
  });

  it('only replaces text colors that do not reach 4.5:1 contrast on white', () => {
    expect(readableTextColorOnWhite('#FFFFFF')).toBe(DEFAULT_KARTU_SISWA_DARK_TEXT);
    expect(readableTextColorOnWhite('#0f2155')).toBe('#0f2155');
    expect(contrastRatioWithWhite('#0f2155')).toBeGreaterThanOrEqual(
      MINIMUM_TEXT_CONTRAST,
    );
  });
});

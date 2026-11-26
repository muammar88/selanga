import { BadRequestException } from '@nestjs/common';
import {
  createDefaultKartuSiswaLayout,
  parseKartuSiswaLayout,
  validateKartuSiswaLayout,
} from './kartu-siswa-layout';

describe('Kartu siswa layout validation', () => {
  it('provides a complete deterministic default for both sides', () => {
    const first = createDefaultKartuSiswaLayout();
    const second = createDefaultKartuSiswaLayout();

    expect(first).toEqual(second);
    expect(first.depan.blocks.qr).toMatchObject({
      x: 506,
      width: 118,
      visible: true,
    });
    expect(first.depan.textColor).toBe('#0F2155');
    expect(first.belakang.textColor).toBe('#0F2155');
    expect(Object.keys(first.depan.blocks)).toHaveLength(8);
    expect(Object.keys(first.belakang.blocks)).toEqual([
      'ketentuan',
      'penerbitan',
      'tanda_tangan',
      'stempel',
    ]);
  });

  it('accepts and normalizes a valid layout', () => {
    const layout = createDefaultKartuSiswaLayout();
    layout.depan.textColor = '#abcdef';

    const result = parseKartuSiswaLayout(JSON.stringify(layout));

    expect(result.depan.textColor).toBe('#ABCDEF');
  });

  it('rejects unknown component keys', () => {
    const layout: any = createDefaultKartuSiswaLayout();
    layout.depan.blocks.bendahara = { x: 10, y: 10, width: 100, visible: true };

    expect(() => validateKartuSiswaLayout(layout)).toThrow(BadRequestException);
  });

  it('rejects NaN, out-of-bounds, invalid colors, and non-boolean visibility', () => {
    const nanLayout: any = createDefaultKartuSiswaLayout();
    nanLayout.depan.blocks.nama.x = Number.NaN;
    expect(() => validateKartuSiswaLayout(nanLayout)).toThrow(/Posisi X/);

    const boundsLayout: any = createDefaultKartuSiswaLayout();
    boundsLayout.depan.blocks.nama.x = 640;
    expect(() => validateKartuSiswaLayout(boundsLayout)).toThrow(/batas kanan/);

    const verticalBoundsLayout: any = createDefaultKartuSiswaLayout();
    verticalBoundsLayout.depan.blocks.qr.y = 300;
    expect(() => validateKartuSiswaLayout(verticalBoundsLayout)).toThrow(
      /batas bawah/,
    );

    const aspectBoundsLayout: any = createDefaultKartuSiswaLayout();
    aspectBoundsLayout.depan.blocks.foto.width = 648;
    expect(() => validateKartuSiswaLayout(aspectBoundsLayout)).toThrow(
      /Lebar foto/,
    );

    const colorLayout: any = createDefaultKartuSiswaLayout();
    colorLayout.belakang.textColor = 'red';
    expect(() => validateKartuSiswaLayout(colorLayout)).toThrow(/hex/);

    const booleanLayout: any = createDefaultKartuSiswaLayout();
    booleanLayout.depan.blocks.foto.visible = 'true';
    expect(() => validateKartuSiswaLayout(booleanLayout)).toThrow(/boolean/);
  });

  it('rejects malformed JSON', () => {
    expect(() => parseKartuSiswaLayout('{broken')).toThrow(/JSON yang valid/);
  });
});

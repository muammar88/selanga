import { toDataURL } from 'qrcode';

export function renderQrDataUrl(payload: string) {
  return toDataURL(payload, {
    width: 640,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#173f36', light: '#ffffff' },
  });
}

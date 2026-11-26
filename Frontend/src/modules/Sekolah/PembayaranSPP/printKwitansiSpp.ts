const PRINT_TIMEOUT_MS = 120_000;

async function waitForPrintStyles(printDocument: Document) {
  const stylesheetPromises = Array.from(
    printDocument.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
  ).map((link) => {
    if (link.sheet) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const finish = () => resolve();
      link.addEventListener('load', finish, { once: true });
      link.addEventListener('error', finish, { once: true });
      setTimeout(finish, 2_000);
    });
  });

  await Promise.all(stylesheetPromises);
  if (printDocument.fonts) {
    await printDocument.fonts.ready;
  }
}

export interface KwitansiPrintJob {
  print: () => Promise<void>;
  cleanup: () => void;
}

export function createKwitansiPrintJob(source: HTMLElement, title: string): KwitansiPrintJob {
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.setAttribute('aria-hidden', 'true');
  Object.assign(frame.style, {
    position: 'fixed',
    left: '-10000px',
    top: '0',
    width: '210mm',
    height: '297mm',
    border: '0',
    opacity: '0',
    pointerEvents: 'none',
  });
  document.body.appendChild(frame);

  const printDocument = frame.contentDocument;
  const printWindow = frame.contentWindow;
  if (!printDocument || !printWindow) {
    frame.remove();
    throw new Error('Dokumen cetak tidak dapat dibuat.');
  }

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (timeoutId) clearTimeout(timeoutId);
    printWindow.removeEventListener('afterprint', cleanup);
    frame.remove();
  };

  const print = async () => {
    if (cleaned) {
      throw new Error('Persiapan cetak dibatalkan.');
    }

    try {
      printDocument.open();
      printDocument.write('<!doctype html><html><head></head><body></body></html>');
      printDocument.close();

      const base = printDocument.createElement('base');
      base.href = document.baseURI;
      printDocument.head.appendChild(base);

      for (const node of Array.from(
        document.head.querySelectorAll('link[rel="stylesheet"], style'),
      )) {
        const clone = node.cloneNode(true) as HTMLLinkElement | HTMLStyleElement;
        if (node instanceof HTMLLinkElement) {
          clone.setAttribute('href', node.href);
        }
        printDocument.head.appendChild(clone);
      }

      const printStyle = printDocument.createElement('style');
      printStyle.textContent = `
        @page { size: A4 portrait; margin: 14mm; }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #fff !important;
          print-color-adjust: exact;
          -webkit-print-color-adjust: exact;
        }
        body { overflow: visible !important; }
        .kwitansi-sheet {
          width: 100% !important;
          max-width: none !important;
          min-height: 0 !important;
          box-shadow: none !important;
          break-inside: avoid;
          page-break-inside: avoid;
        }
      `;
      printDocument.head.appendChild(printStyle);
      printDocument.body.appendChild(source.cloneNode(true));

      await waitForPrintStyles(printDocument);
      if (cleaned || !frame.isConnected) {
        throw new Error('Persiapan cetak dibatalkan.');
      }

      printWindow.addEventListener('afterprint', cleanup, { once: true });
      timeoutId = setTimeout(cleanup, PRINT_TIMEOUT_MS);
      printWindow.focus();
      printWindow.print();
    } catch (error) {
      cleanup();
      throw error;
    }
  };

  return { print, cleanup };
}

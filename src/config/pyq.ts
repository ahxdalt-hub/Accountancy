/**
 * Free study resource: chapter-wise previous year question papers (PDFs).
 *
 * Publicly accessible files — no auth, no payment, no checkout.
 * PDFs are hosted externally (eduport CDN); URLs are exact and must not change.
 */

export type PyqChapter = {
  id: string;
  number: number;
  title: string;
  pdfUrl: string;
};

const rawPyqChapters: Array<{ number: number; title: string; pdfUrl: string }> = [
  {
    number: 1,
    title: 'Introduction to Accounting',
    pdfUrl: 'https://assets.eduport.app/media/file/attachment/P1C_AC1_PYQ1_10508124815bxkelt.pdf',
  },
  {
    number: 2,
    title: 'Theory Base of Accounting',
    pdfUrl: 'https://assets.eduport.app/media/file/attachment/PC1_AC_2_PYQ_PDF_1_10508124926ccfvaf.pdf',
  },
  {
    number: 3,
    title: 'Recording of Transactions – I',
    pdfUrl: 'https://assets.eduport.app/media/file/attachment/P1C_AC3_PYQ1_10508125005xjgizi.pdf',
  },
  {
    number: 4,
    title: 'Recording of Transactions – II',
    pdfUrl: 'https://assets.eduport.app/media/file/attachment/P1C_AC4_PYQ_1_10508125059lbgzem.pdf',
  },
  {
    number: 5,
    title: 'Bank Reconciliation Statement',
    pdfUrl: 'https://assets.eduport.app/media/file/attachment/P1C__AC5_PYQ10513170742zarist.pdf',
  },
  {
    number: 6,
    title: 'Trial Balance and Rectification of Errors',
    pdfUrl: 'https://assets.eduport.app/media/file/attachment/P1C_AC_6_PYQ_10513170950ylzkzb.pdf',
  },
  {
    number: 7,
    title: 'Depreciation, Provisions and Reserves',
    pdfUrl: 'https://assets.eduport.app/media/file/attachment/P1C_AC7_PYQ_10513171041oikxcd.pdf',
  },
  {
    number: 8,
    title: 'Financial Statements – I',
    pdfUrl: 'https://assets.eduport.app/media/file/attachment/P1C_AC8_PYQ_10513171223nzfiqj.pdf',
  },
  {
    number: 9,
    title: 'Financial Statements – II',
    pdfUrl: 'https://assets.eduport.app/media/file/attachment/P1C_AC9__PYQ_10513171400edtuww.pdf',
  },
];

export const pyqChapters: PyqChapter[] = rawPyqChapters.map((chapter) => ({
  id: `pyq-ch${String(chapter.number).padStart(2, '0')}`,
  number: chapter.number,
  title: chapter.title,
  pdfUrl: chapter.pdfUrl,
}));

export const pyqPage = {
  /** Homepage card */
  cardLabel: 'FREE STUDY RESOURCE',
  cardTitle: 'Free Chapter-wise Previous Year Question Papers',
  cardDescription:
    'Practice smarter with chapter-wise previous-year question papers for all nine chapters of Plus One Accountancy.',
  /** Dedicated page hero */
  title: 'Practice smarter. Chapter by chapter.',
  description:
    'Access previous-year question papers for all nine chapters of Kerala Plus One Accountancy. Choose a chapter, open its PDF, and start practising.',
  infoLabel: '9 Chapters · 9 PDF Files · Completely Free',
};

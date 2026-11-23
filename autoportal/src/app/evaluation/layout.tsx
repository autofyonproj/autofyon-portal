import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'AutoFyon Platform — Executive Technical & Business Evaluation (Egypt & GCC)',
  description:
    'Comprehensive technical and commercial evaluation memorandum of the AutoFyon automotive ecosystem for strategic sponsors, partners, and institutional investors across Egypt and the GCC region. Includes SWOT analysis, architecture audit, and market sizing.',
  openGraph: {
    title: 'AutoFyon Platform — Executive Technical & Business Evaluation',
    description: 'Technical and commercial evaluation memorandum for sponsors and partners (Egypt & GCC Expansion).',
    url: 'https://autofyon.com/evaluation',
    siteName: 'AutoFyon',
    type: 'website',
  },
};

export default function EvaluationLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

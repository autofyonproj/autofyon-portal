import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), 'public', 'llms.txt');
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      return new NextResponse(content, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        },
      });
    }
  } catch (err) {
    console.error('Error serving llms.txt:', err);
  }

  // Fallback content if file read is not supported in the execution environment
  const fallback = `# AutoFyon (أوتوفيون) — Automotive & Auto-Finance Hub in Egypt & GCC\n\nOfficial dealership agency models, certified multi-brand showrooms, and car credit calculations across 11 Egyptian banks and finance companies.\nhttps://autofyon.com`;
  return new NextResponse(fallback, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

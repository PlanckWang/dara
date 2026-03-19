import { NextRequest, NextResponse } from 'next/server';
import { getReport, getSession } from '@/lib/queries';
import {
  generateReportDocx,
  generateReportPdf,
  getReportExportContentType,
  getReportExportFileName,
  parseReportExportFormat,
} from '@/lib/reportExport';

export const runtime = 'nodejs';

function getExportErrorMessage(error: unknown, format: 'pdf' | 'docx'): string {
  if (format === 'pdf' && error instanceof Error && error.message.includes('Executable doesn\'t exist')) {
    return 'PDF export is unavailable because the Chromium runtime is missing on the server.';
  }

  return `Failed to generate the ${format.toUpperCase()} report.`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params;
  const session = getSession(sessionId);

  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  const report = getReport(sessionId);
  if (!report) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  }

  const format = parseReportExportFormat(request.nextUrl.searchParams.get('format'));
  if (!format) {
    return NextResponse.json(
      { error: 'Unsupported export format' },
      { status: 400 }
    );
  }

  try {
    const fileBuffer = format === 'pdf'
      ? await generateReportPdf(report.content)
      : await generateReportDocx(report.content);

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': getReportExportContentType(format),
        'Content-Disposition': `attachment; filename="${getReportExportFileName(format)}"`,
      },
    });
  } catch (error) {
    console.error(`Failed to export report as ${format}:`, error);
    return NextResponse.json(
      { error: getExportErrorMessage(error, format) },
      { status: 500 }
    );
  }
}

import { prisma } from '@aranya/db';

export async function nextDocumentNumber(branchId: string, docType: string): Promise<string> {
  const series = await prisma.documentSeries.update({
    where: { branchId_docType: { branchId, docType } },
    data: { nextSeq: { increment: 1 } },
  });
  return `${series.prefix}${series.nextSeq - 1}`;
}

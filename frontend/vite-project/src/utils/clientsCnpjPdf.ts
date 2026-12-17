import type { IClient } from '../interfaces';

type JsPdfDocument = InstanceType<typeof import('jspdf').jsPDF>;
type AutoTableFn = (doc: JsPdfDocument, options: Record<string, unknown>) => void;

const projectRed: [number, number, number] = [227, 6, 19];
const pageMargin = 14;

const valueOrDash = (value?: string | number | null) => String(value ?? '').trim() || '-';

const formatContact = (name?: string, phone?: string) => {
  const contactName = String(name || '').trim();
  const contactPhone = String(phone || '').trim();
  if (contactName && contactPhone) return `${contactName} - ${contactPhone}`;
  return contactName || contactPhone || '-';
};

const formatAddress = (client: IClient) => {
  const street = [client.address, client.addressNumber]
    .map((value) => String(value || '').trim())
    .filter(Boolean)
    .join(', ');
  return [street, client.neighborhood, client.city]
    .map((value) => String(value || '').trim())
    .filter(Boolean)
    .join(' - ') || '-';
};

const formatCreatedAt = (value?: string) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('pt-BR');
};

const formatFilenamePart = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase() || 'clientes';

const getClientRows = (client: IClient): string[][] => [
  ['CNPJ/CPF', valueOrDash(client.cnpjCpf)],
  ['RG/IE', valueOrDash(client.rgInscricaoEstadual)],
  ['E-mail', valueOrDash(client.email)],
  ['Segundo e-mail', valueOrDash(client.email2)],
  ['Contato principal', formatContact(client.contactName, client.contactNumber)],
  ['Segundo contato', formatContact(client.contactName2, client.contactNumber2)],
  ['Endereço', formatAddress(client)],
  ['CEP', valueOrDash(client.cep)],
  ['Referência', valueOrDash(client.reference)],
  ['Data de cadastro', formatCreatedAt(client.createdAt)],
];

export const downloadClientsCnpjPdf = async (clients: IClient[]) => {
  const { jsPDF } = await import('jspdf');
  const autoTableModule = await import('jspdf-autotable');
  const autoTable = ('default' in autoTableModule ? autoTableModule.default : autoTableModule) as AutoTableFn;
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const tableWidth = pageWidth - pageMargin * 2;

  doc.setProperties({
    title: 'Clientes com CNPJ',
    subject: 'Lista de clientes com CNPJ/CPF',
    author: 'Central Caçambas',
  });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.text('Clientes com CNPJ/CPF', pageMargin, pageMargin + 2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text(`Total de clientes: ${clients.length}`, pageMargin, pageMargin + 9);
  doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, pageWidth - pageMargin, pageMargin + 9, { align: 'right' });
  doc.setDrawColor(...projectRed);
  doc.setLineWidth(0.5);
  doc.line(pageMargin, pageMargin + 13, pageWidth - pageMargin, pageMargin + 13);

  let currentY = pageMargin + 22;
  clients.forEach((client, index) => {
    const estimatedBlockHeight = 70;
    if (currentY > pageHeight - estimatedBlockHeight) {
      doc.addPage();
      currentY = pageMargin;
    }

    doc.setFillColor(...projectRed);
    doc.rect(pageMargin, currentY, tableWidth, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(`${index + 1}. ${valueOrDash(client.clientName)}`, pageMargin + 3, currentY + 5.3);
    currentY += 9;

    autoTable(doc, {
      startY: currentY,
      body: getClientRows(client),
      tableWidth,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2.2,
        textColor: [0, 0, 0],
        overflow: 'linebreak',
        valign: 'middle',
      },
      columnStyles: {
        0: { cellWidth: 38, fontStyle: 'bold', fillColor: [248, 248, 248] },
        1: { cellWidth: tableWidth - 38 },
      },
      margin: { left: pageMargin, right: pageMargin },
      didParseCell: (data: { section?: string; column?: { index?: number }; cell?: { styles: { textColor?: number[] } } }) => {
        if (data.section === 'body' && data.column?.index === 0 && data.cell) {
          data.cell.styles.textColor = [80, 80, 80];
        }
      },
    });

    const finalY = (doc as JsPdfDocument & { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY;
    currentY = (finalY || currentY + 65) + 8;
  });

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(110, 110, 110);
    doc.text(`Página ${page} de ${pageCount}`, pageWidth - pageMargin, pageHeight - 8, { align: 'right' });
  }

  doc.save(`clientes_com_cnpj_${formatFilenamePart(new Date().toISOString().slice(0, 10))}.pdf`);
};

import { PDFDocument, PageSizes, StandardFonts, rgb } from 'pdf-lib';
import { COMMUNITY_NAME, COMMUNITY_REGISTRY_NAME } from '../../hoa/community';
import { formatResidentDate } from '../../hoa/residentDates';

const ink = rgb(0.09, 0.24, 0.17);
const green = rgb(0.11, 0.46, 0.32);
const muted = rgb(0.31, 0.39, 0.35);
const pale = rgb(0.91, 0.95, 0.92);
const white = rgb(1, 1, 1);
const [width, height] = PageSizes.A4;
const margin = 44;
const labelWidth = 128;
const contentWidth = width - margin * 2 - labelWidth;
const currency = new Intl.NumberFormat('en-PH', {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});

function printable(value, characterSet) {
  const text = String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  return Array.from(text, character => {
    if (characterSet.has(character.codePointAt(0))) return character;
    const fallback = character.normalize('NFKD').replace(/\p{M}/gu, '');
    return Array.from(fallback).every(part => characterSet.has(part.codePointAt(0))) ? fallback : '?';
  }).join('');
}

function wrapText(text, font, size, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const character of word) {
      if (line && font.widthOfTextAtSize(line + character, size) > maxWidth) {
        lines.push(line);
        line = '';
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function receiptPdfFilename(receiptNumber) {
  const name = String(receiptNumber || '').replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  return 'LifeLedger-Receipt' + (name ? '-' + name : '') + '.pdf';
}

export async function buildResidentStatementPdf(property, charges) {
  const document=await PDFDocument.create();
  const font=await document.embedFont(StandardFonts.Helvetica);
  const bold=await document.embedFont(StandardFonts.HelveticaBold);
  const characters=new Set(font.getCharacterSet());
  const outstanding=charges.reduce((sum,row)=>sum+(['paid','waived'].includes(row.status)?0:Number(row.amount)),0);
  const address=[property.hoa_phases?.name,'Block '+property.block+', Lot '+property.lot].filter(Boolean).join(' - ');
  const prepared=formatResidentDate(new Date().toISOString(),true);
  let page;
  let y;
  function line(text,x,at,size=10,type=font){
    page.drawText(printable(text,characters),{x,y:at,size,font:type,color:ink});
  }
  function nextPage(){
    page=document.addPage(PageSizes.A4);
    line('LifeLedger property statement',margin,height-margin,19,bold);
    line(address,margin,height-margin-22);
    line('Prepared '+prepared,margin,height-margin-38);
    line('Outstanding: PHP '+currency.format(outstanding),margin,height-margin-54,10,bold);
    y=height-margin-86;
    line('Due date',margin,y,10,bold);
    line('Assessment',margin+85,y,10,bold);
    line('Status',width-219,y,10,bold);
    line('Amount (PHP)',width-133,y,10,bold);
    y-=21;
  }
  document.setTitle('LifeLedger property statement');
  nextPage();
  for(const charge of charges){
    const descriptions=wrapText(printable(charge.hoa_fee_types?.name||'HOA assessment',characters),font,10,width-360);
    const rowHeight=Math.max(21,12*descriptions.length+7);
    if(y-rowHeight<margin)nextPage();
    line(formatResidentDate(charge.due_date)||'—',margin,y,9);
    descriptions.forEach((value,i)=>line(value,margin+85,y-12*i));
    line(String(charge.status).replaceAll('_',' '),width-219,y,9);
    line(currency.format(Number(charge.amount)),width-133,y);
    y-=rowHeight;
  }
  if(!charges.length)line('No charges recorded.',margin,y);
  return document.save();
}

export async function buildResidentReceiptPdf(receipt) {
  const amount = Number(receipt.amount);
  const issued = formatResidentDate(receipt.issued_at, true);
  if (!receipt.receipt_number?.trim() || receipt.amount == null || !Number.isFinite(amount) || !issued) {
    throw new Error('The verified receipt is missing required details.');
  }

  const document = await PDFDocument.create();
  const regular = await document.embedFont(StandardFonts.Helvetica);
  const bold = await document.embedFont(StandardFonts.HelveticaBold);
  const characters = new Set(regular.getCharacterSet());
  const issuer = receipt.hoa_name === COMMUNITY_REGISTRY_NAME ? COMMUNITY_NAME : receipt.hoa_name;
  const sandbox = receipt.receipt_number.startsWith('TEST-HOA-');
  const property = [receipt.phase_name, 'Block ' + receipt.block + ', Lot ' + receipt.lot].filter(Boolean).join(' - ');
  const total = 'PHP ' + currency.format(amount);
  const fields = [
    ['Receipt number', receipt.receipt_number],
    ['Issued', issued],
    ['Charge', receipt.description],
    ['Property', property],
    ['Payment date', formatResidentDate(receipt.paid_at, true) || 'Not recorded'],
    ['Payment method', receipt.payment_method || 'Not recorded'],
    ['Due date', formatResidentDate(receipt.due_date)],
    ['Resident', receipt.member_name],
    ['Transaction reference', receipt.payment_reference],
  ];
  document.setTitle('LifeLedger Receipt ' + printable(receipt.receipt_number, characters));
  let page;
  let y;

  function startPage(first) {
    page = document.addPage(PageSizes.A4);
    page.drawRectangle({ x: 0, y: height - 140, width, height: 140, color: green });
    page.drawText('LifeLedger', { x: margin, y: height - 47, size: 13, font: bold, color: white });
    page.drawText(sandbox ? 'HOA Test Payment Receipt' : 'HOA Payment Receipt',
      { x: margin, y: height - 82, size: 24, font: bold, color: white });
    page.drawText(printable(issuer || COMMUNITY_NAME, characters), {
      x: margin, y: height - 110, size: 12, font: regular, color: white,
    });
    y = height - 175;
    if (first) {
      page.drawRectangle({ x: margin, y: y - 54, width: width - margin * 2, height: 64, color: pale });
      page.drawText(sandbox ? 'Simulated payment amount' : 'Verified amount paid',
        { x: margin + 16, y: y - 9, size: 11, font: regular, color: muted });
      page.drawText(total, { x: margin + 16, y: y - 36, size: 21, font: bold, color: ink });
      y -= 85;
    }
    page.drawText(sandbox ? 'PayMongo sandbox. No money was transferred.' : 'Keep the receipt number for HOA verification.', {
      x: margin, y: 38, size: 9, font: regular, color: muted,
    });
  }

  startPage(true);
  for (const [label, value] of fields) {
    if (!value) continue;
    const lines = wrapText(printable(value, characters), regular, 11, contentWidth);
    for (const [index, line] of lines.entries()) {
      if (y < 78) startPage(false);
      if (index === 0) page.drawText(label, { x: margin, y, size: 10, font: bold, color: muted });
      page.drawText(line, { x: margin + labelWidth, y, size: 11, font: regular, color: ink });
      y -= 16;
    }
    y -= 9;
  }
  return document.save();
}

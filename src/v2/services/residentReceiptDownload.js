import { Directory } from 'expo-file-system';
import { supabase } from '../../lib/supabase';

export async function downloadResidentReceipt(receiptId) {
  let folder;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (error?.code === 'ERR_PICKER_CANCELLED') return false;
    throw error;
  }

  const { data, error } = await supabase.rpc('hoa_resident_receipt_details', { p_receipt: receiptId });
  if (error) throw new Error('The receipt could not be loaded. Try again.');
  if (!data?.[0]) throw new Error('This verified receipt is unavailable for your account.');

  const { buildResidentReceiptPdf, receiptPdfFilename } = await import('./residentReceiptPdf');
  const receipt = data[0];
  const bytes = await buildResidentReceiptPdf(receipt);
  const file = folder.createFile(receiptPdfFilename(receipt.receipt_number), 'application/pdf');
  try {
    await file.write(bytes);
  } catch {
    try { await file.delete(); } catch {}
    throw new Error('The receipt could not be saved. Choose another folder and try again.');
  }
  return true;
}

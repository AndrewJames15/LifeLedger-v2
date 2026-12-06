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

export async function downloadResidentStatement(subdivision, propertyId) {
  let folder;
  try { folder=await Directory.pickDirectoryAsync(); }
  catch(error) { if(error?.code==='ERR_PICKER_CANCELLED') return false; throw error; }

  const property=await supabase.from('hoa_properties').select('block,lot,hoa_phases(name)')
    .eq('subdivision_id',subdivision).eq('id',propertyId).maybeSingle();
  if(property.error||!property.data)throw new Error('The registered property could not be loaded.');
  const charges=[];
  for(let offset=0;;offset+=100){
    const {data,error}=await supabase.from('hoa_charges').select('id,amount,status,due_date,hoa_fee_types(name)')
      .eq('subdivision_id',subdivision).eq('property_id',propertyId).order('due_date').order('id').range(offset,offset+99);
    if(error)throw new Error('The account charges could not be loaded.');
    charges.push(...data);
    if(data.length<100)break;
  }
  const {buildResidentStatementPdf}=await import('./residentReceiptPdf');
  const bytes=await buildResidentStatementPdf(property.data,charges);
  const file=folder.createFile('LifeLedger-Property-Statement-'+new Date().toISOString().slice(0,10)+'.pdf','application/pdf');
  try { await file.write(bytes); }
  catch { try { await file.delete(); } catch {} throw new Error('The statement could not be saved.'); }
  return true;
}

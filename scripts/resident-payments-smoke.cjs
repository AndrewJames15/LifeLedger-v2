const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const load = async file => import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '..', file)).toString('base64'));
function luminance(color) {
  return color.match(/\w{2}/g).map(component => parseInt(component,16)/255)
    .map(value => value<=0.04045 ? value/12.92 : ((value+0.055)/1.055)**2.4)
    .reduce((total,value,index)=>total+value*[0.2126,0.7152,0.0722][index],0);
}
function contrast(first,second) {
  const [lighter,darker]=[luminance(first),luminance(second)].sort((a,b)=>b-a);
  return (lighter+0.05)/(darker+0.05);
}

async function main(){
  const {facilityQuote,reservationFee,residentChargeStatus}=await load('src/hoa/residentPayments.js');
  assert.equal(reservationFee('1000.00','20.00'),200);
  assert.equal(reservationFee('1000.00','20.00',3),600);
  assert.equal(reservationFee('0.05','50.00',3),0.08);
  assert.equal(reservationFee('499.99','12.50'),62.50);
  assert.equal(reservationFee('1000','0'),0);
  assert.equal(reservationFee('0.05','50.00'),0.03);
  assert.deepEqual(facilityQuote(380, 15, 'hourly', 2, 90 * 60000), { total: 570, fee: 85.5 });
  assert.deepEqual(facilityQuote(700, 25, 'daily', 3), { total: 2100, fee: 525 });
  assert.deepEqual(facilityQuote(1200, 20, 'event', 4), { total: 1200, fee: 240 });
  assert.deepEqual(facilityQuote(0.05, 50, 'hourly', 1, 30 * 60000), { total: 0.03, fee: 0.02 });
  const day='2026-12-05';
  assert.equal(residentChargeStatus({status:'paid',due_date:'2026-12-01'},day),'Paid');
  assert.equal(residentChargeStatus({status:'unpaid',due_date:day},day),'Unpaid');
  assert.equal(residentChargeStatus({status:'pending_verification',due_date:'2026-12-01'},day),'Overdue');
  assert.equal(residentChargeStatus({status:'unpaid'},day),'Unpaid');
  const {getAdminMobileDesign}=await load('src/design/adminDesignTokens.js');
  for(const appearance of ['light','dark']){
    const {colors}=getAdminMobileDesign(appearance);
    const read=contrast(colors.textSecondary,colors.surface);
    const unread=contrast(colors.text,colors.status.info.background);
    const badge=contrast(colors.status.info.text,colors.status.info.background);
    assert.ok(Math.min(read,unread,badge)>=4.5,appearance+' '+[read,unread,badge].join(', '));
    console.log(appearance+' read, unread and badge contrast: '+[read,unread,badge].map(x=>x.toFixed(2)+':1').join(', '));
  }
  console.log('PASS reservation fee rounding, due labels and notification contrast in both themes.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});

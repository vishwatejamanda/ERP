import {PDFDocument,PDFPage,StandardFonts,rgb} from 'pdf-lib';
import {breakdown,amount} from './pay-lines';
type EmployeeInfo={name:string;id:string;title:string;email:string;department:string;details:string};
export async function drawPayslip(pdf:PDFDocument,page:PDFPage,employee:EmployeeInfo,slip:{body:string;start:string;end:string}) {
  const normal=await pdf.embedFont(StandardFonts.Helvetica);
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const pay=breakdown(slip.body), profile=JSON.parse(employee.details);
  const left=40, width=page.getWidth()-2*left;
  const ink=rgb(.11,.09,.20), muted=rgb(.38,.34,.50), pale=rgb(.96,.94,1), line=rgb(.85,.81,.94);
  const accent=rgb(.36,.13,.68), netBg=rgb(.93,.89,1);
  let y=746;
  function text(value:string,x:number,baseline:number,size=10,heavy=false,color=ink){
    page.drawText(String(value).replace(/[^\x20-\x7e]/g,' '),{x,y:baseline,size,font:heavy?bold:normal,color});
  }
  function sectionRow(label:string,value:string){
    page.drawRectangle({x:left,y:y-25,width,height:25,color:accent});
    text(label,left+10,y-17,10,true,rgb(1,1,1));
    text(value,left+width-10-bold.widthOfTextAtSize(value,10),y-17,10,true,rgb(1,1,1));
    y-=25;
  }
  function row(label:string,value:string,highlight=false,bg=highlight?pale:rgb(1,1,1)){
    page.drawRectangle({x:left,y:y-24,width,height:24,color:bg,borderColor:line,borderWidth:.65});
    page.drawLine({start:{x:left+width*.6,y},end:{x:left+width*.6,y:y-24},color:line,thickness:.6});
    text(label,left+10,y-16,10,highlight);
    const font=highlight?bold:normal;
    text(value,left+width-10-font.widthOfTextAtSize(value,10),y-16,10,highlight);
    y-=24;
  }
  const monthLabel=new Date(slip.start+'T12:00:00Z').toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'});
  text('Monthly Payslip',left,y,22,true);
  text(monthLabel,left+width-bold.widthOfTextAtSize(monthLabel,13),y+2,13,true,accent);
  y-=16;
  text('Payday window: 1st - 7th of every month',left,y,9.5,false,muted);
  y-=14;

  // Employee summary box
  page.drawRectangle({x:left,y:y-66,width,height:66,color:pale,borderColor:line,borderWidth:.8});
  text(employee.name+'  |  '+employee.id,left+12,y-18,12,true);
  text(employee.title+'  /  '+employee.department+'  |  '+employee.email,left+12,y-36,9.5,false,ink);
  text([profile.location,profile.employment,'Grade '+profile.grade,'Cost center '+profile.costCenter].join('  |  '),left+12,y-53,9.5,false,muted);
  y-=80;

  sectionRow('Earnings','Amount (INR)');
  pay.earnings.forEach(([label,value])=>row(label,amount(value)));
  row('Gross earnings',amount(pay.gross),true);y-=12;
  sectionRow('Deductions','Amount (INR)');
  pay.deductions.forEach(([label,value])=>row(label,amount(value)));
  row('Total deductions',amount(pay.withheld),true);y-=12;
  if(slip.end)row('Settlement date',slip.end);
  row('Net payout to employee (INR)',amount(pay.net),true,netBg);
  y-=20;text('Gross earnings less total deductions = net payout.',left,y,9.5,false,muted);
  if(pay.net===0&&pay.withheld===pay.gross){y-=16;text('Deductions used the full gross amount for this period.',left,y,9.5,false,muted);}
}


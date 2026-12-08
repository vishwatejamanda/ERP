import {PDFDocument,PDFPage,StandardFonts,rgb} from 'pdf-lib';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

export async function documentHeader(pdf:PDFDocument,page:PDFPage) {
  const [sematrixBytes, micronBytes] = await Promise.all([
    readFile(path.join(process.cwd(),'public/assets/sematrix.png')),
    readFile(path.join(process.cwd(),'public/assets/mlogo.png')),
  ]);
  const sematrixMark = await pdf.embedPng(sematrixBytes);
  const micronMark = await pdf.embedPng(micronBytes);
  const micronDims = micronMark.scaleToFit(88, 24);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);

  page.drawRectangle({x:0,y:776,width:page.getWidth(),height:66,color:rgb(.19,.07,.38)});
  // White pill behind black mlogo.png so it reads crisply on the dark header
  page.drawRectangle({x:40,y:791,width:104,height:34,color:rgb(1,1,1),borderColor:rgb(.84,.80,.96),borderWidth:.6});
  page.drawImage(micronMark,{x:48,y:791+(34-micronDims.height)/2,width:micronDims.width,height:micronDims.height});

  page.drawImage(sematrixMark,{x:156,y:791,width:34,height:34});
  page.drawText('Sematrix',{x:197,y:801,size:19,font:bold,color:rgb(1,1,1)});
  page.drawText('EMPLOYEE PORTAL  /  PAY & HR',{x:368,y:804,size:10,font:normal,color:rgb(.86,.80,1)});
}

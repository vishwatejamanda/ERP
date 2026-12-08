import {updateTuitionPayroll} from './tuition.mjs';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
import {randomBytes} from 'node:crypto';
const db=new PrismaClient();
const password=await bcrypt.hash('Orbit-Learn-2026!',12);
const names=['Vishwateja Manda','Meera Rao','Arjun Dev','Isha Sen','Kiran Das','Anika Varma','Rohan Roy','Diya Patel','Neel Nair','Maya Jain','Anil Joshi','Sara Shah','Avi Paul','Ria Lal','Nina Seth','Dev Bhat','Asha Bose','Leena Gill','Jay Kale','Dia Paul','Nikhil Ray','Ravi Sen','Tara Shah','Ira Joshi','Veer Dev','Anu Rai','Tina Dey','Arya Nath','Amir Roy','Anya Rao'];
const id=i=>'MIC-IN-'+(104582+i);
const now=new Date(), month=now.toISOString().slice(0,7);
await db.secret.upsert({where:{id:'jwt'},update:{},create:{id:'jwt',value:randomBytes(48).toString('hex')}});
for(const [i,name] of names.entries()){
 const managerIndex=i===0?1:1+i%3;
 const department=['IT Platform Engineering','Product Engineering','Operations'][(i>=1&&i<=3?i:managerIndex)-1];
 const email=i===0?'vishwatejamanda@micronin.onmicrosoft.com':name.toLowerCase().replace(' ','.')+'@example.test';
 await db.employee.upsert({where:{id:id(i)},update:{},create:{id:id(i),name,email,password,department,manager:i===4?null:id(i>=1&&i<=3?4:managerIndex),role:i===4?'HR_ADMIN':i>=1&&i<=3?'MANAGER':'EMPLOYEE',title:i===4?'HR Administrator':i>=1&&i<=3?'Engineering Manager':'Software Engineer',details:JSON.stringify({location:'Hyderabad, India',employment:'Full-time',joined:'2026-07-01',grade:'E2',costCenter:'HYD-IT-210',phone:i===0?'9391257596':'Demo extension '+(4000+i),emergency:'Demo contact · ext 4401',bank:'•••• 1042',PAN:i===0?'••••••170P':'••••••123A',Aadhaar:i===0?'•••• •••• 2582':'•••• •••• 1042',education:'B.Tech Computer Science',skills:'TypeScript, APIs, SQL',certification:'Cloud fundamentals',birthday:'12-'+String(1+i%28).padStart(2,'0')})}});
}
async function entry(key,owner,kind,title,start,end,status,body={}){
 await db.entry.upsert({where:{id:key},update:{},create:{id:key,owner,kind,title,start,end,status,body:JSON.stringify(body)}});
}
for(const [i,title] of ['Engineering all-hands','Platform design review','Learning afternoon'].entries()) await entry('event'+i,'ALL','Calendar',title,month+'-'+[10,16,22][i],month+'-'+[10,16,22][i],'Meeting');
for(const [day,title] of [['01-26','Republic Day'],['08-15','Independence Day'],['10-02','Gandhi Jayanti'],['12-25','Christmas Day']])await entry(day,'ALL','Calendar',title,month.slice(0,4)+'-'+day,month.slice(0,4)+'-'+day,'Holiday');
for(let i=0;i<names.length;i++){
 for(let m=9;m<=11;m++)await entry('pay'+i+m,id(i),'Payroll','Salary statement','2026-'+String(m).padStart(2,'0')+'-01','','Available',{basic:40000,hra:20000,allowance:8000,pf:4800,professionalTax:200,tds:2000});
 for(const [kind,title,status,body] of [['Performance','Improve API reliability','Active',{progress:65}],['Learning','Data privacy fundamentals','Assigned',{progress:25}],['Benefits','Group medical cover','Eligible',{cover:'INR 500,000'}],['Performance','Midyear review','Reviewed',{feedback:'Clear incident reports and strong collaboration.'}]])await entry(kind+i+status,id(i),kind,title,month+'-01','',status,body);
}
await entry('leave-demo',id(0),'Leave','Casual',month+'-18',month+'-18','Pending',{days:1,reason:'Personal appointment'});
await entry('leave-dec-28-29',id(0),'Leave','Casual','2026-12-28','2026-12-29','Approved',{days:2,reason:'Year-end break'});
await entry('team-away',id(7),'Leave','Earned',month+'-15',month+'-16','Approved',{days:2,reason:'Personal time'});
await entry('news','ALL','News','Hyderabad learning week',month+'-01','','Published',{summary:'Join the platform team for design reviews and hands-on workshops.'});
for(const [i,day] of ['03','04','07'].entries()){
 const date=month+'-'+day;
 await entry('attendance'+i,id(0),'Attendance','Office shift',date,date,'Closed',{in:date+'T03:30:00Z',out:date+'T12:30:00Z'});
}
await entry('wellness',id(0),'Benefits','Wellness allowance',month+'-01','','Eligible',{cover:'Demo fitness reimbursement up to INR 6,000 annually'});
await entry('ticket',id(0),'Ticket','Software',month+'-02','','Pending',{note:'Request a development IDE license'});
await entry('learning2',id(0),'Learning','Secure development basics',month+'-01','','Completed',{progress:100});
await entry('next-holiday','ALL','Calendar','Republic Day',(Number(month.slice(0,4))+1)+'-01-26',(Number(month.slice(0,4))+1)+'-01-26','Holiday');
await updateTuitionPayroll(db);
await db.$disconnect();



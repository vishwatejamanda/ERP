export const limits={Casual:12,Sick:10,Earned:18,'Comp-off':3,Paternity:15,Maternity:182};
export function days(from,to,half){const a=Date.parse(from),b=Date.parse(to);if(!Number.isFinite(a+b)||new Date(a).toISOString().slice(0,10)!==from||new Date(b).toISOString().slice(0,10)!==to||b<a||half&&a!==b)return 0;return half?.5:(b-a)/86400000+1;}
export function reviewer(role,id,owner,manager){return owner!==id&&(role==='HR_ADMIN'||role==='MANAGER'&&id===manager);}


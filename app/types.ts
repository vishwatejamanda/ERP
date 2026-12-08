export type Person={id:string;name:string;email:string;manager:string|null;role:string;title:string;department:string};
export type Row={id:string;owner:string;kind:string;title:string;start:string;end:string;status:string;body:string};
export type Portal={me:Person&{details:Record<string,string>};own:Row[];team:Row[];directory:Person[];today:string;limits:Record<string,number>;away:Pick<Row,'owner'|'id'|'start'|'end'>[];audit:Row[];passwordUnlockAt?:number|null;twoFactor?:{microsoft:boolean;google:boolean};notificationsReadAt?:number};

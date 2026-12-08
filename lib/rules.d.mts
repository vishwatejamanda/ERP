export const limits:Record<string,number>;
export function days(from:string,to:string,half:boolean):number;
export function reviewer(role:string,id:string,owner:string,manager:string|null):boolean;

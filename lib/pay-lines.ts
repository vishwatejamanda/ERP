export type PayLine = [string, number];
export function breakdown(body: string) {
  const b = JSON.parse(body);
  const tuition = 'Gross salary' in b;
  const earnings: PayLine[] = tuition ? [['Monthly salary', b['Gross salary']]] :
    [['Basic salary', b.basic], ['House rent allowance', b.hra], ['Other allowance', b.allowance]];
  const deductions: PayLine[] = tuition ? [['MBA college tuition', b['MBA tuition deduction']]] :
    [['Provident fund', b.pf], ['Professional tax', b.professionalTax], ['Tax deducted at source', b.tds]];
  const total = (rows: PayLine[]) => rows.reduce((sum, [, amount]) => sum + amount, 0);
  const gross = total(earnings), withheld = total(deductions);
  return {earnings, deductions, gross, withheld, net: gross - withheld};
}
export function amount(value:number) {
  return value.toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2});
}


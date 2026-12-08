import {amount,breakdown} from '../lib/pay-lines';
export default function PayTable({body}:{body:string}) {
  const pay=breakdown(body);
  return <table className="pay-lines"><caption>Monthly payout breakdown · INR</caption>
    <thead><tr><th scope="col">Description</th><th scope="col">Amount (₹)</th></tr></thead>
    {[{label:'Earnings',items:pay.earnings,total:'Gross earnings',value:pay.gross},
      {label:'Deductions',items:pay.deductions,total:'Total deductions',value:pay.withheld}].map(group=>
      <tbody key={group.label}><tr><th scope="rowgroup" colSpan={2}>{group.label}</th></tr>
      {group.items.map(([label,value])=><tr key={label}><th scope="row">{label}</th><td>{amount(value)}</td></tr>)}
      <tr className="subtotal"><th scope="row">{group.total}</th><td>{amount(group.value)}</td></tr></tbody>)}
    <tfoot><tr><th scope="row">Net payout to employee</th><td>{amount(pay.net)}</td></tr></tfoot></table>;
}

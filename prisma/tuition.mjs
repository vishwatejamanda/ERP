export async function updateTuitionPayroll(db) {
  const employeeId = 'MIC-IN-104582';
  const monthlyGross = 128985;
  const payments = [
    ['2026-09-03', 95000], ['2026-10-02', 38900],
    ['2026-11-02', 0], ['2026-12-03', 41900]
  ];
  await db.$transaction(payments.map(([date, payout]) => {
    const month = Number(date.slice(5, 7));
    const record = {owner: employeeId, kind: 'Payroll', title: 'Monthly salary statement',
      start: date.slice(0, 7) + '-01', end: date, status: 'Available',
      body: JSON.stringify({'Gross salary': monthlyGross, 'MBA tuition deduction': monthlyGross - payout})};
    const id = 'pay0' + month;
    return db.entry.upsert({where: {id}, create: {id, ...record}, update: record});
  }));
}

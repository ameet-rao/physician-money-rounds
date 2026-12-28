/* Figures register, tax and loan math, and one calculator per case.
   Every figure that expires lives in REG. Change it here and every lesson follows. */
const ASOF = 'December 28, 2026';
const REG = {
  ee401: { label: '401(k) employee limit, 2027', v: 25500, show: '$25,500', re: 'Each November', src: 'IRS (via the PRD register)' },
  tot401: { label: 'Total 401(k) additions, 2027', v: 75000, show: '$75,000', re: 'Each November', src: 'Ascensus (via the PRD register)' },
  ira: { label: 'IRA limit, 2027', v: 7500, show: '$7,500', re: 'Each November', src: 'IRS (via the PRD register)' },
  hsa: { label: 'HSA limit, self-only, 2027', v: 4500, show: '$4,500', re: 'Each May', src: 'IRS (via the PRD register)' },
  dpc: { label: 'Direct primary care fee that keeps an HSA eligible, 2027', v: 150, show: '$150 a month, or $300 for more than one person', re: 'Each fall', src: 'PRD, concierge case' },
  ssw: { label: 'Social Security wage base, 2027', v: 192300, show: '$192,300', re: 'Each October', src: 'Journal of Accountancy (via the PRD register)' },
  std: { label: 'Standard deduction, single, 2027', v: 16600, show: '$16,600', re: 'Each fall', src: 'IRS', url: 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts' },
  brk: { label: 'Tax brackets, single, 2027', show: '10% to $12,800; 12% to $52,025; 22% to $109,125; 24% to $208,325; 32% to $264,550; 35% to $661,375; then 37%', re: 'Each fall', src: 'IRS', url: 'https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts' },
  qbi: { label: 'Business income deduction phase-out, single, 2027', lo: 208300, hi: 283300, show: '$208,300 to $283,300', re: 'Each fall', src: 'Rev. Proc. 2026-35 summary (via the PRD register)' },
  irs: { label: 'IRS underpayment rate, January to March 2027', v: 8, show: '8% a year', re: 'Quarterly', src: 'IRS', url: 'https://irs.gov/newsroom/interest-rates-increase-for-the-first-quarter-of-2027' },
  cll: { label: 'Conforming loan limit, 2027', v: 855400, show: '$855,400; up to $1,283,100 in high-cost areas', re: 'Each November', src: 'NAHB (via the PRD register)' },
  r30: { label: 'Average 30-year mortgage rate', v: 7.21, show: '7.21%', re: 'Weekly', src: 'Freddie Mac, December 24, 2026 (via the PRD)' },
  r15: { label: 'Average 15-year mortgage rate', v: 6.59, show: '6.59%', re: 'Weekly', src: 'Freddie Mac, December 24, 2026 (via the PRD)' },
  ibr: { label: 'Income-Based Repayment', show: '10% or 15% of discretionary income', re: 'Quarterly', src: 'Medical Economics (via the PRD register)' },
  rap: { label: 'Repayment Assistance Plan', show: '1% to 10% of income; forgiveness after 30 years', re: 'Quarterly', src: 'Medical Economics, NPR (via the PRD register)' },
  paye: { label: 'PAYE and ICR plans', show: 'End July 1, 2028', re: 'Quarterly', src: 'NPR (via the PRD register)' },
  pclr: { label: 'Primary Care Loan rate', v: 5, show: '5%', re: 'Yearly', src: 'HRSA program guidelines', url: 'https://www.hhs.gov/guidance/sites/default/files/hhs-guidance-documents//pcl.pdf' },
  pclb: { label: 'Primary Care Loan rate after a service default', v: 7, show: '7% (2 points higher) on loans made on or after March 23, 2010', re: 'Yearly', src: 'HRSA FAQ', url: 'https://bhw.hrsa.gov/funding/schools-apply-loan-program/primary-care-loans-faq' },
  pcls: { label: 'Primary Care Loan service period', v: 10, show: '10 years including residency, or until the loan is repaid', re: 'Yearly', src: 'HRSA FAQ', url: 'https://bhw.hrsa.gov/funding/schools-apply-loan-program/primary-care-loans-faq' },
  cf: { label: 'Medicare conversion factor, 2027', show: '$32.63 for most physicians, down 2.31% from $33.40', re: 'Each November', src: 'PRD, billing module' },
  m25: { label: 'Visit billed with modifier 25 beside a 0-day global procedure, 2027', show: 'Lower-paid service paid 20% less', re: 'Each November', src: 'PRD, billing module' },
  b1: { label: 'G2211 add-on, 2027', show: 'Becomes modifier B1, raising the visit payment 16%', re: 'Each November', src: 'PRD, billing module' },
  sixty: { label: 'Medicare overpayment deadline', show: '60 days after it is identified; the clock can pause up to 180 days for a good-faith investigation', re: 'Yearly', src: '42 CFR 401.305', url: 'https://www.law.cornell.edu/cfr/text/42/401.305' },
  em: { label: 'Established-patient visit by total time', show: '99213: 20 to 29 minutes. 99214: 30 to 39 minutes', re: 'Yearly', src: 'AAFP', url: 'https://www.aafp.org/pubs/fpm/issues/2021/0100/p27.html' }
};

const F = {
  pmt(P, rate, years) { const r = rate / 1200, n = years * 12; return n <= 0 ? P : r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n; },
  bal(P, rate, years, paid) { const r = rate / 1200, m = F.pmt(P, rate, years), n = Math.min(paid, years * 12); return r ? Math.max(0, P * Math.pow(1 + r, n) - m * (Math.pow(1 + r, n) - 1) / r) : P - m * n; },
  interest(P, rate, years, months) { const n = Math.min(months, years * 12); return F.pmt(P, rate, years) * n - (P - F.bal(P, rate, years, n)); },
  fed(t) { const b = [[0, .10], [12800, .12], [52025, .22], [109125, .24], [208325, .32], [264550, .35], [661375, .37]]; let x = 0; b.forEach(([lo, r], i) => { const hi = b[i + 1] ? b[i + 1][0] : Infinity; if (t > lo) x += (Math.min(t, hi) - lo) * r; }); return x; },
  er(s) { return .062 * Math.min(s, REG.ssw.v) + .0145 * s; },
  ee(s) { return .062 * Math.min(s, REG.ssw.v) + .0145 * s + .009 * Math.max(0, s - 200000); },
  room(s) { return Math.min(REG.tot401.v, REG.ee401.v + .25 * s); },
  /* One year of an S corp owner: revenue, costs, her salary, state rate %, whether she fills the solo 401(k). */
  scorp(rev, costs, sal, state, fill) {
    const er = F.er(sal), k = fill ? F.room(sal) : 0, kEE = fill ? REG.ee401.v : 0, kER = k - kEE;
    const profit = rev - costs - sal - er - kER, T = Math.max(0, sal - kEE + profit - REG.std.v);
    const q = Math.max(0, profit), p = Math.min(1, Math.max(0, 1 - (T - REG.qbi.lo) / 75000));
    let ded = .2 * p * q; const w = .5 * p * sal;
    if (T > REG.qbi.lo) ded -= Math.max(0, ded - w) * (1 - p);
    ded = Math.min(ded, .2 * T);
    const fed = F.fed(T - ded), st = T * state / 100, ee = F.ee(sal), tax = er + ee + fed + st;
    return { er, ee, k, profit, T, ded, fed, st, tax, home: rev - costs - tax - k };
  },
  /* Ten-year style comparison: same dollars each month, loans first or investing first. */
  invpay(v, loansFirst) {
    let a = v.other, b = v.pcl, inv = 0; const ma = F.pmt(a, v.orate, 10), mb = F.pmt(b, 5, 10), out = ma + mb + v.extra;
    for (let m = 1; m <= v.years * 12; m++) {
      a *= 1 + v.orate / 1200; b *= 1 + 5 / 1200; inv *= 1 + v.ret / 1200;
      let left = out; const pa = Math.min(a, ma), pb = Math.min(b, mb); a -= pa; b -= pb; left -= pa + pb;
      if (loansFirst) for (const w of v.orate >= 5 ? 'ab' : 'ba') { const x = Math.min(left, w === 'a' ? a : b); if (w === 'a') a -= x; else b -= x; left -= x; }
      inv += left;
      if (v.pslf && m === v.pslf * 12) a = 0;
    }
    return inv * (1 + v.defer / 100 * (.76 / .68 - 1)) - a - b;
  },
  concierge(v) {
    let cum = 0, cash = v.cash, low = cash, lowM = 0; const y = [0, 0, 0], pay = F.pmt(v.startup, 8, 5); let m6 = 0;
    for (let m = 0; m < 36; m++) {
      const n = Math.min(v.cap, 150 * v.sign / 100 + v.grow * m); if (m === 5) m6 = n;
      const net = n * v.fee + (v.visits - v.over + v.shifts) / 12 - pay; cum += net; y[Math.floor(m / 12)] += net; cash += net - v.live;
      if (cash < low) { low = cash; lowM = m + 1; }
    }
    return { cum, y, low, lowM, m6 };
  }
};

/* Input: [key, label, default, min, max, step, unit, link to My numbers, secondary?]
   run(v) returns rows, two bars and a margin. The answer flips where the margin crosses zero. */
const $ = 'usd', P = 'pct', N = 'num', Y = 'yr', M = 'mo', B = 'yn';
const CALC = {
  '1-1': { t: 'Net worth and the five-year line', tex: ['\\text{Net worth} = \\text{what you own} - \\text{what you owe}', '\\text{Savings rate} = \\dfrac{\\text{saved} + \\text{loan principal paid}}{\\text{gross pay}}'],
    in: [['save', 'Saved plus loan principal, each month', 3000, 0, 12000, 100, $, 'save'], ['cash', 'Cash', 60000, 0, 300000, 1000, $, 'cash'], ['ret', 'Retirement accounts', 0, 0, 500000, 1000, $, 'ret'], ['pcl', 'Primary Care Loan balance', 100000, 0, 250000, 1000, $, 'pcl'], ['other', 'Other student loans', 150000, 0, 500000, 1000, $, 'other'], ['pay', 'Gross pay per year', 300000, 80000, 700000, 5000, $, 'rev']],
    pos: 'Above zero in five years', neg: 'Still below zero in five years', what: 'Net worth in five years',
    run(v) { const nw = v.cash + v.ret - v.pcl - v.other, n5 = nw + v.save * 60; return { d: n5, bars: [['Owns', v.cash + v.ret], ['Owes', v.pcl + v.other]], rows: [['Net worth today', nw], ['Savings rate', v.save * 12 / v.pay * 100, P], ['Months until net worth reaches zero', nw >= 0 ? 0 : v.save ? Math.ceil(-nw / v.save) : Infinity, N], ['Net worth in five years, no growth counted', n5]] }; } },
  '1-2': { t: 'How much of the cash is really hers', tex: ['\\text{Free cash} = \\text{cash} - \\text{tax owed} - (\\text{monthly bills} \\times \\text{reserve months})'],
    in: [['cash', 'All cash, every account', 60000, 0, 300000, 1000, $, 'cash'], ['tax', 'Tax money mixed in', 22000, 0, 100000, 500, $], ['live', 'Monthly bills, loans included', 9000, 2000, 25000, 100, $, 'live'], ['mon', 'Reserve she wants, in months', 4, 1, 12, 1, M]],
    pos: 'Reserve is full', neg: 'Reserve is short', what: 'Cash left after tax and reserve',
    run(v) { const own = v.cash - v.tax, need = v.live * v.mon; return { d: own - need, bars: [['Cash that is hers', own], ['Reserve target', need]], rows: [['Bank balance', v.cash], ['Belongs to the IRS and state', v.tax], ['Months her own cash covers', own / v.live, N], ['Reserve target', need]] }; } },
  '2-1': { t: 'What a payment is worth after tax', tex: ['\\text{Set-aside rate} = \\dfrac{\\text{payroll tax} + \\text{federal tax} + \\text{state tax}}{\\text{yearly revenue}}'],
    in: [['aside', 'Share she moves to the tax account', 30, 0, 60, 1, P], ['chk', 'Payment received', 25000, 1000, 100000, 500, $], ['rev', 'Yearly 1099 revenue', 300000, 80000, 700000, 5000, $, 'rev'], ['costs', 'Yearly business costs', 15000, 0, 100000, 1000, $, 'costs'], ['sal', 'Salary the S corp pays her', 180000, 20000, 400000, 5000, $, 'sal'], ['state', 'State income tax', 5, 0, 13, .25, P, 'state'], ['fill', 'Fills the solo 401(k)', 0, 0, 1, 1, B]],
    pos: 'Tax account covers the bill', neg: 'Tax account falls short', what: 'Set aside minus tax due on this payment',
    run(v) { const s = F.scorp(v.rev, v.costs, v.sal, v.state, v.fill), r = s.tax / v.rev; return { d: v.chk * (v.aside / 100 - r), bars: [['Set aside', v.chk * v.aside / 100], ['Tax this payment creates', v.chk * r]], rows: [['Tax rate on each dollar received', r * 100, P], ['Business costs, share of this payment', v.chk * v.costs / v.rev], ['Retirement, share of this payment', v.chk * s.k / v.rev], ['Hers to spend', v.chk * s.home / v.rev]] }; } },
  '2-2': { t: 'Salary, payroll tax and retirement room', tex: ['\\text{Solo 401(k) room} = \\$25{,}500 + 25\\% \\times \\text{salary}', '\\text{(never above \\$75{,}000 in 2027)}'],
    in: [['sal', 'Salary the CPA suggests', 60000, 20000, 350000, 5000, $], ['low', 'Low end of the documented pay range', 180000, 60000, 350000, 5000, $], ['rev', 'Yearly 1099 revenue', 300000, 80000, 700000, 5000, $, 'rev'], ['costs', 'Yearly business costs', 15000, 0, 100000, 1000, $, 'costs']],
    pos: 'Salary sits inside the documented range', neg: 'Salary sits below the documented range', what: 'Salary minus the low end of the range',
    run(v) { const pt = s => F.er(s) + F.ee(s), save = pt(v.low) - pt(v.sal); return { d: v.sal - v.low, bars: [['Payroll tax saved this year', Math.max(0, save)], ['Bill if the IRS disagrees: tax plus 20% penalty', Math.max(0, save * 1.2)]], rows: [['Payroll tax at this salary', pt(v.sal)], ['Payroll tax at the range’s low end', pt(v.low)], ['Solo 401(k) room at this salary', F.room(v.sal)], ['Room lost against the low end', Math.max(0, F.room(v.low) - F.room(v.sal))]] }; } },
  '2-3': { t: 'Safe harbor check', tex: ['\\text{Safe harbor} = 110\\% \\times \\text{last year’s total tax}', '\\text{Penalty} \\approx \\text{amount late} \\times 8\\% \\times \\dfrac{\\text{days late}}{365}'],
    in: [['miss', 'Late payment she can send now', 22000, 0, 80000, 500, $], ['paid', 'Already paid or withheld this year', 45000, 0, 200000, 1000, $], ['prior', 'Total tax on last year’s return', 63000, 0, 250000, 1000, $], ['days', 'Days late', 60, 1, 365, 1, N], ['wh', 'Extra withholding from her own paycheck', 0, 0, 60000, 500, $]],
    pos: 'Safe harbor met', neg: 'Safe harbor missed', what: 'Paid minus the safe harbor amount',
    run(v) { const t = v.paid + v.miss + v.wh, s = v.prior * 1.1; return { d: t - s, bars: [['Paid by the deadline', t], ['Safe harbor target', s]], rows: [['Penalty on the late amount', v.miss * REG.irs.v / 100 * v.days / 365], ['Same dollars on a 24% credit card', v.miss * .24 * v.days / 365], ['Still needed for safe harbor', Math.max(0, s - t)]] }; } },
  '3-1': { t: 'Five months without procedures', tex: ['\\text{Gap} = \\text{cash} + \\text{benefit} \\times (\\text{months out} - \\text{waiting period}) - \\text{bills} \\times \\text{months out}'],
    in: [['ben', 'Monthly disability benefit', 0, 0, 25000, 250, $], ['out', 'Months unable to work', 5, 1, 36, 1, M], ['wait', 'Waiting period in the policy', 3, 0, 12, 1, M], ['cash', 'Cash that is hers', 38000, 0, 300000, 1000, $], ['live', 'Monthly bills, loans included', 9000, 2000, 25000, 100, $, 'live']],
    pos: 'Bills are covered', neg: 'Bills are not covered', what: 'Money left when she returns',
    run(v) { const g = v.ben * Math.max(0, v.out - v.wait), n = v.live * v.out; return { d: v.cash + g - n, bars: [['Cash plus benefits', v.cash + g], ['Bills while out', n]], rows: [['Months cash covers alone', v.cash / v.live, N], ['Benefits paid', g], ['Money left when she returns', v.cash + g - n]] }; } },
  '3-2': { t: 'Who pays for the tail', tex: ['\\text{Tail cost} \\approx \\text{yearly premium} \\times \\text{tail multiple}'],
    in: [['raise', 'First-year pay increase, after tax', 8000, 0, 80000, 500, $], ['bonus', 'Signing bonus, after tax', 10000, 0, 80000, 500, $], ['prem', 'Yearly claims-made premium', 12000, 3000, 80000, 500, $], ['mult', 'Tail quote, times yearly premium', 2, 1, 3, .1, N], ['share', 'Share the old or new employer pays', 0, 0, 100, 5, P]],
    pos: 'The new job covers the tail', neg: 'The tail eats the raise', what: 'First-year gain after the tail',
    run(v) { const t = v.prem * v.mult, h = t * (1 - v.share / 100); return { d: v.raise + v.bonus - h, bars: [['Raise plus bonus', v.raise + v.bonus], ['Her share of the tail', h]], rows: [['Full tail quote', t], ['Her share', h], ['First-year gain or loss', v.raise + v.bonus - h]] }; } },
  '4-1': { t: 'Payment on the Direct loans, plan by plan', tex: ['\\text{RAP payment} = \\dfrac{10\\% \\times \\text{AGI}}{12}\\quad(\\text{AGI above \\$100{,}000})', '\\text{IBR payment} = \\dfrac{p \\times (\\text{AGI} - 150\\%\\text{ of the poverty line})}{12}'],
    in: [['agi', 'Adjusted gross income (AGI)', 255000, 40000, 600000, 5000, $], ['other', 'Direct loan balance', 150000, 10000, 500000, 1000, $, 'other'], ['orate', 'Direct loan rate', 7.5, 3, 10, .05, P, 'orate'], ['p', 'Her IBR share, 10 or 15', 10, 10, 15, 5, P], ['pov', '150% of the poverty line, check the current figure', 24000, 20000, 40000, 100, $]],
    pos: 'RAP costs more each month than a 10-year payoff', neg: 'RAP costs less each month than a 10-year payoff', what: 'RAP payment minus the 10-year payment',
    run(v) { const s = F.pmt(v.other, v.orate, 10), pct = v.agi > 100000 ? 10 : Math.max(1, Math.ceil(v.agi / 10000) - 1), rap = v.agi * pct / 1200, ibr = Math.min(s, Math.max(0, v.agi - v.pov) * v.p / 1200); return { d: rap - s, bars: [['RAP', rap], ['10-year standard', s]], rows: [['10-year standard payment', s], ['RAP payment', rap], ['IBR payment, capped at the 10-year amount', ibr], ['Total interest if paid off in 10 years', F.interest(v.other, v.orate, 10, 120)]] }; } },
  '4-2': { t: 'Refinance savings against what she gives up', tex: ['\\text{Net gain} = \\text{interest saved} - (\\text{chance of forgiveness} \\times \\text{amount forgiven})'],
    in: [['offer', 'Private rate offered', 5.9, 3, 9, .05, P], ['other', 'Direct loan balance', 150000, 10000, 500000, 1000, $, 'other'], ['orate', 'Direct loan rate', 7.5, 3, 10, .05, P, 'orate'], ['ch', 'Chance she ends up pursuing forgiveness', 10, 0, 100, 1, P], ['amt', 'Amount forgiven if she does', 60000, 0, 300000, 1000, $], ['pcl', 'Primary Care Loan balance', 100000, 0, 250000, 1000, $, 'pcl']],
    pos: 'Refinancing the Direct loans comes out ahead', neg: 'Keeping the federal loans comes out ahead', what: 'Interest saved minus protections lost',
    run(v) { const s = F.interest(v.other, v.orate, 10, 120) - F.interest(v.other, v.offer, 10, 120), l = v.ch / 100 * v.amt; return { d: s - l, bars: [['Interest saved over 10 years', s], ['Expected forgiveness lost', l]], rows: [['Monthly payment now', F.pmt(v.other, v.orate, 10)], ['Monthly payment at the offer', F.pmt(v.other, v.offer, 10)], ['If the 5% Primary Care Loan went too: extra interest', F.interest(v.pcl, v.offer, 10, 120) - F.interest(v.pcl, 5, 10, 120)]] }; } },
  '4-3': { t: 'Invest or pay off loans', tex: ['\\text{Net worth} = \\text{investments} - \\text{loans left}', '\\text{Same monthly dollars on both sides. Only the order changes.}'],
    in: [['ret', 'Yearly investment return', 7, 0, 12, .25, P], ['extra', 'Extra money each month', 3000, 100, 15000, 100, $, 'save'], ['defer', 'Share going into pre-tax accounts', 0, 0, 100, 5, P], ['years', 'Years until she compares', 10, 1, 20, 1, Y], ['pslf', 'Years until forgiveness on Direct loans (0 for none)', 0, 0, 10, 1, Y], ['other', 'Direct loan balance', 150000, 0, 500000, 1000, $, 'other'], ['orate', 'Direct loan rate', 7.5, 3, 10, .05, P, 'orate'], ['pcl', 'Primary Care Loan balance, at 5%', 100000, 0, 250000, 1000, $, 'pcl']],
    pos: 'Investing first comes out ahead', neg: 'Loans first comes out ahead', what: 'Investing first minus loans first',
    run(v) { const i = F.invpay(v, 0), l = F.invpay(v, 1); return { d: i - l, bars: [['Net worth, investing first', i], ['Net worth, loans first', l]], rows: [['Required monthly payments, both loans', F.pmt(v.other, v.orate, 10) + F.pmt(v.pcl, 5, 10)], ['Gap between the two orders', Math.abs(i - l)], ['Certain return from prepaying the Direct loans', v.orate, P], ['Certain return from prepaying the Primary Care Loan', 5, P]], note: 'Pre-tax dollars assume a 32% bracket now and 24% later.' }; } },
  '5-1': { t: 'Rent or buy', tex: ['\\begin{aligned}\\text{Yearly cost of owning} ={}& \\text{interest} + \\text{property tax} + \\text{insurance}\\\\&+ \\text{upkeep} + \\text{lost return on cash used}\\\\&+ \\dfrac{\\text{buying and selling costs}}{\\text{years owned}} - \\text{appreciation}\\end{aligned}'],
    in: [['years', 'Years she stays', 5, 1, 30, .5, Y], ['rent', 'Monthly rent for a similar home', 4600, 1000, 12000, 50, $], ['price', 'Home price', 700000, 150000, 2000000, 5000, $, 'price'], ['rate', 'Mortgage rate', 7.21, 3, 11, .01, P], ['app', 'Yearly price growth', 3, -4, 8, .25, P], ['down', 'Down payment', 0, 0, 40, 1, P], ['ti', 'Property tax plus insurance, share of price', 1.7, .4, 4, .05, P, '', 1], ['up', 'Upkeep, share of price', 1, 0, 3, .1, P, '', 1], ['tc', 'Buying plus selling costs, share of price', 9, 3, 14, .5, P, '', 1], ['ret', 'Return the cash could earn', 5, 0, 10, .25, P, '', 1]],
    pos: 'Owning costs less', neg: 'Renting costs less', what: 'Yearly rent minus yearly cost of owning',
    run(v) { const L = v.price * (1 - v.down / 100), int = F.interest(L, v.rate, 30, v.years * 12) / v.years, cash = v.price * (v.down / 100 + .025), tc = v.price * v.tc / 100 / v.years, own = int + v.price * (v.ti + v.up - v.app) / 100 + cash * v.ret / 100 + tc, rent = v.rent * 12; return { d: rent - own, bars: [['Rent, per year', rent], ['Owning, per year', own]], rows: [['Interest, per year', int], ['Tax, insurance and upkeep, per year', v.price * (v.ti + v.up) / 100], ['Buying and selling costs, per year', tc], ['Price growth, per year', v.price * v.app / 100], ['Monthly check to the lender, tax and insurance in', F.pmt(L, v.rate, 30) + v.price * v.ti / 1200]] }; } },
  '5-2': { t: 'Physician loan or conventional loan', tex: ['\\text{Cost} = \\text{interest} + \\text{mortgage insurance} + \\text{what the down payment could have earned}'],
    in: [['prate', 'Physician loan rate, nothing down', 7.35, 4, 11, .01, P], ['crate', 'Conventional rate', 7.21, 4, 11, .01, P], ['down', 'Conventional down payment', 5, 3, 20, 1, P], ['pmi', 'Mortgage insurance, yearly share of loan', .6, 0, 2, .05, P], ['alt', 'What the down payment earns elsewhere', 7.5, 0, 10, .25, P], ['years', 'Years she keeps the loan', 5, 1, 30, 1, Y], ['price', 'Home price', 700000, 150000, 2000000, 5000, $, 'price'], ['cash', 'Cash on hand', 60000, 0, 400000, 1000, $, 'cash']],
    pos: 'Physician loan costs less', neg: 'Conventional loan costs less', what: 'Conventional cost minus physician loan cost',
    run(v) { const m = v.years * 12, dp = v.price * v.down / 100, L = v.price - dp, p = F.interest(v.price, v.prate, 30, m), c = F.interest(L, v.crate, 30, m) + (v.down < 20 ? L * v.pmi / 100 * v.years : 0) + dp * v.alt / 100 * v.years, cl = v.price * .025; return { d: c - p, bars: [['Conventional, total cost', c], ['Physician loan, total cost', p]], rows: [['Physician loan payment', F.pmt(v.price, v.prate, 30)], ['Conventional payment, insurance in', F.pmt(L, v.crate, 30) + (v.down < 20 ? L * v.pmi / 1200 : 0)], ['Cash left after closing, physician loan', v.cash - cl], ['Cash left after closing, conventional', v.cash - cl - dp]], note: 'Closing costs are set at 2.5% of price. Mortgage insurance is counted for the whole period.' }; } },
  '5-3': { t: 'Can the 15-year payment survive a slow month?', tex: ['M = \\dfrac{P\\,r}{1-(1+r)^{-n}}', '\\text{Room} = \\text{slow-month take-home} - (M_{15} + \\text{tax and insurance} + \\text{loans} + \\text{living})'],
    in: [['slow', 'Take-home in a slow month', 14000, 4000, 40000, 250, $], ['L', 'Loan amount', 700000, 100000, 2000000, 5000, $, 'price'], ['live', 'Living costs, no housing or loans', 4500, 1000, 15000, 100, $], ['loans', 'Student loan payments', 2842, 0, 10000, 10, $], ['r15', '15-year rate', 6.59, 3, 11, .01, P], ['r30', '30-year rate', 7.21, 3, 11, .01, P], ['arm', 'Adjustable: starting rate', 6.6, 3, 11, .05, P], ['reset', 'Adjustable: rate after year 7', 9, 3, 13, .05, P]],
    pos: 'The 15-year payment fits a slow month', neg: 'The 15-year payment does not fit a slow month', what: 'Money left in a slow month on the 15-year loan',
    run(v) { const a = F.pmt(v.L, v.r15, 15), b = F.pmt(v.L, v.r30, 30), ti = v.L * .017 / 12, bal = F.bal(v.L, v.arm, 30, 84); return { d: v.slow - a - ti - v.live - v.loans, bars: [['15-year payment', a], ['30-year payment', b]], rows: [['Total interest, 15-year', F.interest(v.L, v.r15, 15, 180)], ['Total interest, 30-year', F.interest(v.L, v.r30, 30, 360)], ['Adjustable: payment for seven years', F.pmt(v.L, v.arm, 30)], ['Adjustable: payment after the reset', F.pmt(bal, v.reset, 23)], ['Slow-month room on the 30-year', v.slow - b - ti - v.live - v.loans]], note: 'Tax and insurance are set at 1.7% of the loan amount a year.' }; } },
  '5-4': { t: 'The lender’s debt-to-income test', tex: ['\\text{Debt-to-income} = \\dfrac{\\text{housing} + \\text{all loan payments}}{\\text{income the lender will count}}'],
    in: [['inc', 'Yearly income the lender counts', 180000, 40000, 700000, 5000, $], ['pct', 'Direct loans: share of balance counted monthly', 1, 0, 1, .05, P], ['max', 'Lender’s limit', 45, 30, 55, 1, P], ['price', 'Loan amount', 700000, 100000, 2000000, 5000, $, 'price'], ['rate', 'Mortgage rate', 7.21, 3, 11, .01, P], ['other', 'Direct loan balance', 150000, 0, 500000, 1000, $, 'other'], ['pclp', 'Primary Care Loan payment', 1061, 0, 4000, 1, $]],
    pos: 'Passes the test', neg: 'Fails the test', what: 'Monthly room under the lender’s limit',
    run(v) { const h = F.pmt(v.price, v.rate, 30) + v.price * .017 / 12, d = h + v.other * v.pct / 100 + v.pclp, i = v.inc / 12; return { d: v.max / 100 * i - d, bars: [['Debt the lender counts', d], ['Most the lender allows', v.max / 100 * i]], rows: [['Debt-to-income', d / i * 100, P], ['Housing payment', h], ['Direct loans, as counted', v.other * v.pct / 100], ['Income needed to pass', d / (v.max / 100) * 12]] }; } },
  '7-1': { t: '1099 or W-2', tex: ['\\begin{aligned}\\text{Break-even 1099 pay} ={}& \\text{W-2 salary} + \\text{employer payroll tax}\\\\&+ \\text{retirement match} + \\text{health, disability, malpractice}\\\\&+ \\text{paid time off} + \\text{admin costs} - \\text{S corp payroll tax saved}\\end{aligned}'],
    in: [['c', '1099 offer', 300000, 80000, 700000, 5000, $, 'rev'], ['w', 'W-2 salary', 255000, 80000, 700000, 5000, $], ['mat', 'Employer retirement match', 5, 0, 12, .5, P], ['health', 'Health coverage value', 9000, 0, 35000, 500, $], ['dis', 'Disability coverage value', 4000, 0, 15000, 250, $], ['mal', 'Malpractice coverage value', 12000, 0, 60000, 500, $], ['pto', 'Paid days off', 20, 0, 45, 1, N], ['adm', 'Payroll, bookkeeping and tax prep', 8000, 0, 30000, 500, $], ['sal', 'Salary her S corp would pay', 180000, 40000, 400000, 5000, $, 'sal'], ['pslf', 'Yearly value of forgiveness on Direct loans', 0, 0, 40000, 500, $]],
    pos: 'The 1099 offer pays more', neg: 'The W-2 offer pays more', what: '1099 offer minus break-even pay',
    run(v) { const er = F.er(v.w), pt = s => F.er(s) + F.ee(s), sv = Math.max(0, pt(v.w) - pt(Math.min(v.sal, v.w))), mt = v.w * v.mat / 100, pto = v.w * v.pto / 260, be = v.w + er + mt + v.health + v.dis + v.mal + pto + v.adm + v.pslf - sv; return { d: v.c - be, bars: [['1099 offer', v.c], ['Break-even 1099 pay', be]], rows: [['Employer payroll tax she would take on', er], ['Match', mt], ['Health, disability and malpractice', v.health + v.dis + v.mal], ['Paid time off', pto], ['Payroll tax the S corp saves', sv], ['Solo 401(k) room on her S corp salary', F.room(v.sal)]] }; } },
  '7-2': { t: 'Three years of cash flow', tex: ['\\begin{aligned}\\text{Owner pay} ={}& (\\text{members} \\times \\text{monthly fee} \\times 12) + \\text{visit revenue}\\\\&- \\text{overhead} - \\text{startup debt payments}\\end{aligned}'],
    in: [['sign', 'Of the 150 patients, share who sign', 60, 0, 100, 2, P], ['fee', 'Monthly fee', 150, 50, 500, 5, $], ['grow', 'New members each month', 6, 0, 25, 1, N], ['over', 'Yearly overhead', 170000, 40000, 500000, 5000, $], ['visits', 'Yearly visit revenue', 40000, 0, 300000, 5000, $], ['shifts', 'Yearly pay from part-time 1099 shifts', 0, 0, 250000, 5000, $], ['startup', 'Startup loan, 8% over 5 years', 80000, 0, 400000, 5000, $], ['hosp', 'Hospital 1099 pay after costs', 285000, 80000, 700000, 5000, $], ['cap', 'Most members she will take', 400, 100, 800, 10, N, '', 1], ['cash', 'Cash reserve', 60000, 0, 400000, 1000, $, 'cash', 1], ['live', 'Monthly bills, loans included', 9000, 2000, 25000, 100, $, 'live', 1]],
    pos: 'The practice pays more over three years', neg: 'Hospital work pays more over three years', what: 'Practice minus hospital, three years, before tax',
    run(v) { const c = F.concierge(v); return { d: c.cum - v.hosp * 3, bars: [['Practice, three years', c.cum], ['Hospital, three years', v.hosp * 3]], rows: [['Owner pay, year one', c.y[0]], ['Owner pay, year two', c.y[1]], ['Owner pay, year three', c.y[2]], ['Members at month six', c.m6, N], ['Lowest cash after bills', c.low], ['Month it hits that low', c.lowM, N]], note: 'All pay is before income tax, so real cash runs lower.' }; } },
  '8-1': { t: 'Pre-tax or Roth, and where the dollars land', tex: ['\\text{Pre-tax wins when } t_{\\text{now}} > t_{\\text{later}}', '\\$1 \\times \\dfrac{1-t_{\\text{later}}}{1-t_{\\text{now}}}\\ \\text{ against }\\ \\$1\\text{ in Roth}'],
    in: [['now', 'Tax bracket now', 32, 10, 37, 1, P], ['later', 'Tax rate in retirement', 24, 0, 37, 1, P], ['amt', 'Money to invest this year', 60000, 1000, 150000, 1000, $], ['sal', 'S corp salary', 180000, 20000, 400000, 5000, $, 'sal'], ['hsa', 'Has an HSA-eligible health plan', 1, 0, 1, 1, B]],
    pos: 'Pre-tax comes out ahead', neg: 'Roth comes out ahead', what: 'Pre-tax minus Roth on the employee 401(k) limit',
    run(v) { let left = v.amt; const take = x => { const y = Math.min(left, x); left -= y; return y; }, rows = []; const kr = F.room(v.sal); rows.push(['1. HSA', take(v.hsa ? REG.hsa.v : 0)], ['2. Solo 401(k), her part', take(REG.ee401.v)], ['3. Solo 401(k), company part', take(kr - REG.ee401.v)], ['4. Roth IRA, by the backdoor route', take(REG.ira.v)], ['5. Taxable account', left]); const cost = REG.ee401.v * (1 - v.now / 100), pre = REG.ee401.v * (1 - v.later / 100); return { d: pre - cost, bars: [['Pre-tax, value after later tax', pre], ['Roth, same take-home cost', cost]], rows, note: 'One year of money, before growth. Growth scales both sides the same way.' }; } },
  '8-2': { t: 'Whole life, or term plus investing', tex: ['\\text{Difference invested} = \\text{whole life premium} - \\text{term premium}'],
    in: [['ret', 'Return if she invests the difference', 6, 0, 12, .25, P], ['prem', 'Whole life premium, per year', 24000, 2000, 100000, 500, $], ['term', 'Term premium, per year', 900, 0, 8000, 50, $], ['cv', 'Return credited to cash value', 4, 0, 8, .25, P], ['fee', 'Premiums lost to early charges', 1.5, 0, 4, .1, N], ['years', 'Years she keeps it', 20, 1, 40, 1, Y]],
    pos: 'Term plus investing leaves more', neg: 'Whole life leaves more', what: 'Invested difference minus cash value',
    run(v) { let a = 0, c = -v.fee * v.prem; for (let i = 0; i < v.years; i++) { a = (a + v.prem - v.term) * (1 + v.ret / 100); c = c < 0 ? c + v.prem : (c + v.prem) * (1 + v.cv / 100); } c = Math.max(0, c); return { d: a - c, bars: [['Invested difference', a], ['Whole life cash value', c]], rows: [['Total premiums paid', v.prem * v.years], ['Cash value at the end', c], ['Invested difference at the end', a]], note: 'Ignores tax on the investments and any policy dividends above the credited return.' }; } },
  '9-1': { t: 'Two offers on one scale', tex: ['\\begin{aligned}\\text{Offer B edge} ={}& \\text{B pay} - \\text{A’s break-even pay}\\\\&- \\text{forgiveness given up} - \\text{Primary Care Loan penalty interest}\\end{aligned}'],
    in: [['b', 'Offer B: 1099 pay at the aesthetics clinic', 360000, 100000, 700000, 5000, $], ['a', 'Offer A: break-even 1099 value of the W-2 job', 336000, 100000, 700000, 5000, $], ['pslf', 'Offer A: yearly value of forgiveness', 9000, 0, 40000, 500, $], ['pcl', 'Primary Care Loan balance', 100000, 0, 250000, 1000, $, 'pcl'], ['breach', 'Offer B breaks the primary care promise', 1, 0, 1, 1, B], ['price', 'Loan on the house', 700000, 0, 2000000, 5000, $, 'price'], ['cash', 'Cash that is hers', 38000, 0, 300000, 1000, $]],
    pos: 'Offer B is ahead on money', neg: 'Offer A is ahead on money', what: 'Offer B’s yearly edge',
    run(v) { const p = v.breach ? v.pcl * .02 : 0; return { d: v.b - v.a - v.pslf - p, bars: [['Offer B after its costs', v.b - p], ['Offer A with forgiveness', v.a + v.pslf]], rows: [['Penalty interest, first year', p], ['Housing payment if she buys', F.pmt(v.price, REG.r30.v, 30) + v.price * .017 / 12], ['Cash after 2.5% closing costs', v.cash - v.price * .025]] }; } },
  loan: { t: 'What would leaving primary care cost?', tex: ['\\text{Service left} = \\min(10 - \\text{years served},\\ \\text{years until repaid})', '\\text{Penalty} = \\text{interest at 7\\%} - \\text{interest at 5\\%}'],
    in: [['raise', 'After-tax raise from the other job, per year', 5000, 0, 150000, 500, $], ['pcl', 'Primary Care Loan balance', 100000, 0, 250000, 1000, $, 'pcl'], ['left', 'Years left on the loan', 10, 1, 25, 1, Y, 'pclyrs'], ['done', 'Primary care years served, residency included', 4, 0, 10, .5, Y, 'served'], ['yrs', 'Years she would stay in the other job', 3, 1, 10, 1, Y]],
    pos: 'The raise outweighs the penalty', neg: 'The penalty outweighs the raise', what: 'Raise minus penalty interest',
    run(v) { const a = F.interest(v.pcl, 5, v.left, v.left * 12), b = F.interest(v.pcl, 7, v.left, v.left * 12), sl = Math.max(0, Math.min(10 - v.done, v.left)), pen = sl > 0 ? b - a : 0; return { d: v.raise * v.yrs - pen, bars: [['Raise over the period', v.raise * v.yrs], ['Extra interest until repaid', pen]], rows: [['Service years left', sl, N], ['Payment at 5%', F.pmt(v.pcl, 5, v.left)], ['Payment at 7%', F.pmt(v.pcl, 7, v.left)], ['Interest still to pay at 5%', a], ['Cost to end the promise now by paying it off', sl > 0 ? v.pcl : 0]], note: 'Uses monthly payments. Loan notes compound the penalty rate yearly from the date of default, so ask the school for the exact figure.' }; } }
};

function defaults(id) { const o = {}; CALC[id].in.forEach(i => o[i[0]] = i[2]); return o; }
/* Where does the answer flip? Scan each input across its range, holding the rest. */
function flips(id, v) {
  const c = CALC[id], f = (k, x) => c.run({ ...v, [k]: x }).d;
  return c.in.map(([k, l, , lo, hi, st, u]) => {
    if (u === B) return Math.sign(f(k, 0)) !== Math.sign(f(k, 1)) ? { k, l, u, at: v[k] ? 0 : 1 } : null;
    let best = null, px = lo, py = f(k, lo);
    for (let i = 1; i <= 80; i++) {
      const x = lo + (hi - lo) * i / 80, y = f(k, x);
      if ((py < 0) !== (y < 0)) { let a = px, b = x; for (let j = 0; j < 40; j++) { const m = (a + b) / 2; (f(k, m) < 0) === (py < 0) ? a = m : b = m; } if (!best || Math.abs(b - v[k]) < Math.abs(best.at - v[k])) best = { k, l, u, at: b, up: y >= 0 }; }
      px = x; py = y;
    }
    return best;
  }).filter(Boolean);
}

import { allowance, billion, cutoff, foreignContractor, grossFromNet, landBands, payroll, periods, positive, round, sources, taxAt, vatPrice } from './taxRules.js';
import { business, contractors, environmental, excises, industry, resourceBands, resources, revenueCit } from './taxRateTables.js';

const label = (vi, en) => ({ vi, en });
const field = (id, vi, en, config = {}) => ({ id, label: label(vi, en), type: 'money', ...config });
const opt = (id, vi, en, options, initial = options[0][0], config = {}) =>
  field(id, vi, en, { type: 'select', options, initial, ...config });
const check = (id, vi, en, initial = false, config = {}) => field(id, vi, en, { type: 'check', initial, ...config });
const num = (id, vi, en, config = {}) => field(id, vi, en, { type: 'number', ...config });
const optional = { optional: true, initial: 0 };
const amount = (vi = 'Số tiền', en = 'Amount') => field('amount', vi, en);
const price = amount('Giá chuyển nhượng dùng để tính thuế', 'Transfer value for tax purposes');
const units = (vi, en) => num('count', vi, en, { min: 1, max: 100000, step: 1, initial: 1 });
const rate = (id = 'rate', vi = 'Thuế suất', en = 'Tax rate', max = 100) => num(id, vi, en, { min: 0, max, suffix: '%' });
const r = (vi, en, value, unit = 'money') => ({ label: label(vi, en), value, unit });
const taxable = (x) => r('Căn cứ tính thuế', 'Tax base', x);
const taxRate = (x) => r('Thuế suất áp dụng', 'Applicable rate', x, 'percent');
const output = (tax, rows = [], notes = [], headline = label('Thuế ước tính', 'Estimated tax')) => ({ tax, rows, notes, headline });
const halt = (vi, en) => ({ blocked: label(vi, en) });
const calc = (id, group, vi, en, descVi, descEn, fields, example, compute, legal, notes = []) =>
  ({ id, group, title: label(vi, en), description: label(descVi, descEn), fields, example, compute, legal, notes });
const flat = (base, percent, extension = []) => output(taxAt(base, percent), [taxable(base), taxRate(percent), ...extension]);
const options = (rows) => rows.map(([key, vi, en]) => [key, vi, en]);
const byKey = (rows, key) => rows.find((item) => item[0] === key);
const reduction = (tax, isEligible) => isEligible ? taxAt(tax, 30) : 0;
const yesNo = [['yes', 'Có', 'Yes'], ['no', 'Không', 'No']];
const vatOptions = [
  ['10', '10% · phổ thông', '10% · standard'],
  ['reduced', 'Hàng hóa/dịch vụ đủ điều kiện giảm từ 10%', 'Goods/services eligible for the 10% rate reduction'],
  ['5', '5%', '5%'], ['0', '0% · chịu thuế suất 0%', '0% · zero-rated'],
];
const vatOption = (id = 'vatRate', config = {}, includeNonTaxable = false) =>
  opt(id, 'Thuế suất GTGT', 'VAT rate', includeNonTaxable ? [...vatOptions, ['outside', 'Không chịu thuế GTGT', 'Not subject to VAT']] : vatOptions, '10', config);
const vatSelected = (v, period) => v === 'outside' ? 0 : v === 'reduced' ? (period.reducedVat ? 8 : 10) : Number(v);
const vatNote = (v, period) => v !== 'reduced' ? [] : [period.reducedVat
  ? label('Chỉ dùng 8% nếu đã xác định giao dịch đủ điều kiện theo Nghị định 174/2025/NĐ-CP.', 'Use 8% only for a transaction confirmed eligible under Decree 174/2025.')
  : label('Kịch bản 2027 dùng 10%; chính sách giảm chung đang đối chiếu có thời hạn đến 31/12/2026.', 'The 2027 scenario uses 10%; the reviewed general reduction expires on 31 December 2026.')];
const scope32 = [...sources.cit, sources.changes];
const confirmScope = check('eligible', 'Tôi đã xác định hồ sơ thuộc phạm vi công cụ này', 'I have confirmed that this case is in scope');
const needsScope = () => halt('Xác nhận phạm vi áp dụng trước khi tính.', 'Confirm that your case is in scope before calculating.');
const optFilter = (value) => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/gi, 'd').toLowerCase();
export const normalizeTaxSearch = optFilter;

export const taxGroups = {
  personal: label('Cá nhân & tiền lương', 'Individuals & payroll'),
  assets: label('Đầu tư & tài sản', 'Investments & assets'),
  vat: label('Thuế GTGT', 'Value-added tax'),
  business: label('Hộ kinh doanh & doanh nghiệp', 'Households & businesses'),
  trade: label('Nhà thầu, hàng hóa & XNK', 'Contractors, goods & customs'),
  land: label('Đất đai & tài nguyên', 'Land & natural resources'),
};

const payNotes = label('Ước tính lương tháng cho cá nhân cư trú. Kỳ 2026 dùng mức tham chiếu từ 01/07/2026; không thay thế quyết toán năm hoặc quy đổi hợp đồng Net có phúc lợi phức tạp.', 'Monthly estimate for residents. The 2026 scenario uses the reference amount from 1 July 2026; not an annual return or a gross-up for complex net-pay contracts.');
const assetNotes = label('Nhập giá tính thuế đã xác định. Nếu giá hợp đồng thấp hơn căn cứ pháp định hoặc chuyển nhượng theo diện miễn, cần kiểm tra hồ sơ riêng.', 'Enter the confirmed taxable value. Review cases where the contract price is below a statutory minimum or an exemption is claimed.');
const domestic = label('Kịch bản doanh nghiệp thông thường. Hoạt động có thuế suất đặc thù hoặc phải hạch toán ưu đãi riêng không tự phân loại.', 'Ordinary corporate scenario. Special-rate income and separately accounted incentives are not classified automatically.');
const hkNote = label('Chỉ tính một nhóm hoạt động. Nếu có nhiều ngành/địa điểm, không trừ ngưỡng 1 tỷ đồng lặp lại cho từng nhóm.', 'Single activity only. Do not repeat the VND 1 billion allowance across multiple activities or locations.');

const nonResidentTypes = [
  ['wage', 'Tiền lương, tiền công', 'Employment', 20, 0],
  ['investment', 'Đầu tư vốn chịu thuế', 'Taxable capital income', 5, 0],
  ['securities', 'Chứng khoán', 'Securities', .1, 0],
  ['property', 'Chuyển nhượng bất động sản', 'Real-estate transfer', 2, 0],
  ['royalty', 'Bản quyền, nhượng quyền thương mại', 'Royalties and franchising', 5, allowance],
  ['prize', 'Trúng thưởng, thừa kế, quà tặng chịu thuế', 'Taxable prizes, inheritance and gifts', 10, allowance],
];

const isFuel = (a) => a.product === 'petrol' || a.product === 'e5' || a.product === 'e10';

export const taxCalculators = [
  calc('salary', 'personal', 'Thuế tiền lương · Gross/Net', 'Payroll PIT · Gross/Net', 'Tách bảo hiểm, giảm trừ và thuế theo từng bậc.', 'Break down insurance, deductions and tax by bracket.', [
    opt('mode', 'Chiều tính', 'Direction', [['gross', 'Gross sang Net', 'Gross to net'], ['net', 'Net sang Gross', 'Net to gross']]),
    amount('Lương tháng theo chiều tính đã chọn', 'Monthly salary in the selected direction'),
    num('dependants', 'Số người phụ thuộc đủ điều kiện', 'Eligible dependants', { initial: 0, max: 99, step: 1 }),
    opt('region', 'Vùng lương tối thiểu', 'Minimum wage region', [['0', 'Vùng I', 'Region I'], ['1', 'Vùng II', 'Region II'], ['2', 'Vùng III', 'Region III'], ['3', 'Vùng IV', 'Region IV']]),
    check('core', 'Có đóng BHXH và BHYT', 'Apply social and health insurance', true),
    check('ui', 'Có đóng BHTN', 'Apply unemployment insurance', true),
    field('insuranceBase', 'Lương đóng bảo hiểm riêng, bỏ trống nếu bằng Gross', 'Separate insurance salary; leave blank if equal to gross', { optional: true, visible: (a) => a.core || a.ui }),
    field('exempt', 'Thu nhập miễn thuế đã nằm trong Gross', 'Tax-exempt income included in gross', optional),
    field('other', 'Giảm trừ hợp lệ khác', 'Other eligible deductions', optional),
  ], { amount: 32000000, dependants: 1 }, (a, period) => {
    if (a.mode === 'gross' && (a.exempt > a.amount || a.insuranceBase > a.amount)) return halt('Thu nhập miễn hoặc lương đóng bảo hiểm không thể lớn hơn Gross trong mô hình này.', 'Exempt pay or insurance salary cannot exceed gross in this model.');
    if (!(a.core || a.ui)) a = { ...a, insuranceBase: undefined };
    const p = a.mode === 'net' ? grossFromNet(a.amount, a, period) : payroll(a.amount, a, period);
    if (a.mode === 'net' && p.net !== a.amount) return halt('Không tìm được mức Gross phù hợp với các đầu vào này.', 'No matching gross salary was found for these inputs.');
    return output(p.tax, [r('Lương Gross', 'Gross pay', p.gross), r('BHXH', 'Social insurance', p.bhxh), r('BHYT', 'Health insurance', p.bhyt), r('BHTN', 'Unemployment insurance', p.bhtn), r('Giảm trừ', 'Deductions', p.deductions), taxable(p.base), ...p.bands.filter((b) => b.slice > 0).map((b) => r('Thuế theo bậc ' + b.rate + '%', 'Tax at ' + b.rate + '%', round(b.tax))), r('Lương Net', 'Net pay', p.net)]);
  }, [...sources.pit, ...sources.salary], [payNotes]),
  calc('real-estate-transfer', 'assets', 'Chuyển nhượng bất động sản', 'Real-estate transfer', 'Tính theo giá tính thuế và tỷ lệ sở hữu.', 'Estimate on the taxable transfer value and ownership share.', [
    price, num('share', 'Phần sở hữu', 'Ownership share', { initial: 100, suffix: '%', min: .0001, max: 100 }),
    check('exempt', 'Đã xác minh đủ điều kiện miễn thuế', 'Statutory exemption independently confirmed'),
  ], { amount: 3200000000, share: 50 }, (a) => flat(round(a.amount * a.share / 100), a.exempt ? 0 : 2), sources.pit, [assetNotes]),
  calc('securities-transfer', 'assets', 'Chuyển nhượng chứng khoán', 'Securities transfer', 'Thuế theo giá bán của một lần giao dịch.', 'Estimate tax per sale, based on proceeds.', [
    price, check('exempt', 'Chứng chỉ quỹ mở đủ điều kiện miễn (nắm giữ ít nhất 2 năm)', 'Qualifying open-ended fund certificate held for at least two years'),
  ], { amount: 250000000 }, (a) => flat(a.amount, a.exempt ? 0 : .1), sources.pit),
  calc('capital-transfer', 'assets', 'Chuyển nhượng vốn góp', 'Equity-interest transfer', 'Tính trên lãi hoặc giá chuyển nhượng theo hồ sơ có sẵn.', 'Calculate on gain or proceeds, depending on record availability.', [
    price, check('unknown', 'Không xác định được giá mua và chi phí liên quan', 'Acquisition cost and related expenses cannot be established'),
    field('cost', 'Giá mua phần vốn', 'Equity acquisition cost', { visible: (a) => !a.unknown }),
    field('expense', 'Chi phí hợp lệ', 'Qualifying transfer costs', { ...optional, visible: (a) => !a.unknown }),
  ], { amount: 850000000, cost: 500000000, expense: 12000000 }, (a) => a.unknown ? flat(a.amount, 2) : flat(positive(a.amount - a.cost - a.expense), 20), sources.pit),
  calc('investment-income', 'assets', 'Thu nhập từ đầu tư vốn', 'Investment income', 'Ước tính theo số nhận mỗi lần: cổ tức, lợi tức hoặc lãi cho vay chịu thuế.', 'Estimate by receipt: taxable dividends, returns or loan interest.', [
    amount('Thu nhập nhận được', 'Amount received'), check('exempt', 'Đã xác minh khoản thu nhập được miễn', 'Exempt income independently confirmed'),
  ], { amount: 60000000 }, (a) => flat(a.amount, a.exempt ? 0 : 5), sources.pit),
  calc('digital-gold', 'assets', 'Chuyển nhượng tài sản số và vàng miếng', 'Digital assets and gold bullion', 'Tính tài sản số theo giá bán; vàng miếng không hiển thị số dự đoán.', 'Calculate digital-asset tax on proceeds; bullion does not show a speculative amount.', [
    opt('kind', 'Loại tài sản', 'Asset type', [['digital', 'Tài sản số thuộc diện chịu thuế', 'In-scope digital assets'], ['gold', 'Vàng miếng', 'Gold bullion']]),
    field('amount', 'Giá chuyển nhượng', 'Sale proceeds', { visible: (a) => a.kind !== 'gold' }),
  ], { amount: 125000000 }, (a) => a.kind === 'gold'
    ? halt('Không ước tính vàng miếng: Luật quy định mức 0,1% và giao Chính phủ quy định ngưỡng và thời điểm thu. Kiểm tra văn bản áp dụng trước khi kết luận.', 'No bullion estimate: the Law specifies 0.1%, with the applicable threshold and collection date left to the Government. Verify the effective rule before concluding.')
    : flat(a.amount, .1), sources.pit),
  calc('winnings', 'personal', 'Trúng số và giải thưởng', 'Lottery and prizes', 'Xét ngưỡng riêng từng vé hoặc từng lần trúng.', 'Apply the threshold separately to each ticket or win.', [
    opt('kind', 'Loại giải', 'Prize type', [['lottery', 'Vé xổ số', 'Lottery tickets'], ['other', 'Giải khác thuộc diện chịu thuế', 'Other taxable prizes']]),
    field('awards', 'Các mức giải và số lần/vé', 'Prize amounts and ticket/win counts', { type: 'awards' }),
  ], { awards: [{ value: '150000000', count: '1' }, { value: '25000000', count: '2' }, { value: '15000000', count: '1' }] }, (a) => {
    const base = a.awards.reduce((sum, x) => sum + positive(x.value - allowance) * x.count, 0);
    const total = a.awards.reduce((sum, x) => sum + taxAt(positive(x.value - allowance), 10) * x.count, 0);
    return output(total, [taxable(base), taxRate(10), r('Số vé/lần trúng', 'Ticket/win count', a.awards.reduce((sum, x) => sum + x.count, 0), 'number')]);
  }, sources.pit),
  calc('inheritance-gifts', 'personal', 'Thừa kế & quà tặng', 'Inheritance and gifts', 'Xét từng lần nhận và trường hợp bất động sản đủ điều kiện miễn.', 'Assess each receipt and qualifying real-estate exemptions.', [
    opt('kind', 'Tài sản nhận', 'Asset received', [['other', 'Chứng khoán, vốn góp hoặc tài sản phải đăng ký', 'Securities, capital or registrable assets'], ['property', 'Bất động sản', 'Real estate']]),
    amount('Giá trị tính thuế mỗi lần nhận', 'Assessed value per receipt'), units('Số lần cùng giá trị', 'Receipts of that value'),
    check('exempt', 'Bất động sản nhận giữa người thân thuộc diện miễn theo luật', 'Qualifying real estate received from a statutory relative', false, { visible: (a) => a.kind === 'property' }),
  ], { amount: 280000000 }, (a) => {
    const rate = a.kind === 'property' && a.exempt ? 0 : 10;
    const per = positive(a.amount - allowance);
    return output(taxAt(per, rate) * a.count, [taxable(per * a.count), taxRate(rate), r('Ngưỡng mỗi lần nhận', 'Threshold per receipt', allowance)]);
  }, sources.pit, [label('Không áp dụng cho tiền mặt thông thường hoặc tài sản ngoài danh mục chịu thuế.', 'Not for ordinary cash gifts or assets outside the statutory taxable list.')]),
  calc('royalties-franchising', 'personal', 'Bản quyền & nhượng quyền', 'Royalties and franchising', 'Tính riêng theo giá trị của từng hợp đồng.', 'Apply the threshold independently to each contract.', [
    amount('Thu nhập mỗi hợp đồng', 'Income per contract'), units('Số hợp đồng cùng giá trị', 'Contracts of that value'),
  ], { amount: 90000000, count: 2 }, (a) => output(taxAt(positive(a.amount - allowance), 5) * a.count, [taxable(positive(a.amount - allowance) * a.count), taxRate(5), r('Ngưỡng mỗi hợp đồng', 'Threshold per contract', allowance)]), sources.pit),
  calc('other-assets', 'assets', 'Tên miền, tín chỉ carbon & biển số', 'Domains, carbon credits and plates', 'Xác định phần vượt ngưỡng theo từng giao dịch.', 'Apply the threshold per transfer.', [
    opt('kind', 'Loại tài sản', 'Asset', [['domain', 'Tên miền quốc gia .vn', 'Vietnamese .vn domain'], ['carbon', 'Tín chỉ carbon hoặc kết quả giảm phát thải', 'Carbon credit or emissions reduction'], ['plate', 'Biển số trúng đấu giá kèm xe', 'Auctioned plate with vehicle']]),
    price, field('car', 'Giá trị còn lại của xe để tính lệ phí trước bạ', 'Residual vehicle value for registration fee purposes', { visible: (a) => a.kind === 'plate' }),
    check('exempt', 'Lần chuyển nhượng đầu tiên đủ điều kiện miễn theo luật', 'Qualifying exemption on the first transfer', false, { visible: (a) => a.kind === 'carbon' }),
  ], { amount: 330000000, kind: 'plate', car: 255000000 }, (a) => flat(positive(a.amount - (a.kind === 'plate' ? a.car : 0) - allowance), a.kind === 'carbon' && a.exempt ? 0 : 5), sources.pit),
  calc('non-resident', 'personal', 'Thu nhập của cá nhân không cư trú', 'Non-resident individual income', 'Tính một nhóm thu nhập phát sinh tại Việt Nam.', 'Estimate one Vietnam-sourced income category.', [
    opt('kind', 'Nhóm thu nhập', 'Income type', options(nonResidentTypes)),
    amount('Thu nhập/giao dịch trong phạm vi tính thuế', 'In-scope income or transaction amount'),
  ], { amount: 55000000 }, (a) => {
    const [, , , rate, cut] = byKey(nonResidentTypes, a.kind);
    return flat(positive(a.amount - cut), rate);
  }, sources.pit, [label('Không tự xét hiệp định thuế, cư trú hoặc quy đổi thu nhập do bên trả chịu thuế. Dùng công cụ Chuyển nhượng vốn góp nếu cần tính giao dịch vốn đủ điều kiện theo Điều 23.', 'Does not determine residence, tax treaty relief or employer-borne tax. Use equity-interest transfer for a qualifying Article 23 transaction.')]),
  calc('vat-price', 'vat', 'Tách hoặc cộng thuế GTGT', 'Add or extract VAT', 'Đổi giữa giá chưa thuế và giá thanh toán.', 'Convert between pre-tax and VAT-inclusive prices.', [
    opt('mode', 'Loại giá nhập', 'Price basis', [['ex', 'Chưa gồm GTGT', 'VAT-exclusive'], ['inc', 'Đã gồm GTGT', 'VAT-inclusive']]),
    amount(), vatOption(),
  ], { amount: 10000000, vatRate: 'reduced' }, (a, p) => {
    const rate = vatSelected(a.vatRate, p);
    const b = vatPrice(a.amount, rate, a.mode === 'inc');
    return output(b.tax, [r('Giá chưa GTGT', 'VAT-exclusive price', b.subtotal), taxRate(rate), r('Tổng thanh toán', 'Total payable', b.total)], vatNote(a.vatRate, p));
  }, sources.vat),
  calc('vat-credit', 'vat', 'GTGT theo phương pháp khấu trừ', 'VAT credit method', 'Cộng đầu ra theo từng nhóm thuế suất, trừ đầu vào đủ điều kiện.', 'Aggregate output VAT across rates, then deduct eligible input VAT.', [
    field('sales10', 'Doanh thu 10% chưa GTGT', 'Sales at 10%, excluding VAT', optional),
    field('salesReduced', 'Doanh thu đủ điều kiện giảm từ 10%', 'Sales eligible for the reduction from 10%', optional),
    field('sales5', 'Doanh thu 5% chưa GTGT', 'Sales at 5%, excluding VAT', optional),
    field('input', 'Thuế đầu vào được khấu trừ', 'Deductible input VAT', optional),
    field('carry', 'Thuế còn được khấu trừ kỳ trước', 'Prior-period VAT credit', optional),
  ], { sales10: 500000000, salesReduced: 250000000, sales5: 100000000, input: 36000000, carry: 12000000 }, (a, p) => {
    const total = taxAt(a.sales10, 10) + taxAt(a.salesReduced, p.reducedVat ? 8 : 10) + taxAt(a.sales5, 5);
    const balance = total - a.input - a.carry;
    return output(positive(balance), [r('GTGT đầu ra', 'Output VAT', total), r('Tổng GTGT được khấu trừ', 'Total VAT credits', a.input + a.carry), r('Chuyển khấu trừ kỳ sau', 'Unused credit carried forward', positive(-balance))], a.salesReduced ? vatNote('reduced', p) : []);
  }, sources.vat, [label('Nhóm thuế suất 0% không phát sinh thuế đầu ra. Kết quả không xác định quyền hoàn thuế.', 'Zero-rated sales generate no output VAT. This does not determine refund eligibility.')]),
  calc('vat-revenue', 'vat', 'GTGT trực tiếp trên doanh thu', 'Direct VAT on revenue', 'Tính theo nhóm ngành và quy định giảm tỷ lệ nếu đủ điều kiện.', 'Use the activity rate and any eligible reduction.', [
    amount('Doanh thu chịu thuế của kỳ', 'Taxable revenue for the period'),
    opt('activity', 'Nhóm hoạt động', 'Activity group', options(industry)),
    check('small', 'Hộ/cá nhân có tổng doanh thu cả năm không quá 1 tỷ đồng', 'Household/individual with total annual turnover no greater than VND 1bn'),
    check('reduced', 'Giao dịch đủ điều kiện giảm 20% mức tỷ lệ', 'Transaction qualifies for the 20% rate reduction', false, { visible: (_, year) => year === 2026 }),
  ], { amount: 600000000, activity: 'service' }, (a, p) => flat(a.small ? 0 : a.amount, byKey(industry, a.activity)[3] * (a.reduced && p.reducedVat ? .8 : 1)), [...sources.vat, ...sources.household]),
  calc('vat-added-value', 'vat', 'GTGT trên giá trị gia tăng của vàng, bạc, đá quý', 'VAT on value added for gold, silver and gems', 'Ước tính theo chênh lệch giá bán và giá mua tương ứng.', 'Estimate on matching sale and purchase values.', [
    amount('Giá bán đã gồm GTGT', 'VAT-inclusive sale value'),
    field('cost', 'Giá mua tương ứng đã gồm GTGT', 'Matching VAT-inclusive purchase value'),
    field('carry', 'Giá trị gia tăng âm được bù từ kỳ trước cùng năm', 'Eligible negative value added carried from earlier periods in the year', optional),
  ], { amount: 800000000, cost: 730000000 }, (a) => {
    const base = a.amount - a.cost - a.carry;
    return flat(positive(base), 10, [r('Chênh lệch âm chưa bù trừ', 'Unused negative value added', positive(-base))]);
  }, sources.vat),
  calc('household-business', 'business', 'Thuế hộ & cá nhân kinh doanh', 'Household and individual business tax', 'Tính riêng GTGT và TNCN, theo doanh thu hoặc thu nhập.', 'Separate VAT and PIT using turnover or profit.', [
    amount('Doanh thu toàn năm, một nhóm hoạt động', 'Full-year revenue for one activity'),
    opt('activity', 'Nhóm hoạt động', 'Activity group', options(business)),
    opt('mode', 'Phương pháp TNCN muốn áp dụng', 'PIT method to estimate', [['revenue', 'Tỷ lệ trên doanh thu', 'Percentage of revenue'], ['profit', 'Theo thu nhập', 'Tax on profit']]),
    field('expense', 'Chi phí hợp lệ cả năm', 'Deductible annual expenses', { visible: (a) => a.mode === 'profit' && a.activity !== 'property' && Number(a.amount) > cutoff }),
    rate('manualVat', 'Tỷ lệ GTGT đã xác minh', 'Verified VAT rate'),
    check('reduced', 'Doanh thu nhập đều đủ điều kiện giảm 20% tỷ lệ GTGT', 'Entered revenue qualifies in full for the 20% VAT-rate reduction', false, { visible: (_, y) => y === 2026 }),
  ].map((f) => f.id === 'manualVat' ? { ...f, visible: (a) => a.activity === 'digital' && Number(a.amount) > cutoff } : f), { amount: 2400000000, activity: 'service' }, (a, p) => {
    if (a.amount <= cutoff) return output(0, [r('GTGT', 'VAT', 0), r('TNCN', 'PIT', 0)]);
    const [, , , v, t] = byKey(business, a.activity);
    const rental = a.activity === 'property';
    if (rental && a.mode === 'profit') return halt('Cho thuê bất động sản (trừ lưu trú) dùng tỷ lệ doanh thu. Hãy đổi phương pháp.', 'Real-estate rental (excluding accommodation) uses the revenue method. Change the method to proceed.');
    if (a.mode === 'revenue' && !rental && a.amount > p.householdElection) return halt('Doanh thu vượt ngưỡng chọn tỷ lệ. Hãy chọn tính theo thu nhập.', 'Turnover exceeds the election threshold. Choose the profit method.');
    const vatRate = (v ?? a.manualVat) * (p.reducedVat && a.reduced ? .8 : 1);
    const profit = a.mode === 'profit';
    const taxBase = positive(profit ? a.amount - a.expense : a.amount - cutoff);
    const pitRate = profit ? (a.amount <= 3 * billion ? 15 : a.amount <= 50 * billion ? 17 : 20) : t;
    const vat = taxAt(a.amount, vatRate);
    const pit = taxAt(taxBase, pitRate);
    const relief = reduction(pit, a.amount <= 10 * billion);
    return output(vat + pit - relief, [r('GTGT', 'VAT', vat), r('Căn cứ tính TNCN', 'PIT base', taxBase), r('Tỷ lệ/thuế suất TNCN', 'PIT rate', pitRate, 'percent'), r('TNCN trước giảm', 'PIT before relief', pit), r('Giảm TNCN theo NĐ 398', 'PIT relief under Decree 398', relief), r('TNCN sau giảm', 'PIT after relief', pit - relief)]);
  }, [...sources.pit, ...sources.household, ...sources.vat, sources.changes], [hkNote, label('Ước tính cho cá nhân cư trú, doanh thu đồng nhất một nhóm. Kiểm tra chuyển tiếp nếu đang thực hiện ổn định phương pháp tính thuế.', 'For a resident operating one activity. Check transitional rules if subject to a method lock-in.')]),
  calc('corporate-income', 'business', 'Thuế thu nhập doanh nghiệp', 'Corporate income tax', 'Tách lợi nhuận tính thuế, thuế suất và giảm thuế.', 'Show the tax base, statutory rate and relief separately.', [
    amount('Doanh thu thuần bán hàng/dịch vụ trong năm', 'Current-year net sales and service revenue'),
    field('expenses', 'Chi phí được trừ', 'Deductible expenses', optional),
    field('other', 'Doanh thu tài chính và thu nhập khác', 'Financial revenue and other income', optional),
    field('exempt', 'Thu nhập được miễn đã nằm trong số liệu trên', 'Exempt income already included above', optional),
    field('losses', 'Lỗ đủ điều kiện được chuyển', 'Eligible loss carryforward', optional),
    field('previous', 'Tổng doanh thu năm liền trước xác định thuế suất', 'Prior-year statutory turnover for rate selection'),
    check('affiliate', 'Không đủ điều kiện 15%/17% (ví dụ công ty liên kết thuộc diện loại trừ)', 'Not eligible for 15%/17% (e.g. an excluded related enterprise)'),
    check('micro', 'Đã xác nhận miễn thuế theo ngưỡng doanh thu 1 tỷ đồng (NĐ 141)', 'VND 1bn turnover exemption under Decree 141 independently confirmed'),
    check('relief', 'Đã xác nhận đủ điều kiện giảm 30% theo NĐ 398', 'Eligibility for 30% relief under Decree 398 confirmed'),
    field('incentive', 'Số thuế TNDN được miễn/giảm theo ưu đãi khác đã xác minh', 'Other verified CIT incentives (tax amount)', optional),
  ], { amount: 8500000000, expenses: 7000000000, other: 100000000, previous: 7200000000, relief: true }, (a) => {
    const gross = a.amount + a.other;
    const base = positive(gross - a.expenses - a.exempt - a.losses);
    const rate = a.affiliate ? 20 : a.previous <= 3 * billion ? 15 : a.previous <= 50 * billion ? 17 : 20;
    if (a.exempt > gross) return halt('Thu nhập miễn không thể vượt tổng thu nhập đã nhập.', 'Exempt income cannot exceed the total income entered.');
    if (a.micro) {
      if (a.previous > cutoff || a.incentive > 0) return halt('Kiểm tra căn cứ doanh thu năm trước hoặc bỏ khoản ưu đãi nhập cùng miễn toàn bộ.', 'Check prior-year turnover or remove the incentive entered alongside a full exemption.');
      return output(0, [taxable(base)], [label('Giả định toàn bộ phần thu nhập đang tính thuộc diện miễn và đã loại trừ trường hợp không đủ điều kiện.', 'Assumes all entered income is covered by the exemption and exclusions have been checked.')]);
    }
    const tax = taxAt(base, rate);
    if (a.incentive > tax) return halt('Khoản ưu đãi nhập vượt số thuế trước ưu đãi.', 'The entered tax incentive exceeds the tax before incentives.');
    if (a.relief && gross > 10 * billion) return halt('Tổng doanh thu năm hiện tại vượt 10 tỷ đồng. Bỏ chọn giảm 30%.', 'Current-year statutory turnover exceeds VND 10bn. Uncheck the 30% relief.');
    const relief = reduction(tax - a.incentive, a.relief);
    return output(tax - a.incentive - relief, [taxable(base), taxRate(rate), r('TNDN trước ưu đãi', 'CIT before incentives', tax), r('Ưu đãi khác', 'Other incentives', a.incentive), r('Giảm thuế theo NĐ 398', 'Relief under Decree 398', relief)]);
  }, scope32, [domestic, label('Doanh nghiệp mới thành lập, kỳ không đủ 12 tháng, đơn vị phụ thuộc hoặc tổ chức lại: xác định doanh thu theo quy định riêng trước khi nhập. Không tự xác nhận miễn thuế SME.', 'For new businesses, short tax years, dependent units or reorganisations, determine statutory turnover separately. SME exemption eligibility is not inferred.')]),
  calc('corporate-revenue', 'business', 'TNDN theo tỷ lệ doanh thu', 'Corporate income tax on revenue', 'Tính thuế cho doanh nghiệp thuộc phạm vi phương pháp tỷ lệ.', 'Estimate for enterprises in scope of the revenue method.', [
    amount('Doanh thu tính thuế của hoạt động', 'Taxable revenue for the activity'),
    field('total', 'Tổng doanh thu năm theo quy định (mọi hoạt động)', 'Statutory annual turnover (all activities)'),
    opt('activity', 'Nhóm hoạt động', 'Activity group', options(revenueCit)),
    confirmScope, check('relief', 'Đã xác nhận đủ điều kiện giảm 30% theo NĐ 398', 'Eligibility for 30% relief under Decree 398 confirmed'),
    check('exempt', 'Đã xác nhận khoản thu nhập đang tính được miễn toàn bộ', 'The income entered has been confirmed fully exempt'),
  ], { amount: 1800000000, total: 2400000000, activity: 'service', eligible: true, relief: true }, (a, _, year) => {
    if (!a.eligible) return needsScope();
    if (a.amount > a.total) return halt('Doanh thu hoạt động không thể lớn hơn tổng doanh thu năm.', 'Activity revenue cannot exceed annual turnover.');
    if (a.exempt) return output(0, [], [label('Miễn toàn bộ theo xác nhận của người nhập; công cụ không tự xác minh điều kiện.', 'Full exemption assumed as confirmed by the user; eligibility is not determined by the tool.')]);
    if (a.total > (year === 2026 ? 3 : 10) * billion) return halt('Tổng doanh thu vượt phạm vi tính của công cụ cho kỳ đã chọn.', 'Turnover is above the scope of this calculator for the selected period.');
    if (year === 2027 && a.total > 3 * billion) return halt('Luật 33 mở lựa chọn đến 10 tỷ đồng từ 2027. Với khoảng trên 3 đến 10 tỷ, cần đối chiếu hướng dẫn áp dụng và biểu tỷ lệ trước khi tính; Preview không tự mở rộng biểu tỷ lệ hiện hành.', 'Law 33 expands the election to VND 10bn in 2027. For turnover above VND 3bn and up to VND 10bn, confirm implementing guidance and rates; this Preview does not extrapolate the existing schedule.');
    const pct = byKey(revenueCit, a.activity)[5];
    const t = taxAt(a.amount, pct);
    const relief = reduction(t, a.relief);
    return output(t - relief, [taxable(a.amount), taxRate(pct), r('Thuế trước giảm', 'Tax before relief', t), r('Giảm thuế', 'Tax relief', relief)]);
  }, scope32, [label('Biểu tỷ lệ này không dùng cho nhà thầu và không thay cho phương pháp đặc thù của hợp tác xã, đơn vị sự nghiệp hay tổ chức khác.', 'This schedule does not cover foreign contractors or separate rules for cooperatives, public service units or other organisations.')]),
  calc('global-minimum', 'business', 'Thuế tối thiểu toàn cầu · QDMTT', 'Global minimum tax · QDMTT', 'Ước tính thuế bổ sung của các đơn vị thành viên tại Việt Nam.', 'Estimate top-up tax of constituent entities in Vietnam.', [
    confirmScope, amount('Thu nhập ròng GloBE tại Việt Nam', 'Vietnam net GloBE income'),
    field('covered', 'Thuế thuộc phạm vi đã điều chỉnh', 'Adjusted covered taxes', optional),
    field('payroll', 'Chi phí tiền lương đủ điều kiện', 'Eligible payroll', optional),
    field('assets', 'Giá trị tài sản hữu hình đủ điều kiện', 'Eligible tangible asset carrying value', optional),
  ], { eligible: true, amount: 100000000000, covered: 8000000000, payroll: 20000000000, assets: 50000000000 }, (a, p) => {
    if (!a.eligible) return needsScope();
    if (a.amount === 0) return halt('Không có thu nhập ròng GloBE dương để mô phỏng theo phương pháp này.', 'No positive net GloBE income for this simulation.');
    const etr = a.covered / a.amount * 100;
    const carveout = round(a.payroll * p.payrollCarveout + a.assets * p.assetCarveout);
    const excess = positive(a.amount - carveout);
    const top = positive(15 - etr);
    return output(taxAt(excess, top), [r('Thuế suất thực tế', 'Effective tax rate', etr, 'percent'), r('Giảm trừ theo hoạt động thực chất', 'Substance-based exclusion', carveout), r('Lợi nhuận vượt ngưỡng', 'Excess profit', excess), r('Tỷ lệ thuế bổ sung', 'Top-up rate', top, 'percent')]);
  }, sources.globe, [label('Mô phỏng đơn giản; không xét kiểm tra 750 triệu EUR, giảm trừ de minimis, quy tắc an toàn chuyển tiếp, thuế bổ sung kỳ hiện tại hoặc điều chỉnh thuế hoãn lại.', 'Simplified simulation; excludes the EUR 750m test, de minimis, transitional safe harbours, additional current top-up tax and deferred-tax adjustments.')]),
  calc('foreign-contractor', 'trade', 'Thuế nhà thầu nước ngoài', 'Foreign contractor tax', 'Xem riêng căn cứ GTGT/TNDN và quy đổi giá Gross/Net.', 'Show VAT and CIT bases and reconcile gross/net contract prices.', [
    amount('Giá hợp đồng quy đổi sang VND', 'Contract consideration in VND'),
    opt('mode', 'Điều khoản giá hợp đồng', 'Contract price term', [
      ['gross', 'Đã gồm cả GTGT và TNDN', 'Includes VAT and CIT'],
      ['net', 'Nhà thầu thực nhận, chưa gồm cả hai loại thuế', 'Net to contractor, excluding both taxes'],
      ['ex-vat', 'Đã gồm TNDN, chưa gồm GTGT', 'Includes CIT but excludes VAT'],
    ]),
    opt('activity', 'Loại hoạt động', 'Activity', options(contractors)),
    opt('citBasis', 'Căn cứ doanh thu TNDN đã đối chiếu', 'Verified CIT revenue basis', [
      ['unknown', 'Chưa xác định; không trả số thuế khi có cả GTGT và TNDN', 'Not determined; no result when both taxes apply'],
      ['without-vat', 'Không bao gồm GTGT nhà thầu', 'Excludes contractor VAT'],
      ['with-vat', 'Bao gồm GTGT nhà thầu', 'Includes contractor VAT'],
    ]),
    { ...rate('vat', 'Tỷ lệ GTGT trên doanh thu', 'VAT percentage on revenue', 99.99), visible: (a) => a.activity === 'manual' },
    { ...rate('cit', 'Tỷ lệ TNDN trên doanh thu', 'CIT percentage on revenue', 99.99), visible: (a) => a.activity === 'manual' },
  ], { amount: 100000000, mode: 'net', activity: 'service', citBasis: 'without-vat' }, (a) => {
    const [, , , baseV, baseC] = byKey(contractors, a.activity);
    const v = baseV ?? a.vat;
    const c = baseC ?? a.cit;
    if (v && c && a.citBasis === 'unknown') return halt('Cần xác định doanh thu tính TNDN có bao gồm GTGT nhà thầu hay không theo hồ sơ và chế độ áp dụng. Chọn giả định đã đối chiếu trước khi tính.', 'Confirm whether the CIT revenue includes contractor VAT under the applicable rules and records before calculating.');
    const x = foreignContractor(a.amount, v, c, a.mode, a.citBasis);
    if (!x) return halt('Tỷ lệ thuế nhập không cho phép quy đổi hợp lệ.', 'The entered rates do not allow a valid gross-up.');
    const supplier = a.mode === 'net' ? a.amount : x.supplier;
    const gross = a.mode === 'net' ? supplier + x.vat + x.cit : x.total;
    return output(x.vat + x.cit, [r('Doanh thu tính GTGT', 'VAT base', x.vatBase), r('Tỷ lệ GTGT', 'VAT percentage', v, 'percent'), r('GTGT', 'VAT', x.vat), r('Doanh thu tính TNDN', 'CIT base', x.citBase), r('Tỷ lệ TNDN', 'CIT percentage', c, 'percent'), r('TNDN', 'CIT', x.cit), r('Nhà thầu thực nhận', 'Net to contractor', supplier), r('Giá gồm cả hai khoản thuế', 'Total including both taxes', gross)], v && c ? [a.citBasis === 'with-vat' ? label('Giả định doanh thu TNDN gồm GTGT nhà thầu.', 'Assumption: CIT revenue includes contractor VAT.') : label('Giả định doanh thu TNDN không gồm GTGT nhà thầu.', 'Assumption: CIT revenue excludes contractor VAT.')] : []);
  }, sources.fct, [label('Chỉ mô phỏng phương pháp tỷ lệ trên doanh thu cho một cấu phần hợp đồng với tổ chức nước ngoài. Không tự phân loại SaaS, bản quyền, điều khoản Incoterms, hiệp định thuế, thanh toán hộ hoặc giảm thuế. Có thể nhập tỷ lệ đã thẩm định.', 'Revenue-percentage scenario for one component of a contract with a foreign entity. SaaS, royalties, Incoterms, treaties, amounts paid on behalf and relief are not inferred. Verified rates can be entered.')]),
  calc('excise', 'trade', 'Thuế tiêu thụ đặc biệt', 'Special consumption tax', 'Áp biểu theo sản phẩm, thời điểm và giá nhập.', 'Apply product rates, effective dates and price terms.', [
    opt('product', 'Sản phẩm / dịch vụ', 'Product or service', [...options(excises.filter((x) => x[0] !== 'manual')), ['petrol', 'Xăng khoáng', 'Mineral gasoline'], ['e5', 'Xăng E5', 'E5 gasoline'], ['e10', 'Xăng E10', 'E10 gasoline'], ...options(excises.filter((x) => x[0] === 'manual'))]),
    opt('mode', 'Cơ sở giá (đã loại GTGT và BVMT)', 'Price basis (excluding VAT and environmental tax)', [['ex', 'Chưa gồm TTĐB', 'Excluding excise'], ['inc', 'Đã gồm TTĐB', 'Including excise']]),
    amount('Tổng giá sau khi điều chỉnh đúng căn cứ', 'Price after statutory adjustments'),
    num('packs', 'Số bao thuốc lá điếu (quy chuẩn 20 điếu/bao)', 'Cigarette packs (20-stick equivalents)', { step: 1, max: 1e8, visible: (a, year) => a.product === 'cigarettes' && year === 2027 }),
    { ...rate('manual', 'Thuế suất tương đối đã xác minh', 'Verified ad valorem rate', 999), visible: (a) => a.product === 'manual' },
    opt('fuelPeriod', 'Thời điểm phát sinh năm 2027', 'Transaction period in 2027', [['q1', '01/01–31/03/2027', '1 January–31 March 2027'], ['after', 'Từ 01/04/2027', 'From 1 April 2027']], 'q1', { visible: (a, year) => isFuel(a) && year === 2027 }),
  ], { amount: 140000000, product: 'beer' }, (a, _, y) => {
    const rates = byKey(excises, a.product)?.[3];
    const pct = isFuel(a) ? (y === 2026 || a.fuelPeriod !== 'after' ? 0 : { petrol: 10, e5: 8, e10: 7 }[a.product]) : rates?.[y === 2027 ? 1 : 0] ?? a.manual;
    const specific = y === 2027 && a.product === 'cigarettes' ? a.packs * 2000 : 0;
    if (a.mode === 'inc' && a.amount < specific) return halt('Giá đã gồm thuế thấp hơn phần thuế tuyệt đối; kiểm tra số bao hoặc cơ sở giá.', 'The tax-inclusive price is below the specific tax. Check the pack count or price basis.');
    const base = a.mode === 'inc' ? round((a.amount - specific) / (1 + pct / 100)) : a.amount;
    return output(a.mode === 'inc' ? a.amount - base : taxAt(base, pct) + specific, [taxable(base), taxRate(pct), ...(specific > 0 ? [r('Thành phần thuế tuyệt đối', 'Specific tax component', specific)] : [])]);
  }, sources.excise, [label('Mốc cuối 2026 của xăng là tháng 11–12. Ô tô điện chạy pin giữ mức theo Luật 09 đến hết 2030. Với xe khác cấu hình hoặc hàng chịu cả mức tuyệt đối chưa liệt kê (ví dụ xì gà), cần tính riêng.', 'The late-2026 fuel snapshot is November–December. Battery-electric vehicles retain the rates under Law 09 through 2030. For other vehicles or other combined-tax goods such as cigars, calculate separately.')]),
  calc('customs', 'trade', 'Thuế xuất khẩu & nhập khẩu', 'Export and import duties', 'Tách thuế theo trị giá hải quan và từng sắc thuế.', 'Break down taxes on a confirmed customs value.', [
    opt('mode', 'Chiều hàng', 'Trade flow', [['import', 'Nhập khẩu', 'Import'], ['export', 'Xuất khẩu', 'Export']]),
    amount('Trị giá tính thuế hải quan', 'Taxable customs value'), rate('duty', 'Thuế suất xuất khẩu/nhập khẩu theo mã HS', 'Verified export/import duty rate', 999),
    { ...rate('excise', 'Thuế suất TTĐB khi nhập khẩu', 'Import excise rate', 999), ...optional, visible: (a) => a.mode === 'import' },
    field('eco', 'Số thuế bảo vệ môi trường đã xác định', 'Applicable environmental tax', { ...optional, visible: (a) => a.mode === 'import' }),
    vatOption('vatRate', { visible: (a) => a.mode === 'import' }, true),
  ], { amount: 450000000, duty: 12, excise: 20, eco: 3000000 }, (a, p) => {
    const duty = taxAt(a.amount, a.duty);
    if (a.mode === 'export') return flat(a.amount, a.duty);
    const excise = taxAt(a.amount + duty, a.excise);
    const base = a.amount + duty + excise + a.eco;
    const vat = taxAt(base, vatSelected(a.vatRate, p));
    return output(duty + excise + a.eco + vat, [r('Thuế nhập khẩu', 'Import duty', duty), r('TTĐB', 'Excise', excise), r('Thuế BVMT', 'Environmental tax', a.eco), r('Căn cứ GTGT', 'VAT base', base), r('Thuế GTGT', 'VAT', vat)], vatNote(a.vatRate, p));
  }, [...sources.customs, ...sources.excise], [label('Nhập thuế suất đã tra theo mã HS, xuất xứ và loại hình. Không tính thuế tuyệt đối, phòng vệ thương mại hoặc miễn giảm trong khâu nhập.', 'Enter rates verified against the HS code, origin and regime. Specific duties, trade remedies and import exemptions are not included.')]),
  calc('natural-resources', 'land', 'Thuế tài nguyên', 'Natural resource tax', 'Tính theo sản lượng, giá đơn vị và biểu thuế dành cho dầu khí.', 'Use taxable output, unit value and oil/gas schedules.', [
    opt('kind', 'Tài nguyên', 'Resource', options(resources)),
    num('quantity', 'Sản lượng tính thuế trong kỳ', 'Taxable quantity for period', { max: 1e12, visible: (a) => a.kind !== 'oil' && a.kind !== 'gas' }),
    num('daily', 'Sản lượng khai thác bình quân một ngày', 'Average daily production', { max: 1e10, visible: (a) => a.kind === 'oil' || a.kind === 'gas' }),
    num('days', 'Số ngày khai thác trong kỳ', 'Production days', { min: 1, max: 366, step: 1, visible: (a) => a.kind === 'oil' || a.kind === 'gas' }),
    check('encouraged', 'Dự án thuộc diện khuyến khích đầu tư', 'Investment-encouraged project', false, { visible: (a) => a.kind === 'oil' || a.kind === 'gas' }),
    field('price', 'Giá tính thuế mỗi đơn vị', 'Taxable unit value'),
    { ...rate(), visible: (a) => a.kind === 'manual' },
  ], { kind: 'copper', quantity: 1200, price: 240000 }, (a) => {
    if (a.kind === 'oil' || a.kind === 'gas') {
      const bands = resourceBands(a.kind, a.daily, a.days, a.price, a.encouraged);
      return output(bands.reduce((sum, b) => sum + b.tax, 0), [taxable(a.daily * a.days * a.price), ...bands.map((b) => r('Thuế theo bậc ' + b.rate + '%', 'Tax at ' + b.rate + '%', b.tax))]);
    }
    return flat(a.quantity * a.price, byKey(resources, a.kind)[3] ?? a.rate);
  }, [...sources.resources, ['1084/2015/UBTVQH13', 'https://congbao.chinhphu.vn/van-ban/nghi-quyet-so-1084-2015-ubtvqh13-18497.htm']], [label('Nhập sản lượng và giá tính thuế hợp lệ, không tự suy ra giá tối thiểu hoặc khoản miễn giảm của địa phương.', 'Enter eligible output and official taxable prices. Local minimum prices and exemptions are not inferred.')]),
  calc('environmental', 'trade', 'Thuế bảo vệ môi trường', 'Environmental protection tax', 'Tính theo đơn vị hàng hóa và mức thuế từng kỳ.', 'Calculate by product unit and period-specific amounts.', [
    opt('kind', 'Hàng hóa và đơn vị', 'Product and unit', options(environmental)),
    num('quantity', 'Số lượng hàng chịu thuế', 'Taxable quantity', { max: 1e12 }),
  ], { kind: 'petrol', quantity: 1500 }, (a, _, y) => {
    const [, , , standard, temporary] = byKey(environmental, a.kind);
    const rate = y === 2026 ? temporary ?? standard : standard;
    return output(round(a.quantity * rate), [r('Số lượng tính thuế', 'Taxable quantity', a.quantity, 'number'), r('Mức thuế mỗi đơn vị', 'Tax per unit', rate)], temporary === 0 ? [label('Mức 0 đồng/lít đối với nhóm nhiên liệu được kéo dài đến 31/12/2026. Kịch bản 2027 dùng biểu cơ sở nếu không có quy định mới.', 'The zero rate for the specified fuels was extended through 31 December 2026. The 2027 scenario uses the general schedule absent a later measure.')] : []);
  }, [...sources.environment, ['43/2026/NQ-CP', 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/9/43_2026_nq-cp_30092026_1-signed.signed.pdf']]),
  calc('non-agricultural-land', 'land', 'Thuế sử dụng đất phi nông nghiệp', 'Non-agricultural land use tax', 'Tách bậc hạn mức hoặc áp thuế suất theo mục đích sử dụng.', 'Apply residential bands or a use-specific rate.', [
    opt('kind', 'Nhóm đất', 'Land category', [
      ['home', 'Đất ở', 'Residential'], ['apartment', 'Nhà chung cư (diện tích phân bổ)', 'Apartment (allocated area)'],
      ['business', 'Đất sản xuất, kinh doanh', 'Commercial/industrial'], ['misused', 'Đất sử dụng sai mục đích', 'Improperly used land'],
      ['unused', 'Đất bỏ hoang đủ điều kiện phân loại', 'Land classified as abandoned'],
      ['phased', 'Đất dự án phân kỳ đã được phê duyệt', 'Approved phased project land'],
      ['encroached', 'Đất lấn, chiếm', 'Encroached land'],
    ]),
    num('area', 'Diện tích chịu thuế (m²)', 'Taxable area (m²)', { max: 1e10 }),
    field('price', 'Giá tính thuế một m²', 'Taxable value per m²'),
    num('limit', 'Hạn mức đất ở (m²)', 'Residential limit (m²)', { min: .01, max: 1e10, visible: (a) => a.kind === 'home' }),
    opt('timing', 'Thời điểm áp dụng năm 2027', 'Applicable time in 2027', [['h1', 'Trước 01/07/2027', 'Before 1 July 2027'], ['h2', 'Từ 01/07/2027', 'From 1 July 2027']], 'h1', { visible: (a, y) => y === 2027 && a.kind === 'unused' }),
    opt('relief', 'Miễn/giảm đã xác minh', 'Verified exemption or relief', [['none', 'Không', 'None'], ['half', 'Giảm 50% cho phần đất đang tính', '50% relief on the entered land'], ['full', 'Miễn toàn bộ phần đất đang tính', 'Full exemption on the entered land']]),
  ], { area: 220, price: 12000000, limit: 100 }, (a, _, y) => {
    const newRate = y === 2027 && a.timing === 'h2';
    if (a.kind === 'encroached' && a.relief !== 'none') return halt('Công cụ không áp miễn, giảm cho đất lấn, chiếm.', 'Relief is not applied to encroached land in this calculator.');
    const bands = a.kind === 'home' ? landBands(a.area, a.limit) : [[a.area, { apartment: .03, business: .03, misused: .15, unused: newRate ? .2 : .15, phased: .03, encroached: .2 }[a.kind]]];
    const t = round(bands.reduce((sum, [area, pct]) => sum + area * a.price * pct / 100, 0));
    return output(taxAt(t, { full: 0, half: 50, none: 100 }[a.relief]), [...bands.filter(([area]) => area > 0).map(([area, pct]) => r('Diện tích chịu mức ' + pct + '% (m²)', 'Area taxed at ' + pct + '% (m²)', area, 'number')), r('Thuế trước miễn/giảm', 'Tax before relief', t)]);
  }, [...sources.land, sources.changes], [label('Tính một nhóm đất theo giá, hạn mức đã tra. Không tự phân bổ nhiều thửa, gộp nghĩa vụ hoặc xác định diện miễn theo địa phương.', 'Single category using verified values and limits. Does not allocate multiple properties, consolidate liability or determine local exemptions.')]),
  calc('agricultural-land', 'land', 'Thuế sử dụng đất nông nghiệp', 'Agricultural land use tax', 'Sàng lọc trường hợp miễn đến hết năm 2030.', 'Screen eligibility for the exemption through 2030.', [
    opt('kind', 'Hồ sơ thuộc trường hợp miễn theo chính sách kéo dài?', 'Is the case covered by the extended exemption?', [['unknown', 'Chưa xác định', 'Not determined'], ...yesNo]),
  ], { kind: 'yes' }, (a) => a.kind === 'yes'
    ? output(0, [], [label('Áp dụng đến hết 31/12/2030 nếu hồ sơ đúng đối tượng được miễn.', 'Through 31 December 2030 if the statutory exemption is satisfied.')])
    : halt('Không suy ra số thuế. Xác minh đối tượng, dạng đất và định suất với hồ sơ thực tế.', 'No estimate. Confirm user category, land type and statutory assessment for the case.'), sources.farm),
];

export function defaultTaxValues(tool) {
  return Object.fromEntries(tool.fields.map((f) => [f.id, f.initial ?? (f.type === 'awards' ? [{ value: '', count: '1' }] : '')]));
}

export function parseTaxField(raw, f) {
  const value = String(raw ?? '').trim();
  if (value === '') return f.optional ? (f.initial ?? undefined) : null;
  if (f.type === 'money' && !/^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+|\d{1,3}(?: \d{3})+)$/.test(value)) return null;
  if (f.type === 'number' && !/^(?:\d+|\d+[.,]\d+)$/.test(value)) return null;
  const n = f.type === 'money' ? Number(value.replace(/[., ]/g, '')) : Number(value.replace(',', '.'));
  if (!Number.isFinite(n) || n < (f.min ?? 0) || n > (f.max ?? 9e14) || (f.step === 1 && !Number.isSafeInteger(n))) return null;
  return n;
}

export function evaluateTax(tool, raw, year) {
  const period = periods[year];
  if (!period) return { state: 'invalid' };
  const a = {};
  for (const f of tool.fields) {
    if (f.visible && !f.visible({ ...raw, ...a }, year)) continue;
    const value = raw[f.id];
    if (f.type === 'check') a[f.id] = value === true;
    else if (f.type === 'select') {
      if (!f.options.some(([key]) => key === value)) return { state: 'invalid', field: f.id };
      a[f.id] = value;
    } else if (f.type === 'awards') {
      if (!Array.isArray(value) || !value.length || value.length > 15) return { state: 'invalid', field: f.id };
      if (value.every((row) => String(row.value).trim() === '')) return { state: 'empty' };
      a[f.id] = value.map((row) => ({ value: parseTaxField(row.value, { type: 'money', max: 1e12 }), count: parseTaxField(row.count, { type: 'number', step: 1, min: 1, max: 1000 }) }));
      if (a[f.id].some((row) => row.value === null || row.count === null)) return { state: 'invalid', field: f.id };
    } else {
      if (String(value ?? '').trim() === '' && !f.optional) return { state: 'empty', field: f.id };
      const parsed = parseTaxField(value, f);
      if (parsed === null) return { state: 'invalid', field: f.id };
      a[f.id] = parsed;
    }
  }
  const allOptional = tool.fields.filter((f) => f.type === 'money').every((f) => f.optional);
  if (allOptional && tool.id === 'vat-credit' && !Object.values(a).some((v) => v > 0)) return { state: 'empty' };
  const result = tool.compute(a, period, year);
  if (result.blocked) return { state: 'blocked', ...result };
  if (![result.tax, ...result.rows.map((row) => row.value)].every((n) => Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER)) return { state: 'overflow' };
  return { state: 'result', ...result };
}

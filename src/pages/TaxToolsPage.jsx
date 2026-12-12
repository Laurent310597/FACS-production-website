import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, ArrowRight, Bitcoin, BookOpen, BriefcaseBusiness, Building2, ChartCandlestick, ChartLine, ChevronDown, Clipboard, Container, Copyright, Earth, Gem, Gift, Globe, Handshake, House, LandPlot, Leaf, Percent, Pickaxe, PiggyBank, Plane, ReceiptText, Search, ShieldCheck, Ship, Store, TrendingUp, Trophy, UserRound, Wallet, Wheat, Wine } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SiteBackdrop from '../components/site/SiteBackdrop';
import { useLanguage } from '../components/LanguageContext';
import { defaultTaxValues, evaluateTax, normalizeTaxSearch, parseTaxField, taxCalculators, taxGroups } from '../lib/taxCalculators';
import './TaxToolsPage.css';

const inputClass = 'tax-input min-h-12 w-full min-w-0 rounded-2xl border px-4 py-2.5 text-base';
const softButton = 'tax-button inline-flex min-h-11 items-center justify-center rounded-xl border px-3.5 py-2 text-sm font-semibold transition disabled:opacity-40';
const panel = 'site-card is-in tax-panel min-w-0 rounded-[28px] border p-5 md:p-7';
// Filter and period chips: rounded pills, as on the Legal Calendar page.
const chipClass = 'tax-button inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold transition';
// Same pill as the "All Tools" link on the other /tools pages.
const pillClass = 'inline-flex items-center gap-2 rounded-xl border border-cyan-200/20 bg-cyan-300/[0.06] px-4 py-2 text-sm text-cyan-100';
const groupIcons = { personal: UserRound, assets: Gem, vat: ReceiptText, business: Building2, trade: Ship, land: LandPlot };
// One icon per calculator so cards in the same tax group are easy to tell apart.
const toolIcons = {
  salary: Wallet, 'real-estate-transfer': House, 'securities-transfer': ChartCandlestick, 'capital-transfer': Handshake,
  'investment-income': PiggyBank, 'digital-gold': Bitcoin, winnings: Trophy, 'inheritance-gifts': Gift,
  'royalties-franchising': Copyright, 'other-assets': Globe, 'non-resident': Plane,
  'vat-price': ReceiptText, 'vat-credit': ArrowLeftRight, 'vat-revenue': Percent, 'vat-added-value': Gem,
  'household-business': Store, 'corporate-income': Building2, 'corporate-revenue': ChartLine, 'global-minimum': Earth,
  'foreign-contractor': BriefcaseBusiness, excise: Wine, customs: Container, 'natural-resources': Pickaxe,
  environmental: Leaf, 'non-agricultural-land': LandPlot, 'agricultural-land': Wheat,
};
// Open on the period in force today (Vietnam time): late 2026 until 31/12/2026, then 2027.
const defaultYear = () => Date.now() < Date.parse('2027-01-01T00:00:00+07:00') ? 2026 : 2027;
const byId = Object.fromEntries(taxCalculators.map((tool) => [tool.id, tool]));

const numberFormat = {
  vi: new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 4 }),
  en: new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 }),
};
const format = (value, unit, locale) => {
  const n = numberFormat[locale].format(value);
  return unit === 'money' ? n + (locale === 'vi' ? ' ₫' : ' VND') : unit === 'percent' ? n + '%' : n;
};

function PrizeRows({ rows, onChange, t }) {
  const updateRow = (i, key, value) => onChange(rows.map((row, j) => i === j ? { ...row, [key]: value } : row));
  return <fieldset className="grid gap-3">
    <legend className="mb-2 text-sm font-semibold text-slate-200">{t('Giải thưởng & số vé/lần', 'Prizes and ticket/win counts')}</legend>
    {rows.map((row, i) => <div key={i} className="tax-inset grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2 rounded-xl border p-3">
      <label className="grid gap-1.5 text-sm">{t('Giải mỗi vé/lần', 'Prize per ticket/win')} {i + 1}
        <input className={inputClass} inputMode="numeric" value={row.value} onChange={(e) => updateRow(i, 'value', e.target.value)} placeholder="0" />
      </label>
      <label className="grid gap-1.5 text-sm">{t('Số vé/lần', 'Count')} {i + 1}
        <input className={inputClass} inputMode="numeric" value={row.count} onChange={(e) => updateRow(i, 'count', e.target.value)} />
      </label>
      {rows.length > 1 && <button type="button" className={softButton + ' col-span-2 justify-self-start'} onClick={() => onChange(rows.filter((_, j) => i !== j))}>{t('Bỏ dòng', 'Remove row')} {i + 1}</button>}
    </div>)}
    <button type="button" className={softButton + ' justify-self-start'} disabled={rows.length >= 15} onClick={() => onChange([...rows, { value: '', count: '1' }])}>{t('Thêm mức giải', 'Add prize amount')}</button>
  </fieldset>;
}

function TaxField({ field, value, onChange, invalid, locale, t }) {
  if (field.type === 'awards') return <PrizeRows rows={value} onChange={onChange} t={t} />;
  if (field.type === 'check') return <label className="tax-inset flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-relaxed text-slate-200">
    <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="tax-checkbox mt-0.5 size-5 shrink-0" />
    <span>{field.label[locale]}</span>
  </label>;
  const label = field.label[locale];
  if (field.type === 'select') return <label className="grid min-w-0 gap-2 text-sm font-semibold text-slate-200">
    <span>{label}</span>
    <span className="relative block min-w-0">
      <select className={inputClass + ' appearance-none pr-10'} value={value} onChange={(e) => onChange(e.target.value)}>
        {field.options.map(([key, vi, en]) => <option key={key} value={key}>{t(vi, en)}</option>)}
      </select>
      <ChevronDown size={17} aria-hidden="true" className="pointer-events-none absolute right-3 top-4 text-cyan-200" />
    </span>
  </label>;
  return <label className="grid min-w-0 gap-2 text-sm font-semibold text-slate-200">
    <span>{label} {field.suffix ? '(' + field.suffix + ')' : field.type === 'money' ? '(VND)' : ''}</span>
    <input className={inputClass} inputMode={field.type === 'money' || field.step === 1 ? 'numeric' : 'decimal'}
      value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={invalid || undefined} placeholder="0" autoComplete="off" />
  </label>;
}

function Estimate({ result, tool, raw, year, locale, t }) {
  const [status, setStatus] = useState(null);
  const copyText = result.state === 'result' ? [
    'FACS · ' + tool.title[locale] + ' · ' + year,
    result.headline[locale] + ': ' + format(result.tax, 'money', locale),
    ...result.rows.map((row) => row.label[locale] + ': ' + format(row.value, row.unit, locale)),
    ...[...tool.notes, ...result.notes].map((note) => note[locale]),
    t('Ước tính tham khảo; không dùng thay hồ sơ kê khai.', 'Indicative estimate; not a substitute for a tax filing.'),
  ].join('\n') : '';
  const currentStatus = status?.content === copyText ? status.message : '';
  async function copyEstimate() {
    try {
      await navigator.clipboard.writeText(copyText);
      setStatus({ content: copyText, message: t('Đã sao chép.', 'Copied.') });
    } catch {
      setStatus({ content: copyText, message: t('Không thể truy cập bộ nhớ tạm. Vui lòng chọn và sao chép kết quả trên màn hình.', 'Clipboard unavailable. You can select and copy the displayed result.') });
    }
  }
  let message;
  if (result.state === 'blocked') message = result.blocked[locale];
  if (result.state === 'overflow') message = t('Số liệu quá lớn để tính chính xác. Hãy kiểm tra lại đơn vị và giá trị.', 'Amounts exceed the reliable calculation range. Check the units and values.');
  if (result.state === 'invalid') {
    const name = tool.fields.find((f) => f.id === result.field)?.label[locale];
    message = t('Kiểm tra số nhập hoặc giới hạn của trường: ', 'Check the format or range for: ') + (name ?? '—');
  }
  if (result.state === 'empty') message = t('Nhập số liệu hoặc chọn Dùng số mẫu để xem kết quả.', 'Enter your figures or load the example to see a result.');
  const selectedMode = tool.id === 'salary' && raw.mode === 'net';
  return <section aria-label={t('Kết quả tính thuế', 'Tax estimate')} className={panel + ' tax-result-panel'}>
    <p className="text-sm font-semibold uppercase tracking-[.14em] text-cyan-200">{t('Kết quả ước tính', 'Estimate')} · {year}</p>
    {result.state === 'result' ? <>
      <div className="tax-total mt-4 rounded-2xl border p-4">
        <p className="text-sm text-slate-200">{result.headline[locale]}</p>
        <p className="mt-1 break-words text-3xl font-bold tabular-nums text-cyan-100" aria-live="polite">{format(result.tax, 'money', locale)}</p>
        {selectedMode && <p className="mt-2 text-sm text-slate-300">{t('Tính ngược từ lương Net.', 'Calculated from net pay.')}</p>}
      </div>
      {result.rows.length > 0 && <dl className="tax-breakdown mt-4">{result.rows.map((row) => <div key={row.label.vi} className="grid grid-cols-1 gap-1 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-3">
        <dt className="text-slate-300">{row.label[locale]}</dt><dd className="break-words font-semibold tabular-nums text-white sm:text-right">{format(row.value, row.unit, locale)}</dd>
      </div>)}</dl>}
      {result.notes.map((note) => <p key={note.vi} className="tax-warning mt-3 rounded-xl p-3 text-sm leading-relaxed">{note[locale]}</p>)}
      <button onClick={copyEstimate} className={softButton + ' mt-4 gap-2'} type="button"><Clipboard size={16} aria-hidden="true" />{t('Sao chép kết quả', 'Copy estimate')}</button>
    </> : <p role="status" className="tax-inset mt-4 rounded-xl border p-4 text-sm leading-relaxed text-slate-200">{message}</p>}
    <span className="mt-2 block min-h-5 text-sm text-cyan-100" role="status">{currentStatus}</span>
    <details className="tax-legal border-t pt-3" open>
      <summary className="cursor-pointer text-sm font-semibold text-slate-100">{t('Căn cứ và giới hạn áp dụng', 'Legal basis and limits')}</summary>
      {tool.notes.map((note) => <p key={note.vi} className="mt-3 text-sm leading-relaxed text-slate-300">{note[locale]}</p>)}
      <ul className="mt-3 flex flex-wrap gap-2">
        {tool.legal.map(([name, url]) => <li key={name}><a className="tax-button tax-source inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 text-sm underline-offset-4 hover:underline" href={url} target="_blank" rel="noreferrer"><BookOpen size={14} aria-hidden="true" />{name}</a></li>)}
      </ul>
    </details>
  </section>;
}

function Editor({ tool, year, locale, t }) {
  const [raw, setRaw] = useState(() => defaultTaxValues(tool));
  const result = evaluateTax(tool, raw, year);
  // Use normalised numbers in visibility predicates, including pasted VND values.
  const visibilityValues = Object.fromEntries(tool.fields.map((f) => [f.id, ['money', 'number'].includes(f.type) ? parseTaxField(raw[f.id], f) : raw[f.id]]));
  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,.84fr)]">
    <section className={panel} aria-label={t('Thông số tính thuế', 'Calculation inputs')}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-bold">{t('Thông số tính', 'Calculation inputs')}</h3>
        <div className="flex flex-wrap gap-2">
          <button className={softButton} type="button" onClick={() => setRaw({ ...defaultTaxValues(tool), ...tool.example })}>{t('Dùng số mẫu', 'Load example')}</button>
          <button className={softButton} type="button" onClick={() => setRaw(defaultTaxValues(tool))}>{t('Xóa dữ liệu', 'Reset')}</button>
        </div>
      </div>
      <div className="grid gap-4">
        {tool.fields.filter((f) => !f.visible || f.visible(visibilityValues, year)).map((f) => <TaxField key={f.id} field={f}
          value={raw[f.id]} onChange={(value) => setRaw((prev) => ({ ...prev, [f.id]: value }))} invalid={result.state === 'invalid' && result.field === f.id} locale={locale} t={t} />)}
      </div>
    </section>
    <Estimate result={result} tool={tool} raw={raw} year={year} locale={locale} t={t} />
  </div>;
}

export default function TaxToolsPage() {
  const language = useLanguage();
  const locale = language.language === 'vi' ? 'vi' : 'en';
  const t = (vi, en) => locale === 'vi' ? vi : en;
  const [params, setParams] = useSearchParams();
  const [group, setGroup] = useState('all');
  const [search, setSearch] = useState('');
  const headingRef = useRef(null);
  const pendingFocus = useRef(false);
  const key = params.get('tool');
  const tool = Object.hasOwn(byId, key) ? byId[key] : undefined;
  const fallbackYear = defaultYear();
  const year = params.get('year') === '2026' ? 2026 : params.get('year') === '2027' ? 2027 : fallbackYear;
  const query = normalizeTaxSearch(search.trim());
  const found = taxCalculators.filter((item) => (group === 'all' || item.group === group) &&
    (!query || normalizeTaxSearch([item.id, item.title.vi, item.title.en, item.description.vi, item.description.en, taxGroups[item.group].vi].join(' ')).includes(query)));
  useEffect(() => {
    const prev = document.title;
    document.title = (tool?.title[locale] ?? (locale === 'vi' ? 'Bộ công cụ thuế 2026–2027' : '2026–2027 Tax Calculators')) + ' | FACS';
    return () => { document.title = prev; };
  }, [tool, locale]);
  useEffect(() => {
    if (pendingFocus.current) {
      pendingFocus.current = false;
      headingRef.current?.focus();
    }
  }, [tool]);
  const selectTool = (id) => {
    pendingFocus.current = true;
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id) next.set('tool', id); else next.delete('tool');
      return next;
    });
  };
  const setYear = (y) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (y === fallbackYear) next.delete('year'); else next.set('year', String(y));
    return next;
  }, { replace: true, preventScrollReset: true });
  return <div className="min-h-screen bg-[#0d1726] text-white">
    <Navbar />
    <main className="tax-desk" data-no-translate>
      <section className="tax-hero relative isolate overflow-hidden border-b py-16 md:py-24">
        <SiteBackdrop />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(34,211,238,0.14),transparent_32%)]" aria-hidden="true" />
        <div className="z-10 container relative mx-auto px-6 lg:px-12">
          <h1 className="max-w-4xl text-5xl font-bold leading-[1.05] tracking-[-3px] lg:text-7xl">{t('Bộ công cụ thuế 2026–2027', '2026–2027 Tax Calculators')}</h1>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-slate-400 md:text-lg">{t('26 tiện ích cho cá nhân và doanh nghiệp. Chọn kỳ áp dụng, nhập số liệu và xem căn cứ ngay cạnh kết quả.', '26 tools for individuals and businesses. Select a period, enter your figures and see the legal basis alongside the result.')}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/tools" className={pillClass}><TrendingUp size={16} aria-hidden="true" />{t('Tất cả công cụ', 'All Tools')}</Link>
            <div role="group" aria-label={t('Kỳ áp dụng', 'Rule period')} className="tax-inset inline-flex flex-wrap items-center gap-1 rounded-full border p-1">
              <span className="px-2.5 text-sm font-semibold text-slate-300">{t('Kỳ áp dụng', 'Rule period')}</span>
              {[2026, 2027].map((y) => <button key={y} type="button" onClick={() => setYear(y)} aria-pressed={year === y}
                className={chipClass}>{y === 2026 ? t('Cuối 2026', 'Late 2026') : '2027'}</button>)}
            </div>
          </div>
        </div>
      </section>
      <section className="container mx-auto px-6 py-12 lg:px-12 lg:py-16">
        {!tool ? <>
          <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold">{t('Chọn công cụ', 'Choose a calculator')}</h2>
          <div className="mt-4 grid gap-3">
            <label className="relative block max-w-xl">
              <span className="sr-only">{t('Tìm công cụ thuế', 'Search tax calculators')}</span>
              <Search size={18} aria-hidden="true" className="absolute top-3.5 left-4 text-cyan-200" />
              <input className={inputClass + ' pl-11'} type="search" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder={t('Tìm: lương, nhà thầu, GTGT, bất động sản…', 'Search: salary, contractors, VAT, real estate…')} />
            </label>
            <div className="flex flex-wrap gap-2" aria-label={t('Nhóm sắc thuế', 'Tax categories')}>
              {['all', ...Object.keys(taxGroups)].map((key) => <button key={key} type="button" aria-pressed={group === key} onClick={() => setGroup(key)}
                className={chipClass}>{key === 'all' ? t('Tất cả', 'All') : taxGroups[key][locale]}</button>)}
            </div>
            <p role="status" className="text-sm text-slate-300">{found.length} {t('công cụ phù hợp', 'matching tools')}</p>
          </div>
          {found.length ? <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {found.map((item) => { const Icon = toolIcons[item.id] ?? groupIcons[item.group]; return <button key={item.id} type="button" onClick={() => selectTool(item.id)}
              className="site-card site-tile is-in group flex flex-col items-start rounded-[28px] border border-cyan-200/12 bg-white/[0.035] p-6 text-left transition hover:-translate-y-1 hover:border-cyan-200/30 hover:bg-cyan-300/[0.055]">
              <span className="flex w-full items-center justify-between gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-300/10 text-cyan-200"><Icon size={23} aria-hidden="true" /></span>
                <span className="text-sm font-medium text-cyan-200">{taxGroups[item.group][locale]}</span>
              </span>
              <span className="mt-5 block text-xl font-bold text-white">{item.title[locale]}</span>
              <span className="mt-3 block text-sm leading-relaxed text-slate-400">{item.description[locale]}</span>
              <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-cyan-200">{t('Mở tiện ích', 'Open Resource')}<ArrowRight size={15} aria-hidden="true" className="transition group-hover:translate-x-1" /></span>
            </button>; })}
          </div> : <p className={panel + ' mt-5'}>{t('Không tìm thấy công cụ. Hãy thử bỏ bộ lọc hoặc nhập từ khóa khác.', 'No tools found. Try clearing the filter or using another search term.')}</p>}
        </> : <>
          <button type="button" onClick={() => selectTool('')} className={pillClass}><ArrowLeft size={16} aria-hidden="true" />{t('Về danh sách công cụ thuế', 'Back to tax calculators')}</button>
          <div className="mb-6 mt-5">
            <p className="text-sm font-semibold text-cyan-200">{taxGroups[tool.group][locale]}</p>
            <h2 ref={headingRef} tabIndex={-1} className="mt-1 text-3xl font-bold sm:text-4xl">{tool.title[locale]}</h2>
            <p className="mt-2 text-base text-slate-300">{tool.description[locale]}</p>
          </div>
          <Editor key={tool.id} tool={tool} year={year} locale={locale} t={t} />
        </>}
        <div className="tax-inset mt-9 flex items-start gap-3 rounded-2xl border p-4 text-sm leading-relaxed text-slate-300">
          <ShieldCheck size={19} aria-hidden="true" className="mt-0.5 shrink-0 text-cyan-200" />
          <p>{t('Số liệu nhập được tính ngay trên trình duyệt, không gửi lên máy chủ. Bộ quy tắc đối chiếu đến 10/12/2026. Kết quả dùng để tham khảo, không thay thế hồ sơ kê khai, quyết toán hoặc tư vấn theo giao dịch.', 'Amounts are calculated in your browser, not sent to a server. Rules checked through 10 December 2026. Results are indicative and do not replace a filing, settlement or transaction-specific advice.')}</p>
        </div>
      </section>
    </main>
    <Footer />
  </div>;
}

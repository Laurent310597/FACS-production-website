import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Calculator, ChevronDown, Clipboard, Search, ShieldCheck } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SiteBackdrop from '../components/site/SiteBackdrop';
import { useLanguage } from '../components/LanguageContext';
import { defaultTaxValues, evaluateTax, normalizeTaxSearch, parseTaxField, taxCalculators, taxGroups } from '../lib/taxCalculators';

const inputClass = 'min-h-12 w-full min-w-0 rounded-xl border border-white/15 bg-[#081321] px-3.5 py-2.5 text-base text-white outline-none focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20';
const softButton = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 px-3.5 py-2 text-sm font-semibold text-slate-100 transition hover:border-cyan-200/50 hover:bg-cyan-300/10 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-40';
const panel = 'min-w-0 rounded-3xl border border-white/12 bg-[#101e2e] p-4 sm:p-6';
const builtInYear = 2027;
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
    {rows.map((row, i) => <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2 rounded-xl border border-white/10 p-3">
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
  if (field.type === 'check') return <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-[#0b1522] p-3 text-sm leading-relaxed text-slate-200">
    <input type="checkbox" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-cyan-400" />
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
      setStatus({ content: copyText, message: t('Không thể truy cập bộ nhớ tạm. Anh có thể chọn và sao chép kết quả trên màn hình.', 'Clipboard unavailable. You can select and copy the displayed result.') });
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
  return <section aria-label={t('Kết quả tính thuế', 'Tax estimate')} className={panel + ' lg:sticky lg:top-28'}>
    <p className="text-sm font-semibold uppercase tracking-[.14em] text-cyan-200">{t('Kết quả ước tính', 'Estimate')} · {year}</p>
    {result.state === 'result' ? <>
      <div className="mt-4 rounded-2xl border border-cyan-200/20 bg-cyan-400/[.08] p-4">
        <p className="text-sm text-slate-200">{result.headline[locale]}</p>
        <p className="mt-1 break-words text-3xl font-bold tabular-nums text-cyan-100" aria-live="polite">{format(result.tax, 'money', locale)}</p>
        {selectedMode && <p className="mt-2 text-sm text-slate-300">{t('Tính ngược từ lương Net.', 'Calculated from net pay.')}</p>}
      </div>
      {result.rows.length > 0 && <dl className="mt-4 divide-y divide-white/10">{result.rows.map((row) => <div key={row.label.vi} className="grid grid-cols-1 gap-1 py-2.5 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-3">
        <dt className="text-slate-300">{row.label[locale]}</dt><dd className="break-words font-semibold tabular-nums text-white sm:text-right">{format(row.value, row.unit, locale)}</dd>
      </div>)}</dl>}
      {result.notes.map((note) => <p key={note.vi} className="mt-3 rounded-xl bg-amber-300/10 p-3 text-sm leading-relaxed text-amber-100">{note[locale]}</p>)}
      <button onClick={copyEstimate} className={softButton + ' mt-4 gap-2'} type="button"><Clipboard size={16} aria-hidden="true" />{t('Sao chép kết quả', 'Copy estimate')}</button>
    </> : <p role="status" className="mt-4 rounded-xl border border-white/10 bg-[#0b1522] p-4 text-sm leading-relaxed text-slate-200">{message}</p>}
    <span className="mt-2 block min-h-5 text-sm text-cyan-100" role="status">{currentStatus}</span>
    <details className="border-t border-white/10 pt-3" open>
      <summary className="cursor-pointer text-sm font-semibold text-slate-100">{t('Căn cứ và giới hạn áp dụng', 'Legal basis and limits')}</summary>
      {tool.notes.map((note) => <p key={note.vi} className="mt-3 text-sm leading-relaxed text-slate-300">{note[locale]}</p>)}
      <ul className="mt-3 flex flex-wrap gap-2">
        {tool.legal.map(([name, url]) => <li key={name}><a className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-sm text-cyan-100 underline-offset-4 hover:underline" href={url} target="_blank" rel="noreferrer"><BookOpen size={14} aria-hidden="true" />{name}</a></li>)}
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
  const year = params.get('year') === '2026' ? 2026 : builtInYear;
  const query = normalizeTaxSearch(search.trim());
  const found = taxCalculators.filter((item) => (group === 'all' || item.group === group) &&
    (!query || normalizeTaxSearch([item.id, item.title.vi, item.title.en, item.description.vi, item.description.en, taxGroups[item.group].vi].join(' ')).includes(query)));
  useEffect(() => {
    const prev = document.title;
    document.title = (tool?.title[locale] ?? (locale === 'vi' ? 'Bộ công cụ thuế Việt Nam' : 'Vietnam Tax Calculators')) + ' | FACS';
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
    if (y === builtInYear) next.delete('year'); else next.set('year', String(y));
    return next;
  }, { replace: true, preventScrollReset: true });
  return <div className="min-h-screen bg-[#0d1726] text-white">
    <Navbar />
    <main data-no-translate>
      <section className="relative isolate overflow-hidden border-b border-cyan-200/12 pt-14 pb-10 md:pt-20">
        <SiteBackdrop />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_65%_0%,#143558_0%,transparent_66%)]" />
        <div className="container relative z-10 mx-auto px-5 sm:px-8 lg:px-12">
          <nav aria-label={t('Đường dẫn', 'Breadcrumb')} className="mb-7 flex flex-wrap items-center gap-2 text-sm text-slate-300">
            <Link to="/tools" className="text-cyan-100 underline-offset-4 hover:underline">{t('Tiện ích FACS', 'FACS Resources')}</Link><span aria-hidden="true">/</span><span>{t('Công cụ thuế', 'Tax calculators')}</span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[.16em] text-cyan-200"><Calculator size={16} aria-hidden="true" /> FACS Tax Desk</p>
              <h1 className="max-w-3xl text-4xl font-bold leading-[1.06] tracking-tight sm:text-5xl lg:text-6xl">{t('Bộ công cụ thuế Việt Nam', 'Vietnam Tax Calculators')}</h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-300">{t('26 tiện ích cho cá nhân và doanh nghiệp. Chọn kỳ áp dụng, nhập số liệu và xem căn cứ ngay cạnh kết quả.', '26 tools for individuals and businesses. Select a period, enter your figures and see the legal basis alongside the result.')}</p>
            </div>
            <fieldset className="rounded-2xl border border-white/15 bg-[#0b1624]/90 p-2">
              <legend className="px-1 text-sm font-semibold text-slate-200">{t('Kỳ áp dụng', 'Rule period')}</legend>
              <div className="flex flex-wrap gap-1">
                {[2026, 2027].map((y) => <button key={y} type="button" onClick={() => setYear(y)} aria-pressed={year === y}
                  className={softButton + (year === y ? ' !border-cyan-200 !bg-cyan-200 !text-[#081321]' : '')}>{y === 2026 ? t('Cuối 2026', 'Late 2026') : '2027'}</button>)}
              </div>
            </fieldset>
          </div>
        </div>
      </section>
      <section className="container mx-auto px-5 py-9 sm:px-8 lg:px-12">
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
                className={softButton + (group === key ? ' !border-cyan-300 !bg-cyan-300/15 !text-cyan-100' : '')}>{key === 'all' ? t('Tất cả', 'All') : taxGroups[key][locale]}</button>)}
            </div>
            <p role="status" className="text-sm text-slate-300">{found.length} {t('công cụ phù hợp', 'matching tools')}</p>
          </div>
          {found.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {found.map((item) => <button key={item.id} type="button" onClick={() => selectTool(item.id)}
              className="group min-h-32 rounded-2xl border border-white/12 bg-[#101e2e] p-4 text-left transition hover:border-cyan-300/65 hover:bg-[#14273a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
              <span className="text-sm font-medium text-cyan-200">{taxGroups[item.group][locale]}</span>
              <span className="mt-1 block text-lg font-bold text-white">{item.title[locale]}</span>
              <span className="mt-2 block text-sm leading-relaxed text-slate-300">{item.description[locale]}</span>
            </button>)}
          </div> : <p className={panel + ' mt-5'}>{t('Không tìm thấy công cụ. Hãy thử bỏ bộ lọc hoặc nhập từ khóa khác.', 'No tools found. Try clearing the filter or using another search term.')}</p>}
        </> : <>
          <button type="button" onClick={() => selectTool('')} className={softButton}>{t('Về danh sách công cụ', 'Back to calculators')}</button>
          <div className="mb-6 mt-5">
            <p className="text-sm font-semibold text-cyan-200">{taxGroups[tool.group][locale]}</p>
            <h2 ref={headingRef} tabIndex={-1} className="mt-1 text-3xl font-bold sm:text-4xl">{tool.title[locale]}</h2>
            <p className="mt-2 text-base text-slate-300">{tool.description[locale]}</p>
          </div>
          <Editor key={tool.id} tool={tool} year={year} locale={locale} t={t} />
        </>}
        <div className="mt-9 flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0a1522] p-4 text-sm leading-relaxed text-slate-300">
          <ShieldCheck size={19} aria-hidden="true" className="mt-0.5 shrink-0 text-cyan-200" />
          <p>{t('Số liệu nhập được tính ngay trên trình duyệt, không gửi lên máy chủ. Bộ quy tắc đối chiếu đến 10/12/2026. Kết quả dùng để tham khảo, không thay thế hồ sơ kê khai, quyết toán hoặc tư vấn theo giao dịch.', 'Amounts are calculated in your browser, not sent to a server. Rules checked through 10 December 2026. Results are indicative and do not replace a filing, settlement or transaction-specific advice.')}</p>
        </div>
      </section>
    </main>
    <Footer />
  </div>;
}

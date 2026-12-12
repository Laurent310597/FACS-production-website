# FACS Tax Desk · 2026–2027

Entrypoint: `/tools/tax`, from the FACS Resources menu and hub. Tool and period are shareable (e.g. `?tool=vat-price&year=2026`); with no `year`, the page opens on the period in force in Vietnam time (late 2026 until 31/12/2026, then 2027); figures never appear in URLs, fetch calls, storage or analytics events implemented by this module. Existing standalone Gross/Net, PIT and VAT routes are unchanged.

## Source review

Interaction reference: [Thư Viện Pháp Luật – 26 công cụ tính thuế](https://thuvienphapluat.vn/chinh-sach-phap-luat-moi/vn/ho-tro-phap-luat/chinh-sach-moi/126515/26-cong-cu-tinh-thue-online-nam-2027-thue-tncn-gtgt-tndn-va-cac-loai-thue-khac) (all 26 forms and built-in examples examined). FACS code, examples, visual treatment and copy are independent. The reference is not treated as statutory authority. The primary legal links are attached to each calculator and centralised in `src/lib/taxRules.js`.

## Preview scope

- Two snapshots: late 2026 and 2027. These are not a full transaction-date selector for 2026; payroll uses the July 2026 reference amount, and the late-2026 petrol excise case covers November–December.
- Keep the 2026 VAT relief separate from 2027 and recheck extension legislation before release. 2027 LPG/petrol-related policy is not inferred from general VAT.
- Household business is a single-activity estimate. Confirm transitional eligibility and treatment of multi-activity turnover, separately exempt turnover and allocation of the threshold.
- Revenue-based corporate tax above VND 3bn and up to VND 10bn in 2027 is deliberately gated pending confirmation of applicable implementing rates. No automatic classification of SME exemptions or tax incentives.
- Foreign contractor tax is a scenario calculator, not a ruling: when both taxes apply it requires the user to confirm the CIT basis inclusive or exclusive of contractor VAT. Vendor self-declaration, treaties, contract allocation and turnover adjustments are not automatically assessed.
- Customs requires the verified HS/origin rate; the property tools require assessed prices/local limits; gold bullion, agricultural land outside the verified exemption, and some special cases do not show a speculative estimate.
- QDMTT does not assess group threshold, safe harbours or full adjustments. Treat it as a simplified simulation.

## QA and release

Run `node --test scripts/qa-tax-tools.mjs`, lint the changed JavaScript files, and run `npm run build`. The test suite covers the 26 examples in both periods and independent threshold, relief, inverse payroll and rounding cases. Before production, recheck the 2027 instrument set and request FACS professional review of the examples and limitations. Deploy only to a Preview on the dedicated Git branch first; promote only with approval. No configuration/database/CMS changes are required.

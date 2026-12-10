import { positive, taxAt } from './taxRules.js';

// [key, Vietnamese, English, rate or dated rate schedule].
export const industry = [
  ['trade', 'Bán và phân phối hàng hóa', 'Distribution and sale of goods', 1, .5, .3],
  ['service', 'Dịch vụ, xây dựng không kèm vật tư', 'Services and construction without materials', 5, 2, 1.5],
  ['production', 'Sản xuất, vận tải, dịch vụ gắn với hàng hóa, xây dựng kèm vật tư', 'Production, transport, goods-related services and construction with materials', 3, 1.5, 1.2],
  ['other', 'Hoạt động khác', 'Other activities', 2, 1, .5],
];
export const business = [
  ...industry,
  ['property', 'Cho thuê bất động sản (không phải lưu trú)', 'Real-estate rental (excluding accommodation)', 5, 5],
  ['rental', 'Cho thuê tài sản khác', 'Other asset rental', 5, 5],
  ['digital', 'Sản phẩm, dịch vụ nội dung thông tin số', 'Digital information content', null, 5],
];
export const revenueCit = [...industry, ['specified', 'Cho thuê tài sản, đại lý và nội dung số thuộc nhóm 4%', 'Qualifying rental, agency and digital-content activities', 0, 0, 4]];

export const contractors = [
  ['service', 'Dịch vụ thông thường', 'General services', 5, 5],
  ['goods', 'Phân phối hàng hóa tại Việt Nam thuộc diện chịu cả hai sắc thuế', 'Vietnam distribution subject to both taxes', 1, 1],
  ['software', 'Dịch vụ phần mềm đủ điều kiện không chịu GTGT', 'Qualifying VAT-exempt software services', 0, 5],
  ['equipment', 'Máy móc kèm dịch vụ, không tách được giá trị', 'Equipment with inseparable services', 3, 2],
  ['derivatives', 'Dịch vụ tài chính phái sinh', 'Financial derivatives', 0, 2],
  ['management', 'Quản lý nhà hàng, khách sạn hoặc casino', 'Restaurant, hotel or casino management', 5, 10],
  ['rental', 'Cho thuê máy móc, thiết bị', 'Equipment leasing', 5, 5],
  ['air-ship', 'Cho thuê máy bay, tàu biển', 'Aircraft and vessel leasing', 5, 2],
  ['building', 'Xây dựng không bao thầu vật tư', 'Construction without materials', 5, 2],
  ['materials', 'Xây dựng có bao thầu vật tư', 'Construction with materials', 3, 2],
  ['transport', 'Sản xuất, vận tải', 'Production and transport', 3, 2],
  ['royalty', 'Bản quyền thuộc diện không chịu GTGT', 'Royalties outside the scope of VAT', 0, 10],
  ['interest', 'Lãi tiền vay', 'Loan interest', 0, 5],
  ['capital', 'Chuyển nhượng vốn thuộc diện chịu TNDN', 'Taxable capital transfers', 0, 2],
  ['securities', 'Chứng khoán, tái bảo hiểm', 'Securities and reinsurance', 0, .1],
  ['other', 'Hoạt động khác đã xác định thuộc nhóm 2% / 2%', 'Other activity confirmed at 2% / 2%', 2, 2],
  ['manual', 'Nhập tỷ lệ đã xác minh theo hợp đồng', 'Enter contract-specific verified rates'],
];

// Common statutory schedules. Products not listed use a separately verified
// rate; do not infer classification from a broad commercial description.
export const excises = [
  ['beer', 'Bia', 'Beer', [65, 70]], ['strong', 'Rượu từ 20°', 'Alcohol of at least 20°', [65, 70]],
  ['light', 'Rượu dưới 20°', 'Alcohol below 20°', [35, 40]], ['cigarettes', 'Thuốc lá điếu', 'Cigarettes', [75, 75]],
  ['soda', 'Nước giải khát thuộc diện chịu thuế, đường trên 5 g/100 ml', 'In-scope soft drinks above 5 g sugar per 100 ml', [0, 8]],
  ...[
    ['car15', '≤ 1,5 L', '≤ 1.5 L', 35], ['car20', '> 1,5–2,0 L', '> 1.5–2.0 L', 40],
    ['car25', '> 2,0–2,5 L', '> 2.0–2.5 L', 50], ['car30', '> 2,5–3,0 L', '> 2.5–3.0 L', 60],
    ['car40', '> 3,0–4,0 L', '> 3.0–4.0 L', 90], ['car50', '> 4,0–5,0 L', '> 4.0–5.0 L', 110],
    ['car60', '> 5,0–6,0 L', '> 5.0–6.0 L', 130], ['carOver', '> 6,0 L', '> 6.0 L', 150],
  ].map(([key, vi, en, rate]) => [key, 'Ô tô đến 9 chỗ, ' + vi, 'Car up to 9 seats, ' + en, [rate, rate]]),
  ['car16', 'Ô tô từ 10 đến dưới 16 chỗ, loại thông thường', 'Standard car: 10 to fewer than 16 seats', [15, 15]],
  ['car24', 'Ô tô từ 16 đến dưới 24 chỗ, loại thông thường', 'Standard car: 16 to fewer than 24 seats', [10, 10]],
  ['pickup25', 'Pick-up chở hàng cabin kép đến 2,5 L', 'Double-cab goods pick-up up to 2.5 L', [15, 18]],
  ['pickup30', 'Pick-up chở hàng cabin kép trên 2,5–3,0 L', 'Double-cab goods pick-up above 2.5–3.0 L', [20, 23]],
  ['pickupOver', 'Pick-up chở hàng cabin kép trên 3,0 L', 'Double-cab goods pick-up above 3.0 L', [25, 28]],
  ['ev9', 'Xe điện chạy pin đến 9 chỗ', 'Battery-electric car up to 9 seats', [3, 3]],
  ['ev16', 'Xe điện chạy pin từ 10 đến dưới 16 chỗ', 'Battery-electric car: 10 to fewer than 16 seats', [2, 2]],
  ['ev24', 'Xe điện chạy pin từ 16 đến dưới 24 chỗ', 'Battery-electric car: 16 to fewer than 24 seats', [1, 1]],
  ['evPickup', 'Xe pick-up chở hàng cabin kép chạy pin', 'Battery-electric double-cab goods pick-up', [2, 2]],
  ['motorcycle', 'Mô tô trên 125 cm³', 'Motorcycle above 125 cm³', [20, 20]],
  ['air-yacht', 'Tàu bay, trực thăng, tàu lượn hoặc du thuyền chịu thuế', 'Taxable aircraft, helicopters, gliders and yachts', [30, 30]],
  ['aircon', 'Điều hòa chịu thuế trên 24.000 đến 90.000 BTU', 'Taxable air conditioner above 24,000 to 90,000 BTU', [10, 10]],
  ['cards', 'Bài lá', 'Playing cards', [40, 40]], ['votive', 'Vàng mã, hàng mã chịu thuế', 'Taxable votive paper goods', [70, 70]],
  ['dance', 'Vũ trường', 'Nightclubs', [40, 40]], ['karaoke', 'Mát-xa, karaoke', 'Massage and karaoke', [30, 30]],
  ['casino', 'Casino, trò chơi điện tử có thưởng', 'Casinos and prize gaming', [35, 35]],
  ['bet', 'Kinh doanh đặt cược', 'Betting services', [30, 30]], ['golf', 'Kinh doanh gôn', 'Golf business', [20, 20]], ['lottery', 'Kinh doanh xổ số', 'Lottery business', [15, 15]],
  ['manual', 'Mặt hàng khác / áp thuế suất đã xác minh', 'Other products / verified rate'],
];

const minerals = [
  ['iron', 'Sắt', 'Iron', 14], ['manganese', 'Mangan', 'Manganese', 14], ['titanium', 'Titan', 'Titanium', 18],
  ['gold', 'Vàng', 'Gold', 17], ['rare-earth', 'Đất hiếm', 'Rare earths', 18], ['silver', 'Bạch kim, bạc, thiếc', 'Platinum, silver and tin', 12],
  ['tungsten', 'Vonfram, antimon', 'Tungsten and antimony', 20], ['lead', 'Chì, kẽm', 'Lead and zinc', 15],
  ['aluminium', 'Nhôm, bô-xít', 'Aluminium and bauxite', 12], ['copper', 'Đồng', 'Copper', 15],
  ['nickel', 'Niken', 'Nickel', 10], ['metal', 'Khoáng sản kim loại khác', 'Other metallic minerals', 15],
  ['fill', 'Đất san lấp, xây dựng', 'Construction and levelling soil', 7], ['stone', 'Đá, sỏi', 'Rock and gravel', 10],
  ['sand', 'Cát', 'Sand', 15], ['granite', 'Đá granite', 'Granite', 15],
  ['coal-pit', 'Than an-tra-xít hầm lò', 'Underground anthracite', 10],
  ['coal-open', 'Than an-tra-xít lộ thiên', 'Open-cast anthracite', 12],
  ['coal-brown', 'Than nâu, than mỡ', 'Lignite and bituminous coal', 12], ['coal-other', 'Than khác', 'Other coal', 10],
  ['diamonds', 'Kim cương, ruby, sapphire', 'Diamonds, rubies and sapphires', 27],
  ['bottled', 'Nước khoáng, nước nóng, nước tinh lọc đóng chai/hộp', 'Mineral, hot and bottled purified water', 10],
  ['hydro', 'Nước cho thủy điện (kWh điện thương phẩm)', 'Hydropower water (commercial kWh)', 5],
  ['surface-clean', 'Nước mặt sản xuất nước sạch', 'Surface water for clean-water production', 1],
  ['surface-other', 'Nước mặt mục đích khác', 'Other surface-water uses', 3],
  ['ground-clean', 'Nước dưới đất sản xuất nước sạch', 'Groundwater for clean-water production', 5],
  ['ground-other', 'Nước dưới đất mục đích khác', 'Other groundwater uses', 8],
  ['birds', 'Yến sào thiên nhiên', 'Natural birds’ nests', 20],
];
export const resources = [...minerals, ['oil', 'Dầu thô (thùng/ngày)', 'Crude oil (barrels/day)'], ['gas', 'Khí thiên nhiên/khí than (m³/ngày)', 'Natural gas / coal gas (m³/day)'], ['manual', 'Tài nguyên khác / nhập thuế suất đã xác minh', 'Other resource / verified rate']];

export function resourceBands(kind, daily, days, price, encouraged) {
  const tiers = kind === 'oil'
    ? [[20000, 7, 10], [50000, 9, 12], [75000, 11, 14], [100000, 13, 19], [150000, 18, 24], [Infinity, 23, 29]]
    : [[5000000, 1, 2], [10000000, 3, 5], [Infinity, 6, 10]];
  let lower = 0;
  return tiers.map(([upper, preferential, standard]) => {
    const units = positive(Math.min(upper, daily) - lower) * days;
    lower = upper;
    const rate = encouraged ? preferential : standard;
    return { units, rate, tax: taxAt(units * price, rate) };
  }).filter((tier) => tier.units > 0);
}

export const environmental = [
  ['petrol', 'Xăng (lít, không gồm ethanol)', 'Petrol (litres, excluding ethanol)', 4000, 0],
  ['jet', 'Nhiên liệu bay (lít)', 'Jet fuel (litres)', 3000, 0],
  ['diesel', 'Dầu diesel (lít)', 'Diesel (litres)', 2000, 0],
  ['kerosene', 'Dầu hỏa (lít)', 'Kerosene (litres)', 1000, 0],
  ['mazut', 'Dầu mazut (lít)', 'Fuel oil (litres)', 2000, 0],
  ['lubricant', 'Dầu nhờn (lít)', 'Lubricating oil (litres)', 2000, 1000],
  ['grease', 'Mỡ nhờn (kg)', 'Lubricating grease (kg)', 2000, 1000],
  ['lignite', 'Than nâu (tấn)', 'Lignite (tonnes)', 15000],
  ['anthracite', 'Than an-tra-xít (tấn)', 'Anthracite (tonnes)', 30000],
  ['coal', 'Than mỡ và than khác (tấn)', 'Bituminous and other coal (tonnes)', 15000],
  ['hcfc', 'Dung dịch HCFC (kg)', 'HCFC solution (kg)', 5000],
  ['bag', 'Túi ni lông thuộc diện chịu thuế (kg)', 'Taxable plastic bags (kg)', 50000],
  ['herbicide', 'Thuốc diệt cỏ hạn chế sử dụng (kg)', 'Restricted herbicide (kg)', 500],
  ['pesticide', 'Thuốc trừ mối, bảo quản lâm sản, khử trùng kho hạn chế sử dụng (kg)', 'Restricted termiticide, forest preservative or warehouse disinfectant (kg)', 1000],
];

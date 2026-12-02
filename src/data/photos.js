// Ảnh dùng trên website.
// - `src`: ảnh do FACS cung cấp, đã chỉnh màu sẵn theo tông thương hiệu, lưu trong /public/images/site.
// - `id`: ảnh Unsplash (Unsplash License – dùng thương mại miễn phí, không bắt buộc ghi nguồn; `credit` để tham chiếu).
//   Ảnh Unsplash được chỉnh màu trực tiếp trên trình duyệt (xem `.site-photo--tone` trong index.css).
// - `ratio` (cao/rộng) + `crop`: để CDN cắt ảnh theo khung; `position`: vị trí tiêu điểm trong khung (object-position).
export const photos = {
  homeHero: {
    src: "/images/site/home-hero",
    widths: [480, 768, 1080, 1440],
    alt: "Modern glass office towers against a blue sky",
    altVi: "Tòa nhà văn phòng kính hiện đại dưới nền trời xanh",
  },
  homeMission: {
    src: "/images/site/home-mission",
    widths: [480, 768, 1080, 1440, 1920],
    alt: "Aerial view of a container port",
    altVi: "Toàn cảnh cảng container nhìn từ trên cao",
  },
  // Đầm Nại, Khánh Hòa. Tiêu điểm đặt ở 1/3 bên phải khung: CDN cắt ảnh rộng hơn khung (tỉ lệ 1,07:1)
  // quanh vùng nhiều chi tiết nhất, khung dọc 4:5 neo mép trái → tâm vùng đó rơi vào đường 2/3.
  aboutHero: {
    id: "photo-1779185066255-a75c3d095bc5",
    ratio: 0.9375,
    crop: "entropy",
    position: "0% 50%",
    credit: "Huynh Linh / Unsplash",
    alt: "Wind turbines across a green field under a blue sky in Khanh Hoa, Vietnam",
    altVi: "Cánh đồng điện gió dưới bầu trời xanh tại Khánh Hòa",
    fallback: { src: "/images/site/about-hero", widths: [480, 768, 1080, 1440] },
  },
  aboutPartner: {
    id: "photo-1600596525163-36b26caa9c89",
    credit: "Swapnil Potdar / Unsplash",
    alt: "Modern office building in a business park",
    altVi: "Tòa nhà văn phòng hiện đại trong khu thương mại",
  },
  servicesCta: {
    id: "photo-1773126378915-793b5c48fb38",
    credit: "雙 film / Unsplash",
    alt: "Shipping containers stacked high at a busy port",
    altVi: "Container xếp chồng tại cảng biển",
  },
  // Thẻ cuối trang Lĩnh vực: kinh doanh quốc tế (sảnh sân bay với đồng hồ các múi giờ).
  industriesCta: {
    id: "photo-1774704089388-5b08af994a9e",
    credit: "Kasy Sakamoto / Unsplash",
    alt: "Travellers in a modern airport terminal with large clocks",
    altVi: "Sảnh sân bay hiện đại với những chiếc đồng hồ lớn",
  },
  industriesHero: {
    id: "photo-1772588627327-1eeddcf73c11",
    credit: "Kelly Sikkema / Unsplash",
    alt: "Reviewing documents with a calculator and laptop",
    altVi: "Rà soát chứng từ cùng máy tính và laptop",
  },
  insightsHero: {
    id: "photo-1559628233-eb1b1a45564b",
    credit: "Silas Baisch / Unsplash",
    alt: "Aerial view of rice terraces",
    altVi: "Ruộng bậc thang nhìn từ trên cao",
  },
  toolsHero: {
    id: "photo-1658298775754-5839ffd434cc",
    credit: "Soren H / Unsplash",
    alt: "Solar panels on a roof",
    altVi: "Tấm pin năng lượng mặt trời trên mái nhà",
  },
  contactHero: {
    id: "photo-1521019795854-14e15f600980",
    credit: "Peter Nguyen / Unsplash",
    alt: "High-rise buildings by the river",
    altVi: "Tòa nhà cao tầng bên bờ sông",
  },
  careersHero: {
    id: "photo-1522071820081-009f0129c71c",
    credit: "Annie Spratt / Unsplash",
    alt: "A team working together on laptops",
    altVi: "Đội ngũ cùng làm việc trên máy tính",
  },
};

// Ảnh theo lĩnh vực (khoá = slug trong data/industries.js).
export const industryPhotos = {
  manufacturing: { id: "photo-1589793463357-5fb813435467", credit: "Remy Gieling / Unsplash" },
  technology: { id: "photo-1551434678-e076c223a692", credit: "Marvin Meyer / Unsplash" },
  "e-commerce": { id: "photo-1553413077-190dd305871c", credit: "Ruchindra Gunasekara / Unsplash" },
  "construction-infrastructure": { id: "photo-1504307651254-35680f356dfd", credit: "Etienne Girardet / Unsplash" },
  "food-beverage": { id: "photo-1517248135467-4c7edcad34c4", credit: "Jason Leung / Unsplash" },
  "real-estate": { id: "photo-1545324418-cc1a3fa10c00", credit: "Unsplash" },
  healthcare: { id: "photo-1519494026892-80bbd2d6fd0d", credit: "Unsplash" },
  "foreign-enterprises": { id: "photo-1583417319070-4a69db38a482", credit: "Tron Le / Unsplash" },
};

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
  // Đầu trang Dịch vụ: tòa nhà nhiều ban công tại TP. Hồ Chí Minh.
  servicesHero: {
    id: "photo-1681136845721-6b868c92a936",
    credit: "Huong Do / Unsplash",
    alt: "A tall building with rows of balconies in Ho Chi Minh City",
    altVi: "Tòa nhà cao tầng với những dãy ban công tại TP. Hồ Chí Minh",
  },
  servicesCta: {
    id: "photo-1773126378915-793b5c48fb38",
    credit: "雙 film / Unsplash",
    alt: "Shipping containers stacked high at a busy port",
    altVi: "Container xếp chồng tại cảng biển",
  },
  // Thẻ cuối trang Lĩnh vực.
  industriesCta: {
    id: "photo-1587044814367-adcc40dde853",
    credit: "Mila Albrecht / Unsplash",
    alt: "Modern industrial architecture under a blue sky",
    altVi: "Công trình công nghiệp hiện đại dưới bầu trời xanh",
  },
  // Banner Góc nhìn trên Trang chủ: ruộng bậc thang Mù Cang Chải lúc bình minh.
  homeInsightBanner: {
    id: "photo-1609412058473-c199497c3c5d",
    credit: "Hoach Le Dinh / Unsplash",
    alt: "Golden rice terraces in Mu Cang Chai, Vietnam, at dawn",
    altVi: "Ruộng bậc thang Mù Cang Chải lúc bình minh",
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
    id: "photo-1740540595751-077e773ae950",
    credit: "Thompson Le / Unsplash",
    alt: "Sunflowers in front of the Ho Chi Minh City skyline, seen from Thu Thiem",
    altVi: "Cánh đồng hoa hướng dương trước đường chân trời TP. Hồ Chí Minh nhìn từ Thủ Thiêm",
  },
  careersHero: {
    id: "photo-1764258777856-723351e71a17",
    credit: "Juan Pablo / Unsplash",
    alt: "A construction crane on a rising building under a blue sky",
    altVi: "Cần cẩu trên công trình cao tầng đang xây dựng dưới bầu trời xanh",
  },
  // Thẻ cuối trang Tuyển dụng: mầm cây xanh đang lớn.
  careersCta: {
    id: "photo-1712342109846-a8fcb1c883ba",
    credit: "Fahim mohammed jaseem / Unsplash",
    alt: "A small green sprout growing from the soil",
    altVi: "Mầm cây xanh đang lớn lên từ đất",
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

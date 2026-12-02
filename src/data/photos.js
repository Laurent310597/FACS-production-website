// Ảnh do FACS cung cấp, đã chỉnh màu theo tông thương hiệu (navy / cyan), lưu trong /public/images/site.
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
  // Ảnh Unsplash (Ilja Nedilko – Unsplash License, dùng thương mại miễn phí), cắt khung dọc tại CDN,
  // chỉnh màu bằng CSS (`tone`). Ảnh cũ trong /public dùng dự phòng nếu không tải được.
  aboutHero: {
    id: "photo-1623088098214-ce82ffa8f251",
    ratio: 1.2,
    crop: "entropy",
    tone: true,
    credit: "Ilja Nedilko / Unsplash",
    alt: "White wind turbine on green grass under a blue sky",
    altVi: "Tua-bin điện gió trên đồng cỏ xanh dưới bầu trời trong",
    fallback: { src: "/images/site/about-hero", widths: [480, 768, 1080, 1440] },
  },
};

// Ảnh minh hoạ Unsplash (miễn phí dùng thương mại theo Unsplash License, không bắt buộc ghi nguồn).
// Ảnh theo lĩnh vực (khoá = slug trong data/industries.js).
export const industryPhotos = {
  manufacturing: { id: "photo-1581091226825-a6a2a5aee158", credit: "ThisisEngineering / Unsplash" },
  technology: { id: "photo-1551434678-e076c223a692", credit: "Marvin Meyer / Unsplash" },
  "e-commerce": { id: "photo-1553413077-190dd305871c", credit: "Ruchindra Gunasekara / Unsplash" },
  "construction-infrastructure": { id: "photo-1504307651254-35680f356dfd", credit: "Etienne Girardet / Unsplash" },
  "food-beverage": { id: "photo-1517248135467-4c7edcad34c4", credit: "Jason Leung / Unsplash" },
  "real-estate": { id: "photo-1545324418-cc1a3fa10c00", credit: "Unsplash" },
  healthcare: { id: "photo-1519494026892-80bbd2d6fd0d", credit: "Unsplash" },
  "foreign-enterprises": { id: "photo-1583417319070-4a69db38a482", credit: "Tron Le / Unsplash" },
};

// Ảnh minh hoạ (Unsplash – miễn phí dùng thương mại theo Unsplash License, không bắt buộc ghi nguồn).
// TẠM THỜI: nên thay bằng ảnh chụp thật của đội ngũ / văn phòng FACS khi có (chỉ cần đổi `id` hoặc trỏ sang ảnh trong /public).
export const photos = {
  team: {
    id: "photo-1530099486328-e021101a494a",
    credit: "Akson / Unsplash",
    alt: "Business team meeting in a modern office",
    altVi: "Đội ngũ đang trao đổi công việc trong văn phòng hiện đại",
  },
  office: {
    id: "photo-1531973576160-7125cd663d86",
    credit: "LYCS Architecture / Unsplash",
    alt: "Colleagues collaborating in a bright open office",
    altVi: "Không gian làm việc mở, đồng nghiệp đang phối hợp",
  },
  accounting: {
    id: "photo-1554224155-6726b3ff858f",
    credit: "Bench Accounting / Unsplash",
    alt: "Reviewing financial documents with a calculator",
    altVi: "Rà soát chứng từ tài chính cùng máy tính",
  },
};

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

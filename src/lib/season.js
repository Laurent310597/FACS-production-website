// Mùa trang trí của thẻ danh thiếp số. Tự bật/tắt theo ngày trên máy người xem, không cần gỡ sau mùa lễ.
// Xem thử: thêm ?season=xmas (bật) hoặc ?season=off (tắt) vào đường dẫn thẻ.
export const CHRISTMAS = { from: { month: 11, day: 25 }, to: { month: 1, day: 6 } };

export function isChristmasSeason(date = new Date()) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (m === CHRISTMAS.from.month) return d >= CHRISTMAS.from.day;
  if (m === 12) return true;
  if (m === CHRISTMAS.to.month) return d <= CHRISTMAS.to.day;
  return false;
}

export function currentSeason(search = typeof window !== "undefined" ? window.location.search : "") {
  const override = new URLSearchParams(search).get("season");
  if (override === "off") return null;
  if (override === "xmas") return "xmas";
  return isChristmasSeason() ? "xmas" : null;
}

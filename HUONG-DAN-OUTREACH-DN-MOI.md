# CMS › Sales › Tiếp cận DN mới

Trang `/admin/outreach` dùng để gửi email giới thiệu dịch vụ tới doanh nghiệp mới thành lập. Dữ liệu là file FACS mua từ nhà cung cấp. Email được gửi từ hộp thư chung qua Microsoft 365, cùng ứng dụng đang gửi email Insights, Contact và AR.

## Triển khai (làm một lần)
1. **Database:** chạy migration `supabase/migrations/20261130090000_facs_outreach.sql`.
2. **Edge Function:** `supabase functions deploy outreach-email`. `verify_jwt = false` đã có trong `config.toml`; hàm tự kiểm tra đăng nhập.
3. **Secrets trên Supabase** (không bắt buộc, đã có giá trị mặc định):
   - `OUTREACH_SENDER`: hộp thư gửi, mặc định `contact@facs.vn` (cũng là email liên hệ ghi trong nội dung, nên khách trả lời về cùng một hộp thư). Đây là hộp thư ứng dụng Graph đã được phép gửi trực tiếp. Muốn dùng hộp thư khác (vd. `sales@facs.vn`) thì phải cấp quyền cho ứng dụng trước.
   - `OUTREACH_TEST_RECIPIENT`: nơi nhận bản gửi thử, mặc định `tunguyen@facs.vn`.
   - `OUTREACH_UNSUBSCRIBE_SECRET`: khóa ký link từ chối nhận, nên đặt một chuỗi ngẫu nhiên dài. Nếu không đặt, hệ thống dùng service role key. **Đừng đổi khóa này sau khi đã gửi email**, vì link trong các email cũ sẽ không còn hoạt động.
4. Website (Vercel) tự có trang công khai `/unsubscribe` sau khi deploy.

## Lần đầu sử dụng
1. Bấm **Cài đặt**, điền **địa chỉ** công ty và kiểm tra lại tên pháp lý, điện thoại, website. Đây là thông tin bắt buộc trong email quảng cáo theo Điều 19 NĐ 91/2020; thiếu thì hệ thống chặn gửi. Đặt **giới hạn mỗi ngày**: nên bắt đầu 30–50 email/ngày trong 2 tuần đầu.
2. Bấm **Mẫu email**: hệ thống đã tạo sẵn mẫu “Chúc mừng thành lập + checklist”. Hãy đọc lại nội dung chuyên môn, sửa nếu cần, bấm **Xem trước** rồi **Gửi thử**.
3. Bấm **Danh sách chặn** và thêm email của khách hàng hiện tại, đối tác… để không gửi nhầm.

## Hằng ngày
1. **Nhập:** ghi **Nguồn dữ liệu** (nhà cung cấp, số hợp đồng/hóa đơn), chọn file `.xlsx`/`.csv` (có file mẫu, nhưng file gốc của nhà cung cấp thường đọc được luôn), xem bảng kiểm tra, rồi bấm **Nhập**. MST đã có sẽ tự bỏ qua.
2. **Chọn:** lọc theo đợt nhập, ngày thành lập, tỉnh… rồi tick doanh nghiệp. Lựa chọn được giữ khi chuyển trang.
3. **Gửi:** chọn mẫu, bấm **Gửi**, rồi **Xác nhận**. Mỗi email cách nhau khoảng 2 giây; giữ trang mở đến khi xong.
4. **Theo dõi:** khách trả lời vào hộp thư gửi. Đánh dấu **Đã phản hồi**, **Không quan tâm** hoặc **Email không tồn tại** (email bị trả về) để danh sách luôn đúng.

## Hệ thống tự bảo vệ
- Mỗi doanh nghiệp chỉ nhận **một** email. Dòng đã gửi không gửi lại được: theo NĐ 91, không phản hồi thì không gửi tiếp.
- Tiêu đề luôn bắt đầu bằng **[QC]** (Điều 18). Chân email có thông tin FACS và link **từ chối nhận** (Điều 19–20). Khi khách từ chối, hệ thống ngừng gửi ngay và gửi email xác nhận.
- Email dùng chung cho nhiều công ty (thường là email của đơn vị làm dịch vụ thành lập) chỉ nhận một thư.
- Email cá nhân (Gmail, Yahoo…) mặc định **không gửi** vì là dữ liệu cá nhân theo Luật BVDLCN 2025. Có thể bật trong Cài đặt nếu đã được tư vấn pháp lý.
- Không vượt giới hạn mỗi ngày; email gửi thử không tính vào giới hạn. Bấm 2 lần hoặc mở 2 tab cũng không gửi trùng.
- Lịch sử gửi (tiêu đề, người nhận, thời gian) được lưu trong `outreach_sends`, đáp ứng yêu cầu lưu tối thiểu 180 ngày.

## Kiểm thử
`npm run qa:outreach` (logic email, đọc file) và `npm run qa:outreach-db` (migration, khóa gửi, giới hạn, chống trùng).

> Lưu ý: NĐ 91/2020 yêu cầu sự đồng ý trước khi gửi email quảng cáo, và đang có dự thảo nghị định thay thế. Các biện pháp trên giảm rủi ro nhưng không thay cho ý kiến luật sư.

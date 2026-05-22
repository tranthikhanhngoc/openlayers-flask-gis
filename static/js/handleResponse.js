// Xử lý phản hồi API
// @returns {Promise} JSON đã phân tích hoặc lỗi nếu thất bại
function handleResponse(res) {
    if (!res.ok) {
        return res.text().then(text => {
            throw new Error(`Lỗi HTTP! Trạng thái: ${res.status}, Phản hồi: ${text}`);
        });
    }
    return res.json();
}
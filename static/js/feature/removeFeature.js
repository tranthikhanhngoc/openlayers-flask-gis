// Xóa một feature khỏi bản đồ và cơ sở dữ liệu
function removeFeature(featureId, feature, div) {
    // Kiểm tra featureId hợp lệ
    if (!featureId) {
        console.error('Không có featureId hợp lệ để xóa.');
        alert('Không thể xóa: Feature ID không hợp lệ.');
        return;
    }

    // Gửi yêu cầu DELETE đến API
    fetch(`/delete_feature/${featureId}`, { method: 'DELETE' })
        .then(handleResponse)
        .then(() => {
            // Xóa feature khỏi bản đồ nếu vectorSource và feature tồn tại
            if (vectorSource && feature) {
                try {
                    const format = new ol.format.GeoJSON();
                    const olFeature = format.readFeature(feature, {
                        featureProjection: window.map.getView().getProjection()
                    });
                    vectorSource.removeFeature(olFeature);
                    console.log(`✔ Feature ${featureId} đã được xóa khỏi bản đồ.`);
                } catch (error) {
                    console.error(`Lỗi khi xóa feature ${featureId} khỏi bản đồ:`, error);
                }
            } else {
                console.warn('VectorSource hoặc feature không hợp lệ, bỏ qua xóa trên bản đồ.');
            }

            // Xóa phần tử giao diện nếu div tồn tại
            if (div) {
                div.remove();
                console.log(`✔ Phần tử giao diện của feature ${featureId} đã được xóa.`);
            } else {
                console.warn('Không tìm thấy phần tử giao diện để xóa.');
            }

            // Thông báo thành công
            // Viet thanh cai dialog
            alert('Xóa feature thành công!');
        })
        .catch(err => {
            console.error(`Lỗi khi xóa feature ${featureId}:`, err);
            alert('Xóa feature không thành công. Vui lòng kiểm tra console.');
        });
}
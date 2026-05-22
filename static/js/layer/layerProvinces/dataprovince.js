document.addEventListener('DOMContentLoaded', () => {
    console.log('✔ DOM đã tải hoàn tất, sẵn sàng khởi tạo giao diện.');

    const uploadButton = document.getElementById('showUpLoadProvinces');
    if (!uploadButton) {
        console.error('Không tìm thấy phần tử với ID "showUpLoadProvinces"');
        return;
    }

    uploadButton.addEventListener('click', async() => {
        if (uploadButton.disabled) {
            console.log('Button đang bị vô hiệu hóa.');
            return;
        }

        uploadButton.disabled = true;

        try {
            const response = await fetch('/load_geojson_to_db', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const result = await response.json();

            if (response.ok) {
                console.log('Dữ liệu đã được lưu thành công:', result);
                alert('Dữ liệu đã được lưu thành công!');
            } else {
                console.error('Lỗi từ server:', result.error);
                alert(`Lỗi: ${result.error}`);
            }
        } catch (error) {
            console.error('Lỗi khi gọi API:', error);
            alert('Đã xảy ra lỗi khi gọi API. Vui lòng thử lại.');
        } finally {
            uploadButton.disabled = false;
        }
    });
});
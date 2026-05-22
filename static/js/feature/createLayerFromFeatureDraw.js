// Tạo form nhập thông tin layer mới
function createLayerForm() {

    const form = document.createElement('div');
    form.className = 'layer-form form-container';
    form.innerHTML = `
        <h3>Tạo Layer Mới</h3>
        <div>
            <label>Tên Layer: </label>
            <input type="text" class="layer-name" placeholder="Nhập tên layer" required>
        </div>
        <div>
            <label>Mô tả: </label>
            <textarea class="layer-description" placeholder="Nhập mô tả"></textarea>
        </div>
        <div>
            <label>Stroke Color: </label>
            <input type="color" class="layer-stroke" value="#000000">
        </div>
        <div>
            <label>Fill Color: </label>
            <input type="color" class="layer-fill" value="#ff0000">
        </div>
        <div style="margin-top: 10px;" class="xn">
            <button type="button" class="save-layer-btn">Lưu</button>
            <button type="button" class="cancel-layer-btn">Hủy</button>
        </div>
    `;
    document.getElementById('main-process').appendChild(form);
    console.log('da tao form')
    return form;
}

// Validate dữ liệu form
function validateLayerForm({ name, opacity }) {
    if (!name) {
        alert('Vui lòng nhập tên layer!');
        return false;
    }

    return true;
}

function createLayerFromFeature() {
    const btnCreate = document.getElementById('create-layer');
    if (!btnCreate) return;

    btnCreate.addEventListener('click', () => {
        let geojson = exportFeaturesToGeoJSON();

        // nếu là string thì parse
        if (typeof geojson === 'string') {
            geojson = JSON.parse(geojson);
        }

        if (!geojson.features || !geojson.features.length) {
            alert('Không có feature nào trên bản đồ để tạo layer!');
            return;
        }


        // Xóa form cũ nếu có
        const oldForm = document.querySelector('.layer-form');
        if (oldForm) oldForm.remove();

        const form = createLayerForm();
        const saveBtn = form.querySelector('.save-layer-btn');
        const cancelBtn = form.querySelector('.cancel-layer-btn');

        saveBtn.addEventListener('click', async() => {
            const name = form.querySelector('.layer-name').value.trim();
            const description = form.querySelector('.layer-description').value.trim();
            const stroke = form.querySelector('.layer-stroke').value;
            const fill = form.querySelector('.layer-fill').value;

            const layerData = { name, description, stroke, fill };
            if (!validateLayerForm(layerData)) return;

            try {
                const response = await fetch('/createLayerFromFeatureDraw', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ layer: layerData, features: geojson })
                });
                const data = await handleResponse(response);

                if (!data.success) throw new Error(data.message || 'Lỗi không xác định');


                alert('Tạo layer thành công!');
                vectorSource.clear();
                // showNewFeatureDropdown();
                form.remove();
            } catch (err) {
                console.error('Lỗi khi tạo layer:', err);
                alert('Lỗi khi tạo layer. Vui lòng kiểm tra console.');
            }
        });

        cancelBtn.addEventListener('click', () => form.remove());
    });
}
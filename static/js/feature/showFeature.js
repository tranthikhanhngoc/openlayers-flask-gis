// Khởi tạo khi DOM được tải hoàn tất
document.addEventListener('DOMContentLoaded', () => {
    console.log('✔ DOM đã tải hoàn tất, sẵn sàng khởi tạo giao diện.');

});

// Gắn sự kiện click cho nút showFeature để hiển thị panel feature
document.getElementById('showFeature').addEventListener('click', () => {
    removeAllDynamicLayers()
    showFeaturePanel()
});

// Hiển thị panel feature và khởi tạo bản đồ nếu cần
function showFeaturePanel() {
    // Kiểm tra và tạo div js-map nếu chưa tồn tại
    const mapElement = document.getElementById('js-map') || createMapElement();
    if (!mapElement) {
        console.error('Không thể tạo hoặc tìm thấy div js-map.');
        return;
    }

    // Xóa nội dung sidebar và tạo panel feature
    const mainSidebar = document.getElementById('main-sidebar');
    if (!mainSidebar) {
        console.error('Không tìm thấy phần tử main-sidebar.');
        return;
    }
    mainSidebar.innerHTML = '';
    createFeaturePanel();
    createLayerFromFeature();
}

// Tạo phần tử div js-map
function createMapElement() {
    const mainProcess = document.getElementById('main_process');
    if (!mainProcess) {
        console.error('Không tìm thấy phần tử main_process để thêm js-map.');
        return null;
    }

    const mapElement = document.createElement('div');
    mapElement.id = 'js-map';
    mapElement.style.cssText = 'width: 100%; height: 100vh; background-color: #ccc;';
    mainProcess.appendChild(mapElement);
    console.log('✔ Đã tạo và thêm div js-map vào DOM.');
    initMap();
    return mapElement;
}

// Tạo giao diện panel để vẽ và quản lý feature
function createFeaturePanel() {
    const mainSidebar = document.getElementById('main-sidebar');
    if (!mainSidebar) return;

    // Tạo container cho panel
    const panel = document.createElement('div');
    panel.classList.add('layer-panel');
    mainSidebar.appendChild(panel);

    // Tạo giao diện điều hướng feature
    panel.appendChild(createNavFeature());

    // Tạo danh sách feature
    const featureList = document.createElement('div');
    featureList.classList.add('feature-list');
    featureList.id = 'featureList';
    panel.appendChild(featureList);

    // Tạo giao diện chọn kiểu vẽ feature
    panel.appendChild(createInputDrawFeature());

    // Gọi hàm vẽ feature nếu tồn tại
    if (typeof drawerFeature === 'function') {
        drawerFeature();
    } else {
        console.warn('Hàm drawerFeature chưa được định nghĩa.');
    }

    // Gắn sự kiện cho các nút vẽ
    setupDrawButtonEvents();

    // Tải danh sách feature mặc định (Point) và cập nhật trạng thái nút
    loadFeatureList('Point');
    updateActiveButton('showPoint');

    // Gắn sự kiện cho các nút điều hướng
    setupNavButtonEvents();
}

// Tạo giao diện điều hướng feature
function createNavFeature() {
    const navFeature = document.createElement('div');
    navFeature.classList.add('navFeature');
    navFeature.id = 'navFeature';
    navFeature.style.width = '100%';
    navFeature.innerHTML = `
        <div class="nav__feature">
            <div class="nav__feature-elm" id="showPoint">
                <i class="fa-solid fa-location-pin"></i>
                <span class="label">POINT</span>
            </div>
            <div class="nav__feature-elm" id="showLine">
                <i class="fa-solid fa-wave-square"></i>
                <span class="label">LINE</span>
            </div>
            <div class="nav__feature-elm" id="showPolygon">
                <i class="fa-solid fa-cloud"></i>
                <span class="label">POLYGON</span>
            </div>
        </div>
    `;
    return navFeature;
}

// Tạo giao diện chọn kiểu vẽ feature
function createInputDrawFeature() {
    const inputDrawFeature = document.createElement('div');
    inputDrawFeature.classList.add('inputDrawFeature');
    inputDrawFeature.id = 'inputDrawFeature';

    inputDrawFeature.innerHTML = `
        <div class="button-container choiceDrawerFeature">
            <button class="button" data-action="create-point" id="createPoint" aria-label="Create Point">
                <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e8eaed">
                    <path d="M480-80q-106 0-173-33.5T240-200q0-24 14.5-44.5T295-280l63 59q-9 4-19.5 9T322-200q13 16 60 28t98 12q51 0 98.5-12t60.5-28q-7-8-18-13t-21-9l62-60q28 16 43 36.5t15 45.5q0 53-67 86.5T480-80Zm1-220Q339-304 269.5-402T200-594q0-71 25.5-124.5T291-808q40-36 90-54t99-18q49 0 99 18t90 54q40 36 65.5 89.5T760-594q0 94-69.5 192T480-200Zm0-320q33 0 56.5-23.5T560-600q0-33-23.5-56.5T480-680q-33 0-56.5 23.5T400-600q0 33 23.5 56.5T480-520Zm0-80Z"/>
                </svg>
                <span class="tooltip">Create Point</span>
            </button>
            <button class="button" data-action="create-line" id="createLine" aria-label="Create Line">
                <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e8eaed">
                    <path d="M760-80q-50 0-85-35t-35-85q0-14 3-27t9-25L252-652q-12 6-25 9t-27 3q-50 0-85-35t-35-85q0-50 35-85t85-35q50 0 85 35t35 85q0 14-3 27t-9 25l400 400q12-6 25-9t27-3q50 0 85 35t35 85q0 50-35 85t-85 35Z"/>
                </svg>
                <span class="tooltip">Create Line</span>
            </button>
            <button class="button" data-action="create-polygon" id="createPolygon" aria-label="Create Polygon">
                <i class="fa-solid fa-draw-polygon"></i>
                <span class="tooltip">Create Polygon</span>
            </button>
            <button class="button" data-action="stroke-color" aria-label="Select Stroke Color">
                <input type="color" id="stroke" class="color-picker strokeColor">
                <span class="tooltip">Stroke Color</span>
            </button>
            <button class="button" data-action="fill-color" aria-label="Select Fill Color">
                <input type="color" id="fill" class="color-picker fillColor">
                <span class="tooltip">Fill Color</span>
            </button>
            <button class="button" id="save" aria-label="Save">
                <i class="fa-solid fa-floppy-disk"></i>
                <span class="tooltip">Save</span>
            </button>
            <button class="button" id="create-layer" aria-label="create-layer">
                <i class="fa-solid fa-circle-plus"></i>
                <span class="tooltip">Create Layer</span>
            </button>
            <div id="inputDrawPoint" role="region" aria-label="Draw Point Input"></div>
        </div>
    `;
    return inputDrawFeature;
}

// Gắn sự kiện cho các nút vẽ
function setupDrawButtonEvents() {
    const drawButtons = [
        { id: 'createPoint', type: 'Point', fill: true },
        { id: 'createLine', type: 'LineString', fill: false },
        { id: 'createPolygon', type: 'Polygon', fill: true }
    ];

    drawButtons.forEach(({ id, type, fill }) => {
        document.getElementById(id).addEventListener('click', () => {
            const stroke = document.querySelector('.strokeColor').value || '#000000';
            const fillColor = fill ? document.querySelector('.fillColor').value || '#ff0000' : 'transparent';
            addDrawInteraction(type, stroke, fillColor);
        });
    });

    document.getElementById('save').addEventListener('click', () => {
        const geojson = exportFeaturesToGeoJSON();
        console.log('GeoJSON to save:', geojson);
        sendGeosonToServer(geojson);
    });
}

// Gắn sự kiện cho các nút điều hướng
function setupNavButtonEvents() {
    const navButtons = [
        { id: 'showPoint', type: 'Point' },
        { id: 'showLine', type: 'LineString' },
        { id: 'showPolygon', type: 'Polygon' }
    ];

    navButtons.forEach(({ id, type }) => {
        document.getElementById(id).addEventListener('click', () => {
            loadFeatureList(type);
            updateActiveButton(id);
        });
    });
}

// Cập nhật trạng thái nút điều hướng
function updateActiveButton(activeId) {
    document.querySelectorAll('.nav__feature-elm').forEach(btn => {
        btn.classList.toggle('active', btn.id === activeId);
    });
}

// Tải danh sách feature theo loại
function loadFeatureList(ftype) {
    fetch(`/get_features/${ftype}`)
        .then(handleResponse)
        .then(data => {
                const container = document.getElementById('featureList');
                if (!container) return;

                container.innerHTML = '';
                if (data.features.length > 0) {
                    data.features.forEach((feature, index) => {
                                const div = document.createElement('div');
                                div.className = 'feature-card';
                                div.innerHTML = `
                        <div class="title-modifytime feature-card-elm">
                            <strong>${feature.properties.name || `${ftype} ${index + 1}`}</strong>
                            <i>${feature.properties.updated_at || 'Không rõ'}</i>
                        </div>
                        <div class="feature-colors feature-card-elm">
                           <label>Stroke: <input type="color" class="stroke-color" value="${feature.properties.stroke || '#000000'}" disabled></label>
<label>Fill: <input type="color" class="fill-color" value="${feature.properties.fill || '#ff0000'}" disabled></label>   
                        </div>
                        <div class="modify">
                            <button class="edit-btn">Chỉnh sửa</button>
                            <button class="delete-btn">Xóa</button>
                        </div>
                    `;
                    div.addEventListener('click', () => {
                        vectorSource.clear();
                        addSingleFeatureToMap(feature);
                    });
                    div.querySelector('.edit-btn').addEventListener('click', e => {
                        e.stopPropagation();
                        enableFeatureEditing(feature, div, ftype);
                    });
                    div.querySelector('.delete-btn').addEventListener('click', e => {
                        e.stopPropagation();
                        vectorSource.clear();
                        removeFeature(feature.properties.id, feature, div);
                    });

                    container.appendChild(div);
                });
            } else {
                container.innerHTML = `<p>Không có dữ liệu feature cho ${ftype}</p>`;
                console.warn(`Không có feature hợp lệ cho ${ftype}.`);
            }
        })
        .catch(err => {
            console.error(`Lỗi tải danh sách feature ${ftype}:`, err);
            document.getElementById('featureList').innerHTML = `<p>Lỗi tải dữ liệu feature!</p>`;
        });
}

// Cho phép chỉnh sửa feature
function enableFeatureEditing(feature, cardElement, ftype) {
    if (!vectorSource || !window.map) {
        console.error('VectorSource hoặc bản đồ chưa được khởi tạo.');
        return;
    }

    // Tạo giao diện chỉnh sửa
    const editForm = document.createElement('div');
    editForm.className = 'edit-form';
    editForm.innerHTML = `
            <div>
                <label>Tên: </label>
                <input type="text" class="edit-name" value="${feature.properties.name || ''}">
            </div>
           <div>
            <label>Stroke: </label>
            <input type="color" class="edit-stroke" value="${feature.properties.stroke || '#000000'}">
           </div>
            <div>
            <label>Fill: </label>
            <input type="color" class="edit-fill" value="${feature.properties.fill || '#ff0000'}"></div>
            <div>
            <button class="save-edit-btn">Lưu</button>
            <button class="cancel-edit-btn">Hủy</button>
            </div>
    `;
    document.getElementById('js-map').appendChild(editForm);

    // Thêm tương tác kéo thả để thay đổi vị trí
    let modifyInteraction = new ol.interaction.Modify({
        source: vectorSource
    });
    window.map.addInteraction(modifyInteraction);
    console.log('✔ Đã thêm tương tác chỉnh sửa vị trí.');

    // Hiển thị feature hiện tại trên bản đồ
    vectorSource.clear();
    addSingleFeatureToMap(feature);

    // Xử lý lưu chỉnh sửa
    editForm.querySelector('.save-edit-btn').addEventListener('click', () => {
        const newName = editForm.querySelector('.edit-name').value;
        const newStroke = editForm.querySelector('.edit-stroke').value;
        const newFill = editForm.querySelector('.edit-fill').value;

        // Cập nhật feature trên bản đồ
        const format = new ol.format.GeoJSON();
        const olFeature = format.readFeature(feature, {
            featureProjection: window.map.getView().getProjection()
        });
        olFeature.set('name', newName);
        olFeature.set('stroke', newStroke);
        olFeature.set('fill', newFill);

        // Xuất GeoJSON để lưu
        const updatedGeoJSON = exportFeaturesToGeoJSON();

        // Gửi dữ liệu cập nhật đến server
        fetch(`/update_feature/${feature.properties.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                data: updatedGeoJSON,
                name: newName,
                stroke: newStroke,
                fill: newFill
            })
        })
        .then(handleResponse)
        .then(() => {
            alert('Cập nhật feature thành công!');
            vectorSource.clear();
            window.map.removeInteraction(modifyInteraction);
            loadFeatureList(ftype); // Tải lại danh sách feature
        })
        .catch(err => {
            console.error('Lỗi khi cập nhật feature:', err);
            alert('Cập nhật feature thất bại. Vui lòng kiểm tra console.');
        });

        // Xóa form chỉnh sửa
        editForm.remove();
    });

    // Xử lý hủy chỉnh sửa
    editForm.querySelector('.cancel-edit-btn').addEventListener('click', () => {
        editForm.remove();
        window.map.removeInteraction(modifyInteraction);
        vectorSource.clear();
        addSingleFeatureToMap(feature); // Khôi phục feature gốc
    });
}

// Gửi dữ liệu GeoJSON đến server
function sendGeosonToServer(geojson) {
    fetch('/saveFeature', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: geojson })
        })
        .then(handleResponse)
        .then(() => {
            alert('Lưu dữ liệu thành công!');
            vectorSource.clear();
            if (drawInteraction && window.map) {
                window.map.removeInteraction(drawInteraction);
                drawInteraction = null;
                console.log('Đã xóa drawInteraction sau khi lưu.');
            }
        })
        .catch(err => {
            console.error('Lỗi khi lưu GeoJSON:', err);
            alert('Đã xảy ra lỗi khi lưu dữ liệu. Vui lòng kiểm tra console.');
        });
}

// Xuất features thành GeoJSON
function exportFeaturesToGeoJSON() {
    if (!vectorSource) {
        console.warn('VectorSource chưa được khởi tạo.');
        return '{"type": "FeatureCollection", "features": []}';
    }

    const features = vectorSource.getFeatures();
    if (features.length === 0) {
        console.warn('Không có feature để xuất.');
        return '{"type": "FeatureCollection", "features": []}';
    }

    const format = new ol.format.GeoJSON();
    const geojson = format.writeFeatures(features, {
        featureProjection: window.map.getView().getProjection()
    });

    const parsed = JSON.parse(geojson);
    parsed.features.forEach(f => {
        f.properties = f.properties || {};
        f.properties.layer_id = 1; // Giả định layer_id
    });
    return JSON.stringify(parsed);
}

// Thêm một feature vào bản đồ
function addSingleFeatureToMap(featureData) {
    if (!vectorSource || !window.map) {
        console.error('VectorSource hoặc bản đồ chưa được khởi tạo.');
        return;
    }

    try {
        const format = new ol.format.GeoJSON();
        const feature = format.readFeature(featureData, {
            featureProjection: window.map.getView().getProjection()
        });

        vectorSource.clear();
        vectorSource.addFeature(feature);

        const geometry = feature.getGeometry();
        if (geometry) {
            window.map.getView().fit(geometry.getExtent(), {
                padding: [50, 50, 50, 50],
                duration: 500
            });
        } else {
            console.warn('Feature không có geometry hợp lệ:', featureData);
        }
    } catch (error) {
        console.error('Lỗi khi thêm feature vào bản đồ:', error);
    }
}
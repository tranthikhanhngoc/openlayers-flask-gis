// Khởi tạo popup
function initPopup() {
    // Bước 1: Kiểm tra sự tồn tại của js-map và các điều kiện khác
    if (!document.getElementById('js-map')) {
        console.error("Phần tử #js-map chưa được tải!");
        return;
    }
    if (!window.map || typeof ol === 'undefined') {
        console.error("Bản đồ hoặc thư viện OpenLayers chưa được khởi tạo!");
        return;
    }
    if (!window.layerDictionary) {
        console.error("Từ điển layer chưa được khởi tạo!");
        return;
    }

    // Bước 2: Tạo phần tử HTML cho popup
    let popupElement = document.createElement('div');
    popupElement.id = 'popup';
    popupElement.className = 'ol-popup';
    Object.assign(popupElement.style, {
        backgroundColor: 'rgba(55, 31, 93, 0.6)',
        padding: '10px',
        border: '1px solid #ccc',
        borderRadius: '5px',
        boxShadow: '0 0 10px rgba(0,0,0,0.5)',
        minWidth: '200px',
        fontSize: '14px',
        color: '#fff',
        maxHeight: '300px',
        overflowY: 'auto'
    });
    document.getElementById('js-map').appendChild(popupElement);

    // Bước 3: Tạo overlay cho popup
    const popup = new ol.Overlay({
        element: popupElement,
        positioning: 'bottom-center',
        stopEvent: false
    });
    window.map.addOverlay(popup);

    // Bước 4: Lắng nghe sự kiện nhấp chuột trên bản đồ
    window.map.on('singleclick', (e) => {
        const coordinate = e.coordinate;
        let selectedLayer = null;
        const pixel = window.map.getEventPixel(e.originalEvent);

        // Lấy tất cả feature tại vị trí nhấp
        const features = window.map.getFeaturesAtPixel(pixel);

        // Tạo nội dung popup
        let popupContent = '';
        let hasFeature = false;

        if (features.length > 0) {
            // Có feature, kiểm tra layer vector từ từ điển layer
            const vectorLayers = Object.values(window.layerDictionary).filter(
                entry => entry.visible && entry.layer instanceof ol.layer.Vector
            );
            let titleLayerContent = '<strong>Thông tin layer vector:</strong><ul>';

            hasFeature = false;
            vectorLayers.forEach(entry => {
                const layer = entry.layer;
                features.forEach(feature => {
                    if (layer.getSource().getFeatures().includes(feature)) {
                        hasFeature = true;
                        selectedLayer = layer;
                        const featureName = feature.get('name') || feature.get('title') || 'Feature không xác định';
                        const properties = feature.getProperties();
                        titleLayerContent += `<ul style="margin-left: 20px;">`;
                        titleLayerContent += `<li>Tên: ${featureName}</li>`;
                        titleLayerContent += `<li>Id của Layer chứa nó: ${layer.get('id')}</li>`;
                        for (let prop in properties) {
                            if (prop !== 'geometry') {
                                titleLayerContent += `<li>${prop}: ${properties[prop]}</li>`;
                            }
                        }
                        titleLayerContent += `</ul>`;
                    }
                });
            });

            popupContent = titleLayerContent + '</ul>';
        }

        // Thêm tọa độ
        popupContent += `<br><strong>Tọa độ:</strong> ${ol.coordinate.toStringHDMS(coordinate)}`;


        // // Hiển thị popup
        // popup.setPosition(coordinate);
        popupElement.innerHTML = popupContent;

        // Thêm nút đóng cho popup
        const closeButton = document.createElement('button');
        closeButton.classList.add('close');
        closeButton.innerHTML = '&times;';
        Object.assign(closeButton.style, {
            position: 'absolute',
            top: '5px',
            right: '5px',
            background: 'none',
            border: 'none',
            fontSize: '16px',
            color: '#fff',
            cursor: 'pointer'
        });

        // Xóa nút đóng cũ nếu tồn tại và thêm nút mới
        const existingCloseButton = popupElement.querySelector('.close');
        if (existingCloseButton) popupElement.removeChild(existingCloseButton);
        popupElement.appendChild(closeButton);

        closeButton.addEventListener('click', () => {
            popup.setPosition(undefined); // Ẩn popup
            document.getElementById("add").style.display = "none";
        });

        // Hiển thị nút "Thêm" và gắn sự kiện
        const addButton = document.getElementById("add");

        if (addButton && Object.keys(window.layerDictionary).length == 1) {
            addButton.style.display = "block";
            // Xóa các sự kiện cũ để tránh trùng lặp
            const newAddButton = addButton.cloneNode(true);
            addButton.parentNode.replaceChild(newAddButton, addButton);
            newAddButton.addEventListener('click', () => {
                console.log(window.listLayerInDB[Number(Object.keys(window.layerDictionary))])

                showAddPointForm(coordinate, window.listLayerInDB[Number(Object.keys(window.layerDictionary))]);
            });
        } else {
            addButton.style.display = "none";
        }

        // Hiển thị popup
        popup.setPosition(coordinate);
    });

    // Bước 5: Ghi log khởi tạo popup thành công
    console.log("✔ Popup khởi tạo thành công!");
}

// Bước 6: Đảm bảo chạy initPopup sau khi js-map tải xong
document.addEventListener('DOMContentLoaded', () => {
    const checkMapElement = () => {
        if (document.getElementById('js-map') && window.map) {
            initPopup();
        } else {
            setTimeout(checkMapElement, 100); // Kiểm tra lại sau 100ms
        }
    };
    checkMapElement();
});




// Xử lý form thêm feature
function showAddPointForm(coordinate, layerTarget) {
    console.log(layerTarget)
    removeAddPointForm();
    const form = document.createElement('div');
    form.id = 'add-point-form';
    form.style.cssText = `
        position: absolute;
        top: 20px;
        right: 20px;
        background-color: rgba(255, 255, 255, 0.95);
        padding: 15px;
        border: 1px solid #ccc;
        border-radius: 5px;
        box-shadow: 0 0 10px rgba(0,0,0,0.3);
        z-index: 2010;
        max-width: 300px;
    `;
    form.innerHTML = `
        <h3 style="margin: 0 0 10px; font-size: 16px;">Thêm Feature Mới Cho Layer ${layerTarget['id']}</h3>
        <div style="margin-bottom: 10px;">
            <label style="display: block; margin-bottom: 5px;">Tên:</label>
            <input type="text" id="point-name" value="Point ${new Date().toISOString()}" style="width: 100%; padding: 5px;">
        </div>
        <div style="text-align: right;">
            <button id="save-point" style="padding: 5px 10px; background-color: #28a745; color: #fff; border: none; border-radius: 3px; cursor: pointer;">Lưu</button>
            <button id="cancel-point" style="padding: 5px 10px; background-color: #dc3545; color: #fff; border: none; border-radius: 3px; cursor: pointer; margin-left: 5px;">Hủy</button>
        </div>
    `;
    console.log("Đã hiển thị form thêm point");
    document.getElementById('js-map').appendChild(form);

    // Gắn sự kiện cho nút Lưu
    document.getElementById('save-point').addEventListener('click', () => {
        const name = document.getElementById('point-name').value;

        if (!name) {
            alert('Vui lòng nhập tên cho feature.');
            return;
        }
        const feature = new ol.Feature({
            geometry: new ol.geom.Point(coordinate),
            name,
            layer_id: layerTarget['id']
        });

        const geojsonData = exportFeatureToGeoJSON(feature);
        if (geojsonData) {
            // layerTarget.getSource().addFeature(feature);
            console.log(window.layerDictionary[layerTarget.id])
            window.layerDictionary[layerTarget.id].layer.getSource().addFeature(feature);
            removeAddPointForm();
        }
    });

    // Gắn sự kiện cho nút Hủy
    document.getElementById('cancel-point').addEventListener('click', () => {
        removeAddPointForm();
    });
}

// Xóa form thêm point
function removeAddPointForm() {
    const form = document.getElementById('add-point-form');
    if (form) {
        form.remove();
    }
}

function exportFeatureToGeoJSON(feature) {
    if (!feature || !feature.getGeometry()) {
        console.error('Feature không hợp lệ hoặc thiếu geometry!');
        return null;
    }
    const geojsonFormat = new ol.format.GeoJSON();
    const geojsonFeature = geojsonFormat.writeFeature(feature, {
        dataProjection: 'EPSG:4326',
        featureProjection: window.map.getView().getProjection()
    });
    const geojsonData = {
        feature: JSON.parse(geojsonFeature)
    };
    console.log('GeoJSON sẽ gửi lên server:', geojsonData);
    // Gửi lên server
    sendToServer(geojsonData);
    return geojsonData;
}
// Gửi dữ liệu GeoJSON lên server
function sendToServer(geojsonData) {
    fetch('/save-feature-to-layer', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(geojsonData)
        })
        .then(handleResponse)
        .then(data => {
            console.log('Lưu thành công:', data);
        })
        .catch(error => {
            console.error('Lỗi khi lưu feature:', error);
        });
}
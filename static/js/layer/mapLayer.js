// Bật/tắt layer trên bản đồ dựa trên ID và các thuộc tính
function toggleLayer(id, stroke, fill, checked, opacity = 1.0) {
    // Bước 1: Kiểm tra bản đồ đã khởi tạo chưa
    if (!window.map) {
        console.warn("Bản đồ chưa khởi tạo.");
        return;
    }

    // Bước 2: Khởi tạo đối tượng lưu trữ layer động
    window.dynamicLayers = window.dynamicLayers || {};
    const layerName = `layer-${id}`;

    // Ghi log trạng thái toggle
    console.log(`Toggle layer: ${layerName}, Checked: ${checked}, Stroke: ${stroke}, Fill: ${fill}, Opacity: ${opacity}`);

    if (checked) {
        // Bước 3: Gửi yêu cầu lấy dữ liệu GeoJSON
        fetch(`/show/geojson/${id}`)
            .then(handleResponse)
            .then(geojson => {
                if (geojson.error) {
                    console.error(`Lỗi từ server: ${geojson.error}`);
                    return;
                }
                console.log("✔ GeoJSON data:", geojson);
                // Bước 4: Hiển thị layer GeoJSON
                showGeoJSONLayer(geojson, stroke, fill, layerName, opacity);
                window.dynamicLayers[id] = layerName;
            })
            .catch(err => console.error(`Lỗi khi tải GeoJSON cho layer ${id}:`, err));
    } else {
        // Bước 5: Xóa layer khỏi bản đồ
        removeLayer(layerName);
        delete window.dynamicLayers[id];
    }
}

// Bật/tắt layer name2 trên bản đồ
function toggleName2Layer(name2_id, stroke, fill, checked) {
    // Bước 1: Kiểm tra bản đồ đã khởi tạo chưa
    if (!window.map) {
        console.warn("Bản đồ chưa khởi tạo.");
        return;
    }

    // Bước 2: Khởi tạo đối tượng lưu trữ layer name2 động
    window.dynamicName2Layers = window.dynamicName2Layers || {};
    const layerName = `name2-layer-${name2_id}`;

    // Ghi log trạng thái toggle
    console.log(`Toggle name2 layer: ${layerName}, Checked: ${checked}, Stroke: ${stroke}, Fill: ${fill}`);

    if (checked) {
        // Bước 3: Gửi yêu cầu lấy dữ liệu GeoJSON
        fetch(`/show/geojson/name2/${name2_id}`)
            .then(handleResponse)
            .then(geojson => {
                console.log("✔ GeoJSON data (name2):", geojson);
                // Bước 4: Hiển thị layer GeoJSON
                showGeoJSONLayer(geojson, stroke, fill, layerName);
                window.dynamicName2Layers[name2_id] = layerName;
            })
            .catch(err => console.error(`Lỗi khi tải GeoJSON name2 cho layer ${name2_id}:`, err));
    } else {
        // Bước 5: Xóa layer khỏi bản đồ
        removeLayer(layerName);
        delete window.dynamicName2Layers[name2_id];
    }
}

// Thêm layer vào bản đồ khi bản đồ sẵn sàng
function checkMapReadyAndAddLayer(layer) {
    // Bước 1: Kiểm tra bản đồ và phần tử DOM
    const mapElement = document.getElementById('js-map');
    if (!window.map || !mapElement) {
        console.warn("Bản đồ chưa sẵn sàng hoặc không tìm thấy phần tử 'js-map'. Thử lại sau 100ms...");
        requestAnimationFrame(() => setTimeout(() => checkMapReadyAndAddLayer(layer), 100));
        return;
    }

    // Bước 2: Thêm layer vào bản đồ
    window.map.addLayer(layer);
    layer.setVisible(true);
    console.log('----------------------------------')
    layer.setZIndex(10000);

    // Bước 3: Render lại bản đồ
    window.map.renderSync();
    requestAnimationFrame(() => {
        window.map.render();
        console.log("Đã yêu cầu render lại bản đồ");
    });
}

// Hiển thị layer GeoJSON trên bản đồ
function showGeoJSONLayer(geojson, strokeColor = 'green', fillColor = 'rgba(0,255,0,0.2)', layerName = 'customLayer', opacity = 1.0) {
    // Bước 1: Kiểm tra dữ liệu GeoJSON
    if (!geojson || !geojson.features || geojson.features.length === 0) {
        console.error("Dữ liệu GeoJSON không hợp lệ hoặc rỗng:", geojson);
        return;
    }
    // Bước 2: Chuẩn hóa màu sắc và opacity
    const adjustedFillColor = adjustFillColor(fillColor, opacity);
    strokeColor = strokeColor || 'green';
    fillColor = adjustedFillColor || 'rgba(0,255,0,0.2)';

    // Bước 3: Tạo vector source từ GeoJSON
    let source;
    try {
        source = new ol.source.Vector({
            features: new ol.format.GeoJSON().readFeatures(geojson, {
                dataProjection: 'EPSG:4326',
                featureProjection: 'EPSG:3857'
            })
        });
    } catch (error) {
        console.error("Lỗi khi đọc GeoJSON:", error);
        return;
    }

    // Bước 4: Tính toán extent và trung tâm
    const extent = source.getExtent();
    console.log('Extent:', extent);
    const center = extent.every(v => !isNaN(v) && isFinite(v)) ? [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2] :
        null;
    if (center) {
        console.log('Tọa độ trung tâm (EPSG:3857):', center);
        console.log('Tọa độ trung tâm (EPSG:4326):', ol.proj.toLonLat(center));
    } else {
        console.warn("Extent không hợp lệ:", extent);
    }

    // Bước 5: Tạo vector layer với style
    const vectorLayer = new ol.layer.Vector({
        source,
        style: feature => {
            const geometryType = feature.getGeometry().getType();
            return new ol.style.Style({
                image: geometryType === 'Point' ? new ol.style.Circle({
                    radius: 5,
                    fill: new ol.style.Fill({ color: adjustedFillColor }),
                    stroke: new ol.style.Stroke({ color: strokeColor, width: 2 })
                }) : undefined,
                stroke: new ol.style.Stroke({ color: strokeColor, width: 2 }),
                fill: new ol.style.Fill({ color: adjustedFillColor })
            });
        },
        zIndex: 10000,
        visible: true
    });
    vectorLayer.set('name', layerName);

    // Bước 6: Xóa layer cũ nếu tồn tại
    removeLayer(layerName);

    // Bước 7: Thêm layer vào bản đồ
    checkMapReadyAndAddLayer(vectorLayer);

    // Bước 8: Điều chỉnh view của bản đồ
    if (center && extent.every(v => !isNaN(v) && isFinite(v))) {
        window.map.getView().fit(extent, {
            padding: [20, 20, 20, 20],
            duration: 500
        });
    } else {
        console.warn("Extent không hợp lệ, đặt trung tâm mặc định.");
        window.map.getView().setCenter(ol.proj.fromLonLat([105.17685, 10.5731]));
        window.map.getView().setZoom(12);
    }
}



// Hàm phụ: Xóa layer khỏi bản đồ
function removeLayer(layerName) {
    const layerToRemove = window.map.getLayers().getArray().find(layer => layer.get('name') === layerName);
    if (layerToRemove) {
        window.map.removeLayer(layerToRemove);
        console.log("Xóa layer:", layerName);
    }
}

// Hàm phụ: Điều chỉnh màu fill với opacity
function adjustFillColor(fillColor, opacity) {
    if (!fillColor) return `rgba(0,255,0,${opacity})`;
    if (fillColor.startsWith('#')) {
        const r = parseInt(fillColor.slice(1, 3), 16);
        const g = parseInt(fillColor.slice(3, 5), 16);
        const b = parseInt(fillColor.slice(5, 7), 16);
        return `rgba(${r},${g},${b},${opacity})`;
    } else if (fillColor.startsWith('rgb(')) {
        return fillColor.replace(/rgb\([^)]+\)/, `rgba${fillColor.slice(3, -1)},${opacity})`);
    }
    return fillColor;
}
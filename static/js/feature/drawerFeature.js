// Biến toàn cục
let vectorSource = null;
let vectorLayer = null;
let drawInteraction = null;


// Khởi tạo layer vector và thêm vào bản đồ
function drawerFeature() {
    // Kiểm tra xem map có tồn tại không
    if (!window.map || typeof ol === 'undefined') {
        console.error('Bản đồ hoặc thư viện OpenLayers chưa được khởi tạo.');
        return false;
    }

    // Khởi tạo vectorSource nếu chưa tồn tại
    if (!vectorSource) {
        vectorSource = new ol.source.Vector();
        console.log('✔ Đã khởi tạo vectorSource.');
    }

    // Khởi tạo vectorLayer nếu chưa tồn tại
    if (!vectorLayer) {
        vectorLayer = new ol.layer.Vector({
            source: vectorSource,
            style: feature => new ol.style.Style({
                stroke: new ol.style.Stroke({
                    color: feature.get('stroke') || '#000000',
                    width: 2
                }),
                fill: new ol.style.Fill({
                    color: feature.get('fill') || 'rgba(255, 0, 0, 0.3)'
                }),
                image: new ol.style.Circle({
                    radius: 6,
                    fill: new ol.style.Fill({
                        color: feature.get('fill') || '#ff0000'
                    }),
                    stroke: new ol.style.Stroke({
                        color: feature.get('stroke') || '#000000',
                        width: 2
                    })
                })
            }),
            zIndex: 1000
        });

        window.map.addLayer(vectorLayer);
        console.log('✔ Đã thêm vectorLayer vào bản đồ.');
    }

    return true;
}

// Thêm tương tác vẽ vào bản đồ
function addDrawInteraction(type, strokeColor = '#000000', fillColor = 'rgba(255, 0, 0, 0.3)') {
    // Kiểm tra vectorSource và map
    if (!vectorSource || !window.map) {
        console.warn('VectorSource hoặc bản đồ chưa được khởi tạo. Hãy gọi drawerFeature trước.');
        return;
    }

    // Xóa tương tác vẽ cũ nếu tồn tại
    if (drawInteraction) {
        window.map.removeInteraction(drawInteraction);
        drawInteraction = null;
        console.log('✔ Đã xóa tương tác vẽ cũ.');
    }

    // Kiểm tra loại vẽ hợp lệ
    const validTypes = ['Point', 'LineString', 'Polygon'];
    if (!validTypes.includes(type)) {
        console.error(`Loại vẽ không hợp lệ: ${type}. Các loại hợp lệ: ${validTypes.join(', ')}.`);
        return;
    }

    // Tạo tương tác vẽ mới
    drawInteraction = new ol.interaction.Draw({
        source: vectorSource,
        type
    });

    // Thêm thuộc tính style khi vẽ hoàn tất
    drawInteraction.on('drawend', e => {
        e.feature.set('stroke', strokeColor);
        e.feature.set('fill', fillColor);
    });

    window.map.addInteraction(drawInteraction);
}
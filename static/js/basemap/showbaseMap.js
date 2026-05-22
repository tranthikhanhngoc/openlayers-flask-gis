// Bước 1: Khởi tạo bản đồ khi DOM được tải hoàn tất
window.addEventListener('DOMContentLoaded', () => {
    showBaseMap();
});

// Bước 2: Xử lý sự kiện click nút showMap để hiển thị bản đồ
document.getElementById('showMap').addEventListener('click', () => {
    const mainSidebar = document.getElementById('main-sidebar');
    if (mainSidebar) mainSidebar.innerHTML = '';

    if (window.vectorSource) window.vectorSource.clear();
    if (window.drawInteraction && window.map) {
        window.map.removeInteraction(window.drawInteraction);
        window.drawInteraction = null;
    }

    showBaseMap();
});

// Bước 3: Hàm hiển thị bản đồ và tạo giao diện chọn layer
function showBaseMap() {
    let mapElement = document.getElementById('js-map');
    if (!mapElement) {
        mapElement = document.createElement('div');
        mapElement.id = 'js-map';
        Object.assign(mapElement.style, {
            width: '100%',
            height: '100vh',
            backgroundColor: '#ccc',
            position: 'relative' // Đảm bảo vị trí tương đối để đặt mouse-position
        });

        // Thêm div để hiển thị tọa độ
        const mousePositionDiv = document.createElement('div');
        mousePositionDiv.id = 'mouse-position';
        Object.assign(mousePositionDiv.style, {
            position: 'absolute',
            top: '10px',
            right: '10px',
            background: 'rgba(54, 137, 209, 0.7)',
            color: 'white',
            padding: '5px 10px',
            borderRadius: '3px',
            zIndex: '1000'

        });

        mapElement.appendChild(mousePositionDiv);

        const mainProcess = document.getElementById('main-process');
        if (mainProcess) {
            mainProcess.appendChild(mapElement);
            initMap();
        } else {
            console.error("Không tìm thấy #main-process.");
            return;
        }
    }

    const mainSidebar = document.getElementById('main-sidebar');
    if (!mainSidebar) return;

    mainSidebar.innerHTML = '';
    const showChoiceMap = document.createElement('div');
    showChoiceMap.classList.add('showbase-container');
    mainSidebar.appendChild(showChoiceMap);

    const layers = window.baseLayerGroup.getLayers().getArray();
    layers.forEach((layer, index) => {
        const title = layer.get('title');
        layer.setZIndex(index);

        const mapBox = document.createElement('div');
        mapBox.className = 'map_SYNTHETIC';
        mapBox.dataset.layerTitle = title;

        const icon = document.createElement('img');
        icon.className = 'map-icon';
        icon.src = `../static/css/data/imagesbase/${title}.png`;
        icon.alt = title;

        const mapCardFooter = document.createElement('div');
        mapCardFooter.classList.add('map-card-footer');
        const label = document.createElement('span');
        label.className = 'map-label';
        label.textContent = title;

        mapCardFooter.appendChild(label);
        mapBox.appendChild(icon);
        mapBox.appendChild(mapCardFooter);
        showChoiceMap.appendChild(mapBox);

        mapBox.addEventListener('click', (e) => {
            e.preventDefault();
            const layersArray = window.baseLayerGroup.getLayers().getArray();
            const isVisible = !layer.getVisible();

            layer.setVisible(isVisible);

            if (isVisible) {
                const maxZ = Math.max(...layersArray.map(l => l.getZIndex()));
                layer.setZIndex(maxZ + 1);
            } else {
                layer.setZIndex(0);
            }

            document.querySelectorAll('.map_SYNTHETIC').forEach(card => {
                const cardLayer = layersArray.find(l => l.get('title') === card.dataset.layerTitle);
                updateCardStyle(card, cardLayer.getVisible());
            });
        });

        updateCardStyle(mapBox, layer.getVisible());

    });
}

// Bước 4: Cập nhật style cho card layer
function updateCardStyle(cardElement, isVisible) {
    if (isVisible) {
        cardElement.style.backgroundColor = '#7F8CAA';
        cardElement.style.color = '#fff';
    } else {
        cardElement.style.backgroundColor = '';
        cardElement.style.color = '';
    }
} // Hàm tải và vẽ dữ liệu từ file dbscl.json
/**
 * Lấy dữ liệu GeoJSON cho DBSCL từ API và vẽ lên bản đồ.
 */
async function fetchAndDrawDBSCLData() {
    try {
        // Gọi API backend để lấy dữ liệu GeoJSON
        const response = await fetch('/show/dbscl-geojson');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const geojsonData = await response.json();
        console.log('GeoJSON Data:', geojsonData);

        // Kiểm tra dữ liệu GeoJSON
        if (!geojsonData || !geojsonData.features || geojsonData.features.length === 0) {
            console.error('Dữ liệu GeoJSON rỗng hoặc không hợp lệ:', geojsonData);
            return;
        }

        // Tạo đối tượng GeoJSON từ dữ liệu nhận được
        const geoJsonFormat = new ol.format.GeoJSON({
            featureProjection: 'EPSG:3857', // Thử với EPSG:3857 (Web Mercator)
            dataProjection: 'EPSG:4326'
        });
        const features = geoJsonFormat.readFeatures(geojsonData);
        console.log('Features:', features);

        // Kiểm tra features
        if (features.length === 0) {
            console.error('Không có feature nào được tạo từ GeoJSON.');
            return;
        }

        // Tạo vector source và thêm các features
        const vectorSource = new ol.source.Vector();
        vectorSource.addFeatures(features);

        // Tạo vector layer
        const vectorLayer = new ol.layer.Vector({
            source: vectorSource,
            style: function(feature) {
                const provinceName = feature.get('name') || feature.get('NAME_1') || ''; // Thử cả 'NAME_1'
                return new ol.style.Style({
                    stroke: new ol.style.Stroke({
                        color: '#0000FF',
                        width: 2
                    }),
                    fill: new ol.style.Fill({
                        color: 'rgba(0, 255, 0, 0.2)'
                    }),
                    text: new ol.style.Text({
                        text: provinceName,
                        font: '12px Arial',
                        fill: new ol.style.Fill({ color: '#000' }),
                        stroke: new ol.style.Stroke({ color: '#fff', width: 2 })
                    })
                });
            },
            title: 'DBSCL_Layer',
            zIndex: 100
        });

        // Kiểm tra map
        if (!window.map) {
            console.error('Map object is not defined.');
            return;
        }

        // Lưu layer vào danh sách dynamicLayers
        window.dynamicLayers = window.dynamicLayers || {};
        window.dynamicLayers['DBSCL'] = vectorLayer;

        // Thêm layer vào bản đồ
        window.map.addLayer(vectorLayer);

        // Tự động zoom đến extent của layer
        vectorSource.on('addfeature', () => {
            const extent = vectorSource.getExtent();
            window.map.getView().fit(extent, { padding: [50, 50, 50, 50] });
        });

        console.log('Layer DBSCL từ API backend đã được thêm vào bản đồ.');
    } catch (error) {
        console.error('Lỗi khi tải hoặc vẽ dữ liệu DBSCL:', error);
    }
}
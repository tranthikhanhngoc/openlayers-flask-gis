const DEFAULT_STYLE = {
    STROKE: '#000000',
    FILL: '#ffffff',
    OPACITY: 0.8
};



function createLayerStyle(stroke, fill, opacity) {
    const hexRegex = /^#[0-9A-Fa-f]{6}$/;
    if (!hexRegex.test(fill)) {
        console.warn(`Mã màu nền không hợp lệ: ${fill}. Sử dụng mặc định.`);
        fill = DEFAULT_STYLE.FILL;
    }
    if (!hexRegex.test(stroke)) {
        console.warn(`Mã màu viền không hợp lệ: ${stroke}. Sử dụng mặc định.`);
        stroke = DEFAULT_STYLE.STROKE;
    }
    return new ol.style.Style({
        stroke: new ol.style.Stroke({
            color: stroke,
            width: 2
        }),
        fill: new ol.style.Fill({
            color: `rgba(${parseInt(fill.slice(1, 3), 16)}, ${parseInt(fill.slice(3, 5), 16)}, ${parseInt(fill.slice(5, 7), 16)}, ${opacity})`
        })
    });
}

function updateLayerStyle(layer, stroke, fill, opacity) {
    layer.setStyle(createLayerStyle(stroke, fill, opacity));
}


function toggleLayer(id, stroke, fill, checked, opacity = DEFAULT_STYLE.OPACITY) {
    return new Promise((resolve, reject) => {
        if (!ensureMapReady()) {
            reject(new Error('Bản đồ chưa sẵn sàng'));
            return;
        }

        window.dynamicLayers = window.dynamicLayers || {};
        const layerName = `layer-${id}`;

        if (checked) {
            const existingLayer = window.map.getLayers().getArray().find(l => l.get('id') === id);
            if (existingLayer) {
                updateLayerStyle(existingLayer, stroke, fill, opacity);
                resolve();
                return;
            }

            fetch(`/layerProvince/${id}`)
                .then(handleResponse)
                .then(geojson => {
                    if (geojson.error) throw new Error(geojson.error);
                    if (!geojson.features.length) {
                        console.warn(`Không có đặc trưng GeoJSON cho ${id}`);
                        resolve();
                        return;
                    }
                    const source = new ol.source.Vector({
                        features: new ol.format.GeoJSON().readFeatures(geojson, {
                            featureProjection: window.map.getView().getProjection()
                        })
                    });
                    const layer = new ol.layer.Vector({
                        source,
                        style: createLayerStyle(stroke, fill, opacity),
                        zIndex: 101
                    });
                    layer.set('name', layerName);
                    layer.set('id', id);
                    window.map.addLayer(layer);
                    layer.setVisible(true);
                    window.dynamicLayers[id] = layerName;
                    window.map.getView().fit(source.getExtent());
                    resolve();
                })
                .catch(error => {
                    console.error(`Lỗi khi tải GeoJSON cho ${id}:`, error);
                    reject(error);
                });
        } else {
            const layer = window.map.getLayers().getArray().find(l => l.get('name') === layerName);
            if (layer) {
                window.map.removeLayer(layer);
            }
            delete window.dynamicLayers[id];
            resolve();
        }
    });
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.style.cssText = `
        position: fixed; top: 10px; right: 10px; background: #ff4d4d; color: white;
        padding: 10px; border-radius: 5px; z-index: 1000;
    `;
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
    setTimeout(() => errorDiv.remove(), 5000);
}

function createCard(item, container, config) {
    const { idField = 'id', nameField = 'name', strokeField = 'stroke', fillField = 'fill', opacityField = 'opacity', dateField = 'created_at', layerType, onToggle } = config;

    const id = item[idField] || 'unknown';
    const name = item[nameField] || 'Không có tên';
    const stroke = item[strokeField] || DEFAULT_STYLE.STROKE;
    const fill = item[fillField] || DEFAULT_STYLE.FILL;
    const opacity = item[opacityField] || DEFAULT_STYLE.OPACITY;
    const formattedDate = item[dateField] ?
        new Date(item[dateField]).toLocaleDateString('vi-VN') :
        'Không rõ';

    const card = document.createElement('div');
    card.classList.add('card');
    card.innerHTML = `
        <div class="card-header-layer">
            <strong>${name}</strong>
            <div class="choice">
                <label class="switch">
                    <input type="checkbox" data-id="${id}">
                    <span class="slider"></span>
                </label>
            </div>
        </div>
        <div class="small text-muted">Ngày: ${formattedDate}</div>
        <div class="feature-colors feature-card-elm">
            <label>Viền: <input type="color" class="stroke-color" value="${stroke}"></label>
            <label>Nền: <input type="color" class="fill-color" value="${fill}"></label>
            <div>
                <label for="opacityRange-${id}">Độ mờ:</label>
                <input type="range" id="opacityRange-${id}" class="opacity-range" min="0" max="1" step="0.1" value="${opacity}">
                <span id="opacityValue-${id}" class="opacity-value">${opacity.toFixed(1)}</span>
            </div>
        </div>
    `;
    container.appendChild(card);

    const checkbox = card.querySelector('input[type="checkbox"]');
    const strokeInput = card.querySelector('.stroke-color');
    const fillInput = card.querySelector('.fill-color');
    const opacityRange = card.querySelector(`#opacityRange-${id}`);
    const opacityValue = card.querySelector(`#opacityValue-${id}`);

    checkbox.addEventListener('change', () => {
        onToggle(id, strokeInput.value, fillInput.value, checkbox.checked, opacityRange.value);
    });
    strokeInput.addEventListener('change', () => {
        const layer = window.map.getLayers().getArray().find(l => l.get('id') === id);
        if (layer && checkbox.checked) {
            updateLayerStyle(layer, strokeInput.value, fillInput.value, opacityRange.value);
        } else {
            onToggle(id, strokeInput.value, fillInput.value, checkbox.checked, opacityRange.value);
        }
    });
    fillInput.addEventListener('change', () => {
        const layer = window.map.getLayers().getArray().find(l => l.get('id') === id);
        if (layer && checkbox.checked) {
            updateLayerStyle(layer, strokeInput.value, fillInput.value, opacityRange.value);
        } else {
            onToggle(id, strokeInput.value, fillInput.value, checkbox.checked, opacityRange.value);
        }
    });
    opacityRange.addEventListener('input', () => {
        opacityValue.textContent = opacityRange.value;
        const layer = window.map.getLayers().getArray().find(l => l.get('id') === id);
        if (layer && checkbox.checked) {
            updateLayerStyle(layer, strokeInput.value, fillInput.value, opacityRange.value);
        } else {
            onToggle(id, strokeInput.value, fillInput.value, checkbox.checked, opacityRange.value);
        }
    });
}

function fetchRegions() {
    console.log(`Lấy danh sách tỉnh`);
    const listContainer = document.getElementById('panelLayerProvinces');
    if (!listContainer) {
        showError('Không tìm thấy container danh sách tỉnh');
        return;
    }
    listContainer.innerHTML = '';

    fetch('/show/nameProvinces')
        .then(handleResponse)
        .then(data => {
            data.forEach(item => {
                createCard(item, listContainer, {
                    idField: 'id',
                    nameField: 'name',
                    strokeField: 'stroke',
                    fillField: 'fill',
                    opacityField: 'opacity',
                    dateField: 'created_at',
                    layerType: 'province',
                    onToggle: (id, stroke, fill, checked, opacity) => toggleLayer(id, stroke, fill, checked, opacity)
                });
            });
        })
        .catch(error => {
            console.error('Lỗi lấy danh sách tỉnh:', error);
            showError(`Lỗi tải danh sách tỉnh: ${error.message}`);
        });
}

document.addEventListener('DOMContentLoaded', () => {
    const showLayerElement = document.getElementById('showLayer');
    if (showLayerElement) {
        showLayerElement.addEventListener('click', () => {
            fetchRegions();
        });
    } else {
        showError('Không tìm thấy phần tử với id="showLayer"');
    }
});
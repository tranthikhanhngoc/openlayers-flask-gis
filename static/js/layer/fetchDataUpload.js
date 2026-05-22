// Hàm kiểm tra và khởi tạo bản đồ
function ensureMapReady() {
    if (!window.map || typeof ol === 'undefined') {
        console.error('Bản đồ hoặc thư viện OpenLayers chưa sẵn sàng');
        alert('Lỗi: Bản đồ chưa được khởi tạo. Vui lòng kiểm tra lại.');
        return false;
    }
    return true;
}

function createLayerStyle(stroke = DEFAULT_STYLE.STROKE, fill = DEFAULT_STYLE.FILL, opacity = DEFAULT_STYLE.OPACITY) {
    return new ol.style.Style({
        stroke: new ol.style.Stroke({ color: `rgba(${hexToRgb(stroke)}, ${opacity})`, width: 2 }),
        fill: new ol.style.Fill({ color: `rgba(${hexToRgb(fill)}, ${opacity})` })
    });
}

if (!window.listLayerInDB) {
    window.listLayerInDB = {}

}
if (!window.layerDictionary) {
    window.layerDictionary = {}
}

// Hàm cập nhật từ điển layer
function updateLayerDictionary(layer, visible) {
    console.log("test ham")
    const key = layer.get('id') || 'Layer không xác định';
    console.log("test updateLayerDictionary id= ", key)
    console.log("Layer", layer)
    if (visible) {
        window.layerDictionary[key] = {
            layer: layer,
            visible: true
        };
    } else {
        delete window.layerDictionary[key];
    }
}
window.updateLayerDictionary = updateLayerDictionary;


// Hàm lấy và hiển thị danh sách layer cây ăn trái từ API
function fetchDataUpload() {
    fetch("/show/nameFree")
        .then(handleResponse)
        .then(data => {
            const panelLayer = document.getElementById("panelLayerUtils");
            if (!panelLayer) {
                console.warn('Không tìm thấy container panelLayer');
                return;
            }
            panelLayer.innerHTML = "";

            data.forEach(item => {
                const { id, name = "Không có tên", strokeColor = "#ff0000", fillColor = "#00ff00", created_at: rawDate } = item;
                const formattedDate = rawDate ?
                    new Date(rawDate).toLocaleString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                        hour12: false
                    }) : "Không rõ";

                window.listLayerInDB[`${id}`] = item
                console.log(window.listLayerInDB)
                const card = document.createElement("div");
                card.classList.add("card");
                card.innerHTML = `
                    <div class="card-header-layer">
                        <strong>${name}</strong>
                        <div class="choice">
                            <label class="switch">
                                <input type="checkbox" data-id="${id}">
                                <span class="slider"></span>
                            </label>
                            <button class="btn-edit" id="edit-id-${id}">
                                <span class="text">Edit</span>
                                <div class="svg"><i class="fa-solid fa-pencil"></i></div>
                            </button>
                            <button class="btn-delete">
                                <svg class="svgIcon" viewBox="0 0 448 512" height="24" width="24">
                                    <path class="bin-top" d="M135 32h178l10 30H125z"/>
                                    <path d="M53 100h342l-23 372a32 32 0 0 1 -32 28H108a32 32 0 0 1 -32-28z"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="small text-muted">Ngày: ${formattedDate}</div>
                    <div class="feature-colors feature-card-elm">
                        <div>
                            <label>Stroke:</label>
                            <input type="color" class="stroke-color" id="stroke-value-${id}" value="${strokeColor}">
                        </div>
                        <div>
                            <label>Fill: </label>
                            <input type="color" class="fill-color" id="fill-${id}" value="${fillColor}">                                            
                        </div>
                        <div>
                            <label for="opacityRange-${id}">Độ mờ (Opacity):</label>
                            <input type="range" id="opacityRange-${id}" class="opacity-range" min="0" max="1" step="0.1" value="1">
                            <span id="opacityValue-${id}" class="opacity-value">1.0</span>
                        </div>
                    </div>
                `;
                panelLayer.appendChild(card);

                const checkbox = card.querySelector('input[type="checkbox"]');
                const opacityRange = card.querySelector(`#opacityRange-${id}`);
                const opacityValue = card.querySelector(`#opacityValue-${id}`);
                const editButton = card.querySelector(`#edit-id-${id}`);
                const strokeInput = card.querySelector('.stroke-color');
                const fillInput = card.querySelector('.fill-color');

                // XU ly tmp
                strokeInput.addEventListener('change', () => {
                    let valueStrokeChange = strokeInput.value;
                    let valueOfFillChange = fillInput.value;
                    toggleLayerUpload(id, valueStrokeChange, valueOfFillChange, true);
                });

                fillInput.addEventListener('change', () => {
                    let valueOfFillChange = fillInput.value;
                    let valueStrokeChange = strokeInput.value;
                    toggleLayerUpload(id, valueStrokeChange, valueOfFillChange, true);
                })


                opacityRange.addEventListener('input', () => {
                    const opacity = parseFloat(opacityRange.value).toFixed(1);
                    opacityValue.textContent = opacity;
                    if (checkbox.checked) {
                        toggleLayerUpload(id, strokeColor, fillColor, true, opacity);
                    }
                });



                checkbox.addEventListener('change', () => {
                    const opacity = parseFloat(opacityRange.value).toFixed(1);
                    toggleLayerUpload(id, strokeColor, fillColor, checkbox.checked, opacity);
                });

                card.querySelector('.btn-delete').addEventListener('click', async() => {
                    if (confirm(`Bạn có chắc chắn muốn xóa layer ${name}?`)) {
                        const response = await fetch(`/deleteLayers/${id}`, {
                            method: 'DELETE',
                            headers: {
                                'Content-Type': 'application/json'
                            }
                        });

                        if (!response.ok) {
                            throw new Error('Xóa layer thất bại');
                        }
                        alert("Đã xóa thành công")
                        if (checkbox.checked) {
                            checkbox.checked = false;
                            toggleLayerUpload(id, strokeColor, fillColor, false);
                        }

                        card.remove();
                    }
                });

                editButton.addEventListener("click", () => {
                    showEditLayerForm(id, name, strokeColor, fillColor, parseFloat(opacityRange.value), card, checkbox, opacityRange, opacityValue);
                });
            });
        })
        .catch(error => {
            console.error('Lỗi khi tải danh sách layer:', error);
            alert(`Lỗi khi tải danh sách layer: ${error.message}`);
        });
}

function showEditLayerForm(layerId, name, stroke, fill, opacity, card, checkbox, opacityRange, opacityValue) {
    if (!ensureMapReady()) return;

    const mainProcess = document.getElementById('main-process');
    if (!mainProcess) {
        console.warn('Không tìm thấy container main-process');
        return;
    }

    toggleLayerUpload(layerId, stroke, fill, true, opacity)
        .then(() => {
            if (!checkbox.checked) checkbox.checked = true;
        })
        .catch(error => {
            console.error(' Lỗi khi hiển thị layer:', error);
            alert(`Lỗi khi hiển thị layer: ${error.message}`);
        });

    const editForm = document.createElement('div');
    editForm.classList.add('edit-form');
    editForm.id = `edit-form-${layerId}`;
    editForm.innerHTML = `
        <div><label>Tên:</label><input type="text" id="edit-name-${layerId}" value="${name}"></div>
        <div><label>Màu Stroke:</label><input type="color" id="edit-stroke-${layerId}" value="${stroke}"></div>
        <div><label>Màu Fill:</label><input type="color" id="edit-fill-${layerId}" value="${fill}"></div>
        <div><label>Độ mờ (Opacity):</label><input type="range" id="edit-opacity-${layerId}" min="0" max="1" step="0.1" value="${opacity}"><span id="edit-opacity-value-${layerId}">${opacity.toFixed(1)}</span></div>
        
        <div>
           
            <button id="save-edit-${layerId}">Lưu</button>
            <button id="cancel-edit-${layerId}">Hủy</button>
        </div>
    `;

    //  <button id="edit-geometry-${layerId}">Chỉnh sửa hình vẽ</button>
    mainProcess.appendChild(editForm);

    let modifiedGeoJSON = null;
    let selectInteraction = null;
    let modifyInteraction = null;


    const editOpacityRange = editForm.querySelector(`#edit-opacity-${layerId}`);
    const editOpacityValue = editForm.querySelector(`#edit-opacity-value-${layerId}`);
    editOpacityRange.addEventListener('input', () => {
        const opacity = parseFloat(editOpacityRange.value).toFixed(1);
        editOpacityValue.textContent = opacity;
        const stroke = editForm.querySelector(`#edit-stroke-${layerId}`).value;
        const fill = editForm.querySelector(`#edit-fill-${layerId}`).value;
        toggleLayerUpload(layerId, stroke, fill, true, opacity);
    });

    const saveButton = editForm.querySelector(`#save-edit-${layerId}`);
    saveButton.addEventListener('click', () => {
        if (!confirm('Bạn có chắc chắn muốn lưu thay đổi?')) return;

        const updatedData = {};
        const newName = editForm.querySelector(`#edit-name-${layerId}`).value;
        const newStroke = editForm.querySelector(`#edit-stroke-${layerId}`).value;
        const newFill = editForm.querySelector(`#edit-fill-${layerId}`).value;
        const newOpacity = parseFloat(editOpacityRange.value);

        if (newName !== name) updatedData.name = newName;
        if (newStroke !== stroke) updatedData.stroke = newStroke;
        if (newFill !== fill) updatedData.fill = newFill;
        if (newOpacity !== opacity) updatedData.opacity = newOpacity;
        if (modifiedGeoJSON) updatedData.geojson = JSON.stringify(modifiedGeoJSON);

        if (Object.keys(updatedData).length === 0) {
            alert('Không có thay đổi để lưu.');
            return;
        }

        const layerName = `layer-${layerId}`;
        const currentLayer = window.map.getLayers().getArray().find(l => l.get('name') === layerName);
        if (currentLayer) {
            window.map.removeLayer(currentLayer);
            console.log(`Đã xóa layer ${layerName} trước khi lưu`);
        }

        fetch(`/update/layer/${layerId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedData),
                credentials: 'include'
            })
            .then(handleResponse)
            .then(data => {
                if (data.status === 'success') {
                    card.querySelector('strong').textContent = updatedData.name || name;
                    card.querySelector('.stroke-color').value = updatedData.stroke || stroke;
                    card.querySelector('.fill-color').value = updatedData.fill || fill;
                    opacityRange.value = updatedData.opacity || opacity;
                    opacityValue.textContent = (updatedData.opacity || opacity).toFixed(1);

                    toggleLayerUpload(
                            layerId,
                            updatedData.stroke || stroke,
                            updatedData.fill || fill,
                            true,
                            updatedData.opacity || opacity
                        )
                        .then(() => {
                            console.log(`Đã hiển thị lại layer ${layerId} với dữ liệu mới`);
                            if (checkbox.checked) checkbox.checked = true;
                        })
                        .catch(error => {
                            console.error('Lỗi khi hiển thị lại layer:', error);
                            alert(`Lỗi khi hiển thị lại layer: ${error.message}`);
                        });

                    if (selectInteraction) window.map.removeInteraction(selectInteraction);
                    if (modifyInteraction) window.map.removeInteraction(modifyInteraction);
                    editForm.remove();
                } else {
                    throw new Error(data.error || 'Cập nhật thất bại');
                }
            })
            .catch(error => {
                console.error('Lỗi khi cập nhật layer:', error);
                alert(`Đã xảy ra lỗi khi cập nhật layer: ${error.message}`);
            });
    });

    const cancelButton = editForm.querySelector(`#cancel-edit-${layerId}`);
    cancelButton.addEventListener('click', () => {
        if (selectInteraction) window.map.removeInteraction(selectInteraction);
        if (modifyInteraction) window.map.removeInteraction(modifyInteraction);
        editForm.remove();
    });
}

function toggleLayerUpload(id, stroke, fill, checked, opacity = DEFAULT_STYLE.OPACITY) {
    return new Promise((resolve, reject) => {
        if (!ensureMapReady()) {
            reject(new Error('Bản đồ chưa sẵn sàng'));
            return;
        }

        if (!window.dynamicLayers) window.dynamicLayers = {};

        const layerName = `layer-${id}`;
        if (checked) {
            fetch(`/show/geojson1/${id}`)
                .then(handleResponse)
                .then(geojson => {
                    if (geojson.error) throw new Error(geojson.error);
                    const source = new ol.source.Vector({
                        features: geojson.features.length ? new ol.format.GeoJSON().readFeatures(geojson, {
                            featureProjection: window.map.getView().getProjection()
                        }) : []
                    });
                    const layer = new ol.layer.Vector({
                        source,
                        style: createLayerStyle(stroke, fill, opacity)
                    });
                    showGeoJSONLayer(geojson, stroke, fill, layerName, opacity);
                    layer.set('name', layerName); // Thiết lập thuộc tính name cho layer
                    layer.set('id', id)
                    window.map.addLayer(layer);
                    layer.setVisible(true);
                    window.dynamicLayers[id] = layerName;
                    console.log("LAyer: ", layer)
                    updateLayerDictionary(layer, true); // Cập nhật từ điển khi thêm layer
                    console.log("Da them thi updateLAyerDictionảy: ", window.layerDictionary)
                    resolve();
                })
                .catch(error => {
                    console.error(' Lỗi khi tải GeoJSON:', error);
                    reject(error);
                });
        } else {
            const layer = window.map.getLayers().getArray().find(l => l.get('name') === layerName);
            if (layer) {
                window.map.removeLayer(layer);
                updateLayerDictionary(layer, false); // Cập nhật từ điển khi xóa layer
            }
            delete window.dynamicLayers[id];
            resolve();
        }
    });
}

window.fetchDataUpload = fetchDataUpload;
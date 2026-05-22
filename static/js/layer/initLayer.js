/**
 * Khởi tạo sự kiện hiển thị layer khi nhấn nút showLayer.
 */


function initLayer() {
    // Bước 1: Tìm nút showLayer
    const showLayerButton = document.getElementById('showLayer');
    if (!showLayerButton) {
        console.warn('Không tìm thấy nút showLayer');
        return;
    }

    // Bước 2: Gắn sự kiện click cho nút showLayer
    showLayerButton.addEventListener('click', () => {
        console.log('Nút showLayer được nhấn');

        // Bước 3: Xóa vectorSource và drawInteraction nếu tồn tại
        if (typeof vectorSource !== 'undefined' && vectorSource) {
            vectorSource.clear();
            console.log('Đã xóa vectorSource');
        }
        if (typeof drawInteraction !== 'undefined' && drawInteraction) {
            window.map.removeInteraction(drawInteraction);
            drawInteraction = null;
            console.log(' Đã xóa drawInteraction');
        }

        // Bước 4: Xóa nội dung sidebar và hiển thị layer
        const mainSidebar = document.getElementById('main-sidebar');
        if (mainSidebar) {
            mainSidebar.innerHTML = '';
            showLayer();
        } else {
            console.warn(' Không tìm thấy main-sidebar');
        }
    });
}

/**
 * Hiển thị các panel layer (tỉnh và cây ăn trái) trên sidebar.
 */
function showLayer() {
    // Bước 1: Kiểm tra bản đồ OpenLayers
    if (!window.map) {
        console.warn(' Bản đồ chưa sẵn sàng, thử lại sau 100ms');
        setTimeout(showLayer, 100);
        return;
    }

    // Bước 2: Kiểm tra container bản đồ
    const mapContainer = document.getElementById('js-map');
    if (!mapContainer) {
        console.warn(' Không tìm thấy container js-map');
        return;
    }

    // Bước 3: Tạo giao diện sidebar
    const mainSidebar = document.getElementById('main-sidebar');
    if (!mainSidebar) {
        console.warn(' Không tìm thấy main-sidebar');
        return;
    }
    mainSidebar.innerHTML = ''; // Xóa nội dung cũ

    // // Tạo tiêu đề và panel cho layer cây ăn trái
    // const headingFree = document.createElement('h3');
    // headingFree.classList.add('title-layerlistfree');
    // headingFree.textContent = 'Layer Người Dùng';
    // mainSidebar.appendChild(headingFree);

    // const panelLayer = document.createElement('div');
    // panelLayer.classList.add('panelLayer');
    // panelLayer.id = 'panelLayer';
    // mainSidebar.appendChild(panelLayer);

    // // Tạo tiêu đề và panel cho tỉnh
    // const headingProvinces = document.createElement('h3');
    // headingProvinces.classList.add('title-layerlist');
    // headingProvinces.textContent = 'Danh sách Tỉnh';
    // mainSidebar.appendChild(headingProvinces);

    // const panelListLayer = document.createElement('div');
    // panelListLayer.classList.add('panelListLayer');
    // panelListLayer.id = 'panelListLayer';
    // mainSidebar.appendChild(panelListLayer);

    const navForLayer = document.createElement('div')
    navForLayer.classList.add('group-nav-layer')

    // Tạo tiêu đề và panel cho layer cây ăn trái
    const headingFree = document.createElement('h3');
    headingFree.classList.add('title-layerlistfree');
    headingFree.id = 'title-layerlistfree';
    headingFree.textContent = 'Layer Người Dùng';
    navForLayer.appendChild(headingFree);

    // Tạo tiêu đề và panel cho tỉnh
    const headingProvinces = document.createElement('h3');
    headingProvinces.classList.add('title-layerlist');
    headingProvinces.id = 'title-layerlist'
    headingProvinces.textContent = 'Danh sách Tỉnh';
    navForLayer.appendChild(headingProvinces);

    mainSidebar.appendChild(navForLayer)


    const listLayer = document.createElement('div')
    listLayer.classList.add('list-layer')


    const panelLayer = document.createElement('div');
    panelLayer.classList.add('panelLayerUtils');
    panelLayer.id = 'panelLayerUtils';
    listLayer.appendChild(panelLayer);


    const panelListLayer = document.createElement('div');
    panelListLayer.classList.add('panelLayerProvinces');
    panelListLayer.id = 'panelLayerProvinces';
    listLayer.appendChild(panelListLayer);

    mainSidebar.appendChild(listLayer)
        // Bước 5: Gọi hàm fetchFruitLayers để hiển thị danh sách layer cây ăn trái

    if (typeof window.fetchDataUpload === 'function') {
        window.fetchDataUpload();
        console.log('Gọi fetchDataUpload để hiển thị danh sách layer cây ăn trái');
    } else {
        console.error('Hàm fetchDataUpload không được định nghĩa');
        panelLayer.innerHTML = '<em>Lỗi: Không thể tải danh sách layer cây ăn trái</em>';
    }


    headingFree.addEventListener('click', () => {
        panelLayer.classList.add('active-list');
        headingFree.classList.add('active-list');
        panelListLayer.classList.remove('active-list');
        headingProvinces.classList.remove('active-list');
    });

    headingProvinces.addEventListener('click', () => {
        panelListLayer.classList.add('active-list');
        headingProvinces.classList.add('active-list');
        panelLayer.classList.remove('active-list');
        headingFree.classList.remove('active-list');
    });

    panelLayer.classList.add('active-list');
    headingFree.classList.add('active-list');

    const divmap = document.getElementById('js-map')
    let clear = document.getElementById('clear-layer')
    if (!clear) {
        const clearLayer = document.createElement('div')
        clearLayer.id = 'clear-layer'
        clearLayer.innerHTML = `
        <div id="clear"><i class="fa-solid fa-broom"></i></div>
        
        <div id="add"><i class="fa-solid fa-plus"></i></div>
         `
        divmap.appendChild(clearLayer)
    }

    let showFeatureNew = document.getElementById('show-features-new')
    if (!showFeatureNew) {
        const showFeatureNew = document.createElement('div')
        showFeatureNew.id = 'show-features-new'
        showFeatureNew.innerHTML = `
        <div id="features-new"><i class="fa-solid fa-expand"></i></div>
         `
        divmap.appendChild(showFeatureNew)
    }



    document.getElementById('clear').addEventListener('click', () => {
        removeAllDynamicLayers()
        vectorSource.clear();
    })


    document.getElementById('show-features-new').addEventListener('click', () => {
        console.log('Nút show-features-new được nhấn');
        if (!document.getElementById('dropdownLayerModify')) {
            showNewFeatureDropdown();
        } else {
            document.getElementById('dropdownLayerModify').remove()
        }
    })
    document.getElementById('add').style.display = "none"


}

function showNewFeatureDropdown() {
    const divmap = document.getElementById('js-map');
    let dropdown = document.getElementById('dropdownLayerModify');

    // Xóa dropdown cũ nếu tồn tại
    if (dropdown) {
        dropdown.remove();
    }

    // Tạo dropdown mới
    dropdown = document.createElement('div');
    dropdown.id = 'dropdownLayerModify';
    dropdown.classList.add('dropdown');

    // Lọc layer có modify_layer = TRUE
    const layersWithModify = Object.values(window.listLayerInDB).filter(layer => layer.modify_layer === true);
    let dropdownContent = '';

    if (layersWithModify.length > 0) {
        dropdownContent = layersWithModify.map(layer => `
            <div class="layer-item" data-id="${layer.id}">
                <h1>Layer ID: ${layer.id}</h1>
                <h1>Layer Name: ${layer.name}</h1>
                <div class="show-feature-list" id="show-feature-list-${layer.id}">
                    <h2>Xem danh sách feature thêm vào</h2>
                </div>
                <div class="feature-list" id="feature-list-${layer.id}" style="display: none;">
                    <div class="feature-list-header">
                        
                    </div>
                    <div class="feature-list-body"></div>
                </div>
            </div>`).join('');
    }

    dropdown.innerHTML = dropdownContent;

    // Thêm sự kiện click cho nút xem danh sách
    if (layersWithModify.length > 0) {
        dropdown.querySelectorAll('.show-feature-list').forEach(item => {
            item.addEventListener('click', async(event) => {
                event.stopPropagation();
                const layerId = item.id.replace('show-feature-list-', '');
                const featureListDiv = document.getElementById(`feature-list-${layerId}`);
                const featureListBody = featureListDiv.querySelector('.feature-list-body');

                try {
                    const features = await getFeaturesAdd(layerId);
                    const featureContent = features.map(feature => `
                        <div class="feature-item-card" data-feature-id="${feature.id}">
                            <div class="feature-info">
                                <p><strong>ID:</strong> ${feature.id}</p>
                                <p><strong>Name:</strong> ${feature.name}</p>
                            </div>
                            <button class="delete-feature-btn" data-layer-id="${layerId}" data-feature-id="${feature.id}">
                                Xóa
                            </button>
                        </div>
                    `).join('');

                    featureListBody.innerHTML = featureContent + `<button class="close-feature-list" data-layer-id="${layerId}" style="width: 100%; text-align: end;"><i class="fa-solid fa-angle-up"></i></button>`;
                    featureListDiv.style.display = "block";

                    // Gắn sự kiện nút xóa feature
                    featureListBody.querySelectorAll('.delete-feature-btn').forEach(btn => {
                        btn.addEventListener('click', async(e) => {
                            e.stopPropagation();
                            const featureId = btn.getAttribute('data-feature-id');
                            const layerId = btn.getAttribute('data-layer-id');

                            try {
                                const res = await fetch(`/deleteFeatureNew/${layerId}/${featureId}`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' }
                                });

                                const data = await handleResponse(res);
                                if (data.success) {
                                    btn.closest('.feature-item-card').remove();

                                    // Kiểm tra danh sách feature còn lại
                                    const remainingFeatures = await getFeaturesAdd(layerId);
                                    if (remainingFeatures.length === 0) {
                                        // Cập nhật window.listLayerInDB
                                        if (window.listLayerInDB[layerId]) {
                                            window.listLayerInDB[layerId]['modify_layer'] = false;
                                        }
                                        // Làm mới dropdown
                                        showNewFeatureDropdown();
                                    }
                                } else {
                                    alert("Không xóa được feature: " + (data.message || "Lỗi không xác định"));
                                }
                            } catch (err) {
                                console.error("Lỗi khi xóa feature:", err);
                                alert("Có lỗi khi xóa feature!");
                            }
                        });
                    });

                    // Gắn sự kiện nút đóng danh sách
                    featureListBody.querySelector(`.close-feature-list[data-layer-id="${layerId}"]`).addEventListener('click', (e) => {
                        e.stopPropagation();
                        featureListDiv.style.display = 'none';
                        featureListBody.innerHTML = '';
                    });

                } catch (error) {
                    console.error("Lỗi khi lấy feature:", error);
                    featureListBody.innerHTML = "<p style='color:red'>Không lấy được dữ liệu</p>";
                }
            });
        });
    }

    divmap.appendChild(dropdown);
}

function removeAllDynamicLayers() {
    if (!window.map) {
        console.warn("Bản đồ chưa khởi tạo.");
        return;
    }

    const layers = window.map.getLayers().getArray();
    layers.forEach(layer => {
        const layerName = layer.get('name');
        if (layerName && (layerName.startsWith('layer-') || layerName.startsWith('name2-layer-'))) {
            window.map.removeLayer(layer);
            console.log("Xóa layer:", layerName);
        }
    });

    // Xóa dữ liệu khỏi window.dynamicLayers và window.dynamicName2Layers
    window.dynamicLayers = {};
    window.dynamicName2Layers = {};
    window.updateLayerDictionary = {}
}

function getFeaturesAdd(layer_id) {
    return fetch(`/getFeatureAdd/${layer_id}`)
        .then(handleResponse)
        .then(data => {
            console.log('Danh sách feature đã sửa:', data.features);
            return data.features; // Trả về danh sách features
        })
        .catch(error => {
            console.error('Lỗi:', error);
            throw error; // Ném lỗi để xử lý trong sự kiện click
        });
}


// Bước 6: Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', () => {
    initLayer();
    initPopup();
});
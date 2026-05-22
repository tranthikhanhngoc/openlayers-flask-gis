    // Khởi tạo bản đồ với các layer nền và cấu hình cơ bản
    function initMap() {
        // Bước 1: Kiểm tra sự tồn tại của phần tử chứa bản đồ
        const mapElement = document.getElementById('js-map');
        if (!mapElement) {
            console.error("Phần tử #js-map không tồn tại trong DOM!");
            return;
        }

        // Bước 2: Khởi tạo các layer nền từ các nguồn bản đồ khác nhau
        const osmStandard = new ol.layer.Tile({
            source: new ol.source.OSM(), // Nguồn OpenStreetMap tiêu chuẩn
            visible: false, // Ẩn layer mặc định
            title: 'OSMStandard'
        });

        const openTopoMap = new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://{a-c}.tile.opentopomap.org/{z}/{x}/{y}.png' // Bản đồ địa hình
            }),
            visible: false,
            title: 'OSMTopoMap'
        });

        const openSatellite = new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}' // Bản đồ vệ tinh ArcGIS
            }),
            visible: false,
            title: 'OSMSatellite'
        });

        const cartoLight = new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://{a-c}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
                attributions: '© OpenStreetMap, © CartoDB' // Bản đồ CartoDB tối giản
            }),
            visible: false,
            title: 'CartoLight'
        });

        const mapbox = new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://api.mapbox.com/styles/v1/mapbox/streets-v11/tiles/{z}/{x}/{y}?access_token=YOUR_MAPBOX_ACCESS_TOKEN',
                attributions: '© Mapbox' // Bản đồ Mapbox (yêu cầu token)
            }),
            visible: false,
            title: 'Mapbox'
        });

        const googleSatellite = new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}' // Bản đồ vệ tinh Google
            }),
            visible: false,
            title: 'GoogleSatellite'
        });

        const cyclosm = new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://{a-c}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
                attributions: '© CyclOSM' // Bản đồ dành cho xe đạp
            }),
            visible: true,
            title: 'CyclOSM'
        });

        const humanitarianOSM = new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://{a-c}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
                attributions: '© Humanitarian OSM Team, © OpenStreetMap contributors' // Bản đồ nhân đạo
            }),
            visible: false,
            title: 'HumanitarianOSM'
        });

        const cartoVoyager = new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://{a-d}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
                attributions: '© OpenStreetMap contributors, © CARTO' // Bản đồ Carto Voyager
            }),
            visible: false,
            title: 'CartoVoyager'
        });

        const openCycleMap = new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://tile.thunderforest.com/cycle/{z}/{x}/{y}.png',
                attributions: '© Thunderforest, © OpenStreetMap contributors' // Bản đồ xe đạp Thunderforest
            }),
            visible: false,
            title: 'OpenCycleMap'
        });

        // Bước 3: Nhóm các layer nền vào một Layer Group
        window.baseLayerGroup = new ol.layer.Group({
            layers: [
                osmStandard,
                openTopoMap,
                openSatellite,
                cartoLight,
                mapbox,
                googleSatellite,
                cyclosm,
                humanitarianOSM,
                cartoVoyager,
                openCycleMap
            ]
        });

        // Bước 4: Khởi tạo bản đồ OpenLayers
        window.map = new ol.Map({
            target: 'js-map', // ID của phần tử HTML chứa bản đồ
            layers: [window.baseLayerGroup], // Gắn nhóm layer nền
            view: new ol.View({
                center: ol.proj.fromLonLat([105.75, 10.2]), // Tọa độ trung tâm (kinh độ, vĩ độ) - khu vực miền Tây Việt Nam
                zoom: 8, // Mức zoom ban đầu
                minZoom: 6, // Giới hạn zoom tối thiểu
                maxZoom: 12 // Giới hạn zoom tối đa
            })
        });

        // Bước 7: Hiển thị tọa độ khi rê chuột
        const mousePositionControl = new ol.control.MousePosition({
            coordinateFormat: function(coord) {
                return `Kinh độ: ${coord[0].toFixed(4)}, Vĩ độ: ${coord[1].toFixed(4)}`;
            },
            projection: 'EPSG:4326',
            className: 'custom-mouse-position',
            target: document.getElementById('mouse-position'),
            undefinedHTML: ''
        });

        window.map.addControl(mousePositionControl);


        // Bước 5: Ghi log khởi tạo thành công
        console.log(" Bản đồ khởi tạo thành công:", window.map);


        // Bước 6: Khởi tạo đối tượng lưu trữ layer động
        window.dynamicLayers = {};
        fetchAndDrawDBSCLData()
    }
from flask import Flask, session, redirect, url_for, render_template, request, jsonify
import os
from auth import handle_login, handle_signup
import json
import logging
from dotenv import load_dotenv

# Gọi các thư viện tự định nghĩa
from uploadLayer import handle_upload_layer
from showLayerFree import get_nameFree, get_geojson, handle_get_feature_add,handle_delete_feature,  handle_delete_layer, get_DBSCL, handle_layer_province
from search import handle_suggest_names
from saveFeature import save_features, update_feature
from getFeatureStype import getFeatureType
from deleteFeature import delete_features
from featureUtils import update_feature_drawer, get_user_id_for_layer, update_geometry
from updateProvince import updateProvince
from updateLayer import handle_update_layer, handle_add_feature_to_layer, handle_create_layer_from_feature_draw
from uploadLayerProvinces import load_geojson_to_db
from showLayerProvinces import show_name_provinces

# Cấu hình logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Tải biến môi trường
load_dotenv()
app = Flask(__name__)
app.secret_key = os.getenv('FLASK_SECRET_KEY', os.urandom(32).hex())

# Route: Trang chủ
@app.route('/')
def home():
    if 'loggedin' not in session:
        return redirect(url_for('login'))
    accounts_cookie = request.cookies.get('accounts')
    accounts = json.loads(accounts_cookie) if accounts_cookie else []
    return render_template('index.html', accounts=accounts)

# Route: Đăng nhập
@app.route('/login', methods=['GET', 'POST'])
def login():
    if 'loggedin' in session:
        return redirect(url_for('home'))
    return handle_login()

# Route: Đăng ký
@app.route('/signup', methods=['GET', 'POST'])
def signup():
    return handle_signup()

# Route: Đăng xuất
@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))

# Route: Tải lên layer
@app.route('/upload', methods=['POST'])
def upload_layer():
    return handle_upload_layer()

# Route: Lấy danh sách layer uploaded
@app.route('/show/nameFree', methods=['GET'])
def get_name_free():
    return get_nameFree()

# Route: Lấy dữ liệu GeoJSON theo layer_id
@app.route('/show/geojson1/<int:layer_id>', methods=['GET'])
def get_geojson_route(layer_id):
    return get_geojson(layer_id)

# Route: Gợi ý tìm kiếm
@app.route('/suggest')
def suggest_names():
    return handle_suggest_names()

# Route: Lưu feature
@app.route('/saveFeature', methods=['POST'])
def save_feature():
    return save_features()

# Route: Lấy danh sách feature theo loại
@app.route('/get_features/<string:ftype>', methods=['GET'])
def get_features_by_type(ftype):
    return getFeatureType(ftype)

# Route: Xóa feature theo ID
@app.route('/delete_feature/<int:featureId>', methods=['DELETE'])
def delete_feature(featureId):
    return delete_features(featureId)

# Route: Cập nhật feature
@app.route('/update_feature/<int:featureId>', methods=['PUT'])
def update_feature_route(featureId):
    return update_feature(featureId, request.json)

# Route: Cập nhật feature_drawer
@app.route('/update/featureDrawer/<int:user_id>', methods=['PUT'])
def update_feature_drawer_route(user_id):
    return update_feature_drawer(user_id, request.json)

# Route: Lấy user_id theo layer_id
@app.route('/getUserIdForLayer/<int:layer_id>', methods=['GET'])
def get_user_id_for_layer_route(layer_id):
    return get_user_id_for_layer(layer_id)

# Route: Cập nhật geometry
@app.route('/update/geometry/<int:province_id>', methods=['PUT'])
def update_geometry_route(province_id):
    return update_geometry(province_id, request.json)

# Route: Cập nhật thông tin tỉnh (provinces)
@app.route('/update/name1/<int:province_id>', methods=['PUT'])
def update_name1(province_id):
    return updateProvince(province_id)

# Route: Cập nhật layer
@app.route('/update/layer/<int:layer_id>', methods=['PUT', 'PATCH'])
def update_layer(layer_id):
    return handle_update_layer(layer_id)

# Route them feature cho Layer 
@app.route('/save-feature-to-layer', methods = ['POST'])
def add_feature_to_layer():
    return handle_add_feature_to_layer()

@app.route('/getFeatureAdd/<int:layer_id>', methods=['GET'])
def get_feature_add(layer_id):
    return handle_get_feature_add(layer_id)

@app.route('/deleteFeatureNew/<int:layer_id>/<int:feature_id>', methods=['POST'])
def delete_feature_new(layer_id, feature_id):
    return handle_delete_feature(layer_id, feature_id)

@app.route('/createLayerFromFeatureDraw', methods=['POST'])
def create_layer_from_feature_draw():
    return handle_create_layer_from_feature_draw()

@app.route('/load_geojson_to_db', methods=['POST'])
def load_province_csdl():
    return load_geojson_to_db()

@app.route('/show/nameProvinces', methods=['GET'])
def showlayerpro():
    return show_name_provinces()

@app.route('/deleteLayers/<int:id>', methods=['DELETE'])
def delete_layer(id):
    return handle_delete_layer(id)

@app.route('/show/dbscl-geojson', methods=['GET'])
def get_dbscl_geojson_route():
    return get_DBSCL()

@app.route('/layerProvince/<int:id>', methods=['GET'])
def show_layer_provinces(id):
    return handle_layer_province(id)


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5100)
from flask import jsonify, session
from conn import get_conn
from http import HTTPStatus
from psycopg2.extras import RealDictCursor
import psycopg2

def get_nameFree():
    """
    Lấy danh sách tất cả các layer từ bảng layers, sắp xếp theo thời gian tạo giảm dần.
    Trả về danh sách JSON chứa thông tin id, name, stroke_color, fill_color và created_at.
    """
    try:
        # Kết nối với cơ sở dữ liệu
        conn = get_conn()
        if not conn:
            return jsonify({'error': 'Không thể kết nối cơ sở dữ liệu'}), HTTPStatus.INTERNAL_SERVER_ERROR
        
        # Sử dụng RealDictCursor để trả về kết quả dạng dictionary
        cur = conn.cursor(cursor_factory=RealDictCursor)
        user_id = session['id']

        # Truy vấn danh sách layer
        cur.execute("""
            SELECT id, name, stroke_color, fill_color, created_at, user_id, modify_layer
            FROM layers
            WHERE user_id = %s and name != 'DBSCL'
            ORDER BY created_at DESC
        """, (user_id,))
        rows = cur.fetchall()

        # Đóng cursor và connection
        cur.close()
        conn.close()

        # Chuyển đổi kết quả thành JSON
        layers = [
            {
                'id': row['id'],
                'name': row['name'],
                'strokeColor': row['stroke_color'] or '#000000',  # Mặc định màu viền
                'fillColor': row['fill_color'] or '#ffffff',      # Mặc định màu tô
                'created_at': row['created_at'].isoformat() if row['created_at'] else None,
                'modify_layer': row['modify_layer']
            } for row in rows
        ]

        return jsonify(layers), HTTPStatus.OK

    except psycopg2.Error as e:
        # Xử lý lỗi cơ sở dữ liệu
        return jsonify({'error': f'Lỗi cơ sở dữ liệu: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        # Đảm bảo đóng cursor và connection
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()

def get_geojson(layer_id):
    """
    Lấy dữ liệu GeoJSON từ bảng features dựa trên layer_id, cùng với thông tin layer từ bảng layers.
    Trả về một FeatureCollection và thông tin layer (name, description, stroke_color, fill_color).
    """
    try:
        # Kiểm tra layer_id là số nguyên
        try:
            layer_id = int(layer_id)
        except (ValueError, TypeError):
            return jsonify({'error': 'layer_id phải là số nguyên'}), HTTPStatus.BAD_REQUEST

        # Kết nối với cơ sở dữ liệu
        conn = get_conn()
        if not conn:
            return jsonify({'error': 'Không thể kết nối cơ sở dữ liệu'}), HTTPStatus.INTERNAL_SERVER_ERROR
        
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Kiểm tra layer_id tồn tại
        cur.execute("""
            SELECT id, name, description, stroke_color, fill_color, modify_layer
            FROM layers
            WHERE id = %s 
        """, (layer_id,))
        layer_data = cur.fetchone()
        if not layer_data:
            cur.close()
            conn.close()
            return jsonify({'error': f'Layer ID {layer_id} không tồn tại'}), HTTPStatus.NOT_FOUND

        # Truy vấn GeoJSON từ bảng features
        cur.execute("""
            SELECT jsonb_build_object(
                'type', 'FeatureCollection',
                'features', COALESCE(jsonb_agg(
                    jsonb_build_object(
                        'type', 'Feature',
                        'geometry', ST_AsGeoJSON(f.geom)::jsonb,
                        'properties', jsonb_build_object(
                            'name', f.name,
                            'ftype', f.ftype
                        )
                    )
                ), '[]'::jsonb)
            ) AS geojson
            FROM features f
            WHERE f.layer_id = %s
        """, (layer_id,))
        geojson_row = cur.fetchone()

        # Kiểm tra dữ liệu GeoJSON
        features = geojson_row['geojson']['features'] if geojson_row and 'geojson' in geojson_row and geojson_row['geojson'] else []

        # Đóng cursor và connection
        cur.close()
        conn.close()

        # Tạo đối tượng phản hồi
        response = {
            'type': 'FeatureCollection',
            'features': features,
            'layer': {
                'name': layer_data['name'],
                'description': layer_data['description'] or '',
                'strokeColor': layer_data['stroke_color'] or '#000000',
                'fillColor': layer_data['fill_color'] or '#ffffff',
                'modify_layer': layer_data['modify_layer']
            }
        }

        return jsonify(response), HTTPStatus.OK

    except psycopg2.Error as e:
        # Ghi log lỗi chi tiết
        print(f"Database error: {str(e)}")
        return jsonify({
            'error': f'Lỗi cơ sở dữ liệu: {str(e)}',
            'type': 'FeatureCollection',
            'features': []
        }), HTTPStatus.INTERNAL_SERVER_ERROR
    except Exception as e:
        # Ghi log lỗi tổng quát
        print(f"Unexpected error: {str(e)}")
        return jsonify({
            'error': f'Lỗi không xác định: {str(e)}',
            'type': 'FeatureCollection',
            'features': []
        }), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        # Đảm bảo đóng cursor và connection
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()



def handle_get_feature_add(layer_id):
    try:
        conn = get_conn()
        if not conn:
            return jsonify({'error': 'Không thể kết nối cơ sở dữ liệu'}), HTTPStatus.INTERNAL_SERVER_ERROR
        
        cur = conn.cursor(cursor_factory=RealDictCursor)

        cur.execute("""
            SELECT id, name
            FROM features
            WHERE layer_id = %s and new_feature = %s
        """, (layer_id, True))

        features = cur.fetchall()
        cur.close()
        conn.close()

        # Chuyển đổi dữ liệu thành định dạng JSON phù hợp
        features_list = [
            {
                'id': feature['id'],
                'name': feature['name']
            } for feature in features
        ]

        return jsonify({'features': features_list}), HTTPStatus.OK

    except Exception as e:
        print(f"Lỗi trong handle_get_feature_add: {str(e)}")
        if 'conn' in locals() and conn:
            conn.close()
        return jsonify({'error': 'Lỗi server khi lấy danh sách features'}), HTTPStatus.INTERNAL_SERVER_ERROR

def handle_delete_feature(layer_id, feature_id):
    # Kiểm tra đầu vào
    if not layer_id or not feature_id:
        return jsonify({'error': 'layer_id và feature_id không được để trống'}), HTTPStatus.BAD_REQUEST

    conn = None
    cur = None
    try:
        conn = get_conn()
        if not conn:
            return jsonify({'error': 'Không thể kết nối cơ sở dữ liệu'}), HTTPStatus.INTERNAL_SERVER_ERROR

        # Sử dụng một cursor duy nhất
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Xóa feature
        cur.execute("""
            DELETE FROM features
            WHERE id = %s
            RETURNING id
        """, (feature_id,))

        result = cur.fetchone()

        # Kiểm tra còn feature nào có new_feature = true cho layer_id không
        cur.execute("""
            SELECT COUNT(*) AS cnt
            FROM features
            WHERE layer_id = %s AND new_feature = true
        """, (layer_id,))
        count_result = cur.fetchone()

        # Kiểm tra và update modify_layer nếu cần
        if count_result is not None and count_result["cnt"] == 0:
            cur.execute("""
                UPDATE layers
                SET modify_layer = false
                WHERE id = %s
            """, (layer_id,))

        conn.commit()

        if result:
            return jsonify({'success': True, 'message': f'Feature {feature_id} đã được xóa thành công'}), HTTPStatus.OK
        else:
            return jsonify({'success': False, 'error': 'Không tìm thấy feature để xóa'}), HTTPStatus.NOT_FOUND

    except Exception as e:
        import logging
        logging.error(f"Lỗi trong handle_delete_feature: {str(e)}")
        if conn:
            conn.rollback()
        return jsonify({'error': 'Lỗi server khi xóa feature'}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()

def handle_delete_layer(id):
    """
    Xóa tất cả các bản ghi trong bảng features có layer_id = id, sau đó xóa bản ghi trong bảng layers có id = id.
    Trả về JSON xác nhận thành công hoặc lỗi.
    """
    # Kiểm tra đầu vào
    try:
        layer_id = int(id)
    except (ValueError, TypeError):
        return jsonify({'error': 'layer_id phải là số nguyên'}), HTTPStatus.BAD_REQUEST

    conn = None
    cur = None
    try:
        # Kết nối với cơ sở dữ liệu
        conn = get_conn()
        if not conn:
            return jsonify({'error': 'Không thể kết nối cơ sở dữ liệu'}), HTTPStatus.INTERNAL_SERVER_ERROR

        # Sử dụng RealDictCursor để trả về kết quả dạng dictionary
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Kiểm tra xem layer_id có tồn tại trong bảng layers hay không
        cur.execute("""
            SELECT id
            FROM layers
            WHERE id = %s
        """, (layer_id,))
        layer = cur.fetchone()

        if not layer:
            return jsonify({'error': f'Layer ID {layer_id} không tồn tại'}), HTTPStatus.NOT_FOUND

        # Xóa tất cả features có layer_id = id
        cur.execute("""
            DELETE FROM features
            WHERE layer_id = %s
        """, (layer_id,))

        # Xóa layer có id = id
        cur.execute("""
            DELETE FROM layers
            WHERE id = %s
            RETURNING id
        """, (layer_id,))
        result = cur.fetchone()

        # Commit giao dịch
        conn.commit()

        if result:
            return jsonify({'success': True, 'message': f'Layer {layer_id} và tất cả features liên quan đã được xóa thành công'}), HTTPStatus.OK
        else:
            return jsonify({'error': 'Không tìm thấy layer để xóa'}), HTTPStatus.NOT_FOUND

    except psycopg2.Error as e:
        # Xử lý lỗi cơ sở dữ liệu
        import logging
        logging.error(f"Lỗi cơ sở dữ liệu trong handle_delete_layer: {str(e)}")
        if conn:
            conn.rollback()
        return jsonify({'error': f'Lỗi cơ sở dữ liệu: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    except Exception as e:
        # Xử lý lỗi tổng quát
        import logging
        logging.error(f"Lỗi không xác định trong handle_delete_layer: {str(e)}")
        if conn:
            conn.rollback()
        return jsonify({'error': f'Lỗi không xác định: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        # Đảm bảo đóng cursor và connection
        if cur:
            cur.close()
        if conn:
            conn.close()

def get_DBSCL():
    """
    Lấy dữ liệu GeoJSON cho layer có tên 'DBSCL'.
    Endpoint này không yêu cầu user_id vì nó là một layer công cộng.
    """
    conn = None
    cur = None
    try:
        # Kết nối với cơ sở dữ liệu
        conn = get_conn()
        if not conn:
            return jsonify({'error': 'Không thể kết nối cơ sở dữ liệu'}), HTTPStatus.INTERNAL_SERVER_ERROR
        
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Lấy thông tin layer 'DBSCL'
        cur.execute("""
            SELECT id, name, description, stroke_color, fill_color, modify_layer
            FROM layers
            WHERE name = %s
        """, ('DBSCL',))
        layer_data = cur.fetchone()

        if not layer_data:
            return jsonify({'error': 'Không tìm thấy layer DBSCL'}), HTTPStatus.NOT_FOUND

        # Truy vấn GeoJSON từ bảng features, dựa trên id của layer 'DBSCL'
        cur.execute("""
            SELECT jsonb_build_object(
                'type', 'FeatureCollection',
                'features', COALESCE(jsonb_agg(
                    jsonb_build_object(
                        'type', 'Feature',
                        'geometry', ST_AsGeoJSON(f.geom)::jsonb,
                        'properties', jsonb_build_object(
                            'name', f.name,
                            'ftype', f.ftype
                        )
                    )
                ), '[]'::jsonb)
            ) AS geojson
            FROM features f
            WHERE f.layer_id = %s
        """, (layer_data['id'],))
        geojson_row = cur.fetchone()

        # Kiểm tra dữ liệu GeoJSON
        features = geojson_row['geojson']['features'] if geojson_row and geojson_row['geojson'] and 'features' in geojson_row['geojson'] else []

        # Tạo đối tượng phản hồi
        response = {
            'type': 'FeatureCollection',
            'features': features,
            'layer': {
                'name': layer_data['name'],
                'description': layer_data['description'] or '',
                'strokeColor': layer_data['stroke_color'] or '#000000',
                'fillColor': layer_data['fill_color'] or '#ffffff',
                'modify_layer': layer_data['modify_layer']
            }
        }

        return jsonify(response), HTTPStatus.OK

    except psycopg2.Error as e:
        print(f"Lỗi cơ sở dữ liệu trong get_DBSCL: {str(e)}")
        return jsonify({
            'error': f'Lỗi cơ sở dữ liệu: {str(e)}',
            'type': 'FeatureCollection',
            'features': []
        }), HTTPStatus.INTERNAL_SERVER_ERROR
    except Exception as e:
        print(f"Lỗi không xác định trong get_DBSCL: {str(e)}")
        return jsonify({
            'error': f'Lỗi không xác định: {str(e)}',
            'type': 'FeatureCollection',
            'features': []
        }), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()
def handle_layer_province(id):
    """
    Lấy dữ liệu GeoJSON từ bảng features dựa trên province_id, cùng với thông tin tỉnh từ bảng provinces.
    Trả về một FeatureCollection và thông tin layer (id, name, stroke, fill, opacity).
    """
    try:
        # Kiểm tra id là số nguyên
        try:
            province_id = int(id)
        except (ValueError, TypeError):
            return jsonify({
                'error': 'province_id phải là số nguyên',
                'type': 'FeatureCollection',
                'features': []
            }), HTTPStatus.BAD_REQUEST

        # Kiểm tra user_id từ session (giữ để đảm bảo đăng nhập, nhưng không kiểm tra quyền sở hữu)
        if 'id' not in session:
            return jsonify({
                'error': 'Yêu cầu đăng nhập để truy cập dữ liệu',
                'type': 'FeatureCollection',
                'features': []
            }), HTTPStatus.UNAUTHORIZED

        # Kết nối với cơ sở dữ liệu
        conn = get_conn()
        if not conn:
            return jsonify({
                'error': 'Không thể kết nối cơ sở dữ liệu',
                'type': 'FeatureCollection',
                'features': []
            }), HTTPStatus.INTERNAL_SERVER_ERROR

        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Kiểm tra province_id tồn tại (không kiểm tra user_id qua layer_id)
        cur.execute("""
            SELECT id, name, stroke, fill, opacity
            FROM provinces
            WHERE id = %s
        """, (province_id,))
        province_data = cur.fetchone()

        if not province_data:
            cur.close()
            conn.close()
            return jsonify({
                'error': f'Province ID {province_id} không tồn tại',
                'type': 'FeatureCollection',
                'features': []
            }), HTTPStatus.NOT_FOUND

        # Truy vấn GeoJSON từ bảng features dựa trên province_id
        cur.execute("""
            SELECT jsonb_build_object(
                'type', 'FeatureCollection',
                'features', COALESCE(jsonb_agg(
                    jsonb_build_object(
                        'type', 'Feature',
                        'geometry', ST_AsGeoJSON(f.geom)::jsonb,
                        'properties', jsonb_build_object(
                            'name', f.name,
                            'ftype', f.ftype
                        )
                    )
                ), '[]'::jsonb)
            ) AS geojson
            FROM features f
            WHERE f.province_id = %s
        """, (province_id,))
        geojson_row = cur.fetchone()

        # Kiểm tra và trích xuất dữ liệu GeoJSON
        features = []
        if geojson_row and 'geojson' in geojson_row:
            geojson_data = geojson_row['geojson']
            if isinstance(geojson_data, dict) and 'features' in geojson_data:
                features = geojson_data['features']

        # Đóng cursor và connection
        cur.close()
        conn.close()

        # Tạo đối tượng phản hồi
        response = {
            'type': 'FeatureCollection',
            'features': features,
            'layer': {
                'id': province_data['id'],
                'name': province_data['name'] or f'Province {province_id}',
                'description': '',  # Không có description trong bảng provinces
                'stroke': province_data['stroke'] or '#000000',
                'fill': province_data['fill'] or '#ffffff',
                'opacity': province_data['opacity'] or 0.8,
                'modify_layer': False  # Giá trị mặc định
            }
        }

        return jsonify(response), HTTPStatus.OK

    except psycopg2.Error as e:
       
        return jsonify({
            'error': f'Lỗi cơ sở dữ liệu: {str(e)}',
            'type': 'FeatureCollection',
            'features': []
        }), HTTPStatus.INTERNAL_SERVER_ERROR
    except Exception as e:
        return jsonify({
            'error': f'Lỗi không xác định: {str(e)}',
            'type': 'FeatureCollection',
            'features': []
        }), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        # Đảm bảo đóng cursor và connection
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()

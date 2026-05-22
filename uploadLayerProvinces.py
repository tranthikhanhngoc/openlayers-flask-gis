from flask import jsonify, session, abort, current_app
from conn import get_conn
from http import HTTPStatus
from psycopg2.extras import RealDictCursor, execute_batch
import psycopg2
import json
import os
import logging

def load_province_csdl():
    if 'id' not in session:
        abort(HTTPStatus.UNAUTHORIZED)
    return load_geojson_to_db()

def load_geojson_to_db():
    conn = None
    cur = None
    try:
        # Kết nối cơ sở dữ liệu
        conn = get_conn()
        if not conn:
            return jsonify({'error': 'Không thể kết nối cơ sở dữ liệu'}), HTTPStatus.INTERNAL_SERVER_ERROR
        
        cur = conn.cursor(cursor_factory=RealDictCursor)
        user_id = session.get('id')
        if not user_id:
            return jsonify({'error': 'Không tìm thấy user_id trong session'}), HTTPStatus.UNAUTHORIZED

        # Đường dẫn file GeoJSON
        upload_folder = current_app.config.get('UPLOAD_FOLDER', 'd:/NienLuanCoSoMangMayTinh/NLCS_v25/uploads')
        file_path = os.path.join(upload_folder, 'provinces', 'dbscl.json')
        if not os.path.exists(file_path):
            return jsonify({'error': 'File GeoJSON không tồn tại'}), HTTPStatus.NOT_FOUND
        if not os.access(file_path, os.R_OK):
            return jsonify({'error': 'Không có quyền đọc file GeoJSON'}), HTTPStatus.FORBIDDEN

        # Đọc và kiểm tra GeoJSON
        with open(file_path, 'r', encoding='utf-8') as f:
            geojson_data = json.load(f)

        if geojson_data.get('type') != 'FeatureCollection':
            return jsonify({'error': 'File không phải là GeoJSON FeatureCollection'}), HTTPStatus.BAD_REQUEST

        with conn:
            # Tạo layer mới
            layer_name = 'DBSCL'
            cur.execute("""
                INSERT INTO layers (name, user_id, stroke_color, fill_color, modify_layer)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id
            """, (layer_name, user_id, '#ff0000', '#00ff00', False))
            layer_id = cur.fetchone()['id']

            # Query chèn province
            province_insert_query = """
                INSERT INTO provinces (name, stroke, fill, opacity, layer_id, updated_at)
                VALUES (%s, %s, %s, %s, %s, NOW())
                RETURNING id
            """
            # Query chèn feature
            feature_insert_query = """
                INSERT INTO features (geom, name, ftype, layer_id, province_id, new_feature)
                VALUES (ST_GeomFromGeoJSON(%s), %s, %s, %s, %s, %s)
            """
            province_ids = {}
            feature_data = []

            # Xử lý từng feature trong GeoJSON
            for feature in geojson_data.get('features', []):
                properties = feature.get('properties', {})
                geometry = feature.get('geometry')
                
                # Kiểm tra các trường bắt buộc
                province_name = properties.get('NAME_1')
                feature_type = properties.get('TYPE_1', 'unknown')
                if not province_name or not geometry:
                    logging.warning(f"Bỏ qua feature không hợp lệ: thiếu NAME_1 hoặc geometry - {properties}")
                    continue

                # Chèn province
                cur.execute(province_insert_query, 
                          (province_name, '#ff0000', '#00ff00', 1.0, layer_id))
                province_id = cur.fetchone()['id']
                province_ids[province_name] = province_id

                # Chuẩn bị dữ liệu feature
                feature_data.append((
                    json.dumps(geometry), 
                    province_name, 
                    feature_type, 
                    layer_id, 
                    province_id, 
                    False
                ))

            # Thực hiện chèn hàng loạt feature
            if feature_data:
                execute_batch(cur, feature_insert_query, feature_data)
            else:
                logging.warning("Không có feature hợp lệ để chèn")
                return jsonify({'error': 'Không có feature hợp lệ trong GeoJSON'}), HTTPStatus.BAD_REQUEST

            conn.commit()

            return jsonify({
                'message': 'Dữ liệu từ dbscl.json đã được lưu thành công',
                'layer_id': layer_id,
                'provinces_inserted': len(province_ids)
            }), HTTPStatus.OK

    except psycopg2.Error as e:
        if conn:
            conn.rollback()
        logging.error(f"Lỗi cơ sở dữ liệu: {str(e)}", exc_info=True)
        return jsonify({'error': f'Lỗi cơ sở dữ liệu: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    except json.JSONDecodeError as e:
        logging.error(f"Lỗi phân tích GeoJSON: {str(e)}", exc_info=True)
        return jsonify({'error': f'Lỗi phân tích GeoJSON: {str(e)}'}), HTTPStatus.BAD_REQUEST
    except Exception as e:
        if conn:
            conn.rollback()
        logging.error(f"Lỗi không xác định: {str(e)}", exc_info=True)
        return jsonify({'error': f'Lỗi không xác định: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()
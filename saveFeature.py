from flask import request, jsonify, g, session
from conn import get_conn
import json
import psycopg2
from psycopg2.extras import RealDictCursor
from http import HTTPStatus

def save_features():
    try:
        geojson_data = request.json.get('data')
        if not geojson_data:
            return jsonify({"error": "Không có dữ liệu GeoJSON được cung cấp"}), HTTPStatus.BAD_REQUEST

        try:
            gj = json.loads(geojson_data)
        except json.JSONDecodeError:
            return jsonify({"error": "Định dạng GeoJSON không hợp lệ"}), HTTPStatus.BAD_REQUEST

        if not isinstance(gj, dict) or not gj.get('features'):
            return jsonify({"error": "Không tìm thấy đối tượng trong GeoJSON"}), HTTPStatus.BAD_REQUEST

        conn = get_conn()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        user_id = session['id']
        if not user_id:
            return jsonify({"error": "Không cung cấp User ID trong session"}), HTTPStatus.BAD_REQUEST

        cur.execute("SELECT id FROM users WHERE id = %s", (user_id,))
        if not cur.fetchone():
            return jsonify({"error": f"User ID {user_id} không tồn tại"}), HTTPStatus.BAD_REQUEST

        inserted_count = 0
        for feature in gj['features']:
            geom = feature.get('geometry')
            if not geom:
                continue

            try:
                geom_json = json.dumps(geom)
            except (TypeError, ValueError):
                continue

            properties = feature.get('properties', {})
            name = properties.get('name', '')[:100]
            stroke = properties.get('stroke', '#000000')[:7]
            fill = properties.get('fill', '#ff0000')[:7]
            ftype = geom.get('type', 'Unknown')[:50]

            if not (stroke.startswith('#') and len(stroke) == 7):
                stroke = '#000000'
            if not (fill.startswith('#') and len(fill) == 7):
                fill = '#ff0000'

            cur.execute("""
                INSERT INTO features_drawer (geom, name, stroke, fill, ftype, user_id, opacity)
                VALUES (
                    ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326),
                    %s, %s, %s, %s, %s, %s
                )
            """, (geom_json, name, stroke, fill, ftype, user_id, 1.0))
            inserted_count += 1

        if inserted_count > 0:
            conn.commit()
            message = f"Đã lưu thành công {inserted_count} đối tượng"
        else:
            conn.rollback()
            message = "Không có đối tượng hợp lệ nào được lưu"

        cur.close()
        conn.close()
        return jsonify({"message": message}), HTTPStatus.OK

    except psycopg2.Error as e:
        if conn:
            conn.rollback()
        return jsonify({"error": f"Lỗi cơ sở dữ liệu: {str(e)}"}), HTTPStatus.INTERNAL_SERVER_ERROR
    except Exception as e:
        if conn:
            conn.rollback()
        return jsonify({"error": f"Lỗi server: {str(e)}"}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()


def update_feature(feature_id, data):
    """
    Cập nhật feature trong bảng features_drawer dựa trên feature_id.
    Dữ liệu bao gồm GeoJSON, name, stroke, fill. Chỉ người dùng sở hữu feature mới có thể cập nhật.
    """
    try:
        # Kết nối đến cơ sở dữ liệu
        conn = get_conn()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Kiểm tra user_id từ session
        user_id = session.get('id')
        if not user_id:
            return jsonify({"error": "Không cung cấp User ID trong session"}), HTTPStatus.BAD_REQUEST

        # Kiểm tra user_id tồn tại
        cur.execute("SELECT id FROM users WHERE id = %s", (user_id,))
        if not cur.fetchone():
            return jsonify({"error": f"User ID {user_id} không tồn tại"}), HTTPStatus.BAD_REQUEST

        # Kiểm tra feature tồn tại và thuộc về user
        cur.execute("SELECT id, user_id FROM features_drawer WHERE id = %s", (feature_id,))
        feature = cur.fetchone()
        if not feature:
            return jsonify({"error": f"Feature ID {feature_id} không tồn tại"}), HTTPStatus.NOT_FOUND
        if feature['user_id'] != user_id:
            return jsonify({"error": "Bạn không có quyền cập nhật feature này"}), HTTPStatus.FORBIDDEN

        # Lấy dữ liệu từ request
        geojson = data.get('data')
        name = data.get('name', '')[:100]
        stroke = data.get('stroke', '#000000')[:7]
        fill = data.get('fill', '#ff0000')[:7]

        # Kiểm tra dữ liệu đầu vào
        if not geojson:
            return jsonify({'error': 'Thiếu GeoJSON'}), HTTPStatus.BAD_REQUEST

        # Phân tích GeoJSON để lấy geometry
        try:
            geojson_data = json.loads(geojson)
            if not geojson_data.get('features'):
                return jsonify({'error': 'Không có feature trong GeoJSON'}), HTTPStatus.BAD_REQUEST
            geometry = geojson_data['features'][0]['geometry']
        except (json.JSONDecodeError, KeyError):
            return jsonify({'error': 'GeoJSON không hợp lệ'}), HTTPStatus.BAD_REQUEST

        # Kiểm tra màu hợp lệ
        if not (stroke.startswith('#') and len(stroke) == 7):
            stroke = '#000000'
        if not (fill.startswith('#') and len(fill) == 7):
            fill = '#ff0000'

        # Chuyển geometry thành định dạng PostGIS
        cur.execute("SELECT ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)", (json.dumps(geometry),))
        geom = cur.fetchone()['st_setsrid']

        # Cập nhật feature trong bảng features_drawer
        cur.execute("""
            UPDATE features_drawer
            SET geom = %s, name = %s, stroke = %s, fill = %s, updated_at = NOW()
            WHERE id = %s
            RETURNING id
        """, (geom, name, stroke, fill, feature_id))
        updated_id = cur.fetchone()

        if not updated_id:
            conn.rollback()
            return jsonify({'error': 'Feature không tồn tại'}), HTTPStatus.NOT_FOUND

        # Commit giao dịch
        conn.commit()
        return jsonify({'message': 'Cập nhật feature thành công', 'feature_id': feature_id}), HTTPStatus.OK

    except psycopg2.Error as e:
        if 'conn' in locals():
            conn.rollback()
        return jsonify({'error': f'Lỗi cơ sở dữ liệu: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    except Exception as e:
        if 'conn' in locals():
            conn.rollback()
        return jsonify({'error': f'Lỗi không xác định: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()
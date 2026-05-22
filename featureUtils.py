from flask import jsonify
from http import HTTPStatus
import psycopg2
from psycopg2.extras import RealDictCursor
import json
from conn import get_conn

# Hàm chuẩn hóa opacity
def normalize_opacity(opacity):
    """Chuẩn hóa giá trị opacity, trả về None nếu không hợp lệ."""
    if opacity is None:
        return None
    try:
        opacity = float(opacity)
        return max(0.0, min(1.0, opacity))  # Giới hạn trong khoảng [0, 1]
    except (ValueError, TypeError):
        return None

# Hàm kiểm tra GeoJSON hợp lệ
def is_valid_geojson(geojson):
    """Kiểm tra xem GeoJSON có hợp lệ không."""
    try:
        json.loads(json.dumps(geojson))  # Đảm bảo GeoJSON có thể được parse
        return True
    except (ValueError, TypeError):
        return False

# Hàm kiểm tra kết nối cơ sở dữ liệu
def get_db_connection():
    """Tạo và trả về kết nối cơ sở dữ liệu, hoặc None nếu thất bại."""
    try:
        conn = get_conn()
        if not conn:
            raise Exception("Không thể kết nối cơ sở dữ liệu")
        return conn
    except Exception as e:
        print(f"Lỗi kết nối cơ sở dữ liệu: {str(e)}")
        return None

# Hàm cập nhật feature_drawer
def update_feature_drawer(user_id, data):
    """Cập nhật thông tin feature_drawer cho user_id."""
    stroke = data.get('stroke', '#000000')
    fill = data.get('fill', '#FFFFFF')
    opacity = normalize_opacity(data.get('opacity'))
    geometry = data.get('geojson')
    name = data.get('name')
    ftype = data.get('ftype')

    # Kiểm tra định dạng màu
    if stroke and not (stroke.startswith('#') and len(stroke) == 7):
        stroke = '#000000'
    if fill and not (fill.startswith('#') and len(fill) == 7):
        fill = '#FFFFFF'

    # Kiểm tra GeoJSON
    if geometry and not is_valid_geojson(geometry):
        return jsonify({"error": "GeoJSON không hợp lệ"}), HTTPStatus.BAD_REQUEST

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Không thể kết nối cơ sở dữ liệu"}), HTTPStatus.INTERNAL_SERVER_ERROR

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            # Kiểm tra user_id trong bảng users
            cur.execute("SELECT id FROM users WHERE id = %s", (user_id,))
            if not cur.fetchone():
                return jsonify({"error": f"user_id {user_id} không tồn tại"}), HTTPStatus.BAD_REQUEST

            # Xây dựng câu lệnh cập nhật cho bảng features_drawer
            update_fields = []
            params = []
            if geometry:
                update_fields.append("geom = ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)")
                params.append(json.dumps(geometry))
            if stroke:
                update_fields.append("stroke = %s")
                params.append(stroke)
            if fill:
                update_fields.append("fill = %s")
                params.append(fill)
            if opacity is not None:
                update_fields.append("opacity = %s")
                params.append(opacity)
            if name:
                update_fields.append("name = %s")
                params.append(name)
            if ftype:
                update_fields.append("ftype = %s")
                params.append(ftype)

            if not update_fields:
                return jsonify({"error": "Không có trường nào để cập nhật"}), HTTPStatus.BAD_REQUEST

            params.append(user_id)
            query = f"UPDATE features_drawer SET {', '.join(update_fields)} WHERE user_id = %s"
            cur.execute(query, params)

            conn.commit()
            return jsonify({"status": "success"}), HTTPStatus.OK

    except psycopg2.Error as e:
        conn.rollback()
        return jsonify({"error": f"Lỗi cơ sở dữ liệu: {str(e)}"}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        conn.close()

# Hàm lấy user_id theo layer_id
def get_user_id_for_layer(layer_id):
    """Lấy user_id từ layer_id."""
    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Không thể kết nối cơ sở dữ liệu"}), HTTPStatus.INTERNAL_SERVER_ERROR

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SELECT user_id FROM layers WHERE id = %s", (layer_id,))
            result = cur.fetchone()

            if result and result['user_id']:
                return jsonify({"user_id": result['user_id']}), HTTPStatus.OK
            return jsonify({"error": f"Không tìm thấy user_id cho layer_id {layer_id}"}), HTTPStatus.NOT_FOUND

    except psycopg2.Error as e:
        return jsonify({"error": f"Lỗi cơ sở dữ liệu: {str(e)}"}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        conn.close()

# Hàm cập nhật geometry
def update_geometry(province_id, data):
    """Cập nhật geometry cho province_id."""
    geometry = data.get('geometry')
    if not geometry:
        return jsonify({"error": "Geometry không được để trống"}), HTTPStatus.BAD_REQUEST

    if not is_valid_geojson(geometry):
        return jsonify({"error": "GeoJSON không hợp lệ"}), HTTPStatus.BAD_REQUEST

    conn = get_db_connection()
    if not conn:
        return jsonify({"error": "Không thể kết nối cơ sở dữ liệu"}), HTTPStatus.INTERNAL_SERVER_ERROR

    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("SELECT id FROM provinces WHERE id = %s", (province_id,))
            if not cur.fetchone():
                return jsonify({"error": f"province_id {province_id} không tồn tại"}), HTTPStatus.BAD_REQUEST

            cur.execute(
                "UPDATE features SET geom = ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326) WHERE province_id = %s",
                (json.dumps(geometry), province_id)
            )

            conn.commit()
            return jsonify({"status": "success"}), HTTPStatus.OK

    except psycopg2.Error as e:
        conn.rollback()
        return jsonify({"error": f"Lỗi cơ sở dữ liệu: {str(e)}"}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        conn.close()
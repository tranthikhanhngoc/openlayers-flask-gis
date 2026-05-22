from flask import jsonify, request
from http import HTTPStatus
from psycopg2.extras import RealDictCursor
import psycopg2
from conn import get_conn
from uploadUtils import normalize_opacity


def updateProvince(province_id):
    try:
        data = request.json
        name = data.get('name')
        stroke = data.get('stroke')
        fill = data.get('fill')
        opacity = normalize_opacity(data.get('opacity'))

        if not name:
            return jsonify({"error": "Tên tỉnh không được để trống"}), HTTPStatus.BAD_REQUEST

        # Kiểm tra màu hợp lệ, nếu sai gán giá trị mặc định
        if stroke and not (stroke.startswith('#') and len(stroke) == 7):
            stroke = '#000000'
        if fill and not (fill.startswith('#') and len(fill) == 7):
            fill = '#FFFFFF'

        conn = get_conn()
        if not conn:
            return jsonify({"error": "Không thể kết nối cơ sở dữ liệu"}), HTTPStatus.INTERNAL_SERVER_ERROR
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Kiểm tra province tồn tại
        cur.execute("SELECT id FROM provinces WHERE id = %s", (province_id,))
        if not cur.fetchone():
            return jsonify({"error": f"province_id {province_id} không tồn tại"}), HTTPStatus.BAD_REQUEST

        # Cập nhật bảng provinces
        cur.execute(
            "UPDATE provinces SET name = %s, stroke = %s, fill = %s, opacity = %s WHERE id = %s",
            (name, stroke, fill, opacity, province_id)
        )

        # Cập nhật các features thuộc province đó
        cur.execute(
            "UPDATE features SET stroke = %s, fill = %s, opacity = %s WHERE province_id = %s",
            (stroke, fill, opacity, province_id)
        )

        conn.commit()
        return jsonify({"status": "success"}), HTTPStatus.OK

    except psycopg2.Error as e:
        if 'conn' in locals():
            conn.rollback()
        return jsonify({"error": f"Lỗi cơ sở dữ liệu: {str(e)}"}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()

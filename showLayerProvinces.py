from flask import jsonify, session, abort, Blueprint
from http import HTTPStatus
from conn import get_conn
from psycopg2.extras import RealDictCursor
import logging

provinces_bp = Blueprint('provinces', __name__)

@provinces_bp.route('/show/nameProvinces', methods=['GET'])
def show_name_provinces():
    """
    Endpoint để lấy danh sách các tỉnh từ bảng provinces.
    Trả về JSON chứa thông tin id, name, stroke, fill, opacity, created_at, updated_at.
    """
    conn = None
    cur = None
    try:
        # Kiểm tra session
        if 'id' not in session:
            abort(HTTPStatus.UNAUTHORIZED, description="Yêu cầu đăng nhập để truy cập danh sách tỉnh")

        # Kết nối cơ sở dữ liệu
        conn = get_conn()
        if not conn:
            return jsonify({'error': 'Không thể kết nối cơ sở dữ liệu'}), HTTPStatus.INTERNAL_SERVER_ERROR

        cur = conn.cursor(cursor_factory=RealDictCursor)
        user_id = session.get('id')

        # Query lấy danh sách tỉnh (loại bỏ created_at vì không tồn tại)
        query = """
            SELECT id, name, stroke, fill, opacity, updated_at
            FROM provinces
            WHERE layer_id IN (
                SELECT id FROM layers WHERE user_id = %s
            )
            ORDER BY name
        """
        cur.execute(query, (user_id,))
        provinces = cur.fetchall()

        # Chuyển đổi dữ liệu sang định dạng JSON phù hợp
        result = []
        for province in provinces:
            result.append({
                'id': province['id'],
                'name': province['name'],
                'stroke': province['stroke'] or '#ff0000',  # Giá trị mặc định nếu NULL
                'fill': province['fill'] or '#00ff00',      # Giá trị mặc định nếu NULL
                'opacity': float(province['opacity']) if province['opacity'] is not None else 1.0,
                'created_at': None,  # Gán None vì không có cột created_at
                'updated_at': province['updated_at'].isoformat() if province['updated_at'] else None
            })

        return jsonify(result), HTTPStatus.OK

    except Exception as e:
        logging.error(f"Lỗi khi lấy danh sách tỉnh: {str(e)}", exc_info=True)
        return jsonify({'error': f'Lỗi khi lấy danh sách tỉnh: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        if cur:
            cur.close()
        if conn:
            conn.close()
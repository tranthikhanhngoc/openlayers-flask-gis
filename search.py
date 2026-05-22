from flask import request, jsonify
from psycopg2.extras import RealDictCursor
from conn import get_conn
import re
import html

def handle_suggest_names():
    """
    Xử lý yêu cầu gợi ý tên tỉnh hoặc layer dựa trên từ khóa
    """
    # Lấy và làm sạch từ khóa từ query parameter
    keyword = request.args.get('keyword', '').strip().lower()
    
    # Kiểm tra nếu từ khóa rỗng
    if not keyword:
        return jsonify([])

    # Chuẩn bị tham số LIKE
    like_param = f"%{keyword}%"

    # Kết nối cơ sở dữ liệu
    conn = None
    cur = None
    try:
        conn = get_conn()
        if conn is None:
            return jsonify({"error": "Không thể kết nối đến cơ sở dữ liệu"}), 500

        cur = conn.cursor(cursor_factory=RealDictCursor)
        # Truy vấn lấy gợi ý tỉnh và layer với tối ưu hóa
        query = """
            SELECT id, name, 'provinces' AS source
            FROM provinces
            WHERE LOWER(name) LIKE %s
            
            UNION ALL
            
            SELECT id, name, 'layers' AS source
            FROM layers
            WHERE LOWER(name) LIKE %s
            
            LIMIT 10
        """

        cur.execute(query, (like_param, like_param))
        results = cur.fetchall()

        # Mã hóa dữ liệu để chống XSS
        response = [
            {
                "id": row["id"],
                "name": html.escape(row["name"]),  # Mã hóa để chống XSS
                "source": row["source"]
            }
            for row in results
        ]
        
        print(response)  # Để debug, có thể xóa trong môi trường production

        return jsonify(response)

    except Exception as e:
        # Ghi log lỗi chi tiết
        print(f"Lỗi trong handle_suggest_names: {str(e)}")
        return jsonify({"error": "Lỗi máy chủ nội bộ, vui lòng thử lại sau"}), 500

    finally:
        # Đảm bảo đóng cursor và connection
        if cur is not None:
            cur.close()
        if conn is not None:
            conn.close()
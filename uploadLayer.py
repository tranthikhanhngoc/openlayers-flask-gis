from flask import request, jsonify, session
import json
import random
import sys
from conn import get_conn
from uploadUtils import allowed_file, save_uploaded_file
from http import HTTPStatus

# Cấu hình mã hóa UTF-8 cho console
sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')

# Hàm tạo mã màu HEX ngẫu nhiên
def generate_random_color():
    """Tạo và trả về một mã màu HEX ngẫu nhiên."""
    return f"#{random.randint(0, 0xFFFFFF):06x}"

# Hàm lấy hoặc tạo mới bản ghi trong database
def get_or_create(cursor, table, name_field, name_value, parent_field=None, parent_id=None, stroke=None, fill=None):
    if not name_value:
        return None

    query = f"SELECT id FROM {table} WHERE {name_field} = %s"
    params = [name_value]
    if parent_field and parent_id:
        query += f" AND {parent_field} = %s"
        params.append(parent_id)
    cursor.execute(query, params)
    row = cursor.fetchone()
    
    if row:
        return row[0]

    insert_query = f"INSERT INTO {table} ({name_field}"
    values_clause = "VALUES (%s"
    insert_params = [name_value]
    
    if parent_field and parent_id:
        insert_query += f", {parent_field}"
        values_clause += ", %s"
        insert_params.append(parent_id)
    if stroke and fill:
        insert_query += ", stroke, fill"
        values_clause += ", %s, %s"
        insert_params.extend([stroke, fill])
    
    insert_query += ") " + values_clause + ") RETURNING id"
    cursor.execute(insert_query, insert_params)
    return cursor.fetchone()[0]

# Hàm xử lý upload layer GeoJSON
def handle_upload_layer():
    # Kiểm tra đăng nhập và session['id']
    if 'loggedin' not in session or not session['loggedin'] or 'id' not in session:
        return jsonify({'message': 'Bạn chưa đăng nhập hoặc session không hợp lệ'}), HTTPStatus.UNAUTHORIZED

    name = request.form.get('layerName')
    desc = request.form.get('layerDesc')
    file = request.files.get('geoFile')
    stroke_color = request.form.get('strokeColor')
    fill_color = request.form.get('fillColor')

    print(f"Received: name={name}, desc={desc}, file={file.filename if file else None}")

    # Kiểm tra đầu vào
    if not name or not file or not allowed_file(file.filename if file else ''):
        return jsonify({
            'message': 'Thiếu thông tin hoặc file không hợp lệ',
            'details': {
                'name': bool(name),
                'file': bool(file),
                'allowed': allowed_file(file.filename) if file else False
            }
        }), HTTPStatus.BAD_REQUEST

    filepath = save_uploaded_file(file)

    try:
        # Đọc GeoJSON
        with open(filepath, "r", encoding="utf-8") as f:
            gj = json.load(f)

        # Kiểm tra tính hợp lệ của GeoJSON
        if not gj.get("features"):
            return jsonify({'message': 'GeoJSON không chứa features'}), HTTPStatus.BAD_REQUEST
        print("GeoJSON loaded successfully")

        # Sử dụng context manager cho kết nối cơ sở dữ liệu
        with get_conn() as conn:
            with conn.cursor() as cur:
                # Chèn layer
                cur.execute("""
                    INSERT INTO layers (name, description, filename, stroke_color, fill_color, user_id, modify_layer)
                    VALUES (%s, %s, %s, %s, %s, %s, FALSE)
                    RETURNING id
                """, (name, desc, filepath, stroke_color, fill_color, session['id']))
                layer_id = cur.fetchone()[0]

                for feature in gj["features"]:
                    geometry = feature.get("geometry")
                    if not geometry:
                        print("Skipping feature due to missing geometry")
                        continue

                    geom_type = geometry.get("type", "")
                    geom_json = json.dumps(geometry)
                    props = feature.get("properties", {})
                    print(f"Processing feature: {props}")

                    feat_name = props.get("name") or name
                    opacity = 1.0

                    # Chèn feature với layer_id
                    cur.execute("""
                        INSERT INTO features (geom, name, ftype, layer_id, new_feature)
                        VALUES (ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326), %s, %s, %s, FALSE)
                    """, (geom_json, feat_name, geom_type, layer_id))

                conn.commit()
                return jsonify({'message': 'Lưu lớp dữ liệu và features thành công', 'layer_id': layer_id})

    except json.JSONDecodeError as e:
        print(f"Lỗi định dạng GeoJSON: {e}")
        return jsonify({'message': 'File GeoJSON không hợp lệ', 'error': str(e)}), HTTPStatus.BAD_REQUEST
    except Exception as e:
        print(f"Lỗi lưu dữ liệu: {e}")
        return jsonify({'message': 'Lỗi khi lưu dữ liệu', 'error': str(e)}), HTTPStatus.INTERNAL_SERVER_ERROR



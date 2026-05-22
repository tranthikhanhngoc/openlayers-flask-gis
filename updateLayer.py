from flask import request, jsonify, session            # Xử lý request, session, response JSON
from http import HTTPStatus                            # HTTP status codes
from psycopg2.extras import RealDictCursor             # Cursor trả dict từ PostgreSQL
import psycopg2                                        # Xử lý database và lỗi psycopg2
import json                                            # Xử lý chuỗi JSON
from datetime import datetime                          # In log timestamp
from conn import get_conn                              # Hàm kết nối DB
from uploadUtils import normalize_opacity      # Hàm xử lý opacity (tuỳ bạn lưu ở đâu)
import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')



def handle_update_layer(layer_id):
    try:
        print(f"[{datetime.now()}] Debug: Starting update_layer for layer_id: {layer_id}")

        data = request.json
        if not data:
            return jsonify({"error": "Không có dữ liệu JSON"}), HTTPStatus.BAD_REQUEST

        name = data.get('name')
        stroke = data.get('stroke', '#000000')
        fill = data.get('fill', '#FFFFFF')
        raw_opacity = data.get('opacity')
        opacity = normalize_opacity(raw_opacity)
        geojson = data.get('geojson')

        if not isinstance(opacity, (int, float)):
            return jsonify({"error": "Giá trị độ mờ không hợp lệ"}), HTTPStatus.BAD_REQUEST

        # Validate màu sắc
        if stroke and not (stroke.startswith('#') and len(stroke) == 7):
            stroke = '#000000'
        if fill and not (fill.startswith('#') and len(fill) == 7):
            fill = '#FFFFFF'

        # Validate GeoJSON
        if geojson:
            try:
                json.loads(geojson)
            except json.JSONDecodeError:
                return jsonify({"error": "Dữ liệu GeoJSON không hợp lệ"}), HTTPStatus.BAD_REQUEST

        conn = get_conn()
        if not conn:
            return jsonify({"error": "Không thể kết nối cơ sở dữ liệu"}), HTTPStatus.INTERNAL_SERVER_ERROR

        cur = conn.cursor()

        # Kiểm tra layer tồn tại
        cur.execute("SELECT id FROM layers WHERE id = %s", (layer_id,))
        result = cur.fetchone()
        if not result:
            cur.close()
            conn.close()
            return jsonify({"error": f"Layer {layer_id} không tồn tại"}), HTTPStatus.NOT_FOUND

        # Update bảng layers
        update_fields = []
        params = []
        if name:
            update_fields.append("name = %s")
            params.append(name)
        if stroke:
            update_fields.append("stroke_color = %s")
            params.append(stroke)
        if fill:
            update_fields.append("fill_color = %s")
            params.append(fill)
        if opacity is not None:
            update_fields.append("opacity = %s")
            params.append(opacity)

        if update_fields:
            query = f"UPDATE layers SET {', '.join(update_fields)} WHERE id = %s"
            params.append(layer_id)
            cur.execute(query, params)

        # Update hoặc insert vào features
        if geojson:
            cur.execute("SELECT id FROM features WHERE layer_id = %s", (layer_id,))
            feature = cur.fetchone()
            if feature:
                cur.execute("""
                    UPDATE features 
                    SET geom = ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326),
                        stroke = %s,
                        fill = %s,
                        opacity = %s
                    WHERE layer_id = %s
                """, (geojson, stroke, fill, opacity, layer_id))
            else:
                cur.execute("""
                    INSERT INTO features (geom, name, stroke, fill, opacity, layer_id, ftype)
                    VALUES (ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326), %s, %s, %s, %s, %s, %s)
                """, (geojson, name or 'Unnamed Feature', stroke, fill, opacity, layer_id, 'MultiPolygon'))

        conn.commit()
        return jsonify({
            "status": "success",
            "data": {
                "id": layer_id,
                "name": name,
                "stroke": stroke,
                "fill": fill,
                "opacity": opacity
            }
        }), HTTPStatus.OK

    except Exception as e:
        if 'conn' in locals():
            conn.rollback()
        return jsonify({"error": f"Lỗi khi cập nhật layer: {str(e)}"}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()


# Route thêm feature cho Layer
def handle_add_feature_to_layer():
    try:
        # Lấy dữ liệu từ request
        data = request.get_json()

        print(f"[{datetime.now()}] Debug: Received data - {json.dumps(data, ensure_ascii=False)}")
        
        # Kiểm tra dữ liệu đầu vào
        if not data:
            return jsonify({"error": "Không có dữ liệu JSON"}), HTTPStatus.BAD_REQUEST

        # Giả sử dữ liệu là object feature trực tiếp
        feature = data['feature']
        if not feature.get('geometry'):
            return jsonify({"error": "Feature không có geometry"}), HTTPStatus.BAD_REQUEST

        # Lấy layer_id từ properties
        layer_id = feature.get('properties', {}).get('layer_id')
        if not layer_id:
            return jsonify({"error": "Thiếu layer_id trong properties"}), HTTPStatus.BAD_REQUEST

        # Lấy thông tin từ feature
        name = feature.get('properties', {}).get('name', 'Unnamed Feature')
        ftype = feature.get('properties', {}).get('ftype', 'Point')
        geometry = json.dumps(feature['geometry'])

        # Kết nối cơ sở dữ liệu
        conn = get_conn()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Kiểm tra layer_id có tồn tại
        cur.execute("""
            UPDATE layers 
            SET modify_layer = TRUE 
            WHERE id = %s
        """, (layer_id,))
        

        # Thêm feature vào bảng features
        cur.execute("""
            INSERT INTO features (geom, name, ftype, layer_id, new_feature)
            VALUES (
                ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326),
                %s,
                %s,
                %s,
                TRUE
            )
            RETURNING id, name, ftype, layer_id, ST_AsGeoJSON(geom)::jsonb AS geometry
        """, (geometry, name, ftype, layer_id))

        result = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()

        # Trả về thông tin feature vừa lưu
        return jsonify({
            "message": "Lưu feature thành công",
            "feature": {
                "id": result['id'],
                "name": result['name'],
                "ftype": result['ftype'],
                "layer_id": result['layer_id'],
                "geometry": result['geometry']
            }
        }), HTTPStatus.OK

    except Exception as e:
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()
        return jsonify({"error": str(e)}), HTTPStatus.INTERNAL_SERVER_ERROR
    
def handle_create_layer_from_feature_draw():
    try:
        data = request.get_json()
        layer_data = data['layer']
        features = data['features']

        # Kết nối với cơ sở dữ liệu
        conn = get_conn()
        if not conn:
            return jsonify({'success': False, 'error': 'Không thể kết nối cơ sở dữ liệu'}), HTTPStatus.INTERNAL_SERVER_ERROR

        cur = conn.cursor(cursor_factory=RealDictCursor)
        user_id = session.get('id')
        
        # Lưu layer vào bảng layers
        cur.execute("""
            INSERT INTO layers (name, description, stroke_color, fill_color, user_id, modify_layer)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id
        """, (
            layer_data['name'],
            layer_data.get('description', ''),
            layer_data.get('stroke', '#000000'),
            layer_data.get('fill', '#ffffff'),
            user_id,
            False
        ))
        layer_id = cur.fetchone()['id']

        # Lưu features vào bảng features
        for feature in features['features']:
            geom = feature.get('geometry')
            properties = feature.get('properties', {})
            
            cur.execute("""
                    INSERT INTO features (layer_id, geom, name, ftype, new_feature)
                    VALUES (%s, ST_GeomFromGeoJSON(%s), %s, %s, %s)
                """, (
                    layer_id,
                    json.dumps(geom),  # Chuyển geometry thành chuỗi JSON
                    properties.get('name', ''),
                    properties.get('ftype', ''),
                    False
                ))

        conn.commit()
        cur.close()
        conn.close()
        return jsonify({
            'success': True,
            'message': 'Layer created successfully',
            'layer_id': layer_id
        }), HTTPStatus.OK
    except psycopg2.Error as e:
        if 'conn' in locals():
            conn.rollback()
        return jsonify({'success': False, 'error': f'Lỗi cơ sở dữ liệu: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    except Exception as e:
        
        if 'conn' in locals():
            conn.rollback()
        return jsonify({'success': False, 'error': f'Lỗi không xác định: {str(e)}'}), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()
        
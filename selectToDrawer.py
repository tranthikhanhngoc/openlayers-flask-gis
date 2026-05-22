from flask import jsonify
from conn import get_conn
from http import HTTPStatus
import psycopg2
from psycopg2.extras import RealDictCursor

def get_geojson_by_id(province_id):
    """
    Lấy dữ liệu GeoJSON từ bảng features dựa trên province_id.
    Trả về một FeatureCollection chứa các đối tượng không gian.
    """
    try:
        # Kết nối với cơ sở dữ liệu
        conn = get_conn()
        if not conn:
            return jsonify({
                'error': 'Không thể kết nối cơ sở dữ liệu',
                'type': 'FeatureCollection',
                'features': []
            }), HTTPStatus.INTERNAL_SERVER_ERROR
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Truy vấn GeoJSON từ bảng features dựa trên province_id
        cur.execute("""
            SELECT jsonb_build_object(
                'type', 'FeatureCollection',
                'features', COALESCE(jsonb_agg(
                    jsonb_build_object(
                        'type', 'Feature',
                        'geometry', ST_AsGeoJSON(f.geom)::jsonb,
                        'properties', jsonb_build_object(
                            'id', f.id,
                            'name', f.name,
                            'stroke_color', f.stroke,  -- Sử dụng stroke_color
                            'fill_color', f.fill,      -- Sử dụng fill_color
                            'feature_type', f.ftype          -- Sử dụng feature_type thay vì ftype
                        )
                    )
                ), '[]'::jsonb)
            ) AS geojson
            FROM features f
            WHERE f.province_id = %s
        """, (province_id,))

        # Lấy kết quả
        row = cur.fetchone()

        # Đóng cursor và connection
        cur.close()
        conn.close()

        # Trả về GeoJSON hoặc FeatureCollection rỗng nếu không có dữ liệu
        return jsonify(row['geojson'] if row and row['geojson'] else {'type': 'FeatureCollection', 'features': []})

    except psycopg2.Error as e:
        # Xử lý lỗi cơ sở dữ liệu
        return jsonify({
            'error': f'Lỗi cơ sở dữ liệu: {str(e)}',
            'type': 'FeatureCollection',
            'features': []
        }), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        # Đảm bảo đóng cursor và connection
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()

def get_feature_by_id(layer_id):
    """
    Lấy dữ liệu GeoJSON từ bảng features_drawer dựa trên layer_id.
    Trả về một FeatureCollection chứa các đối tượng không gian do người dùng vẽ.
    """
    try:
        # Kết nối với cơ sở dữ liệu
        conn = get_conn()
        cur = conn.cursor(cursor_factory=RealDictCursor)

        # Truy vấn GeoJSON từ bảng features_drawer
        cur.execute("""
            SELECT jsonb_build_object(
                'type', 'FeatureCollection',
                'features', COALESCE(jsonb_agg(
                    jsonb_build_object(
                        'type', 'Feature',
                        'geometry', ST_AsGeoJSON(f.geom)::jsonb,
                        'properties', jsonb_build_object(
                            'id', f.id,
                            'name', f.name,
                            'stroke', f.stroke,  -- Sử dụng stroke_color thay vì stroke
                            'fill', f.fill,      -- Sử dụng fill_color thay vì fill
                            'ftype', f.ftype   -- Sử dụng feature_type thay vì ftype
                        )
                    )
                ), '[]'::jsonb)
            ) AS geojson
            FROM features_drawer f
            WHERE f.layer_id = %s
        """, (layer_id,))

        # Lấy kết quả
        row = cur.fetchone()

        # Đóng cursor và connection
        cur.close()
        conn.close()

        # Trả về GeoJSON hoặc FeatureCollection rỗng nếu không có dữ liệu
        return jsonify(row['geojson'] if row and row['geojson'] else {'type': 'FeatureCollection', 'features': []})

    except psycopg2.Error as e:
        # Xử lý lỗi cơ sở dữ liệu
        return jsonify({
            'error': f'Lỗi cơ sở dữ liệu: {str(e)}',
            'type': 'FeatureCollection',
            'features': []
        }), HTTPStatus.INTERNAL_SERVER_ERROR
    finally:
        # Đảm bảo đóng cursor và connection
        if 'cur' in locals():
            cur.close()
        if 'conn' in locals():
            conn.close()
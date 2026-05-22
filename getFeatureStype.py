from flask import jsonify, session
from conn import get_conn

def getFeatureType(ftype):
    try:
        # Validate ftype input
        if not ftype or not isinstance(ftype, str):
            return jsonify({"error": "Invalid or missing feature type"}), 400

        conn = get_conn()
        if conn is None:
            raise Exception("Failed to establish database connection")
        cur = conn.cursor()

        user_id = session['id']

        # Query features_drawer with NULL for province-related fields if no join is possible
        cur.execute("""
            SELECT 
                fd.name, 
                fd.stroke, 
                fd.fill, 
                fd.ftype, 
                ST_AsGeoJSON(fd.geom)::json AS geometry, 
                fd.updated_at, 
                fd.id,
                fd.user_id
            FROM features_drawer fd
            WHERE fd.ftype = %s and fd.user_id = %s
        """, (ftype, user_id, ))

        features = []
        rows = cur.fetchall()
        if not rows:
            return jsonify({
                "type": "FeatureCollection",
                "features": []
            }), 200

        for row in rows:
            props = {
                "id": row[6],  # features_drawer.id
                "name": row[0] or '',
                "stroke": row[1],  # Allow NULL from database
                "fill": row[2],    # Allow NULL from database
                "ftype": row[3],
                "updated_at": row[5].isoformat() if row[5] else None
            }
            features.append({
                "type": "Feature",
                "geometry": row[4],
                "properties": props
            })

        geojson = {
            "type": "FeatureCollection",
            "features": features
        }

        cur.close()
        conn.close()
        return jsonify(geojson), 200

    except Exception as e:
        error_msg = f"Error retrieving features for type {ftype}: {str(e)}"
        print(error_msg)
        return jsonify({"error": error_msg}), 500
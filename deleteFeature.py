from flask import  jsonify
from conn import get_conn
def delete_features(featureId):

    try:
        conn = get_conn()
        cur = conn.cursor()

        cur.execute("""
        DELETE FROM features_drawer WHERE id = %s
        
        """, (featureId, ))
        conn.commit()
        cur.close()
        conn.close()

        return jsonify({"message": "Xoa thanh cong"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500
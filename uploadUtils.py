
import os
from werkzeug.utils import secure_filename
from datetime import datetime


ALLOWED_EXTENSIONS = {'json', 'geojson'}
UPLOAD_FOLDER = 'uploads'

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def ensure_upload_folder():
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def save_uploaded_file(file):
    filename = secure_filename(file.filename)
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)
    return filepath



# Hàm xử lý và xác thực opacity
def normalize_opacity(opacity_value):
    """
    Chuyển đổi và xác thực giá trị opacity, trả về số thực trong khoảng [0, 1].
    """
    try:
        print(f"[{datetime.now()}] Debug: Raw opacity value: {opacity_value}")
        if opacity_value is None:
            print(f"[{datetime.now()}] Debug: Opacity is None, defaulting to 1.0")
            return 1.0
        opacity = float(opacity_value)
        print(f"[{datetime.now()}] Debug: Converted opacity to float: {opacity}")
        if opacity < 0 or opacity > 1:
            opacity = 1.0
            print(f"[{datetime.now()}] Warning: Opacity {opacity_value} out of range [0, 1], defaulting to 1.0")
        return opacity
    except (ValueError, TypeError) as e:
        print(f"[{datetime.now()}] Warning: Invalid opacity value '{opacity_value}', error: {str(e)}, defaulting to 1.0")
        return 1.0 
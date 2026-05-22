# 🗺️ Ứng Dụng Web Thông Tin Địa Lý Đồng Bằng Sông Cửu Long (Mekong Delta WebGIS)

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-Microframework-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![PostGIS](https://img.shields.io/badge/PostGIS-Spatial_DB-002F6C?style=for-the-badge&logo=postgis&logoColor=white)](https://postgis.net/)
[![OpenLayers](https://img.shields.io/badge/OpenLayers-Map_Rendering-2C405A?style=for-the-badge&logo=openlayers&logoColor=white)](https://openlayers.org/)
[![GeoJSON](https://img.shields.io/badge/GeoJSON-Vector_Data-black?style=for-the-badge)](https://geojson.org/)
[![HTML5/CSS3/JS](https://img.shields.io/badge/HTML5_CSS3_JS-Vanilla-orange?style=for-the-badge&logo=javascript&logoColor=white)](#)

Dự án nghiên cứu và xây dựng **Ứng dụng Web GIS (Geographic Information System)** hỗ trợ quản lý, trực quan hóa và thao tác dữ liệu không gian khu vực **Đồng bằng sông Cửu Long (ĐBSCL)**.

---

## 🎓 Thông Tin Đề Tài 

*   **Đề tài**: Xây dựng Ứng dụng Web thông tin địa lý Đồng bằng sông Cửu Long


---

## 🌐 Giới thiệu đề tài
Đồng bằng sông Cửu Long (ĐBSCL) là vùng nông nghiệp trọng điểm của Việt Nam nhưng đang phải đối mặt với nhiều thách thức nghiêm trọng từ biến đổi khí hậu, nước biển dâng, xâm nhập mặn, sụt lún và ngập lụt. 

Ứng dụng WebGIS này được phát triển nhằm cung cấp một nền tảng bản đồ trực tuyến thân thiện, trực quan hóa ranh giới hành chính 13 tỉnh thành và các lớp dữ liệu chuyên đề (thủy văn, đất đai, kinh tế...). Hệ thống cho phép người dùng khai thác thông tin thuộc tính địa lý, tạo lập bản đồ chuyên đề bằng cách tải lên tệp GeoJSON hoặc trực tiếp vẽ và chỉnh sửa các thực thể không gian (điểm, đường, vùng) trên trình duyệt.

---

## 🏗️ Kiến Trúc Hệ Thống

Ứng dụng được thiết kế theo mô hình kiến trúc phân tầng **MVC (Model-View-Controller)** tích hợp dữ liệu không gian:

```mermaid
graph TD
    %% Client Layer
    subgraph Frontend ["Front-End (Trình duyệt)"]
        UI["Giao diện người dùng (HTML5 / CSS3)"] <-->|Sự kiện & Điều khiển| JS["Vanilla JavaScript Core"]
        JS <-->|Quản lý Bản đồ| OL["OpenLayers Framework"]
        OL -->|Hiển thị Maps| BaseMaps["Bản đồ nền (OSM, ArcGIS, CartoDB)"]
    end

    %% Network Connection
    JS <-->|Fetch API / Giao thức HTTP (JSON/GeoJSON)| Route["Flask Router & Controller"]

    %% Backend Layer
    subgraph Backend ["Back-End Server (Python)"]
        Route <-->|Định tuyến & Logic nghiệp vụ| AppLogic["Python Backend Services"]
        AppLogic <-->|Thư viện Kết nối (psycopg2)| Conn["conn.py (Database Connection)"]
    end

    %% Database Layer
    subgraph Database ["Cơ sở dữ liệu không gian (Spatial DB)"]
        Conn <-->|Truy vấn SQL & Hàm hình học| PG[("PostgreSQL + PostGIS Extension")]
        PG -->|Chỉ mục không gian| GiST["GiST Indexing (USING GIST)"]
    end

    classDef default fill:#f9f9f9,stroke:#333,stroke-width:1px;
    classDef highlight fill:#e1f5fe,stroke:#0288d1,stroke-width:2px;
    class PG highlight;
```

### Chi tiết Stack công nghệ:
*   **Client-side (Front-end)**:
    *   **HTML5, CSS3, JavaScript (Vanilla)**: Xây dựng giao diện ứng dụng responsive, mượt mà và các hiệu ứng chuyển động tự nhiên giữa các thanh điều hướng.
    *   **OpenLayers**: Thư viện mã nguồn mở hiển thị, cấu hình và tương tác trực quan với các lớp dữ liệu vector, ảnh raster, quản lý hệ chiếu (`EPSG:3857` & `EPSG:4326`).
    *   **Fetch API**: Thực hiện gửi nhận yêu cầu bất đồng bộ (Asynchronous HTTP requests) với backend để trao đổi dữ liệu định dạng GeoJSON.
*   **Server-side (Back-end)**:
    *   **Python 3.10+**: Ngôn ngữ lập trình xử lý logic nghiệp vụ và cấu trúc dữ liệu.
    *   **Flask Framework**: Micro-framework nhẹ, linh hoạt, đảm nhiệm định tuyến API (routing), xử lý đăng nhập/đăng ký người dùng và điều phối các yêu cầu không gian.
    *   **psycopg2**: Thư viện driver kết nối và tương tác trực tiếp với cơ sở dữ liệu PostgreSQL từ Python.
*   **Cơ sở dữ liệu không gian (Database)**:
    *   **PostgreSQL**: Hệ quản trị cơ sở dữ liệu quan hệ mạnh mẽ, đảm bảo tính toàn vẹn dữ liệu (ACID).
    *   **PostGIS Extension**: Phần mở rộng không gian chuẩn OGC hỗ trợ lưu trữ kiểu dữ liệu hình học (Geometry) và cung cấp các hàm xử lý không gian nâng cao (`ST_AsGeoJSON`, `ST_GeomFromGeoJSON`).

---

## 🔌 Các Tính Năng Nổi Bật

1.  **Quản lý Bản đồ nền**: Tích hợp các nguồn bản đồ trực tuyến chất lượng cao như OpenStreetMap (OSM), ArcGIS Satellite (Vệ tinh), CartoDB, MapBox... Cho phép chuyển đổi nhanh chóng qua thanh tương tác trực quan.
2.  **Trực quan hóa Dữ liệu Hành chính**: Hiển thị ranh giới 13 tỉnh thành vùng ĐBSCL. Người dùng có thể click chọn từng tỉnh thành để hiển thị popup thông tin chi tiết (Diện tích, đặc trưng tự nhiên, kinh tế - xã hội).
3.  **Tạo Layer từ Tệp GeoJSON (Upload File)**: Cho phép người dùng tải lên các tệp `.geojson` tự chuẩn bị từ QGIS/ArcGIS. Hệ thống tự động đọc cấu trúc hình học, style màu nền (`fill_color`), màu viền (`stroke_color`), độ mờ (`opacity`) và lưu trữ trực tiếp vào cơ sở dữ liệu không gian.
4.  **Vẽ & Thao tác Feature Trực tiếp**: Cung cấp công cụ vẽ các đối tượng hình học dạng Điểm (Point), Đường (LineString), Vùng/Đa giác (Polygon). Người dùng có thể:
    *   Lưu các thực thể tự vẽ riêng lẻ vào vùng vẽ tạm (`features_drawer`).
    *   Đóng gói toàn bộ các đối tượng vừa vẽ để xuất thành một lớp bản đồ (`layer`) hoàn toàn mới.
5.  **Tìm kiếm & Định vị Không gian**: Nhập từ khóa tên tỉnh thành/tên lớp dữ liệu. Hệ thống truy vấn nhanh trên PostgreSQL, tự động bật hiển thị lớp bản đồ và zoom (fly) mượt mà đến vùng vị trí tương ứng.
6.  **Chỉnh sửa & Cập nhật Dữ liệu Thuộc tính**: Cho phép cập nhật lại mô tả, tên gọi hoặc thay đổi cấu hình style màu sắc của layer/feature từ giao diện điều khiển của người dùng hợp lệ.

---

## 🗄️ Thiết Kế Cơ Sở Dữ Liệu (ERD)

Hệ thống quản lý không gian và người dùng thông qua 5 bảng dữ liệu quan hệ chính trong PostgreSQL tích hợp PostGIS:

### 1. Bảng `users` (Quản lý người dùng và thông tin đăng nhập)
| STT | Tên trường | Kiểu dữ liệu | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| 1 | **id** | SERIAL (PK) | Khóa chính, định danh duy nhất người dùng |
| 2 | **username** | VARCHAR(100) (UNIQUE) | Tên đăng nhập |
| 3 | **password** | TEXT | Mật khẩu tài khoản (được mã hóa) |
| 4 | **email** | VARCHAR(150) (UNIQUE) | Địa chỉ email liên kết |
| 5 | **fullname** | VARCHAR(255) | Họ và tên đầy đủ của sinh viên/người dùng |
| 6 | **created_at** | TIMESTAMP | Thời gian khởi tạo tài khoản |

### 2. Bảng `layers` (Quản lý các lớp dữ liệu bản đồ)
| STT | Tên trường | Kiểu dữ liệu | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| 1 | **id** | SERIAL (PK) | Khóa chính, định danh lớp dữ liệu |
| 2 | **name** | VARCHAR(100) | Tên của lớp dữ liệu bản đồ |
| 3 | **description** | TEXT | Mô tả chi tiết về lớp dữ liệu |
| 4 | **filename** | VARCHAR(255) | Tên file gốc GeoJSON được upload |
| 5 | **stroke_color**| CHAR(7) | Màu đường viền (mã HEX, VD: `#ff0000`) |
| 6 | **fill_color** | CHAR(7) | Màu nền đa giác (mã HEX, VD: `#00ff00`) |
| 7 | **opacity** | FLOAT | Độ trong suốt của lớp khi vẽ (0.0 -> 1.0) |
| 8 | **modify_layer**| BOOLEAN | Trạng thái ghi nhận lớp đã bị chỉnh sửa hay chưa |
| 9 | **created_at** | TIMESTAMP | Thời gian tạo lớp bản đồ |
| 10| **user_id** | INT (FK -> users.id) | Định danh người dùng sở hữu lớp bản đồ này |

### 3. Bảng `features` (Quản lý các đối tượng địa lý thuộc lớp bản đồ)
| STT | Tên trường | Kiểu dữ liệu | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| 1 | **id** | SERIAL (PK) | Khóa chính đối tượng |
| 2 | **geom** | GEOMETRY(Geometry, 4326) | Dữ liệu không gian PostGIS (Hệ tọa độ WGS84 - SRID 4326) |
| 3 | **name** | VARCHAR(100) | Tên của đối tượng địa lý cụ thể |
| 4 | **ftype** | VARCHAR(50) | Loại hình học (Point, LineString, Polygon) |
| 5 | **layer_id** | INT (FK -> layers.id) | Liên kết khóa ngoại thuộc về lớp bản đồ nào |
| 6 | **province_id** | INT (FK -> provinces.id)| Tỉnh/thành chứa đối tượng địa lý tương ứng |
| 7 | **new_feature** | BOOLEAN | Đánh dấu đối tượng mới được vẽ tay |

### 4. Bảng `provinces` (Danh sách 13 tỉnh thành Đồng bằng sông Cửu Long)
| STT | Tên trường | Kiểu dữ liệu | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| 1 | **id** | SERIAL (PK) | Khóa chính, mã định danh tỉnh |
| 2 | **name** | VARCHAR(100) (UNIQUE)| Tên tỉnh (VD: Cần Thơ, Bạc Liêu, Cà Mau...) |
| 3 | **stroke** | CHAR(7) | Màu đường viền ranh giới tỉnh |
| 4 | **fill** | CHAR(7) | Màu nền phân vùng tỉnh |
| 5 | **opacity** | FLOAT | Độ trong suốt ranh giới tỉnh |
| 6 | **updated_at** | TIMESTAMP | Thời gian cập nhật thông tin |
| 7 | **layer_id** | INT (FK -> layers.id) | Lớp dữ liệu chứa thông tin ranh giới tỉnh |

### 5. Bảng `features_drawer` (Lưu trữ các đối tượng do người dùng vẽ tay)
| STT | Tên trường | Kiểu dữ liệu | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| 1 | **id** | SERIAL (PK) | Khóa chính đối tượng vẽ tay |
| 2 | **geom** | GEOMETRY(Geometry, 4326) | Dữ liệu không gian thực thể vẽ (Point/Line/Polygon) |
| 3 | **name** | VARCHAR(100) | Tên đối tượng người dùng đặt |
| 4 | **stroke** | CHAR(7) | Mã màu viền nét vẽ |
| 5 | **fill** | CHAR(7) | Mã màu nền nét vẽ |
| 6 | **ftype** | VARCHAR(50) | Loại đối tượng hình học vẽ tay |
| 7 | **opacity** | FLOAT | Độ trong suốt |
| 8 | **updated_at** | TIMESTAMP | Thời gian cập nhật nét vẽ |
| 9 | **user_id** | INT (FK -> users.id) | Liên kết người dùng thực hiện vẽ đối tượng này |

---

## 🛠️ Hướng Dẫn Cài Đặt & Chạy Ứng Dụng

### 1. Chuẩn bị môi trường hệ thống
Đảm bảo máy tính của bạn đã được cài đặt:
*   [Python 3.10+](https://www.python.org/downloads/)
*   [PostgreSQL 14+](https://www.postgresql.org/download/) tích hợp mở rộng [PostGIS](https://postgis.net/install/)
*   [pgAdmin 4](https://www.pgadmin.org/download/) (Hỗ trợ trực quan hóa database)

### 2. Thiết lập Cơ sở dữ liệu PostgreSQL + PostGIS
1.  Mở pgAdmin 4 hoặc công cụ dòng lệnh SQL Shell (psql) và tạo một cơ sở dữ liệu mới mang tên `b2204951_webgis` (hoặc tên tùy chọn).
2.  Kích hoạt phần mở rộng PostGIS bằng cách thực thi lệnh:
    ```sql
    CREATE EXTENSION postgis;
    ```
3.  Import cấu trúc bảng và dữ liệu mẫu bằng cách chạy nội dung tệp tin `postgreSQL.sql` đi kèm trong thư mục dự án:
    *   *Cách thực hiện trên pgAdmin:* Click chuột phải vào database vừa tạo -> Chọn **Query Tool** -> Mở file `postgreSQL.sql` -> Nhấn nút **Execute (F5)**.

### 3. Cấu hình kết nối Cơ sở dữ liệu (`conn.py`)
Mở tệp tin `conn.py` trong thư mục gốc của dự án và điều chỉnh các tham số kết nối PostgreSQL cho khớp với tài khoản hệ thống của bạn:
```python
# conn.py
import psycopg2

def get_connection():
    return psycopg2.connect(
        host="localhost",
        database="b2204951_webgis",    # Tên database bạn đã khởi tạo
        user="postgres",                # Tên username PostgreSQL của bạn
        password="your_password_here",   # Mật khẩu PostgreSQL của bạn
        port="5432"                     # Cổng mặc định
    )
```

### 4. Cài đặt các thư viện Python cần thiết
Mở terminal (PowerShell / CMD trên Windows hoặc Terminal trên macOS/Linux) tại thư mục dự án và thực hiện cài đặt các thư viện phụ thuộc:
```bash
pip install Flask psycopg2 psycopg2-binary
```

### 5. Khởi động Máy chủ Web Flask
Thực thi lệnh sau tại thư mục dự án để khởi động ứng dụng:
```bash
python app.py
```
Màn hình console hiển thị:
```text
 * Serving Flask app 'app'
 * Debug mode: on
 * Running on http://127.0.0.1:5100
```
Truy cập trình duyệt web tại địa chỉ: **[http://127.0.0.1:5100](http://127.0.0.1:5100)** để trải nghiệm ứng dụng WebGIS Đồng bằng sông Cửu Long.

---

## 🔍 Hướng Dẫn Sử Dụng Nhanh Cho Giảng Viên & Kiểm Thử Viên

1.  **Đăng nhập hệ thống**: 
    *   Đăng ký một tài khoản mới tại màn hình **Đăng Ký (Register)** hoặc sử dụng tài khoản mẫu đã được chèn sẵn trong tệp SQL.
2.  **Tải lên dữ liệu địa lý**:
    *   Truy cập mục **Tải lên (Upload)** trên thanh điều hướng.
    *   Chọn một tệp tin định dạng `.geojson` hợp lệ trong máy.
    *   Nhập tên layer tùy chọn (VD: `Sông ngòi miền Tây`), điền mô tả, chỉnh màu viền nét viền và nhấn **Tạo Lớp**.
    *   Hệ thống sẽ thông báo thành công và hiển thị lớp sông ngòi chồng lên bản đồ hành chính 13 tỉnh thành.
3.  **Vẽ đối tượng địa lý**:
    *   Chọn mục **Vẽ (Draw Feature)** trên thanh công cụ.
    *   Chọn kiểu hình học (Point, Line, Polygon) và tiến hành click chuột trên bản đồ để vẽ các ranh giới/địa điểm mong muốn.
    *   Chọn **Lưu thành Layer mới** hoặc **Lưu feature tạm thời** để kiểm tra tính năng lưu trữ PostGIS.
4.  **Tìm kiếm**:
    *   Nhập từ khóa `Cần Thơ` hoặc tên layer bạn vừa tạo vào ô tìm kiếm ở góc trên. Bản đồ sẽ tự động di chuyển nhẹ nhàng và hiển thị nổi bật đối tượng được chọn.

---

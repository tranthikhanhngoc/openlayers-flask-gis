    -- Bước 1: Kích hoạt PostGIS để hỗ trợ dữ liệu không gian
    CREATE EXTENSION IF NOT EXISTS postgis;

    -- Bước 2: Tạo bảng người dùng
    CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password TEXT NOT NULL,
        email VARCHAR(150) UNIQUE,
        fullname VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    -- Chức năng: Lưu thông tin người dùng, bao gồm tên đăng nhập, mật khẩu, email và thời gian tạo tài khoản.

    -- Tạo chỉ mục cho username để tối ưu hóa tìm kiếm người dùng
    CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

    -- Bước 3: Tạo bảng lớp dữ liệu
    CREATE TABLE IF NOT EXISTS layers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        filename VARCHAR(255),
        stroke_color CHAR(7),
        fill_color CHAR(7),
        opacity FLOAT DEFAULT 1.0,
        modify_layer BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        user_id INT REFERENCES users(id) NOT NULL
    );
    -- Chức năng: Lưu thông tin các lớp dữ liệu không gian, bao gồm tên, mô tả, màu sắc và liên kết với người dùng tạo ra.

    -- Tạo chỉ mục cho name để tối ưu hóa tìm kiếm lớp dữ liệu
    CREATE INDEX IF NOT EXISTS idx_layers_name ON layers(name);

    -- Bước 4: Tạo bảng tỉnh
    CREATE TABLE IF NOT EXISTS provinces (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        stroke CHAR(7),
        fill CHAR(7),
        opacity FLOAT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        layer_id INT REFERENCES layers(id) NOT NULL

    );
    -- Chức năng: Lưu thông tin các tỉnh, bao gồm tên, màu sắc và thời gian cập nhật.
    -- Tạo chỉ mục cho layer_id để tối ưu hóa truy vấn
    CREATE INDEX IF NOT EXISTS idx_provinces_layer_id ON provinces(layer_id);

    -- Chức năng: Lưu thông tin các xã, liên kết với huyện và đảm bảo tên xã duy nhất trong mỗi huyện.

    -- Bước 7: Tạo bảng đối tượng không gian
    CREATE TABLE IF NOT EXISTS features (
        id SERIAL PRIMARY KEY,
        geom GEOMETRY(Geometry, 4326) NOT NULL,
        name VARCHAR(100),
        ftype VARCHAR(50),
        layer_id INT NOT NULL REFERENCES layers(id) ON DELETE CASCADE,
        province_id INT REFERENCES provinces(id) ON DELETE SET NULL,
        new_feature BOOLEAN DEFAULT FALSE
    );
    -- Chức năng: Lưu các đối tượng không gian (điểm, đường, vùng), liên kết với lớp dữ liệu và các đơn vị hành chính (tỉnh, huyện, xã).

    -- Bước 8: Tạo chỉ mục cho bảng features
    CREATE INDEX IF NOT EXISTS idx_features_geom ON features USING GIST (geom);
    CREATE INDEX IF NOT EXISTS idx_features_layer ON features(layer_id);
    CREATE INDEX IF NOT EXISTS idx_features_name ON features(name);
    CREATE INDEX IF NOT EXISTS idx_features_ftype ON features(ftype);
    CREATE INDEX IF NOT EXISTS idx_features_province_id ON features(province_id);
    -- Chức năng: Tối ưu hóa truy vấn không gian và truy vấn theo lớp, tên, loại đối tượng, và đơn vị hành chính.

    -- Bước 9: Tạo bảng dữ liệu do người dùng vẽ
    CREATE TABLE IF NOT EXISTS features_drawer (
        id SERIAL PRIMARY KEY,
        geom GEOMETRY(Geometry, 4326) NOT NULL,
        name VARCHAR(100),
        stroke CHAR(7),
        fill CHAR(7),
        ftype VARCHAR(50),
        opacity FLOAT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        user_id INT REFERENCES users(id) NOT NULL
    );
    -- Chức năng: Lưu các đối tượng không gian do người dùng vẽ, liên kết với người dùng tạo ra.

    -- Bước 10: Tạo chỉ mục cho bảng features_drawer
    CREATE INDEX IF NOT EXISTS idx_features_drawer_geom ON features_drawer USING GIST (geom);
    CREATE INDEX IF NOT EXISTS idx_features_drawer_user_id ON features_drawer(user_id);
    -- Chức năng: Tối ưu hóa truy vấn không gian và truy vấn theo người dùng.

    -- Bước 11: Tạo hàm cập nhật thời gian
    CREATE OR REPLACE FUNCTION update_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
    -- Chức năng: Cập nhật tự động cột updated_at khi bản ghi được sửa đổi.

    -- Bước 12: Áp dụng trigger cập nhật thời gian cho các bảng
    CREATE TRIGGER trg_update_time_features_drawer
    BEFORE UPDATE ON features_drawer
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();
    -- Chức năng: Tự động cập nhật thời gian sửa đổi cho bảng features_drawer.

    CREATE TRIGGER trg_update_time_provinces
    BEFORE UPDATE ON provinces
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();
    -- Chức năng: Tự động cập nhật thời gian sửa đổi cho bảng provinces.



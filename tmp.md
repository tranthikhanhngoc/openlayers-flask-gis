<!-- Các loại đất phổ biến trong OSM -->
Dựa trên tài liệu từ OSM Wiki - Key:landuse, dưới đây là các giá trị landuse phổ biến mà bạn có thể tìm thấy ở Việt Nam (tùy thuộc vào dữ liệu thực tế):

landuse=farmland - Đất nông nghiệp (trồng trọt, chăn nuôi).
landuse=forest - Rừng.
landuse=residential - Khu dân cư.
landuse=industrial - Khu công nghiệp.
landuse=commercial - Khu thương mại.
landuse=retail - Khu bán lẻ.
landuse=orchard - Vườn cây ăn quả.
landuse=vineyard - Vườn nho (ít phổ biến ở Việt Nam).
landuse=meadow - Đồng cỏ.
landuse=grass - Đất cỏ.
landuse=aquaculture - Nuôi trồng thủy sản.
landuse=reservoir - Đất hồ chứa nước.
landuse=military - Đất quân sự.
landuse=cemetery - Nghĩa trang.
landuse=quarry - Mỏ khai thác.
landuse=salt_pond - Ruộng muối.
landuse=construction - Đất xây dựng.
landuse=landfill - Bãi rác.
Và một số giá trị khác ít phổ biến hơn.

<!-- landuse=forest -->
[out:json][timeout:50];
{{geocodeArea:Vietnam}}->.searchArea;
(
  node["landuse"="forest"](area.searchArea);
  way["landuse"="forest"](area.searchArea);
  relation["landuse"="forest"](area.searchArea);
);
out body;
>;
out skel qt;


<!-- Lấy đất nông nghiệp của tỉnh Vĩnh Long  -->

[out:json][timeout:50];
{{geocodeArea:Vĩnh Long, Vietnam}}->.searchArea;
(
  node["landuse"="farmland"](area.searchArea);
  way["landuse"="farmland"](area.searchArea);
  relation["landuse"="farmland"](area.searchArea);
);
out body;
>;
out skel qt;


https://dbdiagram.io/d
// Định nghĩa bảng người dùng
Table users {
  id int [pk, increment]
  username varchar(100) [unique, not null]
  password text [not null]
  email varchar(150) [unique]
  fullname varchar(255)
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
}

// Định nghĩa bảng lớp (layer)
Table layers {
  id int [pk, increment]
  name varchar(100) [not null]
  description text
  filename varchar(255)
  stroke_color char(7)
  fill_color char(7)
  opacity float [default: 1.0]
  modify_layer boolean [default: false]
  created_at timestamp [default: `CURRENT_TIMESTAMP`]
  user_id int [not null]
}

// Định nghĩa bảng tỉnh/thành phố
Table provinces {
  id int [pk, increment]
  name varchar(100) [unique, not null]
  stroke char(7)
  fill char(7)
  opacity float
  updated_at timestamp [default: `CURRENT_TIMESTAMP`]
  layer_id int [not null]
}

// Định nghĩa bảng đối tượng (feature)
Table features {
  id int [pk, increment]
  geom geometry(Geometry, 4326) [not null]
  name varchar(100)
  ftype varchar(50)
  layer_id int [not null]
  province_id int
  new_feature boolean [default: false]
}

// Định nghĩa bảng các đối tượng do người dùng vẽ
Table features_drawer {
  id int [pk, increment]
  geom geometry(Geometry, 4326) [not null]
  name varchar(100)
  stroke char(7)
  fill char(7)
  ftype varchar(50)
  opacity float
  updated_at timestamp [default: `CURRENT_TIMESTAMP`]
  user_id int [not null]
}

// Định nghĩa các mối quan hệ
Ref: layers.user_id > users.id
Ref: provinces.layer_id > layers.id
Ref: features.layer_id > layers.id [delete: cascade]
Ref: features.province_id > provinces.id
Ref: features_drawer.user_id > users.id
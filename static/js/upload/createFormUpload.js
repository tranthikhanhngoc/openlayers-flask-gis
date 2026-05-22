// Bước 1: Hàm tạo HTML cho form upload
// Tạo form với các trường nhập liệu và thêm các thuộc tính accessibility
function createFormUpload() {
    return `
    <div class="form-container">
        <form autocomplete="off" method="POST" enctype="multipart/form-data" id="form-update">
            <h2 class="form-title">ĐIỀN FILE</h2>
            <p class="form-desc">Hãy cẩn thận</p>
            <div class="form__group">
                <input type="text" name="layerName" id="layerName" class="form__input" required aria-label="Tên layer">
                <label for="layerName" class="form__label">Tên layer</label>
                <span class="icon"><i class="fa-solid fa-user"></i></span>
            </div>
            <div class="form__group">
                <input type="text" name="layerDesc" id="layerDesc" class="form__input" required aria-label="Mô tả layer">
                <label for="layerDesc" class="form__label">Mô tả</label>
                <span class="icon"><i class="fa-solid fa-info-circle"></i></span>
            </div>
            <div class="form__group">
                <input type="file" id="geoFile" name="geoFile" accept=".json,.geojson" required aria-describedby="file-desc">
                <p id="file-desc" class="form-text text-muted">Chỉ chấp nhận file .json hoặc .geojson</p>
            </div>
            <div class="row">
                <div class="col-md-6 mb-3">
                    <label for="strokeColor" class="form-label">Stroke</label>
                    <input type="color" id="strokeColor" name="strokeColor" class="form-control form-control-color" value="#ff0000" aria-label="Màu viền">
                </div>
                <div class="col-md-6 mb-3">
                    <label for="fillColor" class="form-label">Fill</label>
                    <input type="color" id="fillColor" name="fillColor" class="form-control form-control-color" value="#00ff00" aria-label="Màu nền">
                </div>
            </div>
            <div class="form__group-btn">
                <input type="submit" class="btn-submit btn btn-primary btn-block" value="Lưu">
                <input type="button" class="btn-submit btn btn-secondary" value="Hủy" id="cancelLayerForm">
            </div>
        </form>
    </div>`;
}

// Bước 2: Mở form khi click nút
// Tạo overlay, thêm form, và chặn tương tác bên ngoài
document.getElementById('showUpdate').addEventListener('click', () => {
    const oldForm = document.getElementById("formOverlay");
    if (oldForm) oldForm.remove();

    const overlay = document.createElement("div");
    overlay.id = "formOverlay";
    overlay.innerHTML = createFormUpload();
    Object.assign(overlay.style, {
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: "9999",
        backgroundColor: CSS.supports("backdrop-filter", "blur(5px)") ? "rgba(0, 0, 0, 0.5)" : "rgba(0, 0, 0, 0.7)",
        backdropFilter: "blur(5px)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
    });
    document.body.appendChild(overlay);

    // Chặn tương tác bên ngoài và focus vào input đầu tiên
    document.body.style.overflow = "hidden";
    document.body.style.pointerEvents = "none";
    overlay.style.pointerEvents = "auto";
    overlay.querySelector("#layerName").focus();

    bindUploadFormEvents(overlay);
});

// Bước 3: Gắn sự kiện cho form
// Xử lý submit, hủy form, kiểm tra file, và theo dõi thay đổi form
function bindUploadFormEvents(wrapper) {
    const cancelBtn = wrapper.querySelector("#cancelLayerForm");
    const form = wrapper.querySelector("#form-update");
    let isFormDirty = false;

    if (!cancelBtn || !form) {
        console.warn("Không tìm thấy form hoặc nút hủy.");
        return;
    }

    // Theo dõi thay đổi trong form
    form.querySelectorAll("input").forEach(input => {
        input.addEventListener("change", () => {
            isFormDirty = true;
        });
    });

    // Kiểm tra định dạng file GeoJSON
    const fileInput = form.querySelector("#geoFile");
    fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (file) {
            const validExtensions = ['json', 'geojson'];
            const extension = file.name.split('.').pop().toLowerCase();
            if (!validExtensions.includes(extension)) {
                alert("Vui lòng chọn file .json hoặc .geojson!");
                e.target.value = '';
                isFormDirty = false;
                return;
            }
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    JSON.parse(event.target.result);
                } catch (err) {
                    alert("File không phải GeoJSON hợp lệ!");
                    e.target.value = '';
                    isFormDirty = false;
                }
            };
            reader.readAsText(file);
        }
    });

    // Sự kiện hủy form
    cancelBtn.addEventListener("click", () => {
        if (isFormDirty && !confirm("Bạn có chắc muốn hủy? Dữ liệu sẽ không được lưu.")) {
            return;
        }
        wrapper.remove();
        document.body.style.overflow = "";
        document.body.style.pointerEvents = "";
    });

    // Sự kiện submit form
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const submitBtn = form.querySelector("input[type='submit']");
        submitBtn.disabled = true;
        submitBtn.value = "Đang lưu...";

        const formData = new FormData(form);
        fetch('/upload', {
                method: "POST",
                body: formData,
                credentials: "include"
            })
            .then((res) => {
                if (!res.ok) {
                    return res.json().then(err => {
                        if (res.status === 401) {
                            throw new Error("Bạn chưa đăng nhập. Vui lòng đăng nhập trước!");
                        } else if (res.status === 400) {
                            throw new Error(err.message || "Dữ liệu gửi lên không hợp lệ!");
                        } else {
                            throw new Error(err.message || "Lỗi không xác định từ server!");
                        }
                    });
                }
                return res.json();
            })
            .then((data) => {
                alert(data.message || "Đã lưu thành công!");
                wrapper.remove();
                document.body.style.overflow = "";
                document.body.style.pointerEvents = "";
            })
            .catch((err) => {
                console.error("Lỗi khi gửi dữ liệu:", err);
                alert(`Gặp lỗi: ${err.message}`);
                submitBtn.disabled = false;
                submitBtn.value = "Lưu";
            });
    });
}

// Bước 4: Đóng form bằng phím ESC
// Kiểm tra trạng thái form trước khi đóng
document.addEventListener("keydown", function(e) {
    if (e.key === "Escape") {
        const popup = document.getElementById("formOverlay");
        if (popup) {
            const form = popup.querySelector("#form-update");
            let isFormDirty = false;
            form.querySelectorAll("input").forEach(input => {
                if (input.value) isFormDirty = true;
            });
            if (isFormDirty && !confirm("Bạn có chắc muốn hủy? Dữ liệu sẽ không được lưu.")) {
                return;
            }
            popup.remove();
            document.body.style.overflow = "";
            document.body.style.pointerEvents = "";
        }
    }
});
// Lấy các phần tử DOM
const searchInput = document.getElementById("search");
const suggestList = document.getElementById("suggestList");

// Hàm debounce để giảm tần suất gọi API
function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

// Hiển thị panel khi click vào ô tìm kiếm
searchInput.addEventListener("click", () => {
    if (!document.getElementById('panelLayerUtils')) {
        const showLayerBtn = document.getElementById('showLayer');
        if (showLayerBtn) showLayerBtn.click();
    }
});

// Xử lý input với debounce
searchInput.addEventListener("input", debounce(() => {
    const keyword = searchInput.value.trim();

    if (!keyword) {
        suggestList.innerHTML = '';
        suggestList.style.display = 'none';
        return;
    }

    fetch(`/suggest?keyword=${encodeURIComponent(keyword)}`)
        .then(handleResponse) // dùng chung như đoạn fetch /show/nameFree
        .then(data => {
            // Reset UI
            suggestList.innerHTML = '';
            suggestList.style.display = 'block';

            if (data.error) {
                suggestList.innerHTML = `<li class="error">${data.error}</li>`;
                return;
            }

            if (!data.length) {
                suggestList.innerHTML = '<li>Không tìm thấy kết quả</li>';
                return;
            }

            // Render danh sách gợi ý
            data.forEach(item => {
                const li = document.createElement('li');
                li.className = 'suggestion-item';
                li.innerHTML = `<strong>${item.name}</strong> <small>(${item.source})</small>`;

                li.addEventListener('click', () => {
                    searchInput.value = item.name;
                    suggestList.innerHTML = '';
                    suggestList.style.display = 'none';
                    checkAndToggleCard(item.name, item.source);
                });

                suggestList.appendChild(li);
            });
        })
        .catch(err => {
            console.error("Lỗi khi lấy gợi ý:", err);
            suggestList.innerHTML = '<li class="error">Có lỗi xảy ra, vui lòng thử lại</li>';
        });
}, 300));

// Ẩn danh sách gợi ý khi click ra ngoài
document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !suggestList.contains(e.target)) {
        suggestList.innerHTML = '';
        suggestList.style.display = 'none';
    }
});

// Hàm bật/tắt card dựa trên từ khóa tìm kiếm
// Hàm bật/tắt card dựa trên từ khóa tìm kiếm
function checkAndToggleCard(keyword, type = 'provinces') {
    let found = false; // Khai báo biến found

    if (type === 'provinces') {
        document.getElementById('title-layerlist').click();
    } else if (type === 'layers') {
        document.getElementById('title-layerlistfree').click();
    } else {
        alert(`Loại dữ liệu không được hỗ trợ: ${type}`);
        return;
    }

    const cards = document.querySelectorAll('.card');

    cards.forEach((card) => {
        const strongText = card.querySelector('strong');
        if (strongText && strongText.innerText.trim().toLowerCase() === keyword.trim().toLowerCase()) {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            const checkbox = card.querySelector('input[type="checkbox"]'); // Nhắm đến checkbox
            if (checkbox && !checkbox.checked) checkbox.click();
            found = true
        }
    });

    if (!found) {
        alert(`Không tìm thấy loại "${type === 'provinces' ? 'tỉnh' : 'layer'}: ${keyword}"`);
    }
}
const menuItems = document.querySelectorAll('.navbar__menu-elm');
const highlight = document.querySelector('.navbar_show');
let activeItem = null; // Lưu item được click

// Di chuyển highlight tới vị trí đúng
function moveHighlight(item) {
    if (!item) return;
    highlight.style.top = item.offsetTop + 'px';
    highlight.style.height = item.offsetHeight + 'px';
}

// Đặt màu trắng
function resetColor(item) {
    const icon = item.querySelector('.navbar__menu-icon i');
    const text = item.querySelector('.navbar__menu-text');
    if (icon) icon.style.color = '#e5e7eb';
    if (text) {
        text.style.color = '#e5e7eb';
        text.style.fontWeight = '400';
    }
}

// Màu khi hover
function setHoverColor(item) {
    const icon = item.querySelector('.navbar__menu-icon i');
    const text = item.querySelector('.navbar__menu-text');
    if (icon) icon.style.color = '#1e1e2d';
    if (text) {
        text.style.color = '#1e1e2d';
        text.style.fontWeight = '600';
    }
}

// Gán sự kiện
menuItems.forEach(item => {
    item.addEventListener('mouseenter', () => {
        setHoverColor(item);
        moveHighlight(item);
    });

    item.addEventListener('mouseleave', () => {
        resetColor(item);
    });

    item.addEventListener('click', () => {
        // Bỏ active cũ
        menuItems.forEach(i => {
            i.classList.remove('active');
            resetColor(i); // reset màu luôn
        });

        // Đặt active mới
        item.classList.add('active');
        activeItem = item;

        setHoverColor(item); // click cũng đổi màu đậm
        moveHighlight(item);
    });
});

// Khi rời sidebar → quay lại vị trí đã click
document.querySelector('.sidebarLayer').addEventListener('mouseleave', () => {
    menuItems.forEach(item => {
        if (item !== activeItem) resetColor(item); // chỉ reset những item không active
        else {
            item.querySelector('.navbar__menu-icon i').style.color = '#1e1e2d'
        }
    });
    moveHighlight(activeItem);
});

// Lúc load ban đầu
window.addEventListener('DOMContentLoaded', () => {
    activeItem = document.querySelector('.navbar__menu-elm.active') || menuItems[0];
    activeItem.classList.add('active');
    setHoverColor(activeItem);
    moveHighlight(activeItem);
});
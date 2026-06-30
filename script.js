const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const avatarInput = document.getElementById('avatarInput');
const scaleSlider = document.getElementById('scaleSlider');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const previewSection = document.getElementById('previewSection');
const uploadSection = document.querySelector('.upload-section');
const shareHint = document.getElementById('shareHint');

let avatarImg = new Image();
let frameImg = new Image();

// Cross-origin may be needed if loaded from other source, but local is fine
frameImg.src = 'frame.png';

let avatarX = 0, avatarY = 0;
let avatarScale = 1;
let isDragging = false;
let startX, startY;

frameImg.onload = () => {
    canvas.width = frameImg.width || 1080;
    canvas.height = frameImg.height || 1080;
    draw();
};

avatarInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            avatarImg.src = event.target.result;
            avatarImg.onload = () => {
                const scaleX = canvas.width / avatarImg.width;
                const scaleY = canvas.height / avatarImg.height;
                // Start with a scale that covers the canvas
                avatarScale = Math.max(scaleX, scaleY);
                
                // Adjust slider min/max dynamically based on image size
                scaleSlider.min = avatarScale * 0.1;
                scaleSlider.max = avatarScale * 3;
                scaleSlider.value = avatarScale;
                
                // Center the image
                avatarX = (canvas.width - avatarImg.width * avatarScale) / 2;
                avatarY = (canvas.height - avatarImg.height * avatarScale) / 2;
                
                uploadSection.classList.add('hidden');
                previewSection.classList.remove('hidden');
                
                // Show hint if on mobile and share is supported
                const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
                if (isMobile && navigator.share && navigator.canShare) {
                    shareHint.classList.remove('hidden');
                }
                
                draw();
            };
        };
        reader.readAsDataURL(file);
    }
});

function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw white background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw avatar
    if (avatarImg.src) {
        ctx.save();
        ctx.translate(avatarX, avatarY);
        ctx.scale(avatarScale, avatarScale);
        ctx.drawImage(avatarImg, 0, 0);
        ctx.restore();
    }

    // Draw frame on top
    if (frameImg.src) {
        ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
    }
}

// Pan logic
canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.offsetX;
    startY = e.offsetY;
});

canvas.addEventListener('mousemove', (e) => {
    if (isDragging && avatarImg.src) {
        const rect = canvas.getBoundingClientRect();
        const ratioX = canvas.width / rect.width;
        const ratioY = canvas.height / rect.height;

        const dx = (e.offsetX - startX) * ratioX;
        const dy = (e.offsetY - startY) * ratioY;
        
        avatarX += dx;
        avatarY += dy;
        
        startX = e.offsetX;
        startY = e.offsetY;
        
        draw();
    }
});

canvas.addEventListener('mouseup', () => { isDragging = false; });
canvas.addEventListener('mouseleave', () => { isDragging = false; });

// Touch support for mobile
canvas.addEventListener('touchstart', (e) => {
    isDragging = true;
    const rect = canvas.getBoundingClientRect();
    startX = e.touches[0].clientX - rect.left;
    startY = e.touches[0].clientY - rect.top;
    e.preventDefault();
}, {passive: false});

canvas.addEventListener('touchmove', (e) => {
    if (isDragging && avatarImg.src) {
        const rect = canvas.getBoundingClientRect();
        const currentX = e.touches[0].clientX - rect.left;
        const currentY = e.touches[0].clientY - rect.top;
        
        const ratioX = canvas.width / rect.width;
        const ratioY = canvas.height / rect.height;

        const dx = (currentX - startX) * ratioX;
        const dy = (currentY - startY) * ratioY;
        
        avatarX += dx;
        avatarY += dy;
        
        startX = currentX;
        startY = currentY;
        
        draw();
    }
    e.preventDefault();
}, {passive: false});

canvas.addEventListener('touchend', () => { isDragging = false; });

// Zoom logic
scaleSlider.addEventListener('input', (e) => {
    const newScale = parseFloat(e.target.value);
    
    // Zoom relative to center
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    
    const imgCx = (cx - avatarX) / avatarScale;
    const imgCy = (cy - avatarY) / avatarScale;
    
    avatarScale = newScale;
    
    avatarX = cx - imgCx * avatarScale;
    avatarY = cy - imgCy * avatarScale;
    
    draw();
});

// Download logic
downloadBtn.addEventListener('click', () => {
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    
    if (isMobile && navigator.share && navigator.canShare) {
        canvas.toBlob(async (blob) => {
            const file = new File([blob], 'framed-avatar.png', { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({
                        files: [file],
                        title: 'Framed Avatar'
                    });
                    return;
                } catch (err) {
                    console.log('Share failed or cancelled:', err);
                    fallbackDownload(isMobile);
                }
            } else {
                fallbackDownload(isMobile);
            }
        }, 'image/png');
    } else {
        fallbackDownload(isMobile);
    }
});

function fallbackDownload(isMobile) {
    const link = document.createElement('a');
    link.download = 'framed-avatar.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    
    // Suggest long press for mobile users if fallback is used
    if (isMobile) {
        setTimeout(() => {
            alert('Mẹo: Nếu ảnh không tự lưu vào Photos, bạn hãy NHẤN GIỮ vào bức ảnh trên màn hình và chọn "Lưu hình ảnh" (Save Image) nhé!');
        }, 500);
    }
}

// Reset logic
resetBtn.addEventListener('click', () => {
    avatarInput.value = '';
    avatarImg = new Image();
    previewSection.classList.add('hidden');
    uploadSection.classList.remove('hidden');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});

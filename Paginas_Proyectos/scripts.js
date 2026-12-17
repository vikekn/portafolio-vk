document.addEventListener('DOMContentLoaded', function () {
    initSmoothScroll();
    initGalleryPreview();
    initGalleryModalCarousel();
});

function initSmoothScroll() {
    const links = document.querySelectorAll('a[href^="#"]');

    links.forEach(function (link) {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            const target = document.getElementById(targetId);

            if (!target) return;

            target.scrollIntoView({
                behavior: 'smooth'
            });
        });
    });
}

function initGalleryPreview() {
    const grid = document.querySelector('.image-grid');
    if (!grid || grid.children.length <= 6) return;

    const images = Array.from(grid.children);
    const button = document.createElement('button');
    let expanded = false;

    grid.id = 'projectImages';
    button.type = 'button';
    button.className = 'botn';
    button.setAttribute('aria-controls', grid.id);
    grid.after(button);

    function updatePreview() {
        images.forEach((image, index) => {
            image.hidden = !expanded && index >= 6;
        });
        button.textContent = window.portfolioI18n.text(expanded ? 'Mostrar menos' : 'Mostrar más');
        button.setAttribute('aria-expanded', String(expanded));
    }

    button.addEventListener('click', function () {
        expanded = !expanded;
        updatePreview();
        if (!expanded) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    updatePreview();
}

function initGalleryModalCarousel() {
    const thumbnails = Array.from(document.querySelectorAll('.img-clickable'));
    if (thumbnails.length === 0) return;

    const modalEl = document.createElement('div');
    modalEl.id = 'exampleModal';
    modalEl.className = 'modal fade';
    modalEl.tabIndex = -1;
    modalEl.setAttribute('aria-labelledby', 'projectGalleryTitle');
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.innerHTML = `
        <div class="modal-dialog modal-fullscreen">
            <div class="modal-content">
                <div class="modal-header">
                    <h2 id="projectGalleryTitle" class="visually-hidden">${window.portfolioI18n.text('Imágenes del proyecto')}</h2>
                    <a id="projectOriginal" target="_blank" rel="noopener noreferrer">${window.portfolioI18n.text('Abrir original')}</a>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="${window.portfolioI18n.text('Cerrar')}"></button>
                </div>
                <div class="modal-body">
                    <div id="projectCarousel" class="carousel" tabindex="0">
                        <div class="carousel-inner"></div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="gallery-control" data-bs-target="#projectCarousel" data-bs-slide="prev">${window.portfolioI18n.text('Anterior')}</button>
                    <span id="projectImagePosition" aria-live="polite"></span>
                    <button type="button" class="gallery-control" data-bs-target="#projectCarousel" data-bs-slide="next">${window.portfolioI18n.text('Siguiente')}</button>
                </div>
            </div>
        </div>`;
    document.body.appendChild(modalEl);

    const carouselEl = modalEl.querySelector('#projectCarousel');
    const innerEl = carouselEl.querySelector('.carousel-inner');
    const original = modalEl.querySelector('#projectOriginal');
    const position = modalEl.querySelector('#projectImagePosition');

    function updateActiveImage() {
        const item = innerEl.querySelector('.carousel-item.active');
        const image = item.querySelector('img');
        const index = Array.from(innerEl.children).indexOf(item);

        original.href = image.src;
        position.textContent = `${index + 1} / ${thumbnails.length}`;

        if (!modalEl.classList.contains('show') || !image.naturalWidth) return;

        const scale = Math.min(
            1,
            carouselEl.clientWidth / image.naturalWidth,
            carouselEl.clientHeight / image.naturalHeight
        );
        image.style.width = `${image.naturalWidth * scale}px`;
        item.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    }

    thumbnails.forEach(function (img, idx) {
        const item = document.createElement('div');
        item.className = 'carousel-item' + (idx === 0 ? ' active' : '');

        const frame = document.createElement('div');
        frame.className = 'project-image-frame';

        const slideImg = document.createElement('img');
        slideImg.src = img.src;
        slideImg.alt = img.alt;
        slideImg.draggable = false;
        slideImg.addEventListener('load', function () {
            if (item.classList.contains('active')) updateActiveImage();
        });

        frame.appendChild(slideImg);
        item.appendChild(frame);
        innerEl.appendChild(item);

        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-haspopup', 'dialog');
        img.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                img.click();
            }
        });
    });

    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const carousel = bootstrap.Carousel.getOrCreateInstance(carouselEl, {
        interval: false,
        ride: false,
        touch: false,
        keyboard: true,
        wrap: true
    });

    thumbnails.forEach(function (img, idx) {
        img.addEventListener('click', function () {
            carousel.to(idx);
            modal.show(img);
        });
    });

    modalEl.addEventListener('shown.bs.modal', function () {
        updateActiveImage();
        carouselEl.focus({ preventScroll: true });
    });
    carouselEl.addEventListener('slid.bs.carousel', updateActiveImage);

    modalEl.addEventListener('hidden.bs.modal', function () {
        carousel.pause();
    });
}

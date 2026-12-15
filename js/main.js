// =========================================
// 1. ЛОГИКА ЛАЙТБОКСА С ПЕРЕКЛЮЧЕНИЕМ СЛАЙДОВ И ПОДПИСЯМИ
// =========================================
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');
const lightboxPrev = document.getElementById('lightboxPrev');
const lightboxNext = document.getElementById('lightboxNext');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxCounter = document.getElementById('lightboxCounter');

let activeSlideshowState = null;

function openLightbox(slideshowState) {
	activeSlideshowState = slideshowState;
	updateLightboxView();
	lightbox.classList.add('open');
	lightbox.setAttribute('aria-hidden', 'false');
}

function updateLightboxView(direction = null) {
	if (!activeSlideshowState) return;
	const { slides, getIndex } = activeSlideshowState;
	const idx = getIndex();
	const currentImg = slides[idx];
	const captionText = (currentImg.getAttribute('alt') || '').trim();

	// Обновляем подпись в лайтбоксе (скрываем блок, если alt пустой)
	if (captionText) {
			lightboxCaption.textContent = captionText;
			lightboxCaption.style.display = 'block';
	} else {
			lightboxCaption.style.display = 'none';
	}

	// Плавный микро-сдвиг при переключении в лайтбоксе
	if (direction) {
			lightboxImg.style.opacity = '0.3';
			lightboxImg.style.transform = direction === 'next' ? 'translateX(25px)' : 'translateX(-25px)';
			setTimeout(() => {
				lightboxImg.src = currentImg.src;
				lightboxImg.alt = captionText || 'Full size preview';
				lightboxImg.style.opacity = '1';
				lightboxImg.style.transform = 'translateX(0)';
			}, 120);
	} else {
		lightboxImg.src = currentImg.src;
		lightboxImg.alt = captionText || 'Full size preview';
		lightboxImg.style.opacity = '1';
		lightboxImg.style.transform = 'translateX(0)';
	}

	if (slides.length > 1) {
		lightboxPrev.classList.remove('hidden');
		lightboxNext.classList.remove('hidden');
		lightboxCounter.style.display = 'block';
		lightboxCounter.textContent = `${idx + 1} / ${slides.length}`;
	} else {
		lightboxPrev.classList.add('hidden');
		lightboxNext.classList.add('hidden');
		lightboxCounter.style.display = 'none';
	}
}

function closeLightbox() {
	lightbox.classList.remove('open');
	lightbox.setAttribute('aria-hidden', 'true');
	lightboxImg.src = '';
	activeSlideshowState = null;
}

lightboxPrev.addEventListener('click', (e) => {
	e.stopPropagation();
	if (!activeSlideshowState) return;
	activeSlideshowState.step(-1);
	updateLightboxView('prev');
});

lightboxNext.addEventListener('click', (e) => {
	e.stopPropagation();
	if (!activeSlideshowState) return;
	activeSlideshowState.step(1);
	updateLightboxView('next');
});

lightboxClose.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => {
	if (e.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (e) => {
	if (!lightbox.classList.contains('open')) return;
	if (e.key === 'Escape') closeLightbox();
	if (e.key === 'ArrowLeft' && activeSlideshowState && activeSlideshowState.slides.length > 1) {
			activeSlideshowState.step(-1);
			updateLightboxView('prev');
	}
	if (e.key === 'ArrowRight' && activeSlideshowState && activeSlideshowState.slides.length > 1) {
			activeSlideshowState.step(1);
			updateLightboxView('next');
	}
});

// =========================================
// 2. ИНИЦИАЛИЗАЦИЯ БЕСШОВНОГО СЛАЙД-ШОУ С ПОДПИСЯМИ
// =========================================
const AUTOPLAY_DELAY = 4000; // Интервал автопрокрутки (4 секунды)

document.querySelectorAll('.slideshow').forEach(slideshow => {
	const originalSlides = Array.from(slideshow.querySelectorAll('.slide-img'));
	if (originalSlides.length === 0) return;

  const count = originalSlides.length;

	// Создаем ленту .slides-track
	const track = document.createElement('div');
	track.className = 'slides-track';

	// Создаем блок подписи под слайдом
	const captionEl = document.createElement('div');
	captionEl.className = 'slide-caption';

	function updateCaption(realIdx) {
		const text = (originalSlides[realIdx].getAttribute('alt') || '').trim();
		captionEl.textContent = text;
		captionEl.style.display = text ? 'block' : 'none';
	}

	function createSlideItem(imgElement) {
		const item = document.createElement('div');
		item.className = 'slide-item';
		imgElement.addEventListener('click', () => openLightbox(state));
		item.appendChild(imgElement);
		return item;
	}

	// Если картинка одна — выводим её, подпись и выходим
	if (count === 1) {
		const state = { slides: originalSlides, getIndex: () => 0, step: () => {} };
		track.appendChild(createSlideItem(originalSlides[0]));
		slideshow.prepend(track);
		updateCaption(0);
		if (captionEl.textContent) slideshow.appendChild(captionEl);
		return;
	}

	// 1. Клон ПОСЛЕДНЕГО слайда в начало
	const lastClone = originalSlides[count - 1].cloneNode(true);
	track.appendChild(createSlideItem(lastClone));

	// 2. Все ОРИГИНАЛЬНЫЕ слайды
	originalSlides.forEach((img) => {
		track.appendChild(createSlideItem(img));
	});

	// 3. Клон ПЕРВОГО слайда в конец
	const firstClone = originalSlides[0].cloneNode(true);
	track.appendChild(createSlideItem(firstClone));

	slideshow.prepend(track);

	let trackIndex = 1;
	let isTransitioning = false;
	let autoplayTimer = null;
	let isHovered = false;
	let dots = [];

	// Начальная позиция и подпись первого слайда
	track.style.transition = 'none';
	track.style.transform = `translateX(-${trackIndex * 100}%)`;
	updateCaption(0);

	function getRealIndex() {
		if (trackIndex === 0) return count - 1;
		if (trackIndex === count + 1) return 0;
		return trackIndex - 1;
	}

	function updateUI() {
		const activeReal = getRealIndex();
		dots.forEach((dot, idx) => {
			dot.classList.toggle('active', idx === activeReal);
		});
		updateCaption(activeReal);
	}

	function moveToTrackIndex(newTrackIndex) {
		if (isTransitioning) return;
		isTransitioning = true;
		trackIndex = newTrackIndex;

		track.style.transition = '';
		track.style.transform = `translateX(-${trackIndex * 100}%)`;
		updateUI();
	}

	track.addEventListener('transitionend', () => {
		isTransitioning = false;
		if (trackIndex === 0) {
			track.style.transition = 'none';
			trackIndex = count;
			track.style.transform = `translateX(-${trackIndex * 100}%)`;
		} else if (trackIndex === count + 1) {
			track.style.transition = 'none';
			trackIndex = 1;
			track.style.transform = `translateX(-${trackIndex * 100}%)`;
		}
	});

	const state = {
		slides: originalSlides,
		getIndex: getRealIndex,
		step: (delta) => {
			moveToTrackIndex(trackIndex + delta);
		}
	};

	const prevBtn = document.createElement('button');
	prevBtn.className = 'slide-btn prev';
	prevBtn.innerHTML = '❮';
	prevBtn.setAttribute('aria-label', 'Previous slide');

	const nextBtn = document.createElement('button');
	nextBtn.className = 'slide-btn next';
	nextBtn.innerHTML = '❯';
	nextBtn.setAttribute('aria-label', 'Next slide');

	const dotsContainer = document.createElement('div');
	dotsContainer.className = 'slide-dots';

	dots = originalSlides.map((_, idx) => {
		const dot = document.createElement('span');
		dot.className = idx === 0 ? 'dot active' : 'dot';
		dot.addEventListener('click', () => {
			if (isTransitioning) return;
			moveToTrackIndex(idx + 1);
			resetAutoplay();
		});
		dotsContainer.appendChild(dot);
		return dot;
	});

	prevBtn.addEventListener('click', () => {
		moveToTrackIndex(trackIndex - 1);
		resetAutoplay();
	});

	nextBtn.addEventListener('click', () => {
		moveToTrackIndex(trackIndex + 1);
		resetAutoplay();
	});

	function startAutoplay() {
		stopAutoplay();
		autoplayTimer = setInterval(() => {
			if (!isHovered && !lightbox.classList.contains('open') && !document.hidden) {
				moveToTrackIndex(trackIndex + 1);
			}
		}, AUTOPLAY_DELAY);
	}

	function stopAutoplay() {
		if (autoplayTimer) clearInterval(autoplayTimer);
	}

	function resetAutoplay() {
		startAutoplay();
	}

	slideshow.addEventListener('mouseenter', () => { isHovered = true; });
	slideshow.addEventListener('mouseleave', () => { isHovered = false; });

	let touchStartX = 0;
	let touchEndX = 0;
	slideshow.addEventListener('touchstart', (e) => {
		touchStartX = e.changedTouches[0].screenX;
		stopAutoplay();
	}, { passive: true });
	slideshow.addEventListener('touchend', (e) => {
		touchEndX = e.changedTouches[0].screenX;
		const diff = touchStartX - touchEndX;
		if (Math.abs(diff) > 40) {
			moveToTrackIndex(trackIndex + (diff > 0 ? 1 : -1));
		}
		startAutoplay();
	}, { passive: true });
	  
	slideshow.appendChild(prevBtn);
	slideshow.appendChild(nextBtn);
	slideshow.appendChild(captionEl);
	slideshow.appendChild(dotsContainer);
	startAutoplay();
});

// =========================================
// 3. ВЕРТИКАЛЬНОЕ ПАРАЛЛАКС-ПЕРЕКЛЮЧЕНИЕ КАРТОЧЕК
// =========================================
function initCardDeck() {
	const grid = document.querySelector('.grid');
	const header = document.querySelector('header');
	const programCards = Array.from(document.querySelectorAll('.grid .card'));
	
	if (!grid || programCards.length === 0) return;

	// Превращаем header в первый вводный слайд внутри .grid
	const slides = [];
	if (header) {
		header.classList.add('hero-slide');
		const ctaBtn = document.createElement('button');
		ctaBtn.className = 'hero-cta';
		ctaBtn.innerHTML = 'Explore Software <span>▼</span>';
		ctaBtn.addEventListener('click', () => goToCard(1));
		header.appendChild(ctaBtn);
		
		const supportNote = document.createElement('h5');
		supportNote.className = 'card-note'; //'hero-support';
		supportNote.innerHTML = 'For support or feedback, please contact us: <a href="https://azesm904.webnode.ru/kontakty/" target="_blank" rel="noopener noreferrer">Email: azesm904@gmail.com</a>';
		header.appendChild(supportNote);
		
		grid.prepend(header);
		slides.push(header);
	}
	slides.push(...programCards);

	let currentIndex = 0;
	let isAnimating = false;
	const COOLDOWN = 650;

	// Создаем боковую панель навигации со счётчиком
	const nav = document.createElement('nav');
	nav.className = 'card-nav';
	nav.setAttribute('aria-label', 'Software navigation');

	const counterEl = document.createElement('div');
	counterEl.className = 'card-nav-counter';
	counterEl.textContent = `1 / ${slides.length}`;
	nav.appendChild(counterEl);

	const navDots = slides.map((slide, idx) => {
		const titleEl = slide.querySelector('h1, h2');
		const title = titleEl ? titleEl.textContent : `Slide ${idx + 1}`;
		const dot = document.createElement('button');
		dot.className = 'card-nav-dot';
		dot.title = title;
		dot.setAttribute('aria-label', title);
		dot.addEventListener('click', () => goToCard(idx));
		nav.appendChild(dot);
		return dot;
	});

	const nextArrowBtn = document.createElement('button');
	nextArrowBtn.className = 'card-nav-next';
	nextArrowBtn.innerHTML = '▼';
	nextArrowBtn.title = 'Next program';
	nextArrowBtn.setAttribute('aria-label', 'Next program');
	nextArrowBtn.addEventListener('click', () => goToCard(currentIndex + 1));
	nav.appendChild(nextArrowBtn);

	document.body.appendChild(nav);

	function updateCards() {
		slides.forEach((card, idx) => {
			card.classList.remove('is-prev', 'is-active', 'is-next');
			if (idx === currentIndex) {
				card.classList.add('is-active');
				card.scrollTop = 0;
			} else if (idx < currentIndex) {
				card.classList.add('is-prev');
			} else {
				card.classList.add('is-next');
			}
		});

		navDots.forEach((dot, idx) => {
			dot.classList.toggle('active', idx === currentIndex);
		});

		// Обновляем счётчик и состояние стрелки
		counterEl.textContent = `${currentIndex + 1} / ${slides.length}`;
		nextArrowBtn.classList.toggle('is-end', currentIndex === slides.length - 1);
	}

	function goToCard(nextIndex) {
		if (isAnimating || nextIndex < 0 || nextIndex >= slides.length || nextIndex === currentIndex) {
			return;
		}
		isAnimating = true;
		currentIndex = nextIndex;
		updateCards();
		setTimeout(() => { isAnimating = false; }, COOLDOWN);
	}

	// Переключение колесиком мыши (с учетом масштабирования экрана)
	window.addEventListener('wheel', (e) => {
		if (lightbox && lightbox.classList.contains('open')) return;
		if (Math.abs(e.deltaY) < 15) return;

		const activeCard = slides[currentIndex];
		const atTop = activeCard.scrollTop <= 2;
		const atBottom = (activeCard.scrollTop + activeCard.clientHeight) >= (activeCard.scrollHeight - 4);

		if (e.deltaY > 0 && atBottom) {
			goToCard(currentIndex + 1);
		} else if (e.deltaY < 0 && atTop) {
			goToCard(currentIndex - 1);
		}
	}, { passive: true });

	// Переключение стрелками Вверх/Вниз и PageUp/PageDown
	document.addEventListener('keydown', (e) => {
		if (lightbox && lightbox.classList.contains('open')) return;
		if (e.key === 'ArrowDown' || e.key === 'PageDown') {
			e.preventDefault();
			goToCard(currentIndex + 1);
		} else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
			e.preventDefault();
			goToCard(currentIndex - 1);
		}
	});

	// Вертикальный свайп для сенсорных экранов
	let touchStartY = 0;
	let touchStartX = 0;
	document.addEventListener('touchstart', (e) => {
		if (lightbox && lightbox.classList.contains('open')) return;
		touchStartY = e.changedTouches[0].screenY;
		touchStartX = e.changedTouches[0].screenX;
	}, { passive: true });

	document.addEventListener('touchend', (e) => {
		if (lightbox && lightbox.classList.contains('open')) return;
		const diffY = touchStartY - e.changedTouches[0].screenY;
		const diffX = touchStartX - e.changedTouches[0].screenX;

		if (Math.abs(diffY) > 50 && Math.abs(diffY) > Math.abs(diffX)) {
			const activeCard = slides[currentIndex];
			const atTop = activeCard.scrollTop <= 2;
			const atBottom = (activeCard.scrollTop + activeCard.clientHeight) >= (activeCard.scrollHeight - 4);

			if (diffY > 0 && atBottom) goToCard(currentIndex + 1);
			//if (diffY < 0 && atTop) goToCard(currentIndex - 1);
			if (diffY < 0 && atTop) {
				if (currentIndex === 0 && diffY < -110) {
					location.reload(); // Обновляем страницу при уверенном свайпе вниз на первом слайде
				} else {
					goToCard(currentIndex - 1);
				}
			}
		}
	}, { passive: true });

	updateCards();
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', initCardDeck);
} else {
	initCardDeck();
}

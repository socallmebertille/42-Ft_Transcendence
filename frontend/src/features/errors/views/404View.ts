import '../../../styles/views/404.css'
import { getSelectedLanguage, TRANSLATIONS } from '@/features/translations/translations'

const container = document.getElementById("particles-container");

if (container) {
	for (let i = 1; i <= 20; i++) {
		const p = document.createElement("div");
		p.classList.add("particle");
		container.appendChild(p);
	}
}

export function renderNotFound(): string{
	return `
		<div class="not-found-container">
			<div class="tron-grid">
			<div class="grid-lines horizontal"></div>
			<div class="grid-lines vertical"></div>
		</div>
		<div id="particles-container" class="particles"></div>
		<div class="error-content">
			<div class="error-code">
				<span class="glitch" data-text="${TRANSLATIONS[getSelectedLanguage()].error_404.code}">${TRANSLATIONS[getSelectedLanguage()].error_404.code}</span>
			</div>
		<div class="error-messages">
			<h2 class="error-title">${TRANSLATIONS[getSelectedLanguage()].error_404.title}</h2>
			<p class="error-subtitle">${TRANSLATIONS[getSelectedLanguage()].error_404.subtitle}</p>
		</div>
		<div class="action-buttons">
			<a href="/" class="btn-home btn-text" data-link>${TRANSLATIONS[getSelectedLanguage()].error_404.back_home}</a>
		</div>
		<div class="scanlines"></div>
		</div>
	</div>
	`
}

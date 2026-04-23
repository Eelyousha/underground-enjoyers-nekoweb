function parseJsonc(text) {
	const stripped = text
		.replace(/\/\*[\s\S]*?\*\//g, "")
		.replace(/(?<!:)\/\/[^\n]*/g, "");
	return JSON.parse(stripped);
}

function escapeHtml(s) {
	return s
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function createWindowCard(participant) {
	const name = escapeHtml(participant.name);
	const url = escapeHtml(participant.url);

	return `
		<div class="window">
			<div class="window-titlebar">
				<span class="window-title-text">${name}</span>
				<div class="window-controls">
					<span class="window-btn">_</span>
					<span class="window-btn">&times;</span>
				</div>
			</div>
			<div class="window-body">
				<iframe
					src="${url}"
					title="${name}'s site"
					sandbox="allow-scripts allow-same-origin"
					tabindex="-1"
				></iframe>
				<a
					href="${url}"
					class="window-preview-link"
					target="_blank"
					rel="noopener noreferrer"
					title="Visit ${name}'s site"
					tabindex="-1"
				></a>
				<div class="window-fallback">
					<span class="window-fallback-label">preview unavailable</span>
					<span class="window-fallback-name">${name}</span>
				</div>
			</div>
			<div class="window-footer">
				<a
					href="${url}"
					class="visit-link"
					target="_blank"
					rel="noopener noreferrer"
				>[ visit ]</a>
			</div>
		</div>
	`;
}

function attachIframeErrorHandler(windowEl) {
	const iframe = windowEl.querySelector("iframe");
	const fallback = windowEl.querySelector(".window-fallback");

	iframe.addEventListener("error", () => {
		iframe.style.display = "none";
		fallback.classList.add("active");
	});
}

async function init() {
	const grid = document.getElementById("catalog-grid");
	grid.innerHTML = '<p class="catalog-message">loading...</p>';

	let data;
	try {
		const response = await fetch("participants.jsonc");
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const text = await response.text();
		data = parseJsonc(text);
	} catch (err) {
		grid.innerHTML = `<p class="catalog-message">could not load participants.<br>${escapeHtml(err.message)}</p>`;
		return;
	}

	const participants = data.participants;
	if (!participants || participants.length === 0) {
		grid.innerHTML = '<p class="catalog-message">no participants yet.</p>';
		return;
	}

	grid.innerHTML = participants.map(createWindowCard).join("");
	grid.querySelectorAll(".window").forEach(attachIframeErrorHandler);
}

function initTitleFlicker() {
	const title = document.querySelector(".site-title");
	if (!title) return;

	const chars = title.textContent.split("").map(ch => {
		const span = document.createElement("span");
		span.textContent = ch;
		if (ch.trim()) span.classList.add("title-char");
		return span;
	});

	title.textContent = "";
	chars.forEach(s => title.appendChild(s));

	const flickerable = chars.filter(s => s.classList.contains("title-char"));

	function scheduleFlicker() {
		const count = Math.random() < 0.3 ? 2 : 1;
		const targets = [...flickerable]
			.sort(() => Math.random() - 0.5)
			.slice(0, count);

		targets.forEach(span => {
			span.classList.add("is-flickering");
			span.addEventListener("animationend", () => {
				span.classList.remove("is-flickering");
			}, { once: true });
		});

		setTimeout(scheduleFlicker, 800 + Math.random() * 3500);
	}

	setTimeout(scheduleFlicker, 1000 + Math.random() * 2000);
}

function initRain() {
	const canvas = document.createElement("canvas");
	canvas.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9998;";
	document.body.appendChild(canvas);

	const ctx = canvas.getContext("2d");

	function resize() {
		canvas.width = window.innerWidth;
		canvas.height = window.innerHeight;
	}
	resize();
	window.addEventListener("resize", resize);

	const drops = Array.from({ length: 120 }, () => ({
		x: Math.random() * window.innerWidth,
		y: Math.random() * window.innerHeight,
		speed: 6 + Math.random() * 10,
		length: 12 + Math.random() * 18,
		opacity: 0.06 + Math.random() * 0.18,
	}));

	const angle = 0.18; // slight diagonal, radians

	function draw() {
		ctx.clearRect(0, 0, canvas.width, canvas.height);

		drops.forEach(drop => {
			const dx = Math.sin(angle) * drop.length;
			const dy = Math.cos(angle) * drop.length;

			ctx.beginPath();
			ctx.moveTo(drop.x, drop.y);
			ctx.lineTo(drop.x + dx, drop.y + dy);
			ctx.strokeStyle = `rgba(180, 155, 220, ${drop.opacity})`;
			ctx.lineWidth = 0.7;
			ctx.stroke();

			drop.x += Math.sin(angle) * drop.speed;
			drop.y += Math.cos(angle) * drop.speed;

			if (drop.y > canvas.height + drop.length) {
				drop.y = -drop.length;
				drop.x = Math.random() * canvas.width;
			}
			if (drop.x > canvas.width + drop.length) {
				drop.x = -drop.length;
			}
		});

		requestAnimationFrame(draw);
	}

	draw();
}

document.addEventListener("DOMContentLoaded", () => {
	init();
	initTitleFlicker();
	initRain();
});

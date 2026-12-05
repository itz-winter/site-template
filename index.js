(function () {
	"use strict";
	const dialogues = [
		"Example dialogue 1",
		"Example dialogue 2",
		"Example dialogue 3",
		"Example dialogue 4",
		"Example dialogue 5",
		"Who created these dialogues?",
		"Dang, these dialogues are so unoriginal."
	];

	let currentDialogue = document.querySelector(".speechbubble-content",).innerText;
	const pageDollImage = document.querySelector(".page-doll-image");
	pageDollImage.addEventListener("click", () => {
		currentDialogue = document.querySelector(".speechbubble-content").innerText;
		let randomDialogue =
			dialogues[Math.floor(Math.random() * dialogues.length)];
		if (randomDialogue === currentDialogue);
		{
			randomDialogue = dialogues[Math.floor(Math.random() * dialogues.length)];
		}
		speechbubble.show(randomDialogue, {
			tail: true,
			holdDuration: 2,
			fadeInAndOut: true,
			stayOnHover: true,
			fadeInDuration: 0.5,
			fadeOutDuration: 0.5,
		});
	});

	// speech bubble connector thingy
	const connector = document.createElement("div");
	connector.classList.add("speechbubble-connector");
	connector.style.position = "absolute";
	connector.style.width = "0";
	connector.style.height = "0";
	connector.style.borderLeft = "10px solid transparent";
	connector.style.borderRight = "10px solid transparent";
	connector.style.borderTop = "10px solid #8676ff4b";
	connector.style.bottom = "-10px";
	connector.style.left = "calc(50% - 10px)";
	document.querySelector(".speechbubble").appendChild(connector);

	// speechbubble
	const speechbubble = {
		show: function (text, options) {
			const bubble = document.querySelector(".speechbubble");
			const content = document.querySelector(".speechbubble-content");
			content.textContent = text;
			bubble.style.display = "flex";
			if (options.fadeInAndOut) {
				bubble.style.opacity = 0;
				let fadeInDuration = options.fadeInDuration || 0.5;
				let fadeOutDuration = options.fadeOutDuration || 0.5;
				let holdDuration = options.holdDuration || 2;
				let fadeInStartTime = performance.now();
				let fadingIn = true;
				let fadingOut = false;

				function animate() {
					const currentTime = performance.now();
					if (fadingIn) {
						const elapsedTime = currentTime - fadeInStartTime;
						bubble.style.opacity = Math.min(
							elapsedTime / (fadeInDuration * 1000),
							1,
						);
						if (elapsedTime >= fadeInDuration * 1000) {
							fadingIn = false;
							setTimeout(() => {
								fadingOut = true;
								fadeOutStartTime = performance.now();
							}, holdDuration * 1000);
						}
					} else if (fadingOut) {
						const elapsedTime = currentTime - fadeOutStartTime;
						bubble.style.opacity = Math.max(
							1 - elapsedTime / (fadeOutDuration * 1000),
							0,
						);
						if (elapsedTime >= fadeOutDuration * 1000) {
							fadingOut = false;
							bubble.style.display = "none";
						}
					}
					if (fadingIn || fadingOut) {
						requestAnimationFrame(animate);
					}
				}
				requestAnimationFrame(animate);
			}
		},
	};
	function buildSidebar(activeSlug) {
		const aside = document.querySelector(".sidebar");
		if (!aside) return;

		const title = document.createElement("div");
		title.className = "sidebar-group-title";
		title.textContent = "Documentation";
		aside.appendChild(title);

		NAV.forEach(function (page) {
			const a = document.createElement("a");
			a.href = page.href;
			a.textContent = page.title;
			if (page.slug === activeSlug) a.classList.add("active");
			aside.appendChild(a);
		});
	}

	function buildPageNav(activeSlug) {
		const nav = document.querySelector(".page-nav");
		if (!nav) return;
		const idx = NAV.findIndex(function (p) {
			return p.slug === activeSlug;
		});
		if (idx === -1) return;
		const prev = NAV[idx - 1];
		const next = NAV[idx + 1];
		if (prev) {
			const a = document.createElement("a");
			a.className = "btn-nav prev";
			a.href = prev.href;
			a.innerHTML = "&#8592; " + prev.title;
			nav.appendChild(a);
		}
		if (next) {
			const a = document.createElement("a");
			a.className = "btn-nav next";
			a.href = next.href;
			a.innerHTML = next.title + " &#8594;";
			nav.appendChild(a);
		}
	}

	function initMobileToggle() {
		const toggle = document.querySelector(".sidebar-toggle");
		const sidebar = document.querySelector(".sidebar");
		const backdrop = document.querySelector(".sidebar-backdrop");
		if (!toggle || !sidebar) return;
		function close() {
			sidebar.classList.remove("open");
			if (backdrop) backdrop.classList.remove("open");
		}
		toggle.addEventListener("click", function () {
			const open = sidebar.classList.toggle("open");
			if (backdrop) backdrop.classList.toggle("open", open);
		});
		if (backdrop) backdrop.addEventListener("click", close);
		document.addEventListener("keydown", function (e) {
			if (e.key === "Escape") close();
		});
	}

	function initSearch() {
		const header = document.querySelector(".site-header");
		if (!header) return;

		const wrapper = document.createElement("div");
		wrapper.className = "site-search";

		const input = document.createElement("input");
		input.type = "search";
		input.className = "site-search-input";
		input.placeholder = "Search docs…";
		input.setAttribute("aria-label", "Search documentation");
		input.setAttribute("autocomplete", "off");

		const dropdown = document.createElement("div");
		dropdown.className = "site-search-dropdown";

		wrapper.appendChild(input);
		wrapper.appendChild(dropdown);
		header.appendChild(wrapper);

		var index = null;
		var currentResults = [];
		var focusedIdx = -1;
		var suppressDropdown = false;

		// Determine path prefix to reach site root from current page
		var depth = (window.location.pathname.match(/\//g) || []).length - 1;
		// For ammonitedocs all pages are at the root so prefix is empty
		var prefix = "";

		fetch(prefix + "search-index.json")
			.then(function (r) {
				return r.json();
			})
			.then(function (data) {
				index = data;
			})
			.catch(function () {
				index = [];
			});

		function query(q) {
			if (!index) return [];
			var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
			var scored = [];
			for (var i = 0; i < index.length; i++) {
				var item = index[i];
				var haystack = (
					item.title +
					" " +
					item.section +
					" " +
					item.snippet
				).toLowerCase();
				var score = 0;
				for (var t = 0; t < terms.length; t++) {
					var term = terms[t];
					if (item.title.toLowerCase().includes(term)) score += 10;
					if (item.section.toLowerCase().includes(term)) score += 3;
					if (item.snippet.toLowerCase().includes(term)) score += 1;
				}
				if (score > 0) scored.push({ item: item, score: score });
			}
			scored.sort(function (a, b) {
				return b.score - a.score;
			});
			return scored.slice(0, 8).map(function (s) {
				return s.item;
			});
		}

		function esc(s) {
			return s
				.replace(/&/g, "&amp;")
				.replace(/</g, "&lt;")
				.replace(/>/g, "&gt;");
		}

		function highlight(text, terms) {
			var out = esc(text);
			terms.forEach(function (t) {
				if (!t) return;
				out = out.replace(
					new RegExp(
						"(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")",
						"gi",
					),
					'<mark style="background:var(--brand-primary);color:#000;border-radius:2px;padding:0 2px">$1</mark>',
				);
			});
			return out;
		}

		function renderResults(results, terms) {
			currentResults = results;
			focusedIdx = -1;
			dropdown.innerHTML = "";
			if (results.length === 0) {
				var empty = document.createElement("div");
				empty.className = "search-empty";
				empty.textContent = "No results found";
				dropdown.appendChild(empty);
			} else {
				results.forEach(function (item) {
					var a = document.createElement("a");
					a.className = "search-result";
					a.href = item.href;
					var sectionHtml = item.section
						? '<span class="search-result-section">' +
							esc(item.section) +
							"</span>"
						: "";
					var snippetHtml = item.snippet
						? '<span class="search-result-snippet">' +
							highlight(item.snippet.slice(0, 120), terms) +
							"</span>"
						: "";
					a.innerHTML =
						'<span class="search-result-title">' +
						highlight(item.title, terms) +
						"</span>" +
						sectionHtml +
						snippetHtml;
					a.addEventListener("mousedown", function (e) {
						e.preventDefault();
						window.location.href = item.href;
					});
					dropdown.appendChild(a);
				});
			}
			dropdown.classList.add("open");
		}

		function hideDropdown() {
			dropdown.classList.remove("open");
			focusedIdx = -1;
			dropdown.querySelectorAll(".search-result").forEach(function (el) {
				el.classList.remove("focused");
			});
		}

		function updateFocus() {
			var els = dropdown.querySelectorAll(".search-result");
			els.forEach(function (el, i) {
				el.classList.toggle("focused", i === focusedIdx);
			});
			if (focusedIdx >= 0 && els[focusedIdx])
				els[focusedIdx].scrollIntoView({ block: "nearest" });
		}

		function runSearch() {
			var q = input.value.trim();
			if (!q) {
				hideDropdown();
				return;
			}
			var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
			var results = query(q);
			renderResults(results, terms);
		}

		input.addEventListener("input", function () {
			suppressDropdown = false;
			runSearch();
		});
		input.addEventListener("focus", function () {
			if (!suppressDropdown && input.value.trim()) runSearch();
		});
		input.addEventListener("blur", function () {
			setTimeout(hideDropdown, 150);
		});

		input.addEventListener("keydown", function (e) {
			var els = dropdown.querySelectorAll(".search-result");
			if (e.key === "Escape") {
				suppressDropdown = true;
				hideDropdown();
				input.blur();
				return;
			}
			if (e.key === "ArrowDown") {
				e.preventDefault();
				suppressDropdown = false;
				if (!dropdown.classList.contains("open") && input.value.trim())
					runSearch();
				if (els.length) {
					focusedIdx = Math.min(focusedIdx + 1, els.length - 1);
					updateFocus();
				}
				return;
			}
			if (e.key === "ArrowUp") {
				e.preventDefault();
				if (els.length) {
					focusedIdx = Math.max(focusedIdx - 1, 0);
					updateFocus();
				}
				return;
			}
			if (e.key === "Enter") {
				e.preventDefault();
				var target =
					focusedIdx >= 0 ? currentResults[focusedIdx] : currentResults[0];
				if (target) window.location.href = target.href;
				return;
			}
		});

		document.addEventListener("click", function (e) {
			if (!wrapper.contains(e.target)) hideDropdown();
		});
	}

	window.AmDoc = {
		init: function (activeSlug) {
			buildSidebar(activeSlug);
			buildPageNav(activeSlug);
			initMobileToggle();
			initSearch();
		},
	};
})();

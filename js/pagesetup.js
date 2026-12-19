const TWO_PI = 2 * Math.PI;
const LOGICAL_SIZE = 360;
const MAP_RADIUS = 90;

// Sample starter stars so the sky map is populated immediately
let starsList = [
	new Star("Sirius", degToRad(101.287), degToRad(-16.716), -1.46),
	new Star("Vega", degToRad(279.234), degToRad(38.784), 0.03),
	new Star("Polaris", degToRad(37.954), degToRad(89.264), 1.98),
	new Star("Altair", degToRad(297.696), degToRad(8.868), 0.77),
	new Star("Betelgeuse", degToRad(88.793), degToRad(7.407), 0.42),
	new Star("Deneb", degToRad(310.358), degToRad(45.280), 1.25)
];

const drawingCanvas = document.getElementById("drawingCanvas");
const deletePopup = document.getElementById("deletePopup");
const popupStarName = document.getElementById("popupStarName");
const popupStarAlt = document.getElementById("popupStarAlt");
const popupStarAz = document.getElementById("popupStarAz");
const starStatus = document.getElementById("starStatus");

let selectedDot = null;
let selectedStarObj = null;


// ================================================== STAR MAP ==================================================

// Position compass labels around the circular border
document.querySelectorAll(".compass-label").forEach((el) => {
	const deg = parseFloat(el.dataset.angle);
	const radiusPct = parseFloat(el.dataset.radius);
	const rad = degToRad(deg);
	const x = 50 + radiusPct * Math.cos(rad);
	const y = 50 + radiusPct * Math.sin(rad);
	el.style.left = `${x}%`;
	el.style.top = `${y}%`;
});

function getScaleFactor() {
	return drawingCanvas.clientWidth / LOGICAL_SIZE;
}

function drawCenter() {
	const scale = getScaleFactor();
	const dot = document.createElement("div");
	dot.className = "center-dot";
	dot.style.width = `${4 * scale}px`;
	dot.style.height = `${4 * scale}px`;
	dot.style.left = `${178 * scale}px`;
	dot.style.top = `${178 * scale}px`;
	drawingCanvas.appendChild(dot);
}

// ============================== GET TIME & PLACE ==============================

function readObserverInputs() {
	const d = parseFloat(document.getElementById("daysBox").value);
	const localH = parseFloat(document.getElementById("hoursBox").value);
	let lat = parseFloat(document.getElementById("latBox").value);
	let lon = parseFloat(document.getElementById("lonBox").value);

	if ([d, localH, lat, lon].some(Number.isNaN)) return null;

	if (document.getElementById("latUnits").value === "Degrees") lat = degToRad(lat);
	if (document.getElementById("lonUnits").value === "Degrees") lon = degToRad(lon);

	const maxVis = parseFloat(document.getElementById("maxVisSlider").value);
	const diff = parseFloat(document.getElementById("diffSlider").value);
	const planetName = document.getElementById("planetSelect").value;
	const planet = planets[planetName];

	let GST = 0;
	if (planet) {
		const utcH = planet.calcUtcH(localH, lon);
		GST = planet.calcGST(d, utcH);
	}

	return { d, localH, lat, lon, maxVis, diff, GST };
}

// ============================== STAR INFO POPUPS ==============================

function closePopup() {
	if (selectedDot) {
		selectedDot.classList.remove("selected");
		selectedDot = null;
	}
	selectedStarObj = null;
	deletePopup.classList.remove("open");
}

function showPopupForStar(dotEl, starObj) {
	const rect = dotEl.getBoundingClientRect();
	popupStarName.textContent = `Name: ${starObj.name}`;
	popupStarAlt.textContent = `Altitude: ${radToDeg(starObj.alt).toFixed(2)}°`;
	popupStarAz.textContent = `Azimuth: ${radToDeg(starObj.az).toFixed(2)}°`;

	deletePopup.style.left = `${Math.round(rect.left)}px`;
	deletePopup.style.top = `${Math.round(rect.bottom + 4)}px`;
	deletePopup.classList.add("open");
}

// ============================== DRAW STARS ON MAP ==============================

function drawStar(newStar, dispAll, env) {
	if (newStar.mag > env.maxVis) return false;

	const denom = Math.max(0.1, env.maxVis - (-1.5));
	const ratio = Math.max(0, (env.maxVis - newStar.mag) / denom);
	const logicalSize = Math.max(1.2, env.maxVis * Math.pow(ratio, env.diff));

	newStar.calcPos1(env.GST, env.lon, env.lat);

	if (newStar.isVisible) {
		newStar.calcPos2(env.lat);
		const [sx, sy] = newStar.coordinates;
		const scale = getScaleFactor();
		const pxSize = Math.max(3, logicalSize * scale * 1.6);

		const leftLogical = sx + 180 - (logicalSize / 2);
		const topLogical = sy + 180 - (logicalSize / 2);

		const dot = document.createElement("button");
		dot.type = "button";
		dot.className = "star-dot";
		dot.style.width = `${pxSize}px`;
		dot.style.height = `${pxSize}px`;
		dot.style.left = `${leftLogical * scale}px`;
		dot.style.top = `${topLogical * scale}px`;
		dot.title = `${newStar.name} (mag ${newStar.mag})`;

		dot.addEventListener("click", (e) => {
			e.stopPropagation();
			if (selectedDot && selectedDot !== dot) {
				selectedDot.classList.remove("selected");
			}
			selectedDot = dot;
			selectedStarObj = newStar;
			dot.classList.add("selected");
			showPopupForStar(dot, newStar);
		});

		drawingCanvas.appendChild(dot);
		return true;
	}

	if (!dispAll) {
		starStatus.textContent = "Star is not visible at the date and time entered, but has been added.";
	}
	return false;
}

function displayAllStars() {
	const env = readObserverInputs();
	if (!env) return;

	drawingCanvas.innerHTML = "";
	closePopup();
	drawCenter();

	for (const star of starsList) {
		drawStar(star, true, env);
	}
}


// ================================================== LEFT SIDEBAR ==================================================

function updateSliderLabels() {
	document.getElementById("maxVisVal").textContent = `(${document.getElementById("maxVisSlider").value})`;
	document.getElementById("diffVal").textContent = `(${document.getElementById("diffSlider").value})`;
}


// ================================================== EVENT LISTENERS ==================================================

document.getElementById("updatePlaceTimeBtn").addEventListener("click", () => {
	starStatus.textContent = "";
	displayAllStars();
});

document.getElementById("updateVisibilityBtn").addEventListener("click", () => {
	starStatus.textContent = "";
	displayAllStars();
});

document.getElementById("maxVisSlider").addEventListener("input", () => {
	updateSliderLabels();
	displayAllStars();
});

document.getElementById("diffSlider").addEventListener("input", () => {
	updateSliderLabels();
	displayAllStars();
});

document.getElementById("planetSelect").addEventListener("change", () => {
	starStatus.textContent = "";
	displayAllStars();
});

document.getElementById("addStarBtn").addEventListener("click", () => {
	const nameVal = document.getElementById("starNameBox").value;
	let ra = parseFloat(document.getElementById("raBox").value);
	let dec = parseFloat(document.getElementById("decBox").value);
	const mag = parseFloat(document.getElementById("magBox").value);

	if ([ra, dec, mag].some(Number.isNaN)) {
		starStatus.textContent = "Please enter valid numbers for RA, Declination, and Magnitude.";
		return;
	}

	if (document.getElementById("raUnits").value === "Degrees") ra = degToRad(ra);
	if (document.getElementById("decUnits").value === "Degrees") dec = degToRad(dec);

	const newStar = new Star(nameVal, ra, dec, mag);
	starsList.push(newStar);

	const env = readObserverInputs();
	if (!env) return;

	starStatus.textContent = "";
	const visible = drawStar(newStar, false, env);
	if (visible) {
		starStatus.textContent = `Added "${newStar.name}" to sky map.`;
	}
});

document.getElementById("deleteStarBtn").addEventListener("click", () => {
	if (selectedStarObj) {
		starsList = starsList.filter((s) => s !== selectedStarObj);
	}
	if (selectedDot && selectedDot.parentElement) {
		selectedDot.parentElement.removeChild(selectedDot);
	}
	closePopup();
});

drawingCanvas.addEventListener("click", () => {
	closePopup();
});

document.addEventListener("click", (e) => {
	if (!deletePopup.contains(e.target) && !e.target.classList.contains("star-dot")) {
		closePopup();
	}
});

window.addEventListener("resize", () => {
	displayAllStars();
});

// Initial render
updateSliderLabels();
displayAllStars();
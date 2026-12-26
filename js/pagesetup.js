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

const earthCal = [
			["January", 31],
			["February", 29],
			["March", 31],
			["April", 30],
			["May", 31],
			["June", 30],
			["July", 31],
			["August", 31],
			["September", 30],
			["October", 31],
			["November", 30],
			["December", 31]
		];
		
const fegardCal = [
			["Gormánuður", 24],
			["Ýlir", 24],
			["Mörsugur", 24],
			["Þorri", 24],
			["Góa", 24],
			["Einmánuður", 24],
			["Harpa", 24],
			["Skerpla", 24],
			["Sólmánuður", 24],
			["Heyannir", 24],
			["Tvímánuður", 24],
			["Haustmánuður", 24]
		];
		
// Planets matching Create_Planets() in MainWindow.xaml.cs
const planets = {
	"Fégarð": new ViewPlanet(288, 288, 24, 0, fegardCal, 519),
	"Earth": new ViewPlanet(365.2422, 365.2564, 24, 6.697375, earthCal, 2026)
};

const drawingCanvas = document.getElementById("drawingCanvas");
const starPopup = document.getElementById("starPopup");
const popupName = document.getElementById("popupName");
const popupAlt = document.getElementById("popupAlt");
const popupAz = document.getElementById("popupAz");
const starStatus = document.getElementById("starStatus");

const openAddStarBtn = document.getElementById("openAddStarBtn");
const addStarForm = document.getElementById("addStarForm");
const confirmAddStarBtn = document.getElementById("confirmAddStarBtn");
const cancelAddStarBtn = document.getElementById("cancelAddStarBtn");
const nameBox = document.getElementById("nameBox");
const raBox = document.getElementById("raBox");
const raUnits = document.getElementById("raUnits");
const decBox = document.getElementById("decBox");
const decUnits = document.getElementById("decUnits");
const magSlider = document.getElementById("magSlider");
const magVal = document.getElementById("magVal");

let selectedDot = null;
let selectedStarObj = null;
let isAddingStar = false;
let draftStar = null;

let planetName = document.getElementById("planetSelect").value;
let planet = planets[planetName];


// ============================== HELPERS ==============================

function degToRad(deg) {
	return deg * (Math.PI / 180);
}

function radToDeg(rad) {
	return rad * (180 / Math.PI);
}

function clamp(val, min, max) {
	return Math.max(min, Math.min(max, val));
}

function normalizeTwoPi(rad) {
	const twoPi = 2 * Math.PI;
	return ((rad % twoPi) + twoPi) % twoPi;
}

function normalizeSignedPi(rad) {
	const twoPi = 2 * Math.PI;
	let wrapped = ((rad + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
	if (wrapped === -Math.PI) wrapped = Math.PI;
	return wrapped;
}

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
	const d = parseFloat(document.getElementById("daySelect").value);
	const m = parseFloat(document.getElementById("monthSelect").value);
	const y = parseFloat(document.getElementById("yearBox").value);
	
	const t = document.getElementById("timeBox").value;
	let[h, mins] = t.split(":").map(Number);
	
	let lat = parseFloat(document.getElementById("latBox").value);
	let lon = parseFloat(document.getElementById("lonBox").value);

	if ([d, m, y, h, mins, lat, lon].some(Number.isNaN)) return null;
	
	const daysPastRef = calcDaysSinceRef(d, m, y);
	const hrsPastRef = h + (mins / 60);

	if (document.getElementById("latUnits").value === "Degrees") lat = degToRad(lat);
	if (document.getElementById("lonUnits").value === "Degrees") lon = degToRad(lon);

	const maxVis = parseFloat(document.getElementById("maxVisSlider").value);
	const sizeVar = parseFloat(document.getElementById("sizeVarSlider").value);

	const utcH = planet.calcUtcH(hrsPastRef, lon);
	const GST = planet.calcGST(daysPastRef, utcH);

	return { daysPastRef, hrsPastRef, lat, lon, maxVis, sizeVar, GST };
}

function calcDaysSinceRef(d, m, y) {
	let days = d - 1;
	let leap = true;
	
	if (planetName === "Earth") {
		const yrs = y - 2000;
		const leapYrs = Math.ceil(yrs / 4);
	
		leap = isLeap(y);
		
		days += (yrs * 365) + leapYrs;
	}
	
	for (let i = 0; i < 12; i++) {
		if (m === i) {
			return days;
		} else {
			days += planet.calendar[i][1]
			
			if (!leap && m === 2) {
				days -= 1
			}
		}
	}
	
	return days;
}

function isLeap(y) {
	if ((y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0)) {
		return true;
	} else {
		return false;
	}
}

// ============================== STAR INFO POPUPS ==============================

function showPopup(dotEl, starObj) {
	const rect = dotEl.getBoundingClientRect();
	popupName.textContent = `Name: ${starObj.name}`;
	popupAlt.textContent = `Altitude: ${radToDeg(starObj.alt).toFixed(2)}°`;
	popupAz.textContent = `Azimuth: ${radToDeg(starObj.az).toFixed(2)}°`;

	starPopup.style.left = `${Math.round(rect.left)}px`;
	starPopup.style.top = `${Math.round(rect.bottom + 4)}px`;
	starPopup.classList.add("open");
}

function closePopup() {
	if (selectedDot) {
		selectedDot.classList.remove("selected");
		selectedDot = null;
	}
	selectedStarObj = null;
	starPopup.classList.remove("open");
}

// ============================== DRAW STARS ON MAP ==============================

function drawStar(newStar, dispAll, env) {
	if (newStar.mag > env.maxVis) return false;

	const denom = Math.max(0.1, env.maxVis - (-1.5));
	const ratio = Math.max(0, (env.maxVis - newStar.mag) / denom);
	const logicalSize = Math.max(1.2, env.maxVis * Math.pow(ratio, env.sizeVar));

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
			showPopup(dot, newStar);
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
	
	renderDraftPreview();
}


// ================================================== LEFT SIDEBAR ==================================================

function updateSliderLabels() {
	document.getElementById("maxVisVal").textContent = `(${document.getElementById("maxVisSlider").value})`;
	document.getElementById("sizeVarVal").textContent = `(${document.getElementById("sizeVarSlider").value})`;
	magVal.textContent = `(${magSlider.value})`;
}


// ================================================== EVENT LISTENERS ==================================================

document.getElementById("placeTimeBtn").addEventListener("click", () => {
	starStatus.textContent = "";
	displayAllStars();
});

document.getElementById("visibilityBtn").addEventListener("click", () => {
	starStatus.textContent = "";
	displayAllStars();
});

document.getElementById("clearBtn").addEventListener("click", () => {
	starsList = [];
	displayAllStars();
});

document.getElementById("maxVisSlider").addEventListener("input", () => {
	updateSliderLabels();
	displayAllStars();
});

document.getElementById("sizeVarSlider").addEventListener("input", () => {
	updateSliderLabels();
	displayAllStars();
});

document.getElementById("planetSelect").addEventListener("change", () => {
	planetName = document.getElementById("planetSelect").value;
	planet = planets[planetName];
	yearBox.value = planet.currentYr;
	starStatus.textContent = "";
	displayAllStars();
});

openAddStarBtn.addEventListener("click", () => {
	enterAddStarMode();
});

cancelAddStarBtn.addEventListener("click", () => {
	exitAddStarMode();
	starStatus.textContent = "";
});

magSlider.addEventListener("input", () => {
	updateSliderLabels();
	renderDraftPreview();
});

nameBox.addEventListener("input", () => {
	if (draftStar) {
		const trimmed = nameBox.value.trim();
		draftStar.name = (!trimmed || trimmed === "-") ? "Unnamed" : trimmed;
	}
});

raBox.addEventListener("input", () => {
	if (!isAddingStar || !draftStar) return;
	const coords = readDraftRaDecInputs();
	if (coords) {
		draftStar.RA = coords.ra;
		draftStar.dec = coords.dec;
		renderDraftPreview();
	}
});

decBox.addEventListener("input", () => {
	if (!isAddingStar || !draftStar) return;
	const coords = readDraftRaDecInputs();
	if (coords) {
		draftStar.RA = coords.ra;
		draftStar.dec = coords.dec;
		renderDraftPreview();
	}
});

raUnits.addEventListener("change", () => {
	if (!draftStar) return;
	setRaDecInputs(draftStar.RA, draftStar.dec);
});

decUnits.addEventListener("change", () => {
	if (!draftStar) return;
	setRaDecInputs(draftStar.RA, draftStar.dec);
});

confirmAddStarBtn.addEventListener("click", () => {
	const coords = readDraftRaDecInputs();
	const mag = parseFloat(magSlider.value);

	if (!coords || Number.isNaN(mag)) {
		starStatus.textContent = "Please enter valid numbers for RA and Declination.";
		return;
	}

	const env = readObserverInputs();
	if (!env) {
		starStatus.textContent = "Please enter valid place and time values.";
		return;
	}

	const newStar = new Star(nameBox.value, coords.ra, coords.dec, mag);
	starsList.push(newStar);

	exitAddStarMode();
	displayAllStars();

	newStar.calcPos1(env.GST, env.lon, env.lat);
	starStatus.textContent = newStar.isVisible
		? `Added "${newStar.name}" to sky map.`
		: `Added "${newStar.name}" (not above horizon at current place and time).`;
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

drawingCanvas.addEventListener("click", (e) => {
	closePopup();

	if (!isAddingStar) return;

	const env = readObserverInputs();
	if (!env) {
		starStatus.textContent = "Please enter valid place and time values before picking a position.";
		return;
	}

	const rect = drawingCanvas.getBoundingClientRect();
	const scale = getScaleFactor();
	const pxX = e.clientX - rect.left;
	const pxY = e.clientY - rect.top;

	const sx = (pxX / scale) - 180;
	const sy = (pxY / scale) - 180;

	const { ra, dec } = screenToRaDec(sx, sy, env);
	setRaDecInputs(ra, dec);

	if (!draftStar) {
		draftStar = new Star(nameBox.value, ra, dec, parseFloat(magSlider.value));
	} else {
		draftStar.RA = ra;
		draftStar.dec = dec;
		draftStar.mag = parseFloat(magSlider.value);
	}

	renderDraftPreview();
});

document.addEventListener("click", (e) => {
	if (!starPopup.contains(e.target) && !e.target.classList.contains("star-dot")) {
		closePopup();
	}
});

window.addEventListener("resize", () => {
	displayAllStars();
});

// Initial render
yearBox.value = planet.currentYr;
updateSliderLabels();
displayAllStars();
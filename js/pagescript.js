const TWO_PI = 2 * Math.PI;
const LOGICAL_SIZE = 360;
const MAP_RADIUS = 90;

function degToRad(deg) {
	return deg * (Math.PI / 180);
}

function radToDeg(rad) {
	return rad * (180 / Math.PI);
}

// Planets matching Create_Planets() in MainWindow.xaml.cs
const planets = {
	"Fégarð": new ViewPlanet(288, 24, 0, "stars.csv"),
	"Earth": new ViewPlanet(365.2422, 24, 6.697375, "hyg_v42.csv")
};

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

function updateSliderLabels() {
	document.getElementById("maxVisVal").textContent = `(${document.getElementById("maxVisSlider").value})`;
	document.getElementById("diffVal").textContent = `(${document.getElementById("diffSlider").value})`;
}

function splitCsvLine(line) {
	const fields = [];
	let current = "";
	let inQuotes = false;

	for (let i = 0; i < line.length; i++) {
		const ch = line[i];
		if (ch === '"') {
			if (inQuotes && line[i + 1] === '"') {
				current += '"';
				i++;
			} else {
				inQuotes = !inQuotes;
			}
		} else if (ch === "," && !inQuotes) {
			fields.push(current.trim());
			current = "";
		} else {
			current += ch;
		}
	}

	fields.push(current.trim());
	return fields;
}

function findColumnIndex(headers, candidates) {
	const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
	for (const candidate of candidates) {
		const idx = normalized.indexOf(candidate);
		if (idx !== -1) return idx;
	}
	return -1;
}

function parseStarsCsv(text) {
	const lines = text
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line.length > 0);

	if (lines.length === 0) {
		return { added: [], skipped: 0, error: "The selected file is empty." };
	}

	const firstRow = splitCsvLine(lines[0]);
	const nameIdx = findColumnIndex(firstRow, ["name", "starname", "id", "proper"]);
	const raIdx = findColumnIndex(firstRow, ["ra", "rightascension", "rightascention"]);
	const decIdx = findColumnIndex(firstRow, ["declination", "dec", "de"]);
	const magIdx = findColumnIndex(firstRow, ["magnitude", "mag", "vmag"]);

	const hasHeader = raIdx !== -1 && decIdx !== -1 && magIdx !== -1;
	const colMap = hasHeader
		? { name: nameIdx, ra: raIdx, dec: decIdx, mag: magIdx }
		: { name: 0, ra: 1, dec: 2, mag: 3 };

	const startRow = hasHeader ? 1 : 0;
	const raIsDegrees = document.getElementById("raUnits").value === "Degrees";
	const decIsDegrees = document.getElementById("decUnits").value === "Degrees";

	const added = [];
	let skipped = 0;

	for (let i = startRow; i < lines.length; i++) {
		const cols = splitCsvLine(lines[i]);
		const rawName = colMap.name >= 0 ? (cols[colMap.name] ?? "") : "";
		const rawRa = parseFloat(cols[colMap.ra]);
		const rawDec = parseFloat(cols[colMap.dec]);
		const rawMag = parseFloat(cols[colMap.mag]);

		if ([rawRa, rawDec, rawMag].some(Number.isNaN)) {
			skipped++;
			continue;
		}

		const raRad = raIsDegrees ? degToRad(rawRa) : rawRa;
		const decRad = decIsDegrees ? degToRad(rawDec) : rawDec;

		added.push(new Star(rawName, raRad, decRad, rawMag));
	}

	return { added, skipped, error: null };
}

function escapeCsvField(value) {
	const str = String(value ?? "");
	if (/[",\r\n]/.test(str)) {
		return `"${str.replace(/"/g, '""')}"`;
	}
	return str;
}

function getShownStars(env) {
	return starsList.filter((star) => {
		if (star.mag > env.maxVis) return false;
		star.calcPos1(env.GST, env.lon, env.lat);
		return star.isVisible;
	});
}

function exportShownStarsToCsv() {
	const env = readObserverInputs();
	if (!env) {
		starStatus.textContent = "Please enter valid observer time, place, and visibility values before exporting.";
		return;
	}

	const shownStars = getShownStars(env);
	if (shownStars.length === 0) {
		starStatus.textContent = "No stars are currently shown on the map to export.";
		return;
	}

	const raIsDegrees = document.getElementById("raUnits").value === "Degrees";
	const decIsDegrees = document.getElementById("decUnits").value === "Degrees";

	const rows = [
		["name", "ra", "declination", "magnitude"].join(",")
	];

	for (const star of shownStars) {
		const raOut = raIsDegrees ? radToDeg(star.RA) : star.RA;
		const decOut = decIsDegrees ? radToDeg(star.dec) : star.dec;

		rows.push([
			escapeCsvField(star.name),
			escapeCsvField(Number(raOut.toFixed(6))),
			escapeCsvField(Number(decOut.toFixed(6))),
			escapeCsvField(star.mag)
		].join(","));
	}

	const blob = new Blob([rows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = "shown-stars.csv";
	document.body.appendChild(link);
	link.click();
	link.remove();
	URL.revokeObjectURL(url);

	starStatus.textContent = `Exported ${shownStars.length} shown star(s) to shown-stars.csv.`;
}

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

document.getElementById("csvFileInput").addEventListener("change", (e) => {
	const file = e.target.files && e.target.files[0];
	if (!file) return;

	const reader = new FileReader();
	reader.onload = () => {
		const result = parseStarsCsv(String(reader.result || ""));
		if (result.error) {
			starStatus.textContent = result.error;
			e.target.value = "";
			return;
		}

		starsList.push(...result.added);
		displayAllStars();

		const skipNote = result.skipped > 0 ? ` (${result.skipped} row(s) skipped)` : "";
		starStatus.textContent = `Imported ${result.added.length} star(s) from "${file.name}"${skipNote}.`;
		e.target.value = "";
	};

	reader.onerror = () => {
		starStatus.textContent = `Could not read "${file.name}".`;
		e.target.value = "";
	};

	reader.readAsText(file);
});

document.getElementById("exportStarsCsvBtn").addEventListener("click", exportShownStarsToCsv);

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
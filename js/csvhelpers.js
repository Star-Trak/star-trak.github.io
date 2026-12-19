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


// ================================================== EVENT LISTENERS ==================================================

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
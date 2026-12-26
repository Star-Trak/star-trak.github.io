document.getElementById("importInput").addEventListener("change", (e) => {
	
	const file = e.target.files[0];
	if (!file) return;

	const reader = new FileReader();
	reader.onload = (e) => {
		const result = parseCSV(e.target.result);
		if (result.error) {
			alert(result.error);
			return;
		}

		for (const [name, ra, dec, mag] of result.stars) {
			starsList.push(new Star(name, ra, dec, mag));
		}
		displayAllStars();
	};
	
	reader.onerror = () => {
		alert("Could not read file");
	};
	reader.readAsText(file);
	
});

function parseCSV(filetext) {
	if (typeof filetext !== "string" || !filetext.trim()) {
		return { error: "The selected CSV file is empty." };
	}

	const filerows = filetext
		.trim()
		.split(/\r?\n/)
		.filter((line) => line.trim() !== "");

	if (filerows.length < 2) {
		return { error: "CSV must include a header row and at least one star row." };
	}

	const stars = [];

	for (let i = 1; i < filerows.length; i++) {
		const cols = filerows[i].split(",");
		if (cols.length < 4) {
			return { error: `Row ${i + 1} is missing columns (expected Name, RA, Declination, Magnitude).` };
		}

		const name = cols[0].trim();
		const ra = Number(cols[1].trim());
		const dec = Number(cols[2].trim());
		const mag = Number(cols[3].trim());

		if ([ra, dec, mag].some(Number.isNaN)) {
			return { error: `Row ${i + 1} has invalid numeric values for RA, Declination, or Magnitude.` };
		}

		stars.push([name, ra, dec, mag]);
	}

	return { stars };
}
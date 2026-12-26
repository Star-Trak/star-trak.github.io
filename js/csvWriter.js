const exportBtn = document.getElementById("exportBtn");
const statusEl = document.getElementById("status");

let loadedFileName = "exported-stars.csv";

exportBtn.addEventListener("click", () => {
	const rows = getRows();

	const csvContent = serializeCSV(rows);
	const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);

	const link = document.createElement("a");
	link.href = url;
	link.download = loadedFileName;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
});

function getRows() {
	const rows = [];
	rows.push(["Name", "RA", "Declination", "Magnitude"]);
	
	for (let i = 0; i < starsList.length; i++) {
		rows.push([starsList[i].name, starsList[i].RA, starsList[i].dec, starsList[i].mag]);
	}
	
	return rows;
}

function escapeCSVField(value) {
	const str = String(value ?? "");
	if (/[",\r\n]/.test(str)) {
		return `"${str.replace(/"/g, '""')}"`;
	}
	return str;
}

function serializeCSV(rows) {
	return rows.map((row) => row.map(escapeCSVField).join(",")).join("\r\n");
}
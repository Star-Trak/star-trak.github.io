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
		
		for (let i = 0; i < result.length; i++) {
			starsList.push(new Star(result[i][0], result[i][1], result[i][2], result[i][3]));
		}
		displayAllStars();
	};
	
	reader.onerror = () => {
		alert("Could not read file");
	};
	reader.readAsText(file);
	
});

function parseCSV(filetext) {
	
	const filerows = filetext.trim().split('\n');
	const fileList = [];

	for (let i = 1; i < filerows.length; i++) {
		const filerow = filerows[i].split(',');
		const rowList = [];

		for (let j = 0; j < 4; j++) {
			if (j === 0) {
				rowList.push(filerow[j].trim());
			} else {
				rowList.push(parseFloat(filerow[j].trim()));
			}
		}
		fileList.push(rowList);
	}
	
	return fileList;
}

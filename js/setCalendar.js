// setCalendar.js
const monthSelect = document.getElementById("monthSelect");
const daySelect = document.getElementById("daySelect");
const planetSelect = document.getElementById("planetSelect");

let calList = planet.calendar;

function populateMonthDropdown(selectEl, calendarData) {
	if (!selectEl) return;
	const prev = Number(selectEl.value) || 0;
	selectEl.innerHTML = "";
	calendarData.forEach(([monthName], index) => {
		const option = document.createElement("option");
		option.value = index;
		option.textContent = monthName;
		selectEl.appendChild(option);
	});
	selectEl.value = String(Math.min(prev, Math.max(0, calendarData.length - 1)));
}

function updateDayDropdown(monthEl, dayEl, calendarData) {
	if (!monthEl || !dayEl || !calendarData.length) return;
	const selectedIndex = Number(monthEl.value) || 0;
	const [, maxDays] = calendarData[selectedIndex] || ["Month", 30];
	const validMax = Math.max(1, Number(maxDays) || 1);
	const previousDay = Number(dayEl.value) || 1;

	dayEl.innerHTML = "";
	for (let day = 1; day <= validMax; day++) {
		const option = document.createElement("option");
		option.value = day;
		option.textContent = day;
		dayEl.appendChild(option);
	}
	dayEl.value = String(Math.min(previousDay, validMax));
}

function populateCalendarDropdowns() {
	calList = planet.calendar;
	populateMonthDropdown(monthSelect, calList);
	updateDayDropdown(monthSelect, daySelect, calList);
}

monthSelect.addEventListener("change", () => {
	updateDayDropdown(monthSelect, daySelect, calList);
});

planetSelect.addEventListener("change", () => {
	populateCalendarDropdowns();
});

// Initialize on load
populateCalendarDropdowns();
displayAllStars();
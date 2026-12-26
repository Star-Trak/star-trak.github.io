// ============================== INVERSE PROJECTION (MAP -> RA/DEC) ==============================

function screenToRaDec(sx, sy, env) {
	const maxR = 2 * MAP_RADIUS;
	const r = Math.min(Math.hypot(sx, sy), maxR);

	// r = 2 * MAP_RADIUS * tan(PI/4 - alt/2)
	const alt = clamp((Math.PI / 2) - 2 * Math.atan(r / maxR), 0, Math.PI / 2);

	// angle = az - PI/2  =>  az = angle + PI/2
	const angle = Math.atan2(sy, sx);
	const az = normalizeSignedPi(angle + (Math.PI / 2));

	// From calcAlt: sin(alt) = sin(lat)*sin(dec) + cos(lat)*cos(dec)*cos(HA)
	// And azimuth identity: sin(dec) = sin(lat)*sin(alt) + cos(lat)*cos(alt)*cos(az)
	const sinDec = clamp(
		(Math.sin(env.lat) * Math.sin(alt)) + (Math.cos(env.lat) * Math.cos(alt) * Math.cos(az)),
		-1,
		1
	);
	const dec = Math.asin(sinDec);
	const cosDec = Math.cos(dec);

	let ha = 0;
	if (Math.abs(cosDec) > 1e-7 && Math.cos(env.lat) > 1e-7) {
		const cosHA = clamp(
			(Math.sin(alt) - (Math.sin(env.lat) * sinDec)) / (Math.cos(env.lat) * cosDec),
			-1,
			1
		);
		// From calcAz: sinAz = -(sin(HA)*cos(dec))/cos(alt)
		const sinHA = -(Math.sin(az) * Math.cos(alt)) / cosDec;
		ha = Math.atan2(sinHA, cosHA);
	}

	// From calcHA: HA = LST - RA  =>  RA = LST - HA
	const lst = env.GST + env.lon;
	const ra = normalizeTwoPi(lst - ha);

	return { ra, dec, alt, az };
}

function setRaDecInputs(raRad, decRad) {
	const raOut = raUnits.value === "Degrees" ? radToDeg(raRad) : raRad;
	const decOut = decUnits.value === "Degrees" ? radToDeg(decRad) : decRad;
	raBox.value = Number(raOut.toFixed(4)).toString();
	decBox.value = Number(decOut.toFixed(4)).toString();
}

function readDraftRaDecInputs() {
	let ra = parseFloat(raBox.value);
	let dec = parseFloat(decBox.value);
	if ([ra, dec].some(Number.isNaN)) return null;
	if (raUnits.value === "Degrees") ra = degToRad(ra);
	if (decUnits.value === "Degrees") dec = degToRad(dec);
	return { ra, dec };
}

// ============================== DRAFT PREVIEW ==============================

function computeStarLogicalSize(mag, env) {
	const denom = Math.max(0.1, env.maxVis - (-1.5));
	const ratio = Math.max(0, (env.maxVis - mag) / denom);
	return Math.max(1.2, env.maxVis * Math.pow(ratio, env.sizeVar));
}

function renderDraftPreview() {
	const existing = drawingCanvas.querySelector(".draft-star-dot");
	if (existing) existing.remove();

	if (!isAddingStar || !draftStar) return;

	const env = readObserverInputs();
	if (!env) return;

	draftStar.mag = parseFloat(magSlider.value);
	draftStar.calcPos1(env.GST, env.lon, env.lat);
	draftStar.calcPos2(env.lat);

	const [sx, sy] = draftStar.coordinates;
	const logicalSize = computeStarLogicalSize(draftStar.mag, env);
	const scale = getScaleFactor();
	const pxSize = Math.max(6, logicalSize * scale * 1.6);

	const leftLogical = sx + 180 - (logicalSize / 2);
	const topLogical = sy + 180 - (logicalSize / 2);

	const dot = document.createElement("div");
	dot.className = "draft-star-dot";
	dot.style.width = `${pxSize}px`;
	dot.style.height = `${pxSize}px`;
	dot.style.left = `${leftLogical * scale}px`;
	dot.style.top = `${topLogical * scale}px`;
	dot.title = `Preview: ${draftStar.name} (mag ${draftStar.mag})`;

	drawingCanvas.appendChild(dot);
}

function enterAddStarMode() {
	const env = readObserverInputs();
	if (!env) {
		starStatus.textContent = "Please enter valid place and time values first.";
		return;
	}

	closePopup();
	isAddingStar = true;
	addStarForm.hidden = false;
	openAddStarBtn.hidden = true;

	const currentCoords = readDraftRaDecInputs();
	const initRa = currentCoords ? currentCoords.ra : 0;
	const initDec = currentCoords ? currentCoords.dec : 0;
	draftStar = new Star(nameBox.value, initRa, initDec, parseFloat(magSlider.value));

	starStatus.textContent = "Click on the map to set RA and Dec, adjust magnitude, and enter a name.";
	renderDraftPreview();
}

function exitAddStarMode() {
	isAddingStar = false;
	draftStar = null;
	addStarForm.hidden = true;
	openAddStarBtn.hidden = false;
	const existing = drawingCanvas.querySelector(".draft-star-dot");
	if (existing) existing.remove();
}
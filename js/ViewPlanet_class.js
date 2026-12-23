class ViewPlanet {
	constructor(daysYr, hoursSol, cIn, filePathIn) {
		this.daysPerYr = daysYr;
		this.hoursPerSolar = hoursSol;
		this.greenwichAtEpoch = cIn;
		this.filePath = filePathIn;
		this.sunOrbitAngVel = (2 * Math.PI) / daysYr;
	}

	calcUtcH(localH, lon) {
		return (localH - Math.round(lon / (Math.PI / 12))) % this.hoursPerSolar;
	}

	calcGST(D, H) {
		const siderealPerSolar = 1.0 + (1.0 / this.daysPerYr);
		const totalSolHours = (D * this.hoursPerSolar) + H;
		const gstH = this.greenwichAtEpoch + ((siderealPerSolar * totalSolHours) % this.hoursPerSolar);
		return (2 * Math.PI) * (gstH / this.hoursPerSolar);
	}

	calcDaysSinceEpoch(D, H) {
		return D + (H / this.hoursPerSolar);
	}
}

class ViewPlanet {
	constructor(solYr, sdrYr, hoursSol, cIn, calList, currYr) {
		this.solarDPY = solYr;
		this.siderealDPY = sdrYr
		this.solarHPD = hoursSol;
		
		this.refEpoch = {
			"lat":0,
			"lon":0,
			"date":0,
			"localtime":0,
			"utc":0,
			"siderealTime":cIn
		};
		
		this.calendar = calList;
		this.currentYr = currYr;
		
		this.sunOrbitAngVel = (2 * Math.PI) / this.solarDPY;
		
	}

	calcUtcH(localH, lon) {
		return (localH - Math.round(lon / (Math.PI / 12))) % this.solarHPD;
	}

	calcGST(D, H) {
		const sdrYPsolYr = 1.0 + (1.0 / this.siderealDPY);
		const hrsSinceEpoch = (D * this.solarHPD) + H;
		const GSThrs = this.refEpoch["siderealTime"] + ((sdrYPsolYr * hrsSinceEpoch) % this.solarHPD);
		return (2 * Math.PI) * (GSThrs / this.solarHPD);
	}

	calcDaysSinceEpoch(D, H) {
		return D + (H / this.solarHPD);
	}
}
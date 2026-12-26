class SkyObject {
	constructor() {
		this.name = "";
		this.RA = 0;
		this.dec = 0;
		this.HA = 0;
		this.alt = 0;
		this.az = 0;
		this.isVisible = false;
		this.coordinates = [0, 0];
	}

	calcHA(GST, longitude) {
		const LST = (GST + longitude) % (2 * Math.PI);
		this.HA = (normalizeTwoPi(LST - this.RA)) % (2 * Math.PI);
	}

	calcAlt(latitude) {
		this.alt = Math.asin(
			(Math.sin(latitude) * Math.sin(this.dec)) +
			(Math.cos(latitude) * Math.cos(this.dec) * Math.cos(this.HA))
		);
	}

	checkVisible() {
		this.isVisible = this.alt > 0;
	}

	calcAz(latitude) {
		const sinAz = -((Math.sin(this.HA) * Math.cos(this.dec)) / Math.cos(this.alt));
		const cosAz = (Math.sin(this.dec) - (Math.sin(latitude) * Math.sin(this.alt))) /
			(Math.cos(latitude) * Math.cos(this.alt));

		this.az = cosAz !== 0 ? Math.atan2(sinAz, cosAz) : 0;
	}

	calcScreenCoordinates() {
		const r = 2 * MAP_RADIUS * Math.tan((Math.PI / 4) - (this.alt / 2));
		const angle = this.az - (Math.PI / 2);
		const x = r * Math.cos(angle);
		const y = r * Math.sin(angle);
		this.coordinates = [x, y];
	}
}

class Star extends SkyObject {
	constructor(nameIn, raIn, decIn, magIn) {
		super();
		this.name = (!nameIn || nameIn.trim() === "" || nameIn.trim() === "-")
			? "Unnamed"
			: nameIn.trim();
		this.RA = raIn;   // expected in radians
		this.dec = decIn; // expected in radians
		this.mag = magIn;
	}

	calcPos1(GST, lon, lat) {
		this.calcHA(GST, lon);
		this.calcAlt(lat);
		this.checkVisible();
	}

	calcPos2(lat) {
		this.calcAz(lat);
		this.calcScreenCoordinates();
	}
}
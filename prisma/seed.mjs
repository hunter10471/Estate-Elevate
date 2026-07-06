/**
 * Seeds demo owners and property listings with realistic data and images.
 * Idempotent: re-running replaces the seed owners' listings.
 *
 *   node prisma/seed.mjs
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

const u = (id) => `https://images.unsplash.com/photo-${id}?w=1200&q=80`;

const OWNERS = [
	{
		name: "Sarah Mitchell",
		email: "sarah.mitchell@estateelevate.demo",
		phone: "+44 20 7946 0812",
		bio: "London-based realtor with 12 years in residential sales.",
		city: "London",
		state: "England",
		country: "United Kingdom",
		image: "https://i.pravatar.cc/300?img=47",
	},
	{
		name: "James Carter",
		email: "james.carter@estateelevate.demo",
		phone: "+1 212 555 0147",
		bio: "Manhattan property specialist focused on condos and lofts.",
		city: "New York",
		state: "New York",
		country: "United States",
		image: "https://i.pravatar.cc/300?img=12",
	},
	{
		name: "Ayesha Khan",
		email: "ayesha.khan@estateelevate.demo",
		phone: "+92 21 3568 9021",
		bio: "Helping families find homes across Karachi and Lahore.",
		city: "Karachi",
		state: "Sindh",
		country: "Pakistan",
		image: "https://i.pravatar.cc/300?img=31",
	},
	{
		name: "Omar Haddad",
		email: "omar.haddad@estateelevate.demo",
		phone: "+971 4 330 8834",
		bio: "Dubai Marina and Downtown luxury property consultant.",
		city: "Dubai",
		state: "Dubai",
		country: "United Arab Emirates",
		image: "https://i.pravatar.cc/300?img=59",
	},
	{
		name: "Emily Chen",
		email: "emily.chen@estateelevate.demo",
		phone: "+1 416 555 0199",
		bio: "Toronto realtor specialising in first-time buyers.",
		city: "Toronto",
		state: "Ontario",
		country: "Canada",
		image: "https://i.pravatar.cc/300?img=25",
	},
];

const CITIES = {
	london: { city: "London", state: "England", country: "United Kingdom", lat: 51.5074, lng: -0.1278 },
	manchester: { city: "Manchester", state: "England", country: "United Kingdom", lat: 53.4808, lng: -2.2426 },
	newyork: { city: "New York", state: "New York", country: "United States", lat: 40.7128, lng: -74.006 },
	miami: { city: "Miami", state: "Florida", country: "United States", lat: 25.7617, lng: -80.1918 },
	losangeles: { city: "Los Angeles", state: "California", country: "United States", lat: 34.0522, lng: -118.2437 },
	karachi: { city: "Karachi", state: "Sindh", country: "Pakistan", lat: 24.8607, lng: 67.0011 },
	lahore: { city: "Lahore", state: "Punjab", country: "Pakistan", lat: 31.5204, lng: 74.3587 },
	islamabad: { city: "Islamabad", state: "Islamabad", country: "Pakistan", lat: 33.6844, lng: 73.0479 },
	dubai: { city: "Dubai", state: "Dubai", country: "United Arab Emirates", lat: 25.2048, lng: 55.2708 },
	istanbul: { city: "Istanbul", state: "Istanbul", country: "Turkey", lat: 41.0082, lng: 28.9784 },
	toronto: { city: "Toronto", state: "Ontario", country: "Canada", lat: 43.6532, lng: -79.3832 },
	sydney: { city: "Sydney", state: "New South Wales", country: "Australia", lat: -33.8688, lng: 151.2093 },
};

const HOUSE_IMGS = [
	"1568605114967-8130f3a36994",
	"1570129477492-45c003edd2be",
	"1564013799919-ab600027ffc6",
	"1512917774080-9991f1c4c750",
	"1600596542815-ffad4c1539a9",
	"1600585154340-be6161a56a0c",
	"1580587771525-78b9dba3b914",
	"1576941089067-2de3c901e126",
];
const VILLA_IMGS = [
	"1583608205776-bfd35f0d9f83",
	"1613490493576-7fde63acd811",
	"1600566753086-00f18fb6b3ea",
	"1600585154526-990dced4db0d",
	"1598228723793-52759bba239c",
];
const APT_IMGS = [
	"1522708323590-d24dbb6b0267",
	"1502672260266-1c1ef2d93688",
	"1493809842364-78817add7ffb",
	"1560448204-e02f11c3d0e2",
	"1536376072261-38c75010e6c9",
	"1545324418-cc1a3fa10c00",
	"1567496898669-ee935f5f647a",
];
const INTERIOR_IMGS = [
	"1600607687939-ce8a6c25118c",
	"1560185007-cde436f6a4d0",
	"1560185127-6ed189bf02f4",
	"1484154218962-a197022b5858",
	"1554995207-c18c203602cb",
	"1556912167-f556f1f39fdf",
];

const pick = (arr, n, offset) =>
	Array.from({ length: n }, (_, i) => arr[(offset + i) % arr.length]);

const imagesFor = (type, idx) => {
	const main =
		type === "VILLA" ? VILLA_IMGS : type === "HOUSE" ? HOUSE_IMGS : APT_IMGS;
	return [...pick(main, 2, idx), ...pick(INTERIOR_IMGS, 2, idx)].map(u);
};

const jitter = (v, idx) => Number((v + (((idx * 7919) % 100) - 50) * 0.0009).toFixed(5));

const FACILITIES = [
	["Parking", "Garden", "Central Heating", "Fireplace"],
	["Gym", "Swimming Pool", "24/7 Security", "Elevator"],
	["Balcony", "Air Conditioning", "Parking", "Pet Friendly"],
	["Swimming Pool", "Garden", "BBQ Area", "Garage"],
	["Concierge", "Gym", "Rooftop Terrace", "Elevator"],
	["Solar Panels", "Garden", "Smart Home", "Garage"],
];

// [title, description, type, status, cityKey, price, beds, baths, area, yearBuilt]
const LISTINGS = [
	["Elegant Victorian Terrace in Notting Hill", "A beautifully restored Victorian terrace on a quiet tree-lined street, blending period features with a sleek modern kitchen extension. Walking distance to Portobello Road and two tube stations.", "HOUSE", "SALE", "london", 1850000, 4, 3, 2200, 1895],
	["Bright 2-Bed Flat Overlooking the Thames", "Sun-drenched apartment on the eighth floor with floor-to-ceiling windows and a wraparound balcony facing the river. Residents enjoy a gym, concierge, and secure parking.", "APARTMENT", "RENT", "london", 3400, 2, 2, 950, 2016],
	["Family Home with Garden in Didsbury", "Spacious semi-detached home in Manchester's most sought-after suburb, with a landscaped rear garden, converted loft office, and excellent schools nearby.", "HOUSE", "SALE", "manchester", 495000, 4, 2, 1800, 1972],
	["Modern Studio Near MediaCity", "Efficient, stylish studio ideal for young professionals — open-plan living, integrated appliances, and a five-minute tram ride into central Manchester.", "APARTMENT", "RENT", "manchester", 950, 1, 1, 480, 2019],
	["Sunny SoHo Loft with Exposed Brick", "Classic cast-iron-district loft with 12-foot ceilings, original hardwood floors, and oversized windows. A rare corner unit in a boutique co-op building.", "APARTMENT", "SALE", "newyork", 2250000, 2, 2, 1600, 1910],
	["Renovated Brooklyn Brownstone", "Four-story brownstone in Park Slope with original mouldings, a chef's kitchen, and a private landscaped garden. Separate garden-level rental unit included.", "HOUSE", "SALE", "newyork", 3100000, 5, 4, 3400, 1901],
	["Midtown 1-Bed with Skyline Views", "High-floor one-bedroom in a full-service doorman building — gym, rooftop deck, and unbeatable access to Grand Central and Bryant Park.", "APARTMENT", "RENT", "newyork", 4200, 1, 1, 720, 2008],
	["Waterfront Villa with Private Dock", "Gated Miami Beach estate with 80 feet of water frontage, an infinity pool, summer kitchen, and a private dock for a 40-foot boat.", "VILLA", "SALE", "miami", 5750000, 6, 6, 6100, 2015],
	["Art Deco Condo Steps from Ocean Drive", "Fully furnished corner condo in a restored Art Deco landmark — terrazzo floors, hurricane windows, and a heated communal pool.", "APARTMENT", "RENT", "miami", 3800, 2, 2, 1050, 1939],
	["Hollywood Hills Modern with City Views", "Architect-designed hillside home with walls of glass, a cantilevered deck, and sweeping views from Downtown to the ocean. Smart-home controlled throughout.", "HOUSE", "SALE", "losangeles", 3950000, 4, 4, 3300, 2018],
	["Charming Silver Lake Bungalow", "Updated 1920s bungalow with a drought-tolerant garden, detached studio perfect for remote work, and a short stroll to the reservoir.", "HOUSE", "RENT", "losangeles", 5200, 3, 2, 1450, 1926],
	["Luxury Apartment in Clifton Block 4", "Sea-facing apartment in a secure high-rise with imported fittings, a dedicated servant quarter, and two reserved parking bays.", "APARTMENT", "SALE", "karachi", 145000, 3, 3, 2100, 2020],
	["Brand-New Bungalow in DHA Phase 6", "West-open 500-yard bungalow with a marble foyer, six en-suite bedrooms, a basement home theatre, and a fully fitted modern kitchen.", "HOUSE", "SALE", "karachi", 585000, 6, 6, 4500, 2023],
	["Cozy 2-Bed in Gulshan-e-Iqbal", "Well-maintained portion with separate entrance, near Aga Khan Hospital and main university road — ideal for a small family.", "APARTMENT", "RENT", "karachi", 350, 2, 2, 1100, 2012],
	["Colonial-Style Home near Lawrence Gardens", "Stately home on a leafy Lahore avenue with high ceilings, a veranda wrapped in bougainvillea, and a mature fruit garden.", "HOUSE", "SALE", "lahore", 420000, 5, 4, 3800, 1958],
	["Modern Flat in Gulberg III", "Contemporary two-bed in a lift building with standby generator, close to MM Alam Road's restaurants and Liberty Market.", "APARTMENT", "RENT", "lahore", 480, 2, 2, 1250, 2021],
	["Margalla-View House in F-7", "Immaculate house facing the Margalla Hills with a sun-filled courtyard, solar backup, and landscaped lawn — one of Islamabad's finest sectors.", "HOUSE", "SALE", "islamabad", 750000, 5, 5, 4000, 2017],
	["Serviced Studio in Blue Area", "Fully serviced studio with housekeeping, high-speed internet, and a business lounge — perfect for consultants on assignment.", "APARTMENT", "RENT", "islamabad", 600, 1, 1, 520, 2022],
	["Full-Floor Penthouse in Dubai Marina", "A full-floor penthouse with 360° views of the Marina and Palm, private elevator lobby, 5-metre ceilings, and a plunge pool on the terrace.", "APARTMENT", "SALE", "dubai", 4100000, 4, 5, 5200, 2019],
	["Downtown 1-Bed with Burj Khalifa View", "Designer-furnished one-bedroom directly opposite Dubai Mall — floor-to-ceiling views of the Burj Khalifa and nightly fountain shows.", "APARTMENT", "RENT", "dubai", 2900, 1, 1, 780, 2014],
	["Family Villa on Palm Jumeirah Frond", "Garden-homes villa with a private beach, upgraded Miele kitchen, maid's room, and a heated pool set in mature tropical landscaping.", "VILLA", "SALE", "dubai", 6900000, 5, 6, 7000, 2010],
	["Bosphorus-View Apartment in Besiktas", "Renovated apartment in a classic Istanbul building — bay windows over the strait, herringbone floors, and a five-minute walk to the ferry.", "APARTMENT", "SALE", "istanbul", 640000, 3, 2, 1500, 1968],
	["Guest House in Historic Sultanahmet", "Licensed nine-room guest house two streets from the Blue Mosque, with a rooftop breakfast terrace and consistently strong occupancy.", "GUEST_HOUSE", "SALE", "istanbul", 1250000, 9, 9, 4300, 1930],
	["Modern 2+1 in Levent Business District", "Bright corner apartment in a secure residence with pool and gym, minutes from the metro and Kanyon mall.", "APARTMENT", "RENT", "istanbul", 1400, 2, 2, 1150, 2018],
	["Detached Home in The Beaches", "Sun-filled detached home steps from Woodbine Beach — chef's kitchen, heated floors, and a finished basement suite with separate entrance.", "HOUSE", "SALE", "toronto", 1680000, 4, 3, 2600, 1988],
	["King West Condo with CN Tower View", "Sleek one-bedroom plus den in the heart of King West — 9-foot ceilings, gas cooktop, and a balcony framing the CN Tower.", "APARTMENT", "RENT", "toronto", 2600, 1, 1, 650, 2017],
	["Harbourside Terrace in Balmain", "Fully renovated sandstone terrace with harbour glimpses, a plantation-shuttered facade, and a courtyard built for entertaining.", "HOUSE", "SALE", "sydney", 2350000, 3, 2, 1700, 1890],
	["Bondi Beach Apartment with Ocean Views", "North-facing apartment 200 metres from the sand — ocean views from the living room, secure parking, and resort-style shared pool.", "APARTMENT", "RENT", "sydney", 1250, 2, 1, 900, 2005],
	["Countryside Guest House near Manchester", "Converted stone farmhouse operating as a six-room guest house on the edge of the Peak District — turnkey business with loyal repeat guests.", "GUEST_HOUSE", "SALE", "manchester", 890000, 6, 7, 5200, 1860],
	["Smart Eco-Home in Islamabad D-12", "Newly built smart home with solar array, rainwater harvesting, triple glazing, and app-controlled climate — near the new Margalla Avenue.", "HOUSE", "SALE", "islamabad", 390000, 4, 4, 2900, 2024],
];

async function main() {
	const password = await bcrypt.hash("Password123!", 10);

	const owners = [];
	for (const owner of OWNERS) {
		owners.push(
			await prisma.user.upsert({
				where: { email: owner.email },
				create: { ...owner, password },
				update: { ...owner },
			})
		);
	}
	console.log(`Owners ready: ${owners.length}`);

	const removed = await prisma.property.deleteMany({
		where: { listedBy: { email: { endsWith: "@estateelevate.demo" } } },
	});
	console.log(`Removed previous seed listings: ${removed.count}`);

	let created = 0;
	for (let i = 0; i < LISTINGS.length; i++) {
		const [title, description, type, status, cityKey, price, bedrooms, bathrooms, area, yearBuilt] =
			LISTINGS[i];
		const loc = CITIES[cityKey];
		await prisma.property.create({
			data: {
				title,
				description,
				price,
				type,
				status,
				city: loc.city,
				state: loc.state,
				country: loc.country,
				latlng: [jitter(loc.lat, i), jitter(loc.lng, i + 1)],
				bedrooms,
				bathrooms,
				area,
				yearBuilt,
				images: imagesFor(type, i),
				facilities: FACILITIES[i % FACILITIES.length],
				negotiable: i % 3 !== 0,
				listedById: owners[i % owners.length].id,
				createdAt: new Date(Date.now() - i * 36e5 * 30),
			},
		});
		created++;
	}
	console.log(`Created listings: ${created}`);
}

main()
	.catch((e) => {
		console.error(e);
		process.exit(1);
	})
	.finally(() => prisma.$disconnect());

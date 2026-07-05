"use client";

import dynamic from "next/dynamic";
import { PulseLoader } from "react-spinners";

// Leaflet touches `window` at import time, so the map must never render
// on the server.
const DynamicMap = dynamic(() => import("./Map"), {
	ssr: false,
	loading: () => (
		<div className="flex items-center justify-center w-full h-full min-h-[200px]">
			<PulseLoader color="#007BFF" size={8} />
		</div>
	),
});

export default DynamicMap;

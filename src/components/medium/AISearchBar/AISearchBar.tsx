"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HiSparkles } from "react-icons/hi2";
import { PulseLoader } from "react-spinners";
import {
	parseSearchQuery,
	ParsedSearch,
} from "@/app/actions/aiSearchActions";

const typeLabels: Record<string, string> = {
	HOUSE: "House",
	APARTMENT: "Apartment",
	VILLA: "Villa",
	GUEST_HOUSE: "Guest House",
};

const formatPrice = (value: number) =>
	value >= 1000 ? `$${(value / 1000).toLocaleString()}k` : `$${value}`;

const buildChips = (parsed: ParsedSearch): string[] => {
	const chips: string[] = [];
	if (parsed.status) chips.push(parsed.status === "SALE" ? "Buy" : "Rent");
	if (parsed.type) chips.push(typeLabels[parsed.type]);
	if (parsed.bedrooms) chips.push(`${parsed.bedrooms}+ bd`);
	if (parsed.bathrooms) chips.push(`${parsed.bathrooms}+ ba`);
	if (parsed.minPrice && parsed.maxPrice)
		chips.push(
			`${formatPrice(parsed.minPrice)} – ${formatPrice(parsed.maxPrice)}`
		);
	else if (parsed.maxPrice) chips.push(`under ${formatPrice(parsed.maxPrice)}`);
	else if (parsed.minPrice) chips.push(`over ${formatPrice(parsed.minPrice)}`);
	if (parsed.locationQuery) chips.push(parsed.locationQuery);
	return chips;
};

const AISearchBar = () => {
	const router = useRouter();
	const [value, setValue] = useState("");
	const [loading, setLoading] = useState(false);
	const [chips, setChips] = useState<string[]>([]);

	const handleSearch = async () => {
		if (!value.trim() || loading) return;
		setLoading(true);
		setChips([]);

		const result = await parseSearchQuery(value);
		const params = new URLSearchParams();

		if (result.fallback) {
			params.set("query", result.query);
		} else {
			const { parsed } = result;
			if (parsed.status) params.set("status", parsed.status);
			if (parsed.type) params.set("propertyType", parsed.type);
			if (parsed.minPrice) params.set("minPrice", String(parsed.minPrice));
			if (parsed.maxPrice) params.set("maxPrice", String(parsed.maxPrice));
			if (parsed.bedrooms) params.set("bedrooms", String(parsed.bedrooms));
			if (parsed.bathrooms)
				params.set("bathrooms", String(parsed.bathrooms));
			if (parsed.locationQuery) params.set("query", parsed.locationQuery);
			setChips(buildChips(parsed));
		}

		setLoading(false);
		router.push(`/properties?${params.toString()}`);
	};

	return (
		<div className="w-full mb-8">
			<div className="flex items-center gap-2 rounded-xl border-2 border-gray-200 focus-within:border-primary transition-colors bg-white px-4 py-3">
				<HiSparkles className="text-primary shrink-0" size={22} />
				<input
					type="text"
					value={value}
					onChange={(e) => setValue(e.target.value)}
					onKeyDown={(e) => e.key === "Enter" && handleSearch()}
					placeholder='Try "3 bed house in London under 500k" — AI search'
					className="w-full focus:outline-none text-sm sm:text-base"
				/>
				<button
					onClick={handleSearch}
					disabled={loading || !value.trim()}
					className="bg-primary text-white text-sm font-semibold rounded-lg px-4 py-2 disabled:opacity-50 whitespace-nowrap flex items-center gap-2"
				>
					{loading ? (
						<PulseLoader color="#fff" size={6} />
					) : (
						<>
							<HiSparkles size={16} />
							Search
						</>
					)}
				</button>
			</div>
			{chips.length > 0 && (
				<div className="flex flex-wrap items-center gap-2 mt-3">
					<span className="text-xs text-gray-500">Understood as:</span>
					{chips.map((chip) => (
						<span
							key={chip}
							className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold"
						>
							{chip}
						</span>
					))}
				</div>
			)}
		</div>
	);
};

export default AISearchBar;

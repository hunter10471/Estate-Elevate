"use client";

import { useState } from "react";
import { HiSparkles } from "react-icons/hi2";
import { PulseLoader } from "react-spinners";
import {
	estimatePrice,
	PriceEstimate,
	PriceEstimateInput,
} from "@/app/actions/aiPriceActions";

interface AiPriceSuggestionProps {
	input: PriceEstimateInput;
	onApply: (price: number) => void;
}

const formatPrice = (value: number) =>
	`$${Math.round(value).toLocaleString("en-US")}`;

const AiPriceSuggestion = ({ input, onApply }: AiPriceSuggestionProps) => {
	const [loading, setLoading] = useState(false);
	const [estimate, setEstimate] = useState<PriceEstimate | null>(null);
	const [error, setError] = useState<string | null>(null);

	const handleEstimate = async () => {
		setLoading(true);
		setError(null);
		const result = await estimatePrice(input);
		if (result.success) {
			setEstimate(result.estimate);
		} else {
			setError(result.error);
		}
		setLoading(false);
	};

	return (
		<div className="mt-4 rounded-xl border-2 border-dashed border-primaryLight/60 p-4">
			{!estimate && (
				<button
					type="button"
					onClick={handleEstimate}
					disabled={loading}
					className="flex items-center gap-2 text-sm font-semibold text-primary disabled:opacity-60"
				>
					{loading ? (
						<>
							<PulseLoader size={5} color="#007BFF" />
							Analyzing comparable listings...
						</>
					) : (
						<>
							<HiSparkles size={18} />
							Get AI price suggestion
						</>
					)}
				</button>
			)}
			{error && <p className="text-xs text-red-500 mt-2">{error}</p>}
			{estimate && (
				<div className="text-sm">
					<div className="flex items-center gap-2 font-semibold text-primary">
						<HiSparkles size={16} />
						Suggested: {formatPrice(estimate.suggestedPrice)}
						<span className="text-gray-500 font-normal text-xs">
							({formatPrice(estimate.lowRange)} –{" "}
							{formatPrice(estimate.highRange)},{" "}
							{estimate.confidence.toLowerCase()} confidence)
						</span>
					</div>
					<ul className="mt-2 flex flex-col gap-1">
						{estimate.reasoning.slice(0, 3).map((reason) => (
							<li key={reason} className="text-xs text-gray-500 flex gap-1">
								<span className="text-primary">•</span>
								{reason}
							</li>
						))}
					</ul>
					<button
						type="button"
						onClick={() => onApply(Math.round(estimate.suggestedPrice))}
						className="mt-3 text-xs font-semibold bg-primary text-white rounded-lg px-3 py-1.5"
					>
						Use suggested price
					</button>
				</div>
			)}
		</div>
	);
};

export default AiPriceSuggestion;

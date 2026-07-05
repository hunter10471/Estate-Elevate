"use client";

import { useEffect, useState } from "react";
import { HiSparkles } from "react-icons/hi2";
import { PulseLoader } from "react-spinners";
import {
	getPriceInsightForProperty,
	PriceEstimate,
} from "@/app/actions/aiPriceActions";

interface PriceInsightsProps {
	propertyId: string;
	askingPrice: number;
	isRent: boolean;
}

const formatPrice = (value: number) =>
	`$${Math.round(value).toLocaleString("en-US")}`;

const PriceInsights = ({
	propertyId,
	askingPrice,
	isRent,
}: PriceInsightsProps) => {
	const [insight, setInsight] = useState<PriceEstimate | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		getPriceInsightForProperty(propertyId)
			.then(setInsight)
			.finally(() => setLoading(false));
	}, [propertyId]);

	if (!loading && !insight) return null;

	const verdict = insight
		? askingPrice < insight.lowRange
			? { label: "Below market range", color: "text-emerald-500" }
			: askingPrice > insight.highRange
			? { label: "Above market range", color: "text-orange-500" }
			: { label: "Within market range", color: "text-primary" }
		: null;

	return (
		<div className="flex flex-col py-3 border-b-2 border-gray-300">
			<h1 className="font-medium text-[18px] flex items-center gap-2">
				<HiSparkles className="text-primary" size={18} />
				AI Price Insights
			</h1>
			{loading ? (
				<div className="flex items-center gap-2 mt-3 text-sm text-gray-500">
					<PulseLoader size={5} color="#007BFF" />
					Analyzing market data
				</div>
			) : (
				insight && (
					<div className="mt-2">
						<span className="text-gray-500 text-xs">
							Estimated {isRent ? "monthly rent" : "value"} (
							{insight.comparablesUsed} comparable
							{insight.comparablesUsed === 1 ? "" : "s"},{" "}
							{insight.confidence.toLowerCase()} confidence)
						</span>
						<h2 className="font-semibold text-primary text-lg">
							{formatPrice(insight.lowRange)} –{" "}
							{formatPrice(insight.highRange)}
						</h2>
						{verdict && (
							<span
								className={`text-xs font-semibold ${verdict.color}`}
							>
								Asking price is {verdict.label.toLowerCase()}
							</span>
						)}
						<ul className="mt-2 flex flex-col gap-1">
							{insight.reasoning.slice(0, 3).map((reason) => (
								<li
									key={reason}
									className="text-xs text-gray-500 flex gap-1"
								>
									<span className="text-primary">•</span>
									{reason}
								</li>
							))}
						</ul>
					</div>
				)
			)}
		</div>
	);
};

export default PriceInsights;

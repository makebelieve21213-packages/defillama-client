import type {
	DeFiProtocol,
	DeFiProtocolRaw,
	DeFiProtocolDetails,
	StablecoinData,
	StablecoinDataRaw,
	YieldPool,
	YieldPoolRaw,
	BridgeData,
	BridgeDataRaw,
} from "src/types/api-types";

// Преобразует сырые данные протокола от API в наш формат
export function transformRawProtocol(raw: DeFiProtocolRaw): DeFiProtocol {
	// Извлекаем текущий TVL из массива исторических данных или используем число напрямую
	let currentTvl: number | undefined;
	if (Array.isArray(raw.tvl) && raw.tvl.length) {
		// Если tvl - массив, берем последнее значение (самое свежее)
		const lastItem = raw.tvl[raw.tvl.length - 1] as {
			totalLiquidityUSD?: number;
			[key: string]: unknown;
		};
		currentTvl = lastItem.totalLiquidityUSD;
	} else if (typeof raw.tvl === "number") {
		currentTvl = raw.tvl;
	}

	return {
		id: raw.id || raw.slug || raw.name.toLowerCase().replace(/\s+/g, "-"),
		name: raw.name,
		symbol: raw.symbol || "",
		category: raw.category || "Other",
		chains: raw.chains || [],
		tvl: currentTvl,
		chainTvls: raw.chainTvls || raw.chain_tvls,
		change1h: raw.change_1h,
		change1d: raw.change_1d,
		change7d: raw.change_7d,
		mcap: raw.mcap,
	};
}

// Преобразует сырые данные детального протокола от API в наш формат
export function transformRawProtocolDetails(
	raw: DeFiProtocolRaw,
	slug: string
): DeFiProtocolDetails {
	// Извлекаем текущий TVL из массива исторических данных или используем число напрямую
	let currentTvl: number | undefined;
	if (Array.isArray(raw.tvl) && raw.tvl.length) {
		// Если tvl - массив, берем последнее значение (самое свежее)
		const lastItem = raw.tvl[raw.tvl.length - 1] as {
			totalLiquidityUSD?: number;
			[key: string]: unknown;
		};
		currentTvl = lastItem.totalLiquidityUSD;
	} else if (typeof raw.tvl === "number") {
		currentTvl = raw.tvl;
	}

	// Преобразуем сырые данные в наш формат (camelCase)
	return {
		id: raw.id || raw.slug || slug,
		name: raw.name,
		symbol: raw.symbol || "",
		category: raw.category || "Other",
		chains: raw.chains || [],
		tvl: currentTvl,
		chainTvls: raw.chainTvls || raw.chain_tvls || raw.currentChainTvls,
		change1h: raw.change_1h,
		change1d: raw.change_1d,
		change7d: raw.change_7d,
		mcap: raw.mcap,
		description: raw.description,
		logo: raw.logo,
		url: raw.url,
		twitter: raw.twitter,
		chainTvlsHistory: raw.chainTvlsHistory,
		tvlHistory: raw.tvlHistory,
		currentChainTvls: raw.currentChainTvls || raw.chainTvls || raw.chain_tvls,
		raises: raw.raises,
		metrics: raw.metrics,
	};
}

// Преобразует сырые данные стейблкоина от API в наш формат
export function transformRawStablecoin(raw: StablecoinDataRaw): StablecoinData {
	return {
		id: raw.id,
		name: raw.name,
		symbol: raw.symbol,
		geckoId: raw.geckoId || raw.gecko_id,
		pegType: raw.pegType || raw.peg_type,
		pegMechanism: raw.pegMechanism || raw.peg_mechanism,
		priceSource: raw.priceSource || raw.price_source,
		chains: raw.chains,
		marketCap: raw.marketCap || raw.market_cap,
		circSupply: raw.circSupply || raw.circ_supply,
		totalSupply: raw.totalSupply || raw.total_supply,
		holders: raw.holders,
		change1d: raw.change1d || raw.change_1d,
		change7d: raw.change7d || raw.change_7d,
		change30d: raw.change30d || raw.change_30d,
	};
}

// Преобразует сырые данные yield pool от API в наш формат
export function transformRawYieldPool(raw: YieldPoolRaw): YieldPool {
	return {
		pool: raw.pool,
		chain: raw.chain,
		project: raw.project,
		symbol: raw.symbol,
		tvlUsd: raw.tvlUsd || raw.tvl_usd || 0,
		apy: raw.apy || 0,
		apyBase: raw.apyBase || raw.apy_base,
		apyReward: raw.apyReward || raw.apy_reward,
		rewardTokens: raw.rewardTokens || raw.reward_tokens,
		underlyingTokens: raw.underlyingTokens || raw.underlying_tokens,
		poolMeta: raw.poolMeta || raw.pool_meta,
		exposure: raw.exposure,
		il7d: raw.il7d || raw.il_7d,
		apyBase7d: raw.apyBase7d || raw.apy_base_7d,
		volumeUsd1d: raw.volumeUsd1d || raw.volume_usd_1d,
		volumeUsd7d: raw.volumeUsd7d || raw.volume_usd_7d,
	};
}

// Преобразует сырые данные моста от API в наш формат
export function transformRawBridge(raw: BridgeDataRaw): BridgeData {
	return {
		id: String(raw.id || raw.name.toLowerCase().replace(/\s+/g, "-")),
		name: raw.name,
		displayName: raw.displayName,
		icon: raw.icon,
		chains: raw.chains,
		destinationChain: raw.destinationChain,
		lastHourlyVolume: raw.lastHourlyVolume,
		lastDailyVolume: raw.lastDailyVolume,
		dayBeforeLastVolume: raw.dayBeforeLastVolume,
		weeklyVolume: raw.weeklyVolume,
		monthlyVolume: raw.monthlyVolume,
		currentDayVolume: raw.currentDayVolume,
		lastHourlyTxs: raw.lastHourlyTxs,
		txs24h: raw.txs24h,
		txsPrevDay: raw.txsPrevDay,
	};
}

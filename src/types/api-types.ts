// Типы для DeFiLlama API запросов и ответов

export interface DeFiProtocolRaw {
	id?: string;
	name: string;
	symbol?: string;
	category?: string;
	chains?: string[];
	// tvl может быть числом или массивом исторических данных
	tvl?: number | Array<{ date?: number; totalLiquidityUSD?: number; [key: string]: unknown }>;
	chainTvls?: Record<string, number>;
	chain_tvls?: Record<string, number>; // Альтернативный формат
	currentChainTvls?: Record<string, number>; // Еще один вариант от API
	change_1h?: number;
	change_1d?: number;
	change_7d?: number;
	mcap?: number;
	slug?: string;
	logo?: string;
	url?: string;
	description?: string;
	twitter?: string;
	// Дополнительные поля для детального протокола
	chainTvlsHistory?: Record<string, { tvl: Array<{ date: number; totalLiquidityUSD: number }> }>;
	tvlHistory?: Array<{ date: number; totalLiquidityUSD: number }>;
	raises?: Array<{ date: string; amount: number }>;
	metrics?: {
		fees?: {
			"24h"?: number;
			"7d"?: number;
		};
		revenue?: {
			"24h"?: number;
			"7d"?: number;
		};
	};
}

export interface YieldPoolRaw {
	pool: string;
	chain: string;
	project: string;
	symbol: string;
	tvlUsd?: number;
	tvl_usd?: number; // Альтернативный формат
	apy?: number;
	apyBase?: number;
	apy_base?: number;
	apyReward?: number;
	apy_reward?: number;
	rewardTokens?: string[];
	reward_tokens?: string[];
	underlyingTokens?: string[];
	underlying_tokens?: string[];
	poolMeta?: string;
	pool_meta?: string;
	exposure?: string;
	il7d?: number;
	il_7d?: number;
	apyBase7d?: number;
	apy_base_7d?: number;
	volumeUsd1d?: number;
	volume_usd_1d?: number;
	volumeUsd7d?: number;
	volume_usd_7d?: number;
}

export interface StablecoinDataRaw {
	id: string;
	name: string;
	symbol: string;
	geckoId?: string;
	gecko_id?: string;
	pegType?: string;
	peg_type?: string;
	pegMechanism?: string;
	peg_mechanism?: string;
	priceSource?: string;
	price_source?: string;
	chains?: string[];
	marketCap?: number;
	market_cap?: number;
	circSupply?: number;
	circ_supply?: number;
	totalSupply?: number;
	total_supply?: number;
	holders?: number;
	change1d?: number;
	change_1d?: number;
	change7d?: number;
	change_7d?: number;
	change30d?: number;
	change_30d?: number;
}

// Наш внутренний формат (в camelCase для TypeScript)
export interface DeFiProtocol {
	id: string;
	name: string;
	symbol: string;
	category: string;
	chains: string[];
	tvl?: number;
	chainTvls?: Record<string, number>;
	change1h?: number;
	change1d?: number;
	change7d?: number;
	mcap?: number;
}

export interface DeFiProtocolDetails extends DeFiProtocol {
	description?: string;
	logo?: string;
	url?: string;
	twitter?: string;
	chainTvlsHistory?: Record<string, { tvl: Array<{ date: number; totalLiquidityUSD: number }> }>;
	tvlHistory?: Array<{ date: number; totalLiquidityUSD: number }>;
	currentChainTvls?: Record<string, number>;
	raises?: Array<{ date: string; amount: number }>;
	metrics?: {
		fees?: {
			"24h"?: number;
			"7d"?: number;
		};
		revenue?: {
			"24h"?: number;
			"7d"?: number;
		};
	};
}

export interface TVLData {
	tvl: number;
	chainTvls?: Record<string, number>;
}

export interface StablecoinData {
	id: string;
	name: string;
	symbol: string;
	geckoId?: string;
	pegType?: string;
	pegMechanism?: string;
	priceSource?: string;
	chains?: string[];
	marketCap?: number;
	circSupply?: number;
	totalSupply?: number;
	holders?: number;
	change1d?: number;
	change7d?: number;
	change30d?: number;
}

export interface YieldPool {
	pool: string;
	chain: string;
	project: string;
	symbol: string;
	tvlUsd: number;
	apy: number;
	apyBase?: number;
	apyReward?: number;
	rewardTokens?: string[];
	underlyingTokens?: string[];
	poolMeta?: string;
	exposure?: string;
	il7d?: number;
	apyBase7d?: number;
	volumeUsd1d?: number;
	volumeUsd7d?: number;
}

// Сырые данные мостов от API
export interface BridgeDataRaw {
	id?: string | number;
	name: string;
	displayName?: string;
	icon?: string;
	chains?: string[];
	destinationChain?: string;
	lastHourlyVolume?: number;
	lastDailyVolume?: number;
	dayBeforeLastVolume?: number;
	weeklyVolume?: number;
	monthlyVolume?: number;
	currentDayVolume?: number;
	lastHourlyTxs?: number;
	txs24h?: number;
	txsPrevDay?: number;
}

// Наш внутренний формат для мостов
export interface BridgeData {
	id: string;
	name: string;
	displayName?: string;
	icon?: string;
	chains?: string[];
	destinationChain?: string;
	lastHourlyVolume?: number;
	lastDailyVolume?: number;
	dayBeforeLastVolume?: number;
	weeklyVolume?: number;
	monthlyVolume?: number;
	currentDayVolume?: number;
	lastHourlyTxs?: number;
	txs24h?: number;
	txsPrevDay?: number;
}

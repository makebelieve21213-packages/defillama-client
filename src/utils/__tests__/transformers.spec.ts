import {
	transformRawProtocol,
	transformRawProtocolDetails,
	transformRawStablecoin,
	transformRawYieldPool,
	transformRawBridge,
} from "src/utils/transformers";

import type {
	DeFiProtocolRaw,
	StablecoinDataRaw,
	YieldPoolRaw,
	BridgeDataRaw,
} from "src/types/api-types";

describe("transformers", () => {
	describe("transformRawProtocol", () => {
		it("должен преобразовать сырые данные протокола с TVL как числом", () => {
			const raw: DeFiProtocolRaw = {
				id: "uniswap",
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: 1000000000,
				chainTvls: { ethereum: 1000000000 },
				change_1h: 0.1,
				change_1d: 0.5,
				change_7d: 2.0,
				mcap: 5000000000,
			};

			const result = transformRawProtocol(raw);

			expect(result).toEqual({
				id: "uniswap",
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: 1000000000,
				chainTvls: { ethereum: 1000000000 },
				change1h: 0.1,
				change1d: 0.5,
				change7d: 2.0,
				mcap: 5000000000,
			});
		});

		it("должен преобразовать сырые данные протокола с TVL как массивом", () => {
			const raw: DeFiProtocolRaw = {
				id: "uniswap",
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: [
					{ date: 1234567890, totalLiquidityUSD: 900000000 },
					{ date: 1234567900, totalLiquidityUSD: 1000000000 },
				],
			};

			const result = transformRawProtocol(raw);

			expect(result.tvl).toBe(1000000000);
		});

		it("должен обработать пустой массив TVL", () => {
			const raw: DeFiProtocolRaw = {
				name: "Uniswap",
				tvl: [],
			};

			const result = transformRawProtocol(raw);

			expect(result.tvl).toBeUndefined();
		});

		it("должен обработать массив TVL без totalLiquidityUSD", () => {
			const raw: DeFiProtocolRaw = {
				name: "Uniswap",
				tvl: [{ date: 1234567890 }],
			};

			const result = transformRawProtocol(raw);

			expect(result.tvl).toBeUndefined();
		});

		it("должен использовать slug если id отсутствует", () => {
			const raw: DeFiProtocolRaw = {
				slug: "uniswap-v3",
				name: "Uniswap V3",
				symbol: "UNI",
			};

			const result = transformRawProtocol(raw);

			expect(result.id).toBe("uniswap-v3");
		});

		it("должен использовать name для генерации id если id и slug отсутствуют", () => {
			const raw: DeFiProtocolRaw = {
				name: "Uniswap Protocol",
				symbol: "UNI",
			};

			const result = transformRawProtocol(raw);

			expect(result.id).toBe("uniswap-protocol");
		});

		it("должен использовать chain_tvls если chainTvls отсутствует", () => {
			const raw: DeFiProtocolRaw = {
				name: "Uniswap",
				chain_tvls: { ethereum: 1000000000 },
			};

			const result = transformRawProtocol(raw);

			expect(result.chainTvls).toEqual({ ethereum: 1000000000 });
		});

		it("должен использовать дефолтные значения для отсутствующих полей", () => {
			const raw: DeFiProtocolRaw = {
				name: "Uniswap",
			};

			const result = transformRawProtocol(raw);

			expect(result.symbol).toBe("");
			expect(result.category).toBe("Other");
			expect(result.chains).toEqual([]);
		});
	});

	describe("transformRawProtocolDetails", () => {
		it("должен преобразовать сырые данные детального протокола", () => {
			const raw: DeFiProtocolRaw = {
				id: "uniswap",
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: 1000000000,
				description: "Uniswap description",
				logo: "https://example.com/logo.png",
				url: "https://uniswap.org",
				twitter: "@uniswap",
			};

			const result = transformRawProtocolDetails(raw, "uniswap");

			expect(result).toEqual({
				id: "uniswap",
				name: "Uniswap",
				symbol: "UNI",
				category: "Dexes",
				chains: ["ethereum"],
				tvl: 1000000000,
				change1h: undefined,
				change1d: undefined,
				change7d: undefined,
				mcap: undefined,
				description: "Uniswap description",
				logo: "https://example.com/logo.png",
				url: "https://uniswap.org",
				twitter: "@uniswap",
				chainTvls: undefined,
				chainTvlsHistory: undefined,
				tvlHistory: undefined,
				currentChainTvls: undefined,
				raises: undefined,
				metrics: undefined,
			});
		});

		it("должен использовать переданный slug если id отсутствует", () => {
			const raw: DeFiProtocolRaw = {
				name: "Uniswap Protocol",
			};

			const result = transformRawProtocolDetails(raw, "custom-slug");

			expect(result.id).toBe("custom-slug");
		});

		it("должен использовать slug из raw если id отсутствует", () => {
			const raw: DeFiProtocolRaw = {
				slug: "uniswap-v3",
				name: "Uniswap V3",
			};

			const result = transformRawProtocolDetails(raw, "custom-slug");

			expect(result.id).toBe("uniswap-v3");
		});

		it("должен обработать currentChainTvls", () => {
			const raw: DeFiProtocolRaw = {
				name: "Uniswap",
				currentChainTvls: { ethereum: 1000000000 },
			};

			const result = transformRawProtocolDetails(raw, "uniswap");

			expect(result.currentChainTvls).toEqual({ ethereum: 1000000000 });
			expect(result.chainTvls).toEqual({ ethereum: 1000000000 });
		});

		it("должен использовать chain_tvls если chainTvls отсутствует", () => {
			const raw: DeFiProtocolRaw = {
				name: "Uniswap",
				chain_tvls: { ethereum: 1000000000 },
			};

			const result = transformRawProtocolDetails(raw, "uniswap");

			expect(result.chainTvls).toEqual({ ethereum: 1000000000 });
		});

		it("должен обработать TVL как массив", () => {
			const raw: DeFiProtocolRaw = {
				name: "Uniswap",
				tvl: [
					{ date: 1234567890, totalLiquidityUSD: 900000000 },
					{ date: 1234567900, totalLiquidityUSD: 1000000000 },
				],
			};

			const result = transformRawProtocolDetails(raw, "uniswap");

			expect(result.tvl).toBe(1000000000);
		});
	});

	describe("transformRawStablecoin", () => {
		it("должен преобразовать сырые данные стейблкоина с camelCase полями", () => {
			const raw: StablecoinDataRaw = {
				id: "usd-coin",
				name: "USD Coin",
				symbol: "USDC",
				geckoId: "usd-coin",
				pegType: "peggedUSD",
				pegMechanism: "fiat-backed",
				priceSource: "chainlink",
				chains: ["ethereum"],
				marketCap: 50000000000,
				circSupply: 50000000000,
				totalSupply: 50000000000,
				holders: 1000000,
				change1d: 0.1,
				change7d: 0.2,
				change30d: 0.3,
			};

			const result = transformRawStablecoin(raw);

			expect(result).toEqual({
				id: "usd-coin",
				name: "USD Coin",
				symbol: "USDC",
				geckoId: "usd-coin",
				pegType: "peggedUSD",
				pegMechanism: "fiat-backed",
				priceSource: "chainlink",
				chains: ["ethereum"],
				marketCap: 50000000000,
				circSupply: 50000000000,
				totalSupply: 50000000000,
				holders: 1000000,
				change1d: 0.1,
				change7d: 0.2,
				change30d: 0.3,
			});
		});

		it("должен преобразовать сырые данные стейблкоина с snake_case полями", () => {
			const raw: StablecoinDataRaw = {
				id: "usd-coin",
				name: "USD Coin",
				symbol: "USDC",
				gecko_id: "usd-coin",
				peg_type: "peggedUSD",
				peg_mechanism: "fiat-backed",
				price_source: "chainlink",
				chains: ["ethereum"],
				market_cap: 50000000000,
				circ_supply: 50000000000,
				total_supply: 50000000000,
				holders: 1000000,
				change_1d: 0.1,
				change_7d: 0.2,
				change_30d: 0.3,
			};

			const result = transformRawStablecoin(raw);

			expect(result.geckoId).toBe("usd-coin");
			expect(result.pegType).toBe("peggedUSD");
			expect(result.pegMechanism).toBe("fiat-backed");
			expect(result.priceSource).toBe("chainlink");
			expect(result.marketCap).toBe(50000000000);
			expect(result.circSupply).toBe(50000000000);
			expect(result.totalSupply).toBe(50000000000);
			expect(result.change1d).toBe(0.1);
			expect(result.change7d).toBe(0.2);
			expect(result.change30d).toBe(0.3);
		});

		it("должен приоритизировать camelCase над snake_case", () => {
			const raw: StablecoinDataRaw = {
				id: "usd-coin",
				name: "USD Coin",
				symbol: "USDC",
				geckoId: "camel-case",
				gecko_id: "snake-case",
			};

			const result = transformRawStablecoin(raw);

			expect(result.geckoId).toBe("camel-case");
		});
	});

	describe("transformRawYieldPool", () => {
		it("должен преобразовать сырые данные yield pool с camelCase полями", () => {
			const raw: YieldPoolRaw = {
				pool: "pool-1",
				chain: "ethereum",
				project: "aave",
				symbol: "USDC",
				tvlUsd: 1000000,
				apy: 5.5,
				apyBase: 4.0,
				apyReward: 1.5,
				rewardTokens: ["token1"],
				underlyingTokens: ["token2"],
				poolMeta: "meta",
				exposure: "long",
				il7d: 0.1,
				apyBase7d: 3.9,
				volumeUsd1d: 50000,
				volumeUsd7d: 350000,
			};

			const result = transformRawYieldPool(raw);

			expect(result).toEqual({
				pool: "pool-1",
				chain: "ethereum",
				project: "aave",
				symbol: "USDC",
				tvlUsd: 1000000,
				apy: 5.5,
				apyBase: 4.0,
				apyReward: 1.5,
				rewardTokens: ["token1"],
				underlyingTokens: ["token2"],
				poolMeta: "meta",
				exposure: "long",
				il7d: 0.1,
				apyBase7d: 3.9,
				volumeUsd1d: 50000,
				volumeUsd7d: 350000,
			});
		});

		it("должен преобразовать сырые данные yield pool с snake_case полями", () => {
			const raw: YieldPoolRaw = {
				pool: "pool-1",
				chain: "ethereum",
				project: "aave",
				symbol: "USDC",
				tvl_usd: 1000000,
				apy: 5.5,
				apy_base: 4.0,
				apy_reward: 1.5,
				reward_tokens: ["token1"],
				underlying_tokens: ["token2"],
				pool_meta: "meta",
				exposure: "long",
				il_7d: 0.1,
				apy_base_7d: 3.9,
				volume_usd_1d: 50000,
				volume_usd_7d: 350000,
			};

			const result = transformRawYieldPool(raw);

			expect(result.tvlUsd).toBe(1000000);
			expect(result.apyBase).toBe(4.0);
			expect(result.apyReward).toBe(1.5);
			expect(result.rewardTokens).toEqual(["token1"]);
			expect(result.underlyingTokens).toEqual(["token2"]);
			expect(result.poolMeta).toBe("meta");
			expect(result.il7d).toBe(0.1);
			expect(result.apyBase7d).toBe(3.9);
			expect(result.volumeUsd1d).toBe(50000);
			expect(result.volumeUsd7d).toBe(350000);
		});

		it("должен использовать дефолтные значения для отсутствующих полей", () => {
			const raw: YieldPoolRaw = {
				pool: "pool-1",
				chain: "ethereum",
				project: "aave",
				symbol: "USDC",
			};

			const result = transformRawYieldPool(raw);

			expect(result.tvlUsd).toBe(0);
			expect(result.apy).toBe(0);
		});

		it("должен приоритизировать camelCase над snake_case", () => {
			const raw: YieldPoolRaw = {
				pool: "pool-1",
				chain: "ethereum",
				project: "aave",
				symbol: "USDC",
				tvlUsd: 1000000,
				tvl_usd: 2000000,
			};

			const result = transformRawYieldPool(raw);

			expect(result.tvlUsd).toBe(1000000);
		});
	});

	describe("transformRawBridge", () => {
		it("должен преобразовать сырые данные моста", () => {
			const raw: BridgeDataRaw = {
				id: "stargate",
				name: "Stargate",
				displayName: "Stargate Finance",
				icon: "https://example.com/icon.png",
				chains: ["Ethereum", "Arbitrum"],
				destinationChain: "Arbitrum",
				lastHourlyVolume: 1000000,
				lastDailyVolume: 50000000,
				dayBeforeLastVolume: 45000000,
				weeklyVolume: 350000000,
				monthlyVolume: 1500000000,
				currentDayVolume: 55000000,
				lastHourlyTxs: 100,
				txs24h: 1250,
				txsPrevDay: 1200,
			};

			const result = transformRawBridge(raw);

			expect(result).toEqual({
				id: "stargate",
				name: "Stargate",
				displayName: "Stargate Finance",
				icon: "https://example.com/icon.png",
				chains: ["Ethereum", "Arbitrum"],
				destinationChain: "Arbitrum",
				lastHourlyVolume: 1000000,
				lastDailyVolume: 50000000,
				dayBeforeLastVolume: 45000000,
				weeklyVolume: 350000000,
				monthlyVolume: 1500000000,
				currentDayVolume: 55000000,
				lastHourlyTxs: 100,
				txs24h: 1250,
				txsPrevDay: 1200,
			});
		});

		it("должен использовать name для генерации id если id отсутствует", () => {
			const raw: BridgeDataRaw = {
				name: "Stargate Finance",
			};

			const result = transformRawBridge(raw);

			expect(result.id).toBe("stargate-finance");
		});

		it("должен преобразовать id из числа в строку", () => {
			const raw: BridgeDataRaw = {
				id: 123,
				name: "Stargate",
			};

			const result = transformRawBridge(raw);

			expect(result.id).toBe("123");
		});

		it("должен обработать мост с минимальными данными", () => {
			const raw: BridgeDataRaw = {
				name: "Test Bridge",
			};

			const result = transformRawBridge(raw);

			expect(result.id).toBe("test-bridge");
			expect(result.name).toBe("Test Bridge");
			expect(result.displayName).toBeUndefined();
			expect(result.chains).toBeUndefined();
		});
	});
});

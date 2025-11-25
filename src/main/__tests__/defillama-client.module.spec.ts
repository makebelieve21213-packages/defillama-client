import { LoggerService } from "@makebelieve21213-packages/logger";
import { Module } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import DeFiLlamaModule from "src/main/defillama-client.module";
import DeFiLlamaService from "src/main/defillama-client.service";
import { DEFILLAMA_CLIENT_OPTIONS } from "src/utils/injection-keys";

import type {
	DeFiLlamaModuleAsyncOptions,
	DeFiLlamaModuleOptions,
} from "src/types/module-options.interface";

// Мокируем LoggerService
const mockLoggerService = {
	log: jest.fn(),
	error: jest.fn(),
	warn: jest.fn(),
	debug: jest.fn(),
	verbose: jest.fn(),
	setContext: jest.fn(),
};

jest.mock("@makebelieve21213-packages/logger", () => ({
	LoggerService: jest.fn().mockImplementation(() => mockLoggerService),
}));

// Тестовый модуль для предоставления LoggerService
@Module({
	providers: [
		{
			provide: LoggerService,
			useValue: mockLoggerService,
		},
	],
	exports: [LoggerService],
})
class TestLoggerModule {}

describe("DeFiLlamaModule", () => {
	describe("forRootAsync", () => {
		it("должен создать модуль с синхронной фабрикой", async () => {
			const options: DeFiLlamaModuleOptions = {
				baseUrl: "https://api.llama.fi",
				timeout: 30000,
			};

			const module = await Test.createTestingModule({
				imports: [
					TestLoggerModule,
					DeFiLlamaModule.forRootAsync({
						imports: [TestLoggerModule],
						useFactory: () => options,
					}),
				],
			}).compile();

			const service = module.get<DeFiLlamaService>(DeFiLlamaService);
			const optionsToken = module.get<DeFiLlamaModuleOptions>(DEFILLAMA_CLIENT_OPTIONS);

			expect(service).toBeInstanceOf(DeFiLlamaService);
			expect(optionsToken).toEqual(options);
		});

		it("должен создать модуль с асинхронной фабрикой", async () => {
			const options: DeFiLlamaModuleOptions = {};

			const module = await Test.createTestingModule({
				imports: [
					TestLoggerModule,
					DeFiLlamaModule.forRootAsync({
						imports: [TestLoggerModule],
						useFactory: async () => {
							await new Promise((resolve) => setTimeout(resolve, 10));
							return options;
						},
					}),
				],
			}).compile();

			const service = module.get<DeFiLlamaService>(DeFiLlamaService);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});

		it("должен создать модуль с inject зависимостями", async () => {
			const options: DeFiLlamaModuleOptions = {
				baseUrl: "https://api.llama.fi",
			};

			// Создаем отдельный модуль с провайдером для тестирования inject
			@Module({
				providers: [
					{
						provide: "TEST_CONFIG_TOKEN",
						useValue: options,
					},
				],
				exports: ["TEST_CONFIG_TOKEN"],
			})
			class TestConfigModule {}

			const module = await Test.createTestingModule({
				imports: [
					TestLoggerModule,
					TestConfigModule,
					DeFiLlamaModule.forRootAsync({
						imports: [TestLoggerModule, TestConfigModule],
						useFactory: (injectedOptions: DeFiLlamaModuleOptions) => injectedOptions,
						inject: ["TEST_CONFIG_TOKEN"],
					}),
				],
			}).compile();

			const service = module.get<DeFiLlamaService>(DeFiLlamaService);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});

		it("должен создать модуль с imports", async () => {
			const options: DeFiLlamaModuleOptions = {};

			const TestModule = class TestModule {};

			const module = await Test.createTestingModule({
				imports: [
					TestLoggerModule,
					DeFiLlamaModule.forRootAsync({
						imports: [TestLoggerModule, TestModule],
						useFactory: () => options,
					}),
				],
			}).compile();

			const service = module.get<DeFiLlamaService>(DeFiLlamaService);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});

		it("должен экспортировать DeFiLlamaService", async () => {
			const options: DeFiLlamaModuleOptions = {};

			const module = await Test.createTestingModule({
				imports: [
					TestLoggerModule,
					DeFiLlamaModule.forRootAsync({
						imports: [TestLoggerModule],
						useFactory: () => options,
					}),
				],
			}).compile();

			const service = module.get<DeFiLlamaService>(DeFiLlamaService);

			expect(service).toBeDefined();
		});

		it("должен создать модуль без inject если не указан", async () => {
			const options: DeFiLlamaModuleOptions = {};

			const module = await Test.createTestingModule({
				imports: [
					TestLoggerModule,
					DeFiLlamaModule.forRootAsync({
						imports: [TestLoggerModule],
						useFactory: () => options,
					}),
				],
			}).compile();

			const service = module.get<DeFiLlamaService>(DeFiLlamaService);

			expect(service).toBeInstanceOf(DeFiLlamaService);
		});

		it("должен создать модуль без imports если не указан", () => {
			const options: DeFiLlamaModuleOptions = {};

			const moduleOptions = {
				useFactory: () => options,
			} as DeFiLlamaModuleAsyncOptions;

			const dynamicModule = DeFiLlamaModule.forRootAsync(moduleOptions);

			expect(dynamicModule.imports).toEqual([]);
			expect(dynamicModule.module).toBe(DeFiLlamaModule);
			expect(dynamicModule.providers).toBeDefined();
			expect(dynamicModule.exports).toContain(DeFiLlamaService);
		});
	});
});

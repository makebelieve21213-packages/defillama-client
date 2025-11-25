import { DEFILLAMA_CLIENT_OPTIONS } from "src/utils/injection-keys";

describe("injection-keys", () => {
	describe("DEFILLAMA_CLIENT_OPTIONS", () => {
		it("должен экспортировать константу", () => {
			expect(DEFILLAMA_CLIENT_OPTIONS).toBeDefined();
		});

		it("должен иметь символьное значение", () => {
			expect(typeof DEFILLAMA_CLIENT_OPTIONS).toBe("symbol");
		});

		it("должен иметь правильное значение", () => {
			expect(DEFILLAMA_CLIENT_OPTIONS.toString()).toBe("Symbol(DEFILLAMA_CLIENT_OPTIONS)");
		});
	});
});

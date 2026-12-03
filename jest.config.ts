import type { Config } from "jest";
import dotenv from "dotenv";
import nextJest from "next/jest.js";

dotenv.config({ path: ".env.development", quiet: true });

const createJestConfig = nextJest({ dir: "." });

const config: Config = {
  testEnvironment: "node",
  moduleDirectories: ["node_modules", "<rootDir>"],
  testTimeout: 60000,
  // Cobertura só do código que roda dentro do processo do Jest. As rotas de
  // app/ rodam no `next dev` e são testadas por HTTP, então não entram aqui.
  // Sem limite mínimo por enquanto: o número aparece no log e no artefato do CI.
  collectCoverageFrom: [
    "infra/**/*.ts",
    "lib/**/*.ts",
    "models/**/*.ts",
    "!infra/scripts/**",
    "!infra/migrations/**",
  ],
  coverageReporters: ["text", "text-summary", "lcov"],
};

export default createJestConfig(config);

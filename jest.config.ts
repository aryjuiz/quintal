import type { Config } from "jest";
import dotenv from "dotenv";
import nextJest from "next/jest.js";

dotenv.config({ path: ".env.development", quiet: true });

const createJestConfig = nextJest({ dir: "." });

const config: Config = {
  testEnvironment: "node",
  moduleDirectories: ["node_modules", "<rootDir>"],
  testTimeout: 60000,
  setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
};

export default createJestConfig(config);

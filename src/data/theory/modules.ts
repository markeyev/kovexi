import { MODULE_1_EVM } from "./module1-evm";
import { MODULE_2_SOLIDITY } from "./module2-solidity";
import { MODULE_3_STANDARDS } from "./module3-standards";
import { MODULE_4_ARCHITECTURE } from "./module4-architecture";
import { MODULE_5_SECURITY } from "./module5-security";
import { MODULE_6_PROTOCOL } from "./module6-protocol";
import type { TheoryModule } from "./types";

export type {
  TheoryDeepDive,
  TheoryEvmTraceStep,
  TheoryLesson,
  TheoryModule,
  TheoryQuizQuestion,
  TheoryReference,
  TheorySection,
} from "./types";

export const THEORY_MODULES: TheoryModule[] = [
  MODULE_1_EVM,
  MODULE_2_SOLIDITY,
  MODULE_3_STANDARDS,
  MODULE_4_ARCHITECTURE,
  MODULE_5_SECURITY,
  MODULE_6_PROTOCOL,
];

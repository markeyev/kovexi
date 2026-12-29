export interface TheoryQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TheorySection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  codeComparison?: {
    title: string;
    badLabel: string;
    badCode: string;
    goodLabel: string;
    goodCode: string;
    explanation: string;
  };
  workedExample?: {
    title: string;
    steps: string[];
    result: string;
  };
  keyTakeaway?: string;
}

export interface TheoryEvmTraceStep {
  op: string;
  stackOrState: string;
  gas?: string;
  note: string;
}

export interface TheoryDeepDive {
  subtitle: string;
  sections: TheorySection[];
  evmTrace: {
    title: string;
    steps: TheoryEvmTraceStep[];
  };
  productionIncident: {
    title: string;
    protocol: string;
    rootCause: string;
    fix: string;
  };
  handsOnChallenge: {
    title: string;
    goal: string;
    fileName: string;
    code: string;
  };
}

export interface TheoryReference {
  label: string;
  url: string;
  note: string;
}

export interface TheoryLesson {
  id: string;
  title: string;
  readTimeMin: number;
  summary: string;
  analogy: {
    title: string;
    story: string;
  };
  glossary: {
    term: string;
    definition: string;
  }[];
  sections: TheorySection[];
  quickCheck: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  deepDive: TheoryDeepDive;
  furtherReading?: TheoryReference[];
  visualizer?:
    | "storage-packing"
    | "eip1559-gas"
    | "abi-encoder"
    | "reentrancy-sim"
    | "data-locations"
    | "erc4626-math"
    | "proxy-collision"
    | "key-signature-lab"
    | "tx-lifecycle-l2";
  sandboxSnippet?: {
    title: string;
    fileName: string;
    code: string;
  };
}

export interface TheoryModule {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  lessons: TheoryLesson[];
  quiz: TheoryQuizQuestion[];
}

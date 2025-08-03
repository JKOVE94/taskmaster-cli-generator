export interface ProjectInfo {
  name: string;
  description: string;
  type: 'web-app' | 'mobile' | 'api' | 'cli' | 'library' | 'ai-ml';
  author?: string;
  license?: string;
  repository?: string;
}

export interface TechStack {
  frontend?: string;
  backend?: string;
  database?: string;
  styling?: string;
  testing?: string;
  deployment?: string;
  packageManager?: 'npm' | 'yarn' | 'pnpm';
  language?: 'typescript' | 'javascript' | 'python' | 'go' | 'rust';
}

export interface AgentConfig {
  main: {
    provider: 'claude-code' | 'gemini' | 'openai';
    model: string;
    priority: number;
  };
  research: {
    provider: 'gemini' | 'claude-code' | 'perplexity';
    model: string;
    priority: number;
  };
  review: {
    provider: 'cursor' | 'claude-code' | 'copilot';
    model: string;
    priority: number;
  };
  smartDispatcher: {
    enabled: boolean;
    autoExecute: boolean;
    showConfidence: boolean;
    customKeywords: Record<string, string[]>;
    weights: Record<string, number>;
    thresholds: {
      minConfidence: number;
      superClaude: number;
      autoExecute: number;
    };
  };
}

export interface SmartAgentConfig {
  enabled: boolean;
  defaultMode: 'auto' | 'manual';
  autoExecute: boolean;
  showConfidence: boolean;
  debugMode: boolean;
  
  // CLI 명령어
  geminiCommand: string;
  claudeCommand: string;
  
  // 키워드 설정
  keywords: {
    gemini: {
      basic: string[];
      custom: string[];
    };
    claude: {
      develop: string[];
      debug: string[];
      custom: string[];
    };
    superClaude: {
      test: {
        basic: string[];
        tools: string[];
        custom: string[];
      };
      design: {
        basic: string[];
        pattern: string[];
        custom: string[];
      };
      task: {
        api: string[];
        frontend: string[];
        backend: string[];
        custom: string[];
      };
      clean: {
        optimize: string[];
        devops: string[];
        custom: string[];
      };
    };
  };
  
  // 가중치
  weights: {
    geminiCli: number;
    claudeCode: number;
    superClaudeTest: number;
    superClaudeDesign: number;
    superClaudeTask: number;
    superClaudeClean: number;
  };
  
  // 임계값
  thresholds: {
    minConfidence: number;
    superClaude: number;
    autoExecute: number;
  };
  
  // 프로젝트별 설정
  project: {
    name: string;
    type: string;
    description: string;
    mainTechStack: string;
    teamFocus: string;
  };
}

export interface TaskmasterConfig {
  models: {
    main: ModelConfig;
    research: ModelConfig;
    fallback: ModelConfig;
  };
  claudeCode?: {
    maxTurns: number;
    customSystemPrompt?: string;
    appendSystemPrompt?: string;
    permissionMode: 'default' | 'acceptEdits' | 'plan' | 'bypassPermissions';
    allowedTools?: string[];
    disallowedTools?: string[];
  };
  commandSpecific?: Record<string, any>;
  smartAgent?: SmartAgentConfig;
}

export interface ModelConfig {
  provider: string;
  modelId: string;
  maxTokens?: number;
  temperature?: number;
  apiKey?: string;
}

export interface ProjectTemplate {
  name: string;
  type: ProjectInfo['type'];
  description: string;
  techStack: TechStack;
  files: TemplateFile[];
  dependencies: string[];
  devDependencies: string[];
  scripts: Record<string, string>;
}

export interface TemplateFile {
  path: string;
  content: string;
  isTemplate: boolean;
}

export interface CLIOptions {
  name?: string;
  description?: string;
  type?: string;
  stack?: string;
  skipGit?: boolean;
  skipInstall?: boolean;
  verbose?: boolean;
  noColor?: boolean;
}

export interface WorkflowStep {
  title: string;
  description: string;
  agent: 'claude-code' | 'gemini' | 'cursor' | 'smart-dispatcher';
  mode?: 'test' | 'design' | 'task' | 'clean';
  priority: number;
  dependencies?: string[];
}

export interface TeamConfig {
  name: string;
  focus: 'frontend' | 'backend' | 'fullstack' | 'devops' | 'qa' | 'ai-ml';
  customKeywords: Record<string, string[]>;
  preferredAgents: Record<string, string>;
  weights: Record<string, number>;
}

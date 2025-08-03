import inquirer from 'inquirer';
import chalk from 'chalk';
import ora from 'ora';
import { Listr } from 'listr2';
import path from 'path';
import fs from 'fs-extra';
import { ProjectBuilder } from '../utils/project-builder.js';
import { TemplateManager } from '../utils/template-manager.js';
import { AgentConfigurer } from '../utils/agent-configurer.js';
import { SmartAgentDispatcherIntegration } from '../integrations/smart-agent-dispatcher.js';
import { Logger } from '../utils/logger.js';
import { ProjectInfo, TechStack, AgentConfig } from '../types/project.js';

export class InitCommand {
  private projectBuilder: ProjectBuilder;
  private templateManager: TemplateManager;
  private agentConfigurer: AgentConfigurer;
  private smartAgentIntegration: SmartAgentDispatcherIntegration;

  constructor(private logger: Logger) {
    this.projectBuilder = new ProjectBuilder(logger);
    this.templateManager = new TemplateManager(logger);
    this.agentConfigurer = new AgentConfigurer(logger);
    this.smartAgentIntegration = new SmartAgentDispatcherIntegration(logger);
  }

  async execute(options: any): Promise<void> {
    console.log(chalk.blue.bold('🚀 TaskMaster 프로젝트 설정을 시작합니다.\n'));
    console.log(chalk.green('📱 Smart Agent Dispatcher가 자동으로 통합됩니다!\n'));

    let projectInfo: ProjectInfo;
    let techStack: TechStack;
    let agentConfig: AgentConfig;

    // 옵션이 제공된 경우 빠른 설정
    if (options.name && options.type) {
      projectInfo = this.createProjectInfoFromOptions(options);
      techStack = this.createTechStackFromOptions(options);
      agentConfig = this.createDefaultAgentConfig();
    } else {
      // 대화형 설정
      projectInfo = await this.collectProjectInfo(options);
      techStack = await this.selectTechStack(projectInfo);
      agentConfig = await this.configureAgents();
    }

    const projectPath = path.resolve(projectInfo.name);

    // 프로젝트 생성 작업 목록
    const tasks = new Listr([
      {
        title: '프로젝트 디렉토리 생성',
        task: async () => {
          await this.projectBuilder.createProjectDirectory(projectInfo.name);
        }
      },
      {
        title: '📱 Smart Agent Dispatcher 설정 생성',
        task: async () => {
          await this.smartAgentIntegration.generateSmartAgentConfig(
            projectInfo,
            techStack,
            projectPath
          );
        }
      },
      {
        title: 'TaskMaster 초기화',
        task: async () => {
          await this.projectBuilder.initializeTaskmaster(projectInfo, techStack, agentConfig);
        }
      },
      {
        title: 'PRD 파일 생성',
        task: async () => {
          await this.templateManager.generatePRD(projectInfo, techStack);
        }
      },
      {
        title: '설정 파일 생성',
        task: async () => {
          await this.templateManager.generateConfigs(agentConfig, techStack);
        }
      },
      {
        title: '🎯 Cursor MCP 설정 (Smart Agent 포함)',
        task: async () => {
          await this.smartAgentIntegration.generateCursorMCPConfig(projectPath);
        }
      },
      {
        title: 'AI 에이전트 설정',
        task: async () => {
          await this.agentConfigurer.setupAgents(agentConfig);
        }
      },
      {
        title: '📚 Smart Agent 사용법 가이드 생성',
        task: async () => {
          await this.smartAgentIntegration.generateUsageGuide(projectPath, projectInfo);
        }
      },
      {
        title: 'Git 초기화',
        skip: () => options.skipGit,
        task: async () => {
          await this.projectBuilder.initializeGit();
        }
      },
      {
        title: '패키지 설치',
        skip: () => options.skipInstall,
        task: async () => {
          await this.projectBuilder.installPackages(techStack);
        }
      }
    ]);

    try {
      await tasks.run();
      this.showCompletionMessage(projectInfo);
    } catch (error) {
      this.logger.error('프로젝트 생성 중 오류 발생:', error);
      throw error;
    }
  }

  private async collectProjectInfo(options: any): Promise<ProjectInfo> {
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'name',
        message: '프로젝트명을 입력하세요:',
        default: options.name || 'my-taskmaster-project',
        validate: (input: string) => {
          if (!input.trim()) return '프로젝트명은 필수입니다.';
          if (!/^[a-zA-Z0-9-_]+$/.test(input)) return '프로젝트명은 영문, 숫자, 하이픈, 언더스코어만 사용 가능합니다.';
          return true;
        }
      },
      {
        type: 'input',
        name: 'description',
        message: '프로젝트 설명을 입력하세요:',
        default: options.description || 'TaskMaster AI를 활용한 프로젝트'
      },
      {
        type: 'list',
        name: 'type',
        message: '프로젝트 타입을 선택하세요:',
        choices: [
          { name: '🌐 웹 애플리케이션', value: 'web-app' },
          { name: '📱 모바일 앱', value: 'mobile' },
          { name: '🔌 API 서버', value: 'api' },
          { name: '⚙️ CLI 도구', value: 'cli' },
          { name: '📚 라이브러리', value: 'library' },
          { name: '🤖 AI/ML 프로젝트', value: 'ai-ml' }
        ]
      },
      {
        type: 'input',
        name: 'author',
        message: '작성자를 입력하세요:',
        default: 'Developer'
      }
    ]);

    return answers as ProjectInfo;
  }

  private async selectTechStack(projectInfo: ProjectInfo): Promise<TechStack> {
    const questions = [];

    // 프로젝트 타입별 기술 스택 질문
    if (projectInfo.type === 'web-app') {
      questions.push(
        {
          type: 'list',
          name: 'frontend',
          message: '프론트엔드 프레임워크를 선택하세요:',
          choices: [
            { name: 'React', value: 'react' },
            { name: 'Vue.js', value: 'vue' },
            { name: 'Svelte', value: 'svelte' },
            { name: 'Angular', value: 'angular' },
            { name: 'Vanilla JS', value: 'vanilla' }
          ]
        },
        {
          type: 'list',
          name: 'styling',
          message: 'CSS 프레임워크를 선택하세요:',
          choices: [
            { name: 'Tailwind CSS', value: 'tailwind' },
            { name: 'Styled Components', value: 'styled-components' },
            { name: 'Emotion', value: 'emotion' },
            { name: 'Vanilla CSS', value: 'css' }
          ]
        }
      );
    }

    if (['web-app', 'api'].includes(projectInfo.type)) {
      questions.push({
        type: 'list',
        name: 'backend',
        message: '백엔드 기술을 선택하세요:',
        choices: [
          { name: 'Node.js + Express', value: 'express' },
          { name: 'Node.js + Fastify', value: 'fastify' },
          { name: 'Python + FastAPI', value: 'fastapi' },
          { name: 'Python + Django', value: 'django' },
          { name: 'Go + Gin', value: 'gin' },
          { name: '스킵', value: null }
        ]
      });
    }

    if (['web-app', 'api', 'mobile'].includes(projectInfo.type)) {
      questions.push({
        type: 'list',
        name: 'database',
        message: '데이터베이스를 선택하세요:',
        choices: [
          { name: 'PostgreSQL', value: 'postgresql' },
          { name: 'MongoDB', value: 'mongodb' },
          { name: 'MySQL', value: 'mysql' },
          { name: 'SQLite', value: 'sqlite' },
          { name: '스킵', value: null }
        ]
      });
    }

    // 공통 질문
    questions.push(
      {
        type: 'list',
        name: 'language',
        message: '주 언어를 선택하세요:',
        choices: [
          { name: 'TypeScript', value: 'typescript' },
          { name: 'JavaScript', value: 'javascript' },
          { name: 'Python', value: 'python' },
          { name: 'Go', value: 'go' },
          { name: 'Rust', value: 'rust' }
        ]
      },
      {
        type: 'list',
        name: 'packageManager',
        message: '패키지 매니저를 선택하세요:',
        choices: [
          { name: 'npm', value: 'npm' },
          { name: 'yarn', value: 'yarn' },
          { name: 'pnpm', value: 'pnpm' }
        ]
      },
      {
        type: 'list',
        name: 'testing',
        message: '테스팅 프레임워크를 선택하세요:',
        choices: [
          { name: 'Jest', value: 'jest' },
          { name: 'Vitest', value: 'vitest' },
          { name: 'Cypress', value: 'cypress' },
          { name: 'Playwright', value: 'playwright' },
          { name: '스킵', value: null }
        ]
      }
    );

    const answers = await inquirer.prompt(questions);
    return answers as TechStack;
  }

  private async configureAgents(): Promise<AgentConfig> {
    console.log(chalk.yellow('\n🤖 AI 에이전트 설정'));
    console.log(chalk.gray('Smart Agent Dispatcher가 자동으로 최적 에이전트를 선택합니다.\n'));

    const answers = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'hasClaudePro',
        message: 'Claude Pro 구독이 있으신가요? (Claude Code CLI 무료 사용)',
        default: true
      },
      {
        type: 'confirm',
        name: 'hasGeminiApi',
        message: 'Gemini API 키가 있으신가요? (문서화/분석 작업용)',
        default: false
      },
      {
        type: 'confirm',
        name: 'enableSmartDispatcher',
        message: 'Smart Agent Dispatcher 자동 분류를 활성화하시겠습니까?',
        default: true
      },
      {
        type: 'list',
        name: 'defaultMode',
        message: '기본 동작 모드를 선택하세요:',
        choices: [
          { name: '🎯 자동 분류 (권장)', value: 'auto' },
          { name: '🔧 수동 선택', value: 'manual' }
        ],
        when: (answers) => answers.enableSmartDispatcher
      },
      {
        type: 'confirm',
        name: 'autoExecute',
        message: '높은 신뢰도일 때 자동 실행하시겠습니까?',
        default: false,
        when: (answers) => answers.enableSmartDispatcher
      }
    ]);

    return this.createAgentConfigFromAnswers(answers);
  }

  private createProjectInfoFromOptions(options: any): ProjectInfo {
    return {
      name: options.name,
      description: options.description || 'TaskMaster AI 프로젝트',
      type: options.type || 'web-app',
      author: 'Developer'
    };
  }

  private createTechStackFromOptions(options: any): TechStack {
    const stackMap: Record<string, TechStack> = {
      react: { frontend: 'react', language: 'typescript', styling: 'tailwind' },
      vue: { frontend: 'vue', language: 'typescript', styling: 'tailwind' },
      node: { backend: 'express', language: 'typescript', database: 'postgresql' },
      python: { backend: 'fastapi', language: 'python', database: 'postgresql' }
    };

    return stackMap[options.stack] || {
      language: 'typescript',
      packageManager: 'npm',
      testing: 'jest'
    };
  }

  private createDefaultAgentConfig(): AgentConfig {
    return {
      main: {
        provider: 'claude-code',
        model: 'sonnet',
        priority: 1
      },
      research: {
        provider: 'gemini',
        model: 'gemini-1.5-pro',
        priority: 2
      },
      review: {
        provider: 'cursor',
        model: 'cursor-agent',
        priority: 3
      },
      smartDispatcher: {
        enabled: true,
        autoExecute: false,
        showConfidence: true,
        customKeywords: {},
        weights: {
          'claude-code': 1.0,
          'gemini': 1.0,
          'super-claude-test': 2.0,
          'super-claude-design': 2.0,
          'super-claude-task': 1.8,
          'super-claude-clean': 1.5
        },
        thresholds: {
          minConfidence: 0.6,
          superClaude: 0.7,
          autoExecute: 0.8
        }
      }
    };
  }

  private createAgentConfigFromAnswers(answers: any): AgentConfig {
    const config = this.createDefaultAgentConfig();
    
    config.smartDispatcher.enabled = answers.enableSmartDispatcher;
    config.smartDispatcher.autoExecute = answers.autoExecute || false;
    
    if (answers.hasClaudePro) {
      config.main.provider = 'claude-code';
    }
    
    if (answers.hasGeminiApi) {
      config.research.provider = 'gemini';
    }

    return config;
  }

  private showCompletionMessage(projectInfo: ProjectInfo): void {
    console.log();
    console.log(chalk.green.bold('🎉 프로젝트 생성이 완료되었습니다!'));
    console.log();
    console.log(chalk.blue('📁 프로젝트 디렉토리:'), chalk.cyan(projectInfo.name));
    console.log();
    console.log(chalk.yellow.bold('📱 Smart Agent Dispatcher 설정됨!'));
    console.log(chalk.gray('  ├── .env (키워드 및 가중치 설정)'));
    console.log(chalk.gray('  ├── .vscode/settings.json (VS Code 단축키)'));
    console.log(chalk.gray('  ├── .cursor/mcp_config.json (Cursor 통합)'));
    console.log(chalk.gray('  └── SMART_AGENT_GUIDE.md (사용법 가이드)'));
    console.log();
    console.log(chalk.blue.bold('🚀 다음 단계:'));
    console.log(chalk.gray('1.'), chalk.cyan(`cd ${projectInfo.name}`));
    console.log(chalk.gray('2.'), chalk.cyan('code . # VS Code로 열기'));
    console.log(chalk.gray('3.'), chalk.cyan('Ctrl+Shift+A # Smart Agent 사용 시작'));
    console.log();
    console.log(chalk.blue.bold('🎯 Smart Agent 단축키:'));
    console.log(chalk.gray('  ├── Ctrl+Shift+A: 자동 분류'));
    console.log(chalk.gray('  ├── Ctrl+Shift+Q: 즉시 실행'));
    console.log(chalk.gray('  ├── Ctrl+Shift+T: 테스트 모드'));
    console.log(chalk.gray('  ├── Ctrl+Shift+D: 설계 모드'));
    console.log(chalk.gray('  ├── Ctrl+Shift+X: 작업 모드'));
    console.log(chalk.gray('  └── Ctrl+Shift+C: 정리 모드'));
    console.log();
    console.log(chalk.green('Happy coding with TaskMaster AI! 🤖✨'));
  }
}

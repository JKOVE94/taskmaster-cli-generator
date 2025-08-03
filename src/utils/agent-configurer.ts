import fs from 'fs-extra';
import path from 'path';
import { execa } from 'execa';
import { Logger } from './logger.js';
import { AgentConfig } from '../types/project.js';

export class AgentConfigurer {
  constructor(private logger: Logger) {}

  /**
   * AI 에이전트들 설정
   */
  async setupAgents(agentConfig: AgentConfig): Promise<void> {
    this.logger.info('AI 에이전트 설정 중...');

    // Claude Code CLI 설정
    if (agentConfig.main.provider === 'claude-code') {
      await this.setupClaudeCode();
    }

    // Gemini API 설정
    if (agentConfig.research.provider === 'gemini') {
      await this.setupGemini();
    }

    // 설정 검증
    await this.validateAgentSetup(agentConfig);

    this.logger.success('AI 에이전트 설정 완료');
  }

  /**
   * Claude Code CLI 설정
   */
  private async setupClaudeCode(): Promise<void> {
    this.logger.info('Claude Code CLI 설정 확인 중...');

    try {
      // Claude Code CLI 설치 확인
      await execa('claude', ['--version']);
      this.logger.success('Claude Code CLI 설치 확인됨');

      // 인증 상태 확인
      try {
        await execa('claude', ['auth', 'status']);
        this.logger.success('Claude Code CLI 인증 확인됨');
      } catch (authError) {
        this.logger.warn('Claude Code CLI 인증이 필요합니다.');
        this.logger.info('다음 명령어로 인증하세요: claude auth login');
      }

    } catch (error) {
      this.logger.warn('Claude Code CLI가 설치되지 않았습니다.');
      this.logger.info('설치 방법: npm install -g @anthropic-ai/claude-code');
    }
  }

  /**
   * Gemini API 설정
   */
  private async setupGemini(): Promise<void> {
    this.logger.info('Gemini API 설정 확인 중...');

    // .env 파일에서 API 키 확인
    const envPath = path.join(process.cwd(), '.env');
    
    try {
      const envContent = await fs.readFile(envPath, 'utf8');
      
      if (envContent.includes('GOOGLE_API_KEY=') && !envContent.includes('GOOGLE_API_KEY=your_gemini_api_key_here')) {
        this.logger.success('Gemini API 키 설정 확인됨');
      } else {
        this.logger.warn('Gemini API 키가 설정되지 않았습니다.');
        this.logger.info('.env 파일에서 GOOGLE_API_KEY를 설정하세요.');
        this.logger.info('API 키 발급: https://makersuite.google.com/app/apikey');
      }
    } catch (error) {
      this.logger.warn('.env 파일을 읽을 수 없습니다.');
    }
  }

  /**
   * 에이전트 설정 검증
   */
  private async validateAgentSetup(agentConfig: AgentConfig): Promise<void> {
    this.logger.info('에이전트 설정 검증 중...');

    const validationResults = {
      claudeCode: false,
      gemini: false,
      smartDispatcher: false
    };

    // Claude Code 검증
    if (agentConfig.main.provider === 'claude-code') {
      try {
        await execa('claude', ['--version']);
        validationResults.claudeCode = true;
      } catch (error) {
        this.logger.warn('Claude Code CLI 설정 확인 필요');
      }
    }

    // Gemini 검증
    if (agentConfig.research.provider === 'gemini') {
      const envPath = path.join(process.cwd(), '.env');
      try {
        const envContent = await fs.readFile(envPath, 'utf8');
        if (envContent.includes('GOOGLE_API_KEY=') && !envContent.includes('your_gemini_api_key_here')) {
          validationResults.gemini = true;
        }
      } catch (error) {
        // .env 파일이 없거나 읽을 수 없음
      }
    }

    // Smart Dispatcher 검증
    if (agentConfig.smartDispatcher.enabled) {
      const envPath = path.join(process.cwd(), '.env');
      const vscodeSettingsPath = path.join(process.cwd(), '.vscode', 'settings.json');
      
      if (await fs.pathExists(envPath) && await fs.pathExists(vscodeSettingsPath)) {
        validationResults.smartDispatcher = true;
      }
    }

    // 검증 결과 출력
    this.displayValidationResults(validationResults);
  }

  /**
   * 검증 결과 표시
   */
  private displayValidationResults(results: Record<string, boolean>): void {
    console.log('\n📋 에이전트 설정 상태:');
    
    const status = (isValid: boolean) => isValid ? '✅' : '❌';
    
    console.log(`  ${status(results.claudeCode)} Claude Code CLI`);
    console.log(`  ${status(results.gemini)} Gemini API`);
    console.log(`  ${status(results.smartDispatcher)} Smart Agent Dispatcher`);

    if (Object.values(results).every(r => r)) {
      this.logger.success('모든 에이전트가 올바르게 설정되었습니다!');
    } else {
      this.logger.warn('일부 에이전트 설정이 필요합니다. 위의 안내를 참고하세요.');
    }
  }

  /**
   * TaskMaster 명령어 설정
   */
  async setupTaskmasterCommands(): Promise<void> {
    this.logger.info('TaskMaster 명령어 설정 중...');

    try {
      // TaskMaster AI 설치 확인
      await execa('task-master', ['--version']);
      this.logger.success('TaskMaster AI 설치 확인됨');

      // 프로젝트 초기화 (이미 설정되어 있다면 스킵)
      const configPath = path.join('.taskmaster', 'config.json');
      if (await fs.pathExists(configPath)) {
        this.logger.info('TaskMaster 설정이 이미 존재합니다.');
      } else {
        this.logger.warn('TaskMaster 설정이 없습니다. 초기화가 필요합니다.');
      }

    } catch (error) {
      this.logger.warn('TaskMaster AI가 설치되지 않았습니다.');
      this.logger.info('설치 방법: npm install -g task-master-ai');
    }
  }

  /**
   * 개발 도구 설정 확인
   */
  async validateDevelopmentTools(): Promise<void> {
    this.logger.info('개발 도구 설정 확인 중...');

    const tools = [
      { name: 'Node.js', command: 'node', args: ['--version'] },
      { name: 'npm', command: 'npm', args: ['--version'] },
      { name: 'Git', command: 'git', args: ['--version'] }
    ];

    for (const tool of tools) {
      try {
        await execa(tool.command, tool.args);
        this.logger.success(`${tool.name} 설치 확인됨`);
      } catch (error) {
        this.logger.warn(`${tool.name}이 설치되지 않았습니다.`);
      }
    }
  }

  /**
   * VS Code 확장 프로그램 권장 설치
   */
  async recommendVSCodeExtensions(): Promise<void> {
    this.logger.info('VS Code 확장 프로그램 권장사항 생성 중...');

    const extensions = {
      recommendations: [
        'ms-vscode.vscode-typescript-next',
        'esbenp.prettier-vscode',
        'ms-vscode.vscode-eslint',
        'bradlc.vscode-tailwindcss',
        'ms-vscode.vscode-json',
        'formulahendry.auto-rename-tag',
        'christian-kohler.path-intellisense',
        'ms-vscode.vscode-todo-highlight'
      ],
      unwantedRecommendations: []
    };

    const extensionsPath = path.join('.vscode', 'extensions.json');
    await fs.writeJson(extensionsPath, extensions, { spaces: 2 });

    this.logger.success('VS Code 확장 프로그램 권장사항 생성 완료');
  }

  /**
   * 환경 변수 템플릿 업데이트
   */
  async updateEnvironmentTemplate(): Promise<void> {
    const envTemplatePath = path.join(process.cwd(), '.env.template');
    const envPath = path.join(process.cwd(), '.env');

    // .env.template이 있다면 .env와 동기화
    if (await fs.pathExists(envTemplatePath)) {
      const templateContent = await fs.readFile(envTemplatePath, 'utf8');
      
      // .env 파일이 없다면 템플릿에서 복사
      if (!await fs.pathExists(envPath)) {
        await fs.writeFile(envPath, templateContent);
        this.logger.success('.env 파일이 템플릿에서 생성되었습니다.');
        this.logger.info('필요한 API 키들을 설정해주세요.');
      }
    }
  }

  /**
   * 설정 상태 리포트 생성
   */
  async generateSetupReport(): Promise<void> {
    const report = {
      timestamp: new Date().toISOString(),
      projectPath: process.cwd(),
      projectName: path.basename(process.cwd()),
      tools: {
        nodeVersion: '',
        npmVersion: '',
        gitVersion: '',
        claudeCodeInstalled: false,
        taskmasterInstalled: false
      },
      configuration: {
        envFileExists: await fs.pathExists('.env'),
        taskmasterConfigExists: await fs.pathExists('.taskmaster/config.json'),
        vscodeSettingsExists: await fs.pathExists('.vscode/settings.json'),
        smartAgentConfigured: false
      }
    };

    // 도구 버전 확인
    try {
      const nodeResult = await execa('node', ['--version']);
      report.tools.nodeVersion = nodeResult.stdout;
    } catch (error) {}

    try {
      const npmResult = await execa('npm', ['--version']);
      report.tools.npmVersion = npmResult.stdout;
    } catch (error) {}

    try {
      const gitResult = await execa('git', ['--version']);
      report.tools.gitVersion = gitResult.stdout;
    } catch (error) {}

    try {
      await execa('claude', ['--version']);
      report.tools.claudeCodeInstalled = true;
    } catch (error) {}

    try {
      await execa('task-master', ['--version']);
      report.tools.taskmasterInstalled = true;
    } catch (error) {}

    // Smart Agent 설정 확인
    if (report.configuration.envFileExists && report.configuration.vscodeSettingsExists) {
      try {
        const envContent = await fs.readFile('.env', 'utf8');
        if (envContent.includes('SMART_AGENT_')) {
          report.configuration.smartAgentConfigured = true;
        }
      } catch (error) {}
    }

    // 리포트 저장
    const reportPath = path.join('.taskmaster', 'setup-report.json');
    await fs.writeJson(reportPath, report, { spaces: 2 });

    this.logger.success('설정 리포트 생성 완료: .taskmaster/setup-report.json');
  }
}

import fs from 'fs-extra';
import path from 'path';
import { Logger } from '../utils/logger.js';
import { ProjectInfo, TechStack } from '../types/project.js';

export class SmartAgentDispatcherIntegration {
  constructor(private logger: Logger) {}

  /**
   * Smart Agent Dispatcher .env 설정 생성
   */
  async generateSmartAgentConfig(
    projectInfo: ProjectInfo,
    techStack: TechStack,
    projectPath: string
  ): Promise<void> {
    this.logger.info('Smart Agent Dispatcher 설정 생성 중...');

    const envConfig = this.createEnvConfig(projectInfo, techStack);
    const envPath = path.join(projectPath, '.env');

    await fs.writeFile(envPath, envConfig);
    this.logger.info('.env 파일 생성 완료');

    // VS Code 설정도 함께 생성
    await this.generateVSCodeSettings(projectPath, techStack);
  }

  /**
   * 프로젝트 타입과 기술 스택에 따른 .env 설정 생성
   */
  private createEnvConfig(projectInfo: ProjectInfo, techStack: TechStack): string {
    const config = {
      basic: this.getBasicConfig(),
      keywords: this.getKeywordsConfig(projectInfo, techStack),
      weights: this.getWeightsConfig(projectInfo, techStack),
      thresholds: this.getThresholdsConfig(),
      custom: this.getCustomConfig(projectInfo, techStack)
    };

    return this.formatEnvConfig(config);
  }

  /**
   * 기본 설정
   */
  private getBasicConfig(): Record<string, string> {
    return {
      'SMART_AGENT_DEFAULT_MODE': 'auto',
      'SMART_AGENT_AUTO_EXECUTE': 'false',
      'SMART_AGENT_SHOW_CONFIDENCE': 'true',
      'GEMINI_CLI_COMMAND': 'gemini-cli',
      'CLAUDE_CODE_COMMAND': 'claude-code',
      'DEBUG_MODE': 'false'
    };
  }

  /**
   * 프로젝트 타입별 키워드 설정
   */
  private getKeywordsConfig(projectInfo: ProjectInfo, techStack: TechStack): Record<string, string> {
    const keywords: Record<string, string> = {
      // 공통 Gemini CLI 키워드 (문서/분석)
      'GEMINI_KEYWORDS_BASIC': '문서,documentation,readme,분석,analyze,설명,explain',
      'GEMINI_KEYWORDS_CUSTOM': '스펙,specification,가이드,guide,requirements',

      // 공통 Claude Code 키워드 (일반 코딩)
      'CLAUDE_KEYWORDS_DEVELOP': '개발,구현,create,build,implement,code',
      'CLAUDE_KEYWORDS_DEBUG': '버그,debug,수정,fix,error,issue',
      'CLAUDE_KEYWORDS_CUSTOM': '',

      // SuperClaude Test Mode 기본
      'SC_TEST_KEYWORDS_BASIC': 'test,테스트,unit,integration,testing',
      'SC_TEST_KEYWORDS_TOOLS': 'jest,cypress,playwright,vitest',
      'SC_TEST_KEYWORDS_CUSTOM': '',

      // SuperClaude Design Mode 기본
      'SC_DESIGN_KEYWORDS_BASIC': '설계,architecture,refactor,design,pattern',
      'SC_DESIGN_KEYWORDS_PATTERN': 'solid,clean,mvc,mvp,repository',
      'SC_DESIGN_KEYWORDS_CUSTOM': '',

      // SuperClaude Task Mode 기본
      'SC_TASK_KEYWORDS_API': 'api,endpoint,rest,graphql,route',
      'SC_TASK_KEYWORDS_FRONTEND': 'component,ui,ux,interface,view',
      'SC_TASK_KEYWORDS_BACKEND': 'server,database,middleware,service',
      'SC_TASK_KEYWORDS_CUSTOM': '',

      // SuperClaude Clean Mode 기본
      'SC_CLEAN_KEYWORDS_OPTIMIZE': '최적화,performance,속도,optimize',
      'SC_CLEAN_KEYWORDS_DEVOPS': 'deploy,ci/cd,docker,kubernetes',
      'SC_CLEAN_KEYWORDS_CUSTOM': ''
    };

    // 프로젝트 타입별 커스터마이징
    switch (projectInfo.type) {
      case 'web-app':
        keywords['SC_TASK_KEYWORDS_CUSTOM'] = this.getWebAppKeywords(techStack);
        keywords['SC_TEST_KEYWORDS_CUSTOM'] = 'react-testing-library,enzyme,storybook';
        keywords['SC_CLEAN_KEYWORDS_CUSTOM'] = 'lighthouse,accessibility,responsive,bundle-size';
        break;

      case 'api':
        keywords['SC_TASK_KEYWORDS_CUSTOM'] = this.getApiKeywords(techStack);
        keywords['SC_TEST_KEYWORDS_CUSTOM'] = 'postman,supertest,load-test,api-test';
        keywords['SC_CLEAN_KEYWORDS_CUSTOM'] = 'caching,indexing,query-optimization,rate-limiting';
        break;

      case 'mobile':
        keywords['SC_TASK_KEYWORDS_CUSTOM'] = 'react-native,flutter,ios,android,mobile';
        keywords['SC_TEST_KEYWORDS_CUSTOM'] = 'detox,appium,flipper';
        keywords['SC_CLEAN_KEYWORDS_CUSTOM'] = 'performance,memory,battery,offline';
        break;

      case 'cli':
        keywords['SC_TASK_KEYWORDS_CUSTOM'] = 'command,argument,flag,terminal,bash';
        keywords['SC_TEST_KEYWORDS_CUSTOM'] = 'cli-testing,command-test';
        keywords['SC_CLEAN_KEYWORDS_CUSTOM'] = 'executable,binary,distribution';
        break;

      case 'ai-ml':
        keywords['SC_TASK_KEYWORDS_CUSTOM'] = 'model,training,inference,dataset,neural-network';
        keywords['SC_TEST_KEYWORDS_CUSTOM'] = 'model-validation,dataset-test,accuracy';
        keywords['SC_CLEAN_KEYWORDS_CUSTOM'] = 'model-optimization,gpu,memory-efficient';
        break;
    }

    return keywords;
  }

  /**
   * 웹 앱 특화 키워드
   */
  private getWebAppKeywords(techStack: TechStack): string {
    const keywords = [];
    
    if (techStack.frontend?.includes('react')) {
      keywords.push('react', 'jsx', 'hooks', 'useState', 'useEffect', 'context');
    }
    if (techStack.frontend?.includes('vue')) {
      keywords.push('vue', 'composition-api', 'pinia', 'nuxt');
    }
    if (techStack.frontend?.includes('svelte')) {
      keywords.push('svelte', 'sveltekit', 'stores');
    }
    if (techStack.styling?.includes('tailwind')) {
      keywords.push('tailwind', 'responsive', 'utility-first');
    }
    if (techStack.styling?.includes('styled-components')) {
      keywords.push('styled-components', 'css-in-js');
    }

    return keywords.join(',');
  }

  /**
   * API 특화 키워드
   */
  private getApiKeywords(techStack: TechStack): string {
    const keywords = [];

    if (techStack.backend?.includes('express')) {
      keywords.push('express', 'middleware', 'router');
    }
    if (techStack.backend?.includes('fastapi')) {
      keywords.push('fastapi', 'pydantic', 'async');
    }
    if (techStack.backend?.includes('spring')) {
      keywords.push('spring', 'spring-boot', 'jpa', 'hibernate');
    }
    if (techStack.database?.includes('postgresql')) {
      keywords.push('postgresql', 'sql', 'transaction');
    }
    if (techStack.database?.includes('mongodb')) {
      keywords.push('mongodb', 'mongoose', 'aggregation');
    }

    return keywords.join(',');
  }

  /**
   * 가중치 설정 (프로젝트 타입별 최적화)
   */
  private getWeightsConfig(projectInfo: ProjectInfo, techStack: TechStack): Record<string, string> {
    const baseWeights = {
      'WEIGHT_GEMINI_CLI': '1.0',
      'WEIGHT_CLAUDE_CODE': '1.0',
      'WEIGHT_SUPER_CLAUDE_TEST': '2.0',
      'WEIGHT_SUPER_CLAUDE_DESIGN': '2.0',
      'WEIGHT_SUPER_CLAUDE_TASK': '1.8',
      'WEIGHT_SUPER_CLAUDE_CLEAN': '1.5'
    };

    // 프로젝트 타입별 가중치 조정
    switch (projectInfo.type) {
      case 'web-app':
        baseWeights['WEIGHT_SUPER_CLAUDE_TASK'] = '2.2'; // UI 작업 많음
        baseWeights['WEIGHT_SUPER_CLAUDE_CLEAN'] = '1.8'; // 성능 최적화 중요
        break;

      case 'api':
        baseWeights['WEIGHT_SUPER_CLAUDE_TEST'] = '2.5'; // API 테스트 중요
        baseWeights['WEIGHT_SUPER_CLAUDE_DESIGN'] = '2.2'; // 아키텍처 중요
        break;

      case 'cli':
        baseWeights['WEIGHT_GEMINI_CLI'] = '1.5'; // 문서화 중요
        baseWeights['WEIGHT_SUPER_CLAUDE_TASK'] = '2.0'; // 명령어 구현
        break;

      case 'ai-ml':
        baseWeights['WEIGHT_GEMINI_CLI'] = '1.8'; // 리서치/분석 중요
        baseWeights['WEIGHT_SUPER_CLAUDE_DESIGN'] = '2.5'; // 모델 설계 중요
        break;
    }

    return baseWeights;
  }

  /**
   * 임계값 설정
   */
  private getThresholdsConfig(): Record<string, string> {
    return {
      'MIN_CONFIDENCE_THRESHOLD': '0.6',
      'SUPER_CLAUDE_THRESHOLD': '0.7',
      'AUTO_EXECUTE_THRESHOLD': '0.8'
    };
  }

  /**
   * 커스텀 설정 (팀/회사별)
   */
  private getCustomConfig(projectInfo: ProjectInfo, techStack: TechStack): Record<string, string> {
    return {
      'PROJECT_NAME': projectInfo.name,
      'PROJECT_TYPE': projectInfo.type,
      'PROJECT_DESCRIPTION': projectInfo.description,
      'MAIN_TECH_STACK': this.getMainTechStack(techStack),
      'TEAM_FOCUS': this.getTeamFocus(projectInfo.type)
    };
  }

  /**
   * 메인 기술 스택 문자열
   */
  private getMainTechStack(techStack: TechStack): string {
    const stack = [];
    if (techStack.frontend) stack.push(techStack.frontend);
    if (techStack.backend) stack.push(techStack.backend);
    if (techStack.database) stack.push(techStack.database);
    return stack.join(',');
  }

  /**
   * 팀 포커스 설정
   */
  private getTeamFocus(projectType: string): string {
    const focusMap: Record<string, string> = {
      'web-app': 'frontend,ui-ux,performance',
      'api': 'backend,architecture,testing',
      'mobile': 'mobile,performance,user-experience',
      'cli': 'automation,documentation,usability',
      'ai-ml': 'research,modeling,optimization'
    };
    return focusMap[projectType] || 'general-development';
  }

  /**
   * .env 포맷팅
   */
  private formatEnvConfig(config: any): string {
    const sections = [
      '# 🤖 Smart Agent Dispatcher 설정',
      '# Generated by tm-setup CLI',
      '',
      '# 🔧 기본 동작',
      ...this.formatSection(config.basic),
      '',
      '# 📋 키워드 설정',
      ...this.formatSection(config.keywords),
      '',
      '# ⚖️ 가중치 설정',
      ...this.formatSection(config.weights),
      '',
      '# 🎯 임계값 설정',
      ...this.formatSection(config.thresholds),
      '',
      '# 🎨 프로젝트 커스텀 설정',
      ...this.formatSection(config.custom)
    ];

    return sections.join('\n');
  }

  /**
   * 섹션 포맷팅
   */
  private formatSection(section: Record<string, string>): string[] {
    return Object.entries(section).map(([key, value]) => `${key}=${value}`);
  }

  /**
   * VS Code 설정 생성
   */
  private async generateVSCodeSettings(projectPath: string, techStack: TechStack): Promise<void> {
    const vscodeDir = path.join(projectPath, '.vscode');
    await fs.ensureDir(vscodeDir);

    const settings = {
      "smartAgent.enabled": true,
      "smartAgent.autoExecute": false,
      "smartAgent.showConfidence": true,
      "smartAgent.debugMode": false,
      "smartAgent.configPath": ".env",
      "smartAgent.shortcuts": {
        "analyze": "ctrl+shift+a",
        "execute": "ctrl+shift+q", 
        "selected": "ctrl+shift+s",
        "test": "ctrl+shift+t",
        "design": "ctrl+shift+d",
        "task": "ctrl+shift+x",
        "clean": "ctrl+shift+c"
      }
    };

    const settingsPath = path.join(vscodeDir, 'settings.json');
    await fs.writeJson(settingsPath, settings, { spaces: 2 });
    this.logger.info('VS Code 설정 파일 생성 완료');
  }

  /**
   * Cursor MCP 설정 생성 (Smart Agent Dispatcher 포함)
   */
  async generateCursorMCPConfig(projectPath: string): Promise<void> {
    const cursorDir = path.join(projectPath, '.cursor');
    await fs.ensureDir(cursorDir);

    const mcpConfig = {
      "mcpServers": {
        "taskmaster-ai": {
          "command": "npx",
          "args": ["-y", "--package=task-master-ai", "task-master-ai"],
          "env": {
            "USE_CLAUDE_CODE": "true",
            "SMART_AGENT_INTEGRATION": "true"
          }
        },
        "smart-agent-dispatcher": {
          "command": "npx", 
          "args": ["-y", "--package=smart-agent-dispatcher", "smart-agent-dispatcher"],
          "env": {
            "CONFIG_PATH": ".env"
          }
        }
      }
    };

    const mcpPath = path.join(cursorDir, 'mcp_config.json');
    await fs.writeJson(mcpPath, mcpConfig, { spaces: 2 });
    this.logger.info('Cursor MCP 설정 파일 생성 완료');
  }

  /**
   * 사용법 가이드 생성
   */
  async generateUsageGuide(projectPath: string, projectInfo: ProjectInfo): Promise<void> {
    const guide = this.createUsageGuide(projectInfo);
    const guidePath = path.join(projectPath, 'SMART_AGENT_GUIDE.md');
    
    await fs.writeFile(guidePath, guide);
    this.logger.info('Smart Agent 사용법 가이드 생성 완료');
  }

  /**
   * 사용법 가이드 내용 생성
   */
  private createUsageGuide(projectInfo: ProjectInfo): string {
    return `# ${projectInfo.name} - Smart Agent Dispatcher 가이드

## 🚀 빠른 시작

### 기본 단축키
| 단축키 | 기능 | 설명 |
|--------|------|------|
| \`Ctrl+Shift+A\` | 🎯 자동 분류 | 작업 내용을 분석하여 최적의 AI 에이전트 선택 |
| \`Ctrl+Shift+Q\` | ⚡ 즉시 실행 | 가장 높은 신뢰도의 에이전트로 즉시 실행 |
| \`Ctrl+Shift+S\` | 📝 선택 코드 | 선택된 코드를 기반으로 작업 실행 |

### SuperClaude 모드 직접 실행
| 단축키 | 모드 | 용도 |
|--------|------|------|
| \`Ctrl+Shift+T\` | 🧪 Test | 테스트 코드 생성, 검증 |
| \`Ctrl+Shift+D\` | 🏗️ Design | 아키텍처 설계, 리팩토링 |
| \`Ctrl+Shift+X\` | ⚡ Task | 복잡한 기능 구현 |
| \`Ctrl+Shift+C\` | ✨ Clean | 코드 정리, 최적화 |

## 🎯 ${projectInfo.type} 프로젝트 최적화 설정

### 자동 분류 예시

**문서화 작업** → Gemini CLI
\`\`\`
"API 문서 작성해줘"
"README 파일 업데이트"
"코드 주석 분석"
\`\`\`

**일반 개발** → Claude Code
\`\`\`
"로그인 기능 구현"
"버그 수정"
"새 컴포넌트 생성"
\`\`\`

**테스트 작업** → SuperClaude Test 모드
\`\`\`
"단위 테스트 작성"
"integration test 추가"
"테스트 커버리지 확인"
\`\`\`

**아키텍처 작업** → SuperClaude Design 모드
\`\`\`
"코드 리팩토링"
"아키텍처 설계"
"디자인 패턴 적용"
\`\`\`

## ⚙️ 커스터마이징

### .env 파일 편집
\`\`\`bash
# 프로젝트 루트의 .env 파일에서 키워드 추가
SC_TASK_KEYWORDS_CUSTOM=your-custom-keywords
\`\`\`

### 가중치 조정
\`\`\`bash
# 특정 에이전트 우선순위 높이기
WEIGHT_SUPER_CLAUDE_TEST=3.0
\`\`\`

## 🔧 문제 해결

### 설정 다시 로드
\`\`\`
Ctrl+Shift+P → "Reload Smart Agent Configuration"
\`\`\`

### 분류 분석 도구
\`\`\`
Ctrl+Shift+P → "Analyze Keywords"
\`\`\`

### 설정 상태 확인
\`\`\`
Ctrl+Shift+P → "Show Smart Agent Status"
\`\`\`

## 📊 효율적인 사용 팁

1. **명확한 키워드 사용**: "테스트", "구현", "문서", "설계" 등
2. **작업 범위 명시**: "단위 테스트", "API 구현", "전체 리팩토링" 등
3. **기술 스택 언급**: "React 컴포넌트", "Express 라우터" 등

프로젝트에 최적화된 AI 에이전트 시스템을 활용하여 개발 생산성을 극대화하세요!
`;
  }
}

import fs from 'fs-extra';
import path from 'path';
import Handlebars from 'handlebars';
import { Logger } from './logger.js';
import { ProjectInfo, TechStack } from '../types/project.js';

export class TemplateManager {
  constructor(private logger: Logger) {
    this.registerHandlebarsHelpers();
  }

  /**
   * PRD 템플릿 생성
   */
  async generatePRD(projectInfo: ProjectInfo, techStack: TechStack): Promise<void> {
    this.logger.info('PRD 파일 생성 중...');

    const template = this.getPRDTemplate(projectInfo.type);
    const data = {
      projectInfo,
      techStack,
      timestamp: new Date().toLocaleDateString('ko-KR'),
      features: this.generateFeatureList(projectInfo, techStack),
      techRequirements: this.generateTechRequirements(techStack),
      smartAgentConfig: this.generateSmartAgentSection(projectInfo, techStack)
    };

    const compiledTemplate = Handlebars.compile(template);
    const prdContent = compiledTemplate(data);

    const prdPath = path.join('.taskmaster', 'docs', 'prd.txt');
    await fs.writeFile(prdPath, prdContent);

    this.logger.success('PRD 파일 생성 완료');
  }

  /**
   * 설정 파일들 생성
   */
  async generateConfigs(agentConfig: any, techStack: TechStack): Promise<void> {
    this.logger.info('설정 파일들 생성 중...');

    // VS Code 작업공간 설정
    await this.generateVSCodeWorkspace(techStack);
    
    // 개발 워크플로우 가이드
    await this.generateDevelopmentGuide(techStack);
    
    // Docker 설정 (선택적)
    if (this.shouldGenerateDocker(techStack)) {
      await this.generateDockerConfig(techStack);
    }

    this.logger.success('설정 파일들 생성 완료');
  }

  /**
   * 프로젝트 타입별 PRD 템플릿
   */
  private getPRDTemplate(projectType: string): string {
    const baseTemplate = `# {{projectInfo.name}}

## 프로젝트 개요
**생성일**: {{timestamp}}
**프로젝트 타입**: {{projectInfo.type}}
**설명**: {{projectInfo.description}}

## 🎯 목표
{{#if (eq projectInfo.type 'web-app')}}
- 사용자 친화적인 웹 애플리케이션 개발
- 반응형 디자인 및 모바일 최적화
- 높은 성능과 접근성 확보
{{else if (eq projectInfo.type 'api')}}
- 확장 가능한 RESTful API 서버 구축
- 높은 가용성과 안정성 확보
- 효율적인 데이터 처리 및 보안
{{else if (eq projectInfo.type 'mobile')}}
- 크로스 플랫폼 모바일 애플리케이션
- 네이티브 수준의 성능 최적화
- 오프라인 지원 및 데이터 동기화
{{else if (eq projectInfo.type 'cli')}}
- 개발자 생산성 향상 도구
- 직관적인 명령어 인터페이스
- 자동화 및 워크플로우 최적화
{{else if (eq projectInfo.type 'ai-ml')}}
- 지능형 데이터 분석 시스템
- 머신러닝 모델 통합
- 실시간 예측 및 분석 기능
{{/if}}

## 🛠️ 기술 스택
{{#each techRequirements}}
### {{category}}
{{#each items}}
- **{{name}}**: {{description}}
{{/each}}

{{/each}}

## 🤖 Smart Agent Dispatcher 설정
{{{smartAgentConfig}}}

## ✨ 주요 기능
{{#each features}}
### {{@index}}. {{title}}
**설명**: {{description}}
**우선순위**: {{priority}}
**복잡도**: {{complexity}}/10
**예상 기간**: {{duration}}

**세부 요구사항**:
{{#each requirements}}
- {{this}}
{{/each}}

**AI 에이전트 할당**:
- **메인 개발**: {{agent.main}}
- **테스트**: {{agent.test}}
- **문서화**: {{agent.docs}}

---
{{/each}}

## 📋 성능 요구사항
{{#if (eq projectInfo.type 'web-app')}}
- **페이지 로드 시간**: < 3초
- **Lighthouse 점수**: 90점 이상
- **번들 크기**: < 500KB (gzipped)
- **동시 사용자**: 1,000명
{{else if (eq projectInfo.type 'api')}}
- **응답 시간**: < 200ms (95th percentile)
- **처리량**: 1,000 RPS
- **가용성**: 99.9%
- **동시 연결**: 10,000개
{{else if (eq projectInfo.type 'mobile')}}
- **앱 시작 시간**: < 2초
- **메모리 사용량**: < 200MB
- **배터리 최적화**: 백그라운드 < 5%
- **오프라인 지원**: 핵심 기능 100%
{{else if (eq projectInfo.type 'cli')}}
- **명령어 실행**: < 1초
- **설치 크기**: < 50MB
- **메모리 사용**: < 100MB
- **플랫폼 지원**: Windows, macOS, Linux
{{/if}}

## 🔒 보안 요구사항
- **인증/인가**: JWT 토큰 기반
- **데이터 암호화**: AES-256 (저장), TLS 1.3 (전송)
- **입력 검증**: 모든 사용자 입력 Sanitization
- **보안 헤더**: CORS, CSP, HSTS 설정
- **정기 감사**: 월 1회 보안 스캔

## 📈 확장성 고려사항
{{#if (eq projectInfo.type 'web-app')}}
- **CDN 활용**: 정적 자원 배포
- **코드 분할**: 라우트 기반 Lazy Loading
- **상태 관리**: 예측 가능한 상태 구조
- **캐싱 전략**: Browser Cache + Service Worker
{{else if (eq projectInfo.type 'api')}}
- **수평 확장**: 로드 밸런서 + 다중 인스턴스
- **데이터베이스**: 읽기 복제본 + 샤딩
- **캐싱**: Redis 클러스터
- **메시지 큐**: 비동기 작업 처리
{{/if}}

## 🧪 테스트 전략
- **단위 테스트**: 90% 이상 커버리지
- **통합 테스트**: API 엔드포인트 100%
- **E2E 테스트**: 핵심 사용자 시나리오
- **성능 테스트**: 부하 및 스트레스 테스트
- **보안 테스트**: OWASP Top 10 검증

## 📚 문서화 계획
- **API 문서**: OpenAPI/Swagger 자동 생성
- **사용자 가이드**: 단계별 튜토리얼
- **개발자 문서**: 아키텍처 및 기여 가이드
- **배포 가이드**: CI/CD 파이프라인 문서

## 🚀 배포 및 운영
- **CI/CD**: GitHub Actions 자동화
- **환경**: Development → Staging → Production
- **모니터링**: 실시간 메트릭 및 알림
- **로깅**: 구조화된 로그 + 중앙 집중식 수집
- **백업**: 일 1회 자동 백업 + 복구 테스트

## 📅 개발 일정
| 단계 | 기간 | 주요 작업 | 담당 에이전트 |
|------|------|-----------|---------------|
| 1주차 | 설계 및 환경 구성 | 아키텍처 설계, 개발 환경 셋업 | Claude Code + Gemini |
| 2주차 | 핵심 기능 개발 | 주요 기능 구현 | Claude Code SuperClaude |
| 3주차 | 통합 및 테스트 | 기능 통합, 테스트 작성 | Claude Code Test Mode |
| 4주차 | 최적화 및 배포 | 성능 최적화, 배포 준비 | Claude Code Clean Mode |

## 🎯 성공 지표
- **기능 완성도**: 100% 요구사항 구현
- **코드 품질**: SonarQube 점수 A등급
- **테스트 커버리지**: 90% 이상
- **성능 목표**: 모든 성능 요구사항 달성
- **사용자 만족도**: 피드백 점수 4.5/5.0 이상

---

**AI 기반 개발 워크플로우로 효율성과 품질을 동시에 확보하세요!**
`;

    return baseTemplate;
  }

  /**
   * 기능 목록 생성
   */
  private generateFeatureList(projectInfo: ProjectInfo, techStack: TechStack): any[] {
    const features = [];

    switch (projectInfo.type) {
      case 'web-app':
        features.push(
          {
            title: '사용자 인증 시스템',
            description: '회원가입, 로그인, 비밀번호 재설정 기능',
            priority: '높음',
            complexity: 7,
            duration: '3-4일',
            requirements: [
              'JWT 토큰 기반 인증',
              '소셜 로그인 연동 (Google, GitHub)',
              '이메일 인증 기능',
              '비밀번호 보안 정책 적용'
            ],
            agent: {
              main: 'Claude Code SuperClaude Task',
              test: 'Claude Code SuperClaude Test',
              docs: 'Gemini CLI'
            }
          },
          {
            title: '반응형 UI 컴포넌트',
            description: '재사용 가능한 UI 컴포넌트 라이브러리',
            priority: '높음',
            complexity: 6,
            duration: '4-5일',
            requirements: [
              'Tailwind CSS 기반 디자인 시스템',
              '다크모드 지원',
              '접근성 준수 (WCAG 2.1)',
              'Storybook 문서화'
            ],
            agent: {
              main: 'Claude Code SuperClaude Task',
              test: 'Claude Code SuperClaude Test',
              docs: 'Gemini CLI'
            }
          }
        );
        break;

      case 'api':
        features.push(
          {
            title: 'RESTful API 엔드포인트',
            description: '핵심 비즈니스 로직을 위한 API 설계 및 구현',
            priority: '높음',
            complexity: 8,
            duration: '5-6일',
            requirements: [
              'OpenAPI 3.0 스펙 준수',
              '요청/응답 검증',
              '에러 핸들링 표준화',
              '레이트 리미팅 적용'
            ],
            agent: {
              main: 'Claude Code SuperClaude Task',
              test: 'Claude Code SuperClaude Test',
              docs: 'Gemini CLI'
            }
          }
        );
        break;

      case 'cli':
        features.push(
          {
            title: '명령어 인터페이스',
            description: '직관적이고 강력한 CLI 명령어 시스템',
            priority: '높음',
            complexity: 6,
            duration: '3-4일',
            requirements: [
              'Commander.js 기반 명령어 파싱',
              '대화형 프롬프트 지원',
              '진행률 표시 및 로깅',
              '자동 완성 기능'
            ],
            agent: {
              main: 'Claude Code SuperClaude Task',
              test: 'Claude Code SuperClaude Test',
              docs: 'Gemini CLI'
            }
          }
        );
        break;
    }

    return features;
  }

  /**
   * 기술 요구사항 생성
   */
  private generateTechRequirements(techStack: TechStack): any[] {
    const requirements = [];

    if (techStack.frontend) {
      requirements.push({
        category: 'Frontend',
        items: [
          {
            name: techStack.frontend,
            description: this.getTechDescription(techStack.frontend)
          },
          {
            name: techStack.styling || 'CSS',
            description: this.getTechDescription(techStack.styling || 'css')
          }
        ]
      });
    }

    if (techStack.backend) {
      requirements.push({
        category: 'Backend',
        items: [
          {
            name: techStack.backend,
            description: this.getTechDescription(techStack.backend)
          }
        ]
      });
    }

    if (techStack.database) {
      requirements.push({
        category: 'Database',
        items: [
          {
            name: techStack.database,
            description: this.getTechDescription(techStack.database)
          }
        ]
      });
    }

    requirements.push({
      category: 'Development Tools',
      items: [
        {
          name: 'TaskMaster AI',
          description: 'AI 기반 프로젝트 관리 및 코드 생성'
        },
        {
          name: 'Smart Agent Dispatcher',
          description: '자동 AI 에이전트 분류 및 실행 시스템'
        }
      ]
    });

    return requirements;
  }

  /**
   * Smart Agent 설정 섹션 생성
   */
  private generateSmartAgentSection(projectInfo: ProjectInfo, techStack: TechStack): string {
    return `
이 프로젝트는 **Smart Agent Dispatcher**가 통합되어 있어, 작업 내용에 따라 최적의 AI 에이전트가 자동으로 선택됩니다.

### 🎯 자동 분류 규칙

**문서화/분석 작업** → **Gemini CLI**
- 키워드: 문서, documentation, 분석, analyze, 설명, 가이드

**일반 개발 작업** → **Claude Code**
- 키워드: 개발, 구현, create, build, 버그, debug, 수정

**테스트 작업** → **SuperClaude Test 모드**
- 키워드: test, 테스트, unit, integration, jest, cypress

**아키텍처 설계** → **SuperClaude Design 모드**
- 키워드: 설계, architecture, refactor, pattern, clean

**복잡한 기능 구현** → **SuperClaude Task 모드**
- 키워드: api, component, feature, 시스템, endpoint

**코드 정리/최적화** → **SuperClaude Clean 모드**
- 키워드: 최적화, performance, cleanup, refactor

### 💡 사용 팁
1. **명확한 키워드 사용**: "테스트 코드 작성", "API 구현", "문서 작성"
2. **작업 범위 명시**: "단위 테스트", "전체 리팩토링", "성능 최적화"
3. **기술 스택 언급**: "${techStack.frontend} 컴포넌트", "${techStack.backend} 서버"
`;
  }

  /**
   * 기술 설명 매핑
   */
  private getTechDescription(tech: string): string {
    const descriptions: Record<string, string> = {
      'react': '컴포넌트 기반 사용자 인터페이스 라이브러리',
      'vue': '프로그레시브 JavaScript 프레임워크',
      'svelte': '컴파일 타임 최적화 프론트엔드 프레임워크',
      'express': 'Node.js 웹 애플리케이션 프레임워크',
      'fastapi': '고성능 Python 웹 프레임워크',
      'postgresql': '고급 오픈소스 관계형 데이터베이스',
      'mongodb': '유연한 NoSQL 문서 데이터베이스',
      'tailwind': '유틸리티 우선 CSS 프레임워크',
      'typescript': '타입 안전성을 제공하는 JavaScript 확장',
      'jest': 'JavaScript 테스팅 프레임워크'
    };

    return descriptions[tech] || `${tech} 기술`;
  }

  /**
   * VS Code 작업공간 설정
   */
  private async generateVSCodeWorkspace(techStack: TechStack): Promise<void> {
    const workspace = {
      folders: [
        { path: '.' }
      ],
      settings: {
        'smartAgent.enabled': true,
        'smartAgent.configPath': '.env',
        'files.exclude': {
          '**/node_modules': true,
          '**/.git': true,
          '**/dist': true,
          '**/.taskmaster/temp': true
        },
        'search.exclude': {
          '**/node_modules': true,
          '**/dist': true
        }
      },
      extensions: {
        recommendations: [
          'smart-agent-dispatcher',
          'ms-vscode.vscode-typescript-next',
          'esbenp.prettier-vscode',
          'ms-vscode.vscode-eslint'
        ]
      }
    };

    // 기술 스택별 확장 프로그램 추가
    if (techStack.frontend === 'react') {
      workspace.extensions.recommendations.push('ms-vscode.vscode-react-refactor');
    }
    if (techStack.styling === 'tailwind') {
      workspace.extensions.recommendations.push('bradlc.vscode-tailwindcss');
    }

    await fs.writeJson('.vscode/workspace.json', workspace, { spaces: 2 });
  }

  /**
   * 개발 워크플로우 가이드 생성
   */
  private async generateDevelopmentGuide(techStack: TechStack): Promise<void> {
    const guide = `# ${path.basename(process.cwd())} 개발 가이드

## 🚀 시작하기

### 1. 개발 환경 설정
\`\`\`bash
# 의존성 설치
${techStack.packageManager || 'npm'} install

# 개발 서버 시작
${techStack.packageManager || 'npm'} run dev
\`\`\`

### 2. Smart Agent 사용하기
\`\`\`bash
# TaskMaster 초기화 (최초 1회)
npm run taskmaster:init

# PRD 파싱 및 태스크 생성
npm run taskmaster:parse

# 복잡도 분석
npm run taskmaster:analyze

# 다음 작업 확인
npm run taskmaster:next
\`\`\`

## 🎯 Smart Agent 단축키

| 단축키 | 기능 | 설명 |
|--------|------|------|
| \`Ctrl+Shift+A\` | 자동 분류 | 작업 내용 분석하여 최적 에이전트 선택 |
| \`Ctrl+Shift+Q\` | 즉시 실행 | 가장 높은 신뢰도로 즉시 실행 |
| \`Ctrl+Shift+T\` | 테스트 모드 | SuperClaude Test 모드로 직접 실행 |
| \`Ctrl+Shift+D\` | 설계 모드 | SuperClaude Design 모드로 직접 실행 |
| \`Ctrl+Shift+X\` | 작업 모드 | SuperClaude Task 모드로 직접 실행 |
| \`Ctrl+Shift+C\` | 정리 모드 | SuperClaude Clean 모드로 직접 실행 |

## 🔄 개발 워크플로우

### 기본 개발 사이클
1. **기능 설계**: "사용자 인증 시스템 설계해줘" (Design 모드)
2. **기능 구현**: "로그인 API 구현해줘" (Task 모드)
3. **테스트 작성**: "로그인 API 테스트 코드 작성해줘" (Test 모드)
4. **코드 정리**: "코드 리팩토링하고 최적화해줘" (Clean 모드)
5. **문서 작성**: "API 문서 작성해줘" (Gemini CLI)

### 팀 협업 워크플로우
- **기능 개발**: Claude Code SuperClaude Task/Design
- **코드 리뷰**: Cursor Agent
- **문서화**: Gemini CLI
- **테스트**: Claude Code SuperClaude Test

## 📝 코딩 컨벤션

### ${techStack.language === 'typescript' ? 'TypeScript' : 'JavaScript'} 스타일
- **네이밍**: camelCase (변수, 함수), PascalCase (클래스, 컴포넌트)
- **파일명**: kebab-case.${techStack.language === 'typescript' ? 'ts' : 'js'}
- **들여쓰기**: 2 spaces
- **세미콜론**: 항상 사용

${techStack.frontend ? `### ${techStack.frontend} 컴포넌트
- 함수형 컴포넌트 사용
- Props는 TypeScript interface로 정의
- 커스텀 훅으로 로직 분리
- 컴포넌트당 하나의 책임만 담당` : ''}

## 🧪 테스트 전략

${techStack.testing === 'jest' ? `### Jest 테스트
\`\`\`bash
# 테스트 실행
npm test

# 커버리지 확인
npm run test:coverage

# 테스트 감시 모드
npm run test:watch
\`\`\`` : ''}

### 테스트 작성 가이드
1. **단위 테스트**: 모든 함수/클래스에 대해 작성
2. **통합 테스트**: API 엔드포인트 및 컴포넌트 상호작용
3. **E2E 테스트**: 주요 사용자 시나리오

## 🚀 배포

### 개발 환경
\`\`\`bash
npm run build
npm run preview
\`\`\`

### 프로덕션 배포
CI/CD 파이프라인을 통한 자동 배포
- \`main\` 브랜치 푸시 시 자동 배포
- PR 생성 시 스테이징 환경 배포

## 🔧 문제 해결

### Smart Agent 관련
\`\`\`bash
# 설정 다시 로드
Ctrl+Shift+P → "Reload Smart Agent Configuration"

# 키워드 분석 도구
Ctrl+Shift+P → "Analyze Keywords"

# 설정 상태 확인  
Ctrl+Shift+P → "Show Smart Agent Status"
\`\`\`

### 개발 환경 이슈
\`\`\`bash
# 의존성 재설치
rm -rf node_modules package-lock.json
${techStack.packageManager || 'npm'} install

# 캐시 클리어
${techStack.packageManager || 'npm'} run clean
\`\`\`

---

**AI 기반 개발로 생산성을 극대화하세요! 🤖✨**
`;

    await fs.writeFile('DEVELOPMENT.md', guide);
  }

  /**
   * Docker 설정이 필요한지 확인
   */
  private shouldGenerateDocker(techStack: TechStack): boolean {
    return ['api', 'web-app'].includes(techStack.frontend || techStack.backend || '');
  }

  /**
   * Docker 설정 생성
   */
  private async generateDockerConfig(techStack: TechStack): Promise<void> {
    // Dockerfile 생성
    const dockerfile = this.generateDockerfile(techStack);
    await fs.writeFile('Dockerfile', dockerfile);

    // docker-compose.yml 생성
    const dockerCompose = this.generateDockerCompose(techStack);
    await fs.writeFile('docker-compose.yml', dockerCompose);

    // .dockerignore 생성
    const dockerignore = this.generateDockerignore();
    await fs.writeFile('.dockerignore', dockerignore);
  }

  /**
   * Dockerfile 생성
   */
  private generateDockerfile(techStack: TechStack): string {
    if (techStack.language === 'python') {
      return `FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
`;
    }

    return `FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

${techStack.language === 'typescript' ? 'RUN npm run build' : ''}

EXPOSE 3000

CMD ["npm", "start"]
`;
  }

  /**
   * docker-compose.yml 생성
   */
  private generateDockerCompose(techStack: TechStack): string {
    let compose = `version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    depends_on:`;

    if (techStack.database === 'postgresql') {
      compose += `
      - db
      
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: myapp
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  postgres_data:`;
    } else if (techStack.database === 'mongodb') {
      compose += `
      - db
      
  db:
    image: mongo:7
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password
    volumes:
      - mongo_data:/data/db
    ports:
      - "27017:27017"

volumes:
  mongo_data:`;
    }

    return compose;
  }

  /**
   * .dockerignore 생성
   */
  private generateDockerignore(): string {
    return `node_modules
npm-debug.log
.git
.gitignore
README.md
.env
.nyc_output
coverage
.coverage
.pytest_cache
__pycache__
.vscode
.idea
*.swp
*.swo
.DS_Store
dist
.taskmaster/temp
.taskmaster/cache
`;
  }

  /**
   * Handlebars 헬퍼 등록
   */
  private registerHandlebarsHelpers(): void {
    Handlebars.registerHelper('eq', (a, b) => a === b);
    Handlebars.registerHelper('ne', (a, b) => a !== b);
    Handlebars.registerHelper('gt', (a, b) => a > b);
    Handlebars.registerHelper('lt', (a, b) => a < b);
    Handlebars.registerHelper('and', (a, b) => a && b);
    Handlebars.registerHelper('or', (a, b) => a || b);
    
    Handlebars.registerHelper('capitalize', (str) => {
      return str.charAt(0).toUpperCase() + str.slice(1);
    });
    
    Handlebars.registerHelper('json', (obj) => {
      return JSON.stringify(obj, null, 2);
    });
  }
}

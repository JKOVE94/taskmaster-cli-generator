import fs from 'fs-extra';
import path from 'path';
import { execa } from 'execa';
import { Logger } from './logger.js';
import { ProjectInfo, TechStack, AgentConfig } from '../types/project.js';

export class ProjectBuilder {
  constructor(private logger: Logger) {}

  /**
   * 프로젝트 디렉토리 생성
   */
  async createProjectDirectory(projectName: string): Promise<void> {
    const projectPath = path.resolve(projectName);
    
    if (await fs.pathExists(projectPath)) {
      throw new Error(`디렉토리 '${projectName}'가 이미 존재합니다.`);
    }

    await fs.ensureDir(projectPath);
    
    // 기본 디렉토리 구조 생성
    const directories = [
      '.taskmaster',
      '.taskmaster/docs',
      '.taskmaster/templates',
      '.taskmaster/tasks',
      '.vscode',
      '.cursor',
      'src',
      'docs'
    ];

    for (const dir of directories) {
      await fs.ensureDir(path.join(projectPath, dir));
    }

    // 현재 작업 디렉토리를 프로젝트 디렉토리로 변경
    process.chdir(projectPath);
    
    this.logger.success(`프로젝트 디렉토리 '${projectName}' 생성 완료`);
  }

  /**
   * TaskMaster 초기화
   */
  async initializeTaskmaster(
    projectInfo: ProjectInfo,
    techStack: TechStack,
    agentConfig: AgentConfig
  ): Promise<void> {
    this.logger.info('TaskMaster 설정 초기화 중...');

    // TaskMaster 설정 파일 생성
    const taskmasterConfig = {
      models: {
        main: {
          provider: agentConfig.main.provider,
          modelId: agentConfig.main.model,
          maxTokens: 64000,
          temperature: 0.2
        },
        research: {
          provider: agentConfig.research.provider,
          modelId: agentConfig.research.model,
          maxTokens: 32000,
          temperature: 0.1
        },
        fallback: {
          provider: agentConfig.main.provider,
          modelId: agentConfig.main.model,
          maxTokens: 64000,
          temperature: 0.2
        }
      },
      project: {
        name: projectInfo.name,
        type: projectInfo.type,
        description: projectInfo.description,
        techStack: techStack
      },
      smartAgent: agentConfig.smartDispatcher
    };

    // Claude Code CLI 설정 추가
    if (agentConfig.main.provider === 'claude-code') {
      taskmasterConfig['claudeCode'] = {
        maxTurns: 5,
        permissionMode: 'default',
        allowedTools: ['Read', 'Write', 'Edit', 'LS'],
        customSystemPrompt: 'You are a task-oriented development assistant focused on clean, maintainable code.',
        commandSpecific: {
          'parse-prd': {
            maxTurns: 10,
            customSystemPrompt: 'You are a task breakdown specialist. Create detailed, actionable tasks.'
          },
          'analyze-complexity': {
            maxTurns: 3,
            customSystemPrompt: 'Analyze code complexity and identify potential bottlenecks.'
          },
          'implement': {
            maxTurns: 15,
            customSystemPrompt: 'Write production-ready code with proper error handling and tests.'
          }
        }
      };
    }

    const configPath = path.join('.taskmaster', 'config.json');
    await fs.writeJson(configPath, taskmasterConfig, { spaces: 2 });

    this.logger.success('TaskMaster 설정 파일 생성 완료');
  }

  /**
   * Git 초기화
   */
  async initializeGit(): Promise<void> {
    this.logger.info('Git 저장소 초기화 중...');

    try {
      await execa('git', ['init']);
      
      // .gitignore 파일 생성
      const gitignoreContent = this.generateGitignore();
      await fs.writeFile('.gitignore', gitignoreContent);

      this.logger.success('Git 저장소 초기화 완료');
    } catch (error) {
      this.logger.warn('Git 초기화 실패. Git이 설치되어 있는지 확인하세요.');
    }
  }

  /**
   * 패키지 설치
   */
  async installPackages(techStack: TechStack): Promise<void> {
    this.logger.info('패키지 설치 중...');

    const packageManager = techStack.packageManager || 'npm';
    
    try {
      // package.json 생성
      const packageJson = this.generatePackageJson(techStack);
      if (packageJson) {
        await fs.writeJson('package.json', packageJson, { spaces: 2 });
        
        // 패키지 설치
        await execa(packageManager, ['install']);
      }

      // 프로젝트 설정 파일들 생성
      await this.generateProjectConfigs(techStack);
      
      this.logger.success('패키지 설치 및 설정 완료');
    } catch (error) {
      this.logger.warn('패키지 설치 실패:', error);
    }
  }

  /**
   * .gitignore 내용 생성
   */
  private generateGitignore(): string {
    return `# Dependencies
node_modules/
*.pnp
.pnp.js

# Production builds
/build
/dist
/.next/
/.nuxt/
/out/

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

# Runtime data
pids
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/
*.lcov

# nyc test coverage
.nyc_output

# ESLint cache
.eslintcache

# Optional npm cache directory
.npm

# Optional eslint cache
.eslintcache

# Microbundle cache
.rpt2_cache/
.rts2_cache_cjs/
.rts2_cache_es/
.rts2_cache_umd/

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# TaskMaster temporary files
.taskmaster/temp/
.taskmaster/cache/

# IDE files
.vscode/launch.json
.idea/
*.swp
*.swo

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# Python
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
build/
develop-eggs/
downloads/
eggs/
.eggs/
lib/
lib64/
parts/
sdist/
var/
wheels/
pip-wheel-metadata/
share/python-wheels/
*.egg-info/
.installed.cfg
*.egg
MANIFEST

# PyEnv
.python-version

# Pipenv
Pipfile.lock

# Poetry
poetry.lock

# Celery
celerybeat-schedule
celerybeat.pid

# SageMath parsed files
*.sage.py

# Environments
.venv
env/
venv/
ENV/
env.bak/
venv.bak/
`;
  }

  /**
   * package.json 생성
   */
  private generatePackageJson(techStack: TechStack): any {
    const packageJson: any = {
      name: path.basename(process.cwd()),
      version: '1.0.0',
      description: 'TaskMaster AI 프로젝트',
      main: 'src/index.js',
      scripts: {
        dev: 'npm run dev',
        build: 'npm run build',
        test: 'npm run test',
        lint: 'eslint src/',
        'lint:fix': 'eslint src/ --fix',
        'taskmaster:init': 'task-master init',
        'taskmaster:parse': 'task-master parse-prd .taskmaster/docs/prd.txt',
        'taskmaster:analyze': 'task-master analyze-complexity',
        'taskmaster:next': 'task-master next'
      },
      dependencies: {},
      devDependencies: {
        'task-master-ai': '^0.22.0'
      }
    };

    // 기술 스택별 의존성 추가
    if (techStack.language === 'typescript') {
      packageJson.devDependencies.typescript = '^5.2.2';
      packageJson.devDependencies['@types/node'] = '^20.8.7';
      packageJson.scripts.build = 'tsc';
      packageJson.scripts.dev = 'tsc --watch';
    }

    if (techStack.frontend === 'react') {
      packageJson.dependencies.react = '^18.2.0';
      packageJson.dependencies['react-dom'] = '^18.2.0';
      if (techStack.language === 'typescript') {
        packageJson.devDependencies['@types/react'] = '^18.2.22';
        packageJson.devDependencies['@types/react-dom'] = '^18.2.7';
      }
    }

    if (techStack.frontend === 'vue') {
      packageJson.dependencies.vue = '^3.3.4';
      packageJson.devDependencies['@vitejs/plugin-vue'] = '^4.4.0';
    }

    if (techStack.backend === 'express') {
      packageJson.dependencies.express = '^4.18.2';
      if (techStack.language === 'typescript') {
        packageJson.devDependencies['@types/express'] = '^4.17.17';
      }
    }

    if (techStack.backend === 'fastapi' && techStack.language === 'python') {
      // Python 프로젝트는 package.json 대신 requirements.txt 사용
      return null;
    }

    if (techStack.styling === 'tailwind') {
      packageJson.devDependencies.tailwindcss = '^3.3.3';
      packageJson.devDependencies.autoprefixer = '^10.4.15';
      packageJson.devDependencies.postcss = '^8.4.29';
    }

    if (techStack.testing === 'jest') {
      packageJson.devDependencies.jest = '^29.7.0';
      if (techStack.language === 'typescript') {
        packageJson.devDependencies['ts-jest'] = '^29.1.1';
        packageJson.devDependencies['@types/jest'] = '^29.5.5';
      }
    }

    if (techStack.testing === 'vitest') {
      packageJson.devDependencies.vitest = '^0.34.6';
    }

    if (techStack.testing === 'cypress') {
      packageJson.devDependencies.cypress = '^13.3.0';
    }

    if (techStack.testing === 'playwright') {
      packageJson.devDependencies['@playwright/test'] = '^1.38.1';
    }

    // 공통 개발 도구
    packageJson.devDependencies.eslint = '^8.49.0';
    packageJson.devDependencies.prettier = '^3.0.3';

    if (techStack.language === 'typescript') {
      packageJson.devDependencies['@typescript-eslint/eslint-plugin'] = '^6.7.3';
      packageJson.devDependencies['@typescript-eslint/parser'] = '^6.7.3';
    }

    return packageJson;
  }

  /**
   * Python requirements.txt 생성
   */
  async generatePythonRequirements(techStack: TechStack): Promise<void> {
    if (techStack.language !== 'python') return;

    const requirements = [];

    if (techStack.backend === 'fastapi') {
      requirements.push('fastapi[all]>=0.103.1');
      requirements.push('uvicorn[standard]>=0.23.2');
    }

    if (techStack.backend === 'django') {
      requirements.push('Django>=4.2.5');
      requirements.push('djangorestframework>=3.14.0');
    }

    if (techStack.database === 'postgresql') {
      requirements.push('psycopg2-binary>=2.9.7');
    }

    if (techStack.database === 'mongodb') {
      requirements.push('pymongo>=4.5.0');
    }

    // 공통 패키지
    requirements.push('python-dotenv>=1.0.0');
    requirements.push('pydantic>=2.3.0');

    // 개발 도구
    const devRequirements = [
      'pytest>=7.4.2',
      'pytest-asyncio>=0.21.1',
      'black>=23.7.0',
      'flake8>=6.1.0',
      'mypy>=1.5.1'
    ];

    const content = [
      '# Production dependencies',
      ...requirements,
      '',
      '# Development dependencies',
      ...devRequirements
    ].join('\n');

    await fs.writeFile('requirements.txt', content);
    this.logger.success('requirements.txt 생성 완료');
  }

  /**
   * TypeScript 설정 파일 생성
   */
  async generateTypeScriptConfig(techStack: TechStack): Promise<void> {
    if (techStack.language !== 'typescript') return;

    const tsConfig = {
      compilerOptions: {
        target: 'ES2020',
        lib: ['ES2020'],
        module: 'ESNext',
        moduleResolution: 'node',
        resolveJsonModule: true,
        allowImportingTsExtensions: false,
        strict: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        noFallthroughCasesInSwitch: true,
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true,
        declaration: true,
        outDir: './dist',
        rootDir: './src',
        esModuleInterop: true,
        allowSyntheticDefaultImports: true
      },
      include: ['src/**/*'],
      exclude: ['node_modules', 'dist', '**/*.test.ts', '**/*.spec.ts']
    };

    // React 설정 추가
    if (techStack.frontend === 'react') {
      tsConfig.compilerOptions.jsx = 'react-jsx';
      tsConfig.compilerOptions.lib.push('DOM', 'DOM.Iterable');
    }

    // Vue 설정 추가
    if (techStack.frontend === 'vue') {
      tsConfig.compilerOptions.jsx = 'preserve';
      tsConfig.compilerOptions.lib.push('DOM', 'DOM.Iterable');
    }

    await fs.writeJson('tsconfig.json', tsConfig, { spaces: 2 });
    this.logger.success('tsconfig.json 생성 완료');
  }

  /**
   * ESLint 설정 파일 생성
   */
  async generateESLintConfig(techStack: TechStack): Promise<void> {
    const eslintConfig: any = {
      env: {
        browser: true,
        es2021: true,
        node: true
      },
      extends: [
        'eslint:recommended'
      ],
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module'
      },
      rules: {
        'no-unused-vars': 'warn',
        'no-console': 'warn',
        'prefer-const': 'error'
      }
    };

    if (techStack.language === 'typescript') {
      eslintConfig.parser = '@typescript-eslint/parser';
      eslintConfig.plugins = ['@typescript-eslint'];
      eslintConfig.extends.push('@typescript-eslint/recommended');
      eslintConfig.rules['@typescript-eslint/no-unused-vars'] = 'warn';
      delete eslintConfig.rules['no-unused-vars'];
    }

    if (techStack.frontend === 'react') {
      eslintConfig.extends.push('plugin:react/recommended');
      eslintConfig.plugins = eslintConfig.plugins || [];
      eslintConfig.plugins.push('react');
      eslintConfig.settings = {
        react: {
          version: 'detect'
        }
      };
    }

    await fs.writeJson('.eslintrc.json', eslintConfig, { spaces: 2 });
    this.logger.success('ESLint 설정 파일 생성 완료');
  }

  /**
   * Prettier 설정 파일 생성
   */
  async generatePrettierConfig(): Promise<void> {
    const prettierConfig = {
      semi: true,
      trailingComma: 'es5',
      singleQuote: true,
      printWidth: 80,
      tabWidth: 2,
      useTabs: false
    };

    await fs.writeJson('.prettierrc', prettierConfig, { spaces: 2 });
    this.logger.success('Prettier 설정 파일 생성 완료');
  }

  /**
   * 프로젝트 설정 파일들 일괄 생성
   */
  async generateProjectConfigs(techStack: TechStack): Promise<void> {
    await this.generateTypeScriptConfig(techStack);
    await this.generateESLintConfig(techStack);
    await this.generatePrettierConfig();
    
    if (techStack.language === 'python') {
      await this.generatePythonRequirements(techStack);
    }
  }
}

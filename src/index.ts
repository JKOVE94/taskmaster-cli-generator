#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import updateNotifier from 'update-notifier';
import { InitCommand } from './commands/init.js';
import { ConfigCommand } from './commands/config.js';
import { TemplateCommand } from './commands/template.js';
import { AgentCommand } from './commands/agent.js';
import { Logger } from './utils/logger.js';

const packageJson = require('../package.json');

// 업데이트 확인
const notifier = updateNotifier({ pkg: packageJson });
notifier.notify();

const program = new Command();
const logger = new Logger();

program
  .name('tm-setup')
  .description('TaskMaster AI 프로젝트 자동 설정 도구')
  .version(packageJson.version)
  .option('-v, --verbose', '상세 로그 출력')
  .option('--no-color', '색상 출력 비활성화')
  .hook('preAction', (thisCommand) => {
    const options = thisCommand.opts();
    if (options.verbose) {
      logger.setLevel('debug');
    }
    if (options.noColor) {
      chalk.level = 0;
    }
  });

// init 명령어
program
  .command('init')
  .description('새 TaskMaster 프로젝트 초기화')
  .option('-n, --name <name>', '프로젝트명')
  .option('-d, --description <description>', '프로젝트 설명')
  .option('-t, --type <type>', '프로젝트 타입 (web-app, api, cli, mobile)')
  .option('-s, --stack <stack>', '기술 스택 (react, vue, node, python)')
  .option('--skip-git', 'Git 초기화 건너뛰기')
  .option('--skip-install', '패키지 설치 건너뛰기')
  .action(async (options) => {
    try {
      const initCommand = new InitCommand(logger);
      await initCommand.execute(options);
    } catch (error) {
      logger.error('프로젝트 초기화 실패:', error);
      process.exit(1);
    }
  });

// config 명령어
program
  .command('config')
  .description('TaskMaster 설정 관리')
  .option('-g, --generate', '설정 파일 생성')
  .option('-o, --output <path>', '출력 경로')
  .option('--claude-code', 'Claude Code CLI 설정')
  .option('--gemini', 'Gemini API 설정')
  .option('--cursor', 'Cursor MCP 설정')
  .action(async (options) => {
    try {
      const configCommand = new ConfigCommand(logger);
      await configCommand.execute(options);
    } catch (error) {
      logger.error('설정 관리 실패:', error);
      process.exit(1);
    }
  });

// template 명령어
program
  .command('template')
  .description('템플릿 관리')
  .option('update', '템플릿 업데이트')
  .option('list', '사용 가능한 템플릿 목록')
  .option('prd', 'PRD 템플릿 생성')
  .option('-p, --project <name>', '프로젝트명')
  .action(async (options) => {
    try {
      const templateCommand = new TemplateCommand(logger);
      await templateCommand.execute(options);
    } catch (error) {
      logger.error('템플릿 관리 실패:', error);
      process.exit(1);
    }
  });

// agent 명령어
program
  .command('agent')
  .description('AI 에이전트 설정')
  .option('setup', '에이전트 설정')
  .option('--all', '모든 에이전트 설정')
  .option('--claude', 'Claude만 설정')
  .option('--gemini', 'Gemini만 설정')
  .option('--cursor', 'Cursor만 설정')
  .option('status', '에이전트 상태 확인')
  .action(async (options) => {
    try {
      const agentCommand = new AgentCommand(logger);
      await agentCommand.execute(options);
    } catch (error) {
      logger.error('에이전트 설정 실패:', error);
      process.exit(1);
    }
  });

// status 명령어
program
  .command('status')
  .description('프로젝트 상태 확인')
  .option('--health', '시스템 상태 체크')
  .action(async (options) => {
    try {
      console.log(chalk.blue('📊 TaskMaster 프로젝트 상태'));
      console.log('구현 예정...');
    } catch (error) {
      logger.error('상태 확인 실패:', error);
      process.exit(1);
    }
  });

// 도움말 커스터마이징
program.addHelpText('after', `

예제:
  $ tm-setup init                           # 대화형 프로젝트 초기화
  $ tm-setup init -n "my-app" -t web-app    # 빠른 초기화
  $ tm-setup config --generate              # 설정 파일 생성
  $ tm-setup agent setup --all              # 모든 AI 에이전트 설정
  $ tm-setup template prd -p "My Project"   # PRD 템플릿 생성

더 많은 정보:
  GitHub: https://github.com/yourusername/tm-setup
  문서: https://tm-setup.dev
`);

// 에러 처리
process.on('uncaughtException', (error) => {
  logger.error('예상치 못한 오류:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('처리되지 않은 Promise 거부:', reason);
  process.exit(1);
});

// CLI 실행
if (require.main === module) {
  program.parse();
}

export { program };

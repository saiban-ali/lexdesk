import type { PlopTypes } from '@turbo/gen';
import { execSync } from 'node:child_process';

export function createSetupGenerator(plop: PlopTypes.NodePlopAPI) {
  plop.setGenerator('setup', {
    description: 'Setup your project',
    prompts: [
      {
        type: 'input',
        name: 'projectName',
        message: 'What is the name of the project?',
      },
      {
        type: 'confirm',
        name: 'setupHealthCheck',
        message: 'Do you want to setup a pre-commit hook for health checks?',
        default: false,
      },
    ],
    actions: [
      () => {
        execSync(`pnpm run --filter scripts requirements`);

        return 'Requirements checked';
      },
      {
        type: 'modify',
        path: 'package.json',
        async transform(content, answers) {
          const pkg = JSON.parse(content);

          // Update project name in package.json
          pkg.name = answers.projectName;

          return JSON.stringify(pkg, null, 2);
        },
      },
      async (answers: { projectName: string; setupHealthCheck: boolean }) => {
        try {
          setupPreCommit({ setupHealthCheck: answers.setupHealthCheck });

          return 'Project setup complete. Start developing your project!';
        } catch (error) {
          console.error('Project setup failed. Aborting package generation.');
          process.exit(1);
        }
      },
    ],
  });
}

function setupPreCommit(params: { setupHealthCheck: boolean }) {
  if (!params.setupHealthCheck) {
    return;
  }

  try {
    const filePath = '.git/hooks/pre-commit';
    const healthCheckCommands = `pnpm run lint:fix\npnpm run typecheck`;
    const fileContent = `#!/bin/bash\n${healthCheckCommands}`;

    // write file
    execSync(`echo "${fileContent}" > ${filePath}`, {
      stdio: 'inherit',
    });

    // make file executable
    execSync(`chmod +x ${filePath}`, {
      stdio: 'inherit',
    });
  } catch (error) {
    console.error('Pre-commit hook setup failed. Aborting package generation.');
    process.exit(1);
  }
}

/**
 * Manages parsing component.yml files.
 */

import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import yaml from 'js-yaml';

interface ComponentYml {
  name: string
  description: string
  slots?: Array<string>;
  props?: Array<string>;
}

export interface SdcComponent extends ComponentYml {
  filePath: string;
  displayName: string;
}

export class SdcScanner {
    private components: Map<string, SdcComponent> = new Map();
    private fileWatcher: vscode.FileSystemWatcher | undefined;

    async scanWorkspace(): Promise<void> {
        this.components.clear();

        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            return;
        }

        const config = vscode.workspace.getConfiguration('drupalSdc');
        const sdcDirectories = config.get<string[]>('sdcDirectories', ['components']);

        for (const folder of workspaceFolders) {
            for (const sdcDir of sdcDirectories) {
                const componentsPath = path.join(folder.uri.fsPath, sdcDir);
                
                if (fs.existsSync(componentsPath)) {
                    await this.scanDirectory(componentsPath);
                }
            }
        }

        console.log(`Found ${this.components.size} SDC components`);
    }

    private async scanDirectory(dirPath: string): Promise<void> {
        try {
            const pattern = new vscode.RelativePattern(dirPath, '**/*.component.yml');
            const files = await vscode.workspace.findFiles(pattern);

            for (const file of files) {
                await this.parseComponentFile(file.fsPath);
            }
        } catch (error) {
            console.error('Error scanning directory:', error);
        }
    }

    private async parseComponentFile(filePath: string): Promise<void> {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const data = yaml.load(content) as ComponentYml;

            // Get componenent name from file.
            const componentName = path.basename(filePath, '.component.yml');

            if (data && data.name) {
                const component: SdcComponent = {
                    name: componentName,
                    filePath: filePath,
                    description: data.description,
                    displayName: data.name
                };

                this.components.set(componentName, component);
            }
        } catch (error) {
            console.error(`Error parsing component file ${filePath}:`, error);
        }
    }

    getComponents(): SdcComponent[] {
        return Array.from(this.components.values());
    }

    getComponent(name: string): SdcComponent | undefined {
        return this.components.get(name);
    }

    setupFileWatcher(): void {
        const config = vscode.workspace.getConfiguration('drupalSdc');
        const sdcDirectories = config.get<string[]>('sdcDirectories', ['components']);

        // Watch for component.yml file changes
        this.fileWatcher = vscode.workspace.createFileSystemWatcher(
            `**/{${sdcDirectories.join(',')}}/**/*.component.yml`
        );

        this.fileWatcher.onDidCreate(async (uri) => {
            await this.parseComponentFile(uri.fsPath);
            console.log('Component added:', uri.fsPath);
        });

        this.fileWatcher.onDidChange(async (uri) => {
            await this.parseComponentFile(uri.fsPath);
            console.log('Component updated:', uri.fsPath);
        });

        this.fileWatcher.onDidDelete((uri) => {
            // Remove component from cache
            const componentToRemove = Array.from(this.components.entries())
                .find(([_, comp]) => comp.filePath === uri.fsPath);
            
            if (componentToRemove) {
                this.components.delete(componentToRemove[0]);
                console.log('Component removed:', uri.fsPath);
            }
        });
    }

    dispose(): void {
        if (this.fileWatcher) {
            this.fileWatcher.dispose();
        }
    }
}
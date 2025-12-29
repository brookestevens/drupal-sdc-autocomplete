import * as vscode from 'vscode';
import { SdcScanner } from './utils/sdcScanner';
import { TwigCompletionProvider } from './providers/completionProvider';

let completionProvider: vscode.Disposable | undefined;
let sdcScanner: SdcScanner | undefined;

export function activate(context: vscode.ExtensionContext) {
    // Initialize SDC scanner
    sdcScanner = new SdcScanner();

    // Scan for components on startup if enabled
    const config = vscode.workspace.getConfiguration('drupalSdc');
    if (config.get<boolean>('sdcScanOnStartup', true)) {
        sdcScanner.scanWorkspace().then(() => {
            const componentCount = sdcScanner!.getComponents().length;
            if (componentCount > 0) {
                vscode.window.showInformationMessage(
                    `Found ${componentCount} SDC component${componentCount !== 1 ? 's' : ''}`
                );
            }
        });
    }

    // Setup file watcher for component changes
    sdcScanner.setupFileWatcher();

    // Register completion provider for Twig files
    completionProvider = vscode.languages.registerCompletionItemProvider(
      { scheme: 'file', language: 'twig' },
      new TwigCompletionProvider(sdcScanner),
      ':'
    );

    // Register hover provider for documentation
    // hoverProvider = vscode.languages.registerHoverProvider(
    //     { scheme: 'file', language: 'twig' },
    //     new TwigHoverProvider()
    // );

    context.subscriptions.push(completionProvider);

    // Register commands
    const reloadCommand = vscode.commands.registerCommand(
        'drupalSdc.reloadCompletions',
        async () => {
            if (sdcScanner) {
                await sdcScanner.scanWorkspace();
            }
        }
    );

    const scanSdcCommand = vscode.commands.registerCommand(
        'drupalSdc.scanSdcComponents',
        async () => {
            if (sdcScanner) {
                await sdcScanner.scanWorkspace();
            }
        }
    );

    context.subscriptions.push(reloadCommand);
    context.subscriptions.push(scanSdcCommand);
    context.subscriptions.push(sdcScanner);
}

export function deactivate() {
  if (sdcScanner) {
    sdcScanner.dispose();
  }
  if (completionProvider) {
    completionProvider.dispose();
  }
}
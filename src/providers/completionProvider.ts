import * as vscode from 'vscode';
import { SdcScanner } from '../utils/sdcScanner';

export class TwigCompletionProvider implements vscode.CompletionItemProvider {
    constructor(private sdcScanner: SdcScanner) {}

    provideCompletionItems(document: vscode.TextDocument, position: vscode.Position, token: vscode.CancellationToken, context: vscode.CompletionContext): vscode.ProviderResult<vscode.CompletionItem[] | vscode.CompletionList> {
        const linePrefix = document.lineAt(position).text.substring(0, position.character);
        const completions: vscode.CompletionItem[] = [];

        // Check for SDC component pattern: machine_name:
        const sdcMatch = linePrefix.match(/[A-Za-z0-9_-]+:$/);
        if (sdcMatch) {
            return this.getSdcCompletions(document, position, sdcMatch[0]);
        }

        return completions;
    }

    private getSdcCompletions(document: vscode.TextDocument, position: vscode.Position, machineName: string): vscode.CompletionItem[] {
        const components = this.sdcScanner.getComponents();
        return components
            // Remove the colon from the machine name.
            .filter(comp => comp.filePath.includes(machineName.substring(0, machineName.length - 1)))
            .map(comp => {
                const item = new vscode.CompletionItem(comp.name, vscode.CompletionItemKind.Module);
                item.detail = `SDC Component: ${comp.displayName}`;
                item.documentation = new vscode.MarkdownString(
                  `${comp.description}\n\n` +
                  `File: \`${comp.filePath}\``
                );

                const template = `{{ include('${machineName}${comp.name}', {\${1}}, with_context: false) }}$0`;

                // Check if we have slots defined.
                const slots = `{% set %}{% endset %}`;
                // Create Props.
                const props = `{}`;

                // Calculate the range to replace (the entire "machine_name:component_name" text)
                const line = document.lineAt(position).text;
                const sdcStartIndex = line.lastIndexOf(machineName, position.character);
                const replaceStart = new vscode.Position(position.line, sdcStartIndex);
                item.range = new vscode.Range(replaceStart, position);
                // Insert the include statement
                item.insertText = new vscode.SnippetString(template);
                item.sortText = `0_${comp.name}`; // Sort SDC completions first
                item.filterText = `${machineName}${comp.name}`;
                return item;
            });
    }
}
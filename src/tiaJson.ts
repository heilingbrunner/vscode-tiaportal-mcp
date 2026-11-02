import * as path from 'path';
import { TiaServerArgs, isRecord, parseConfigText, readTextFile, resolveWorkspaceVariables } from './mcpConfig';

/** Keys of the `args` section of tia.json and the server argument each one stands for. */
const ARGS_KEYS: { [key: string]: 'projectPath' | 'softwarePath' | 'exportPath' } = {
    'project': 'projectPath',
    'software-path': 'softwarePath',
    'export-path': 'exportPath'
};

/** `<exportPath>/tia.json`, with `${workspaceFolder}` resolved and a relative path taken from the workspace folder. */
export function tiaJsonPath(exportPath: string, workspaceFolder: string): string {
    const resolved = resolveWorkspaceVariables({ exportPath } as TiaServerArgs, workspaceFolder).exportPath;
    return path.join(path.resolve(workspaceFolder, resolved), 'tia.json');
}

/**
 * The server arguments named in the `args` section of `<exportPath>/tia.json`: `project`, `software-path` and
 * `export-path`. Only non-blank strings count. A missing, unreadable or invalid file, or one without an
 * `args` section, yields nothing: the file is optional and must never stop the command.
 */
export function readTiaJsonArgs(exportPath: string, workspaceFolder: string): Partial<TiaServerArgs> {
    const file = tiaJsonPath(exportPath, workspaceFolder);
    const result: Partial<TiaServerArgs> = {};

    let section: unknown;
    try {
        const parsed = parseConfigText(readTextFile(file), file);
        section = isRecord(parsed) ? parsed['args'] : undefined;
    } catch (error) {
        console.warn(`Ignoring ${file}: ${error instanceof Error ? error.message : String(error)}`);
        return result;
    }

    if (!isRecord(section)) {
        return result;
    }

    for (const [key, argument] of Object.entries(ARGS_KEYS)) {
        const value = section[key];
        if (typeof value === 'string' && value.trim()) {
            result[argument] = value.trim();
        }
    }
    return result;
}

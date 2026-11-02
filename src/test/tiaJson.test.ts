import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { readTiaJsonArgs, tiaJsonPath } from '../tiaJson';

describe('readTiaJsonArgs', () => {
    let workspace: string;

    beforeEach(() => {
        workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'tiajson-'));
        fs.mkdirSync(path.join(workspace, 'Project'));
    });

    afterEach(() => {
        fs.rmSync(workspace, { recursive: true, force: true });
    });

    const writeTiaJson = (text: string) => fs.writeFileSync(path.join(workspace, 'Project', 'tia.json'), text, 'utf8');

    it('reads project, software-path and export-path from the args section', () => {
        writeTiaJson(JSON.stringify({
            args: { 'project': 'D:\\P\\Demo.ap21', 'software-path': 'PLC_1', 'export-path': 'export' },
            'version-control-interface': { 'code-blocks-LAD': 'SIMATIC SD(.s7dcl, .s7res)' }
        }));

        assert.deepStrictEqual(readTiaJsonArgs('Project', workspace), {
            projectPath: 'D:\\P\\Demo.ap21',
            softwarePath: 'PLC_1',
            exportPath: 'export'
        });
    });

    it('takes only the keys that are non-blank strings', () => {
        writeTiaJson(JSON.stringify({ args: { 'project': '  ', 'software-path': 7, 'export-path': ' out ', 'other': 'x' } }));

        assert.deepStrictEqual(readTiaJsonArgs('Project', workspace), { exportPath: 'out' });
    });

    it('accepts comments and trailing commas like the other config files', () => {
        writeTiaJson('{ /* set by tia init */ "args": { "software-path": "PLC_1", }, }');

        assert.deepStrictEqual(readTiaJsonArgs('Project', workspace), { softwarePath: 'PLC_1' });
    });

    it('yields nothing without a file, without an args section, or with invalid JSON', () => {
        assert.deepStrictEqual(readTiaJsonArgs('Project', workspace), {});

        writeTiaJson('{ "version-control-interface": {} }');
        assert.deepStrictEqual(readTiaJsonArgs('Project', workspace), {});

        writeTiaJson('{ "args": ');
        assert.deepStrictEqual(readTiaJsonArgs('Project', workspace), {});

        writeTiaJson('{ "args": [1, 2] }');
        assert.deepStrictEqual(readTiaJsonArgs('Project', workspace), {});
    });

    it('looks in the export path with ${workspaceFolder} resolved and a relative path taken from the workspace', () => {
        writeTiaJson('{ "args": { "software-path": "PLC_1" } }');
        const expected = path.join(workspace, 'Project', 'tia.json');

        assert.strictEqual(tiaJsonPath('${workspaceFolder}/Project', workspace), expected);
        assert.strictEqual(tiaJsonPath('Project', workspace), expected);
        assert.deepStrictEqual(readTiaJsonArgs('${workspaceFolder}/Project', workspace), { softwarePath: 'PLC_1' });
    });
});

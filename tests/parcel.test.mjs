import test from "node:test";
import path from "node:path";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import childProcess from "node:child_process"


test("builds and tree-shakes using parcel", async (t) => {
    await using dir = await fs.mkdtempDisposable('vite');

    const pathToDir = path.join(process.cwd(), dir.path, 'dist');

    childProcess.execSync(`parcel build src/index.html --dist-dir ${pathToDir}`)
    const files = await fs.readdir(pathToDir);

    const builtIndex = files.find((file) => file.includes('index') && file.endsWith('.js'))
    const builtFileAsyncAwait = files.find((file) => file.includes('file-async-await') && file.endsWith('.js'))
    const builtFileAsyncModule = files.find((file) => file.includes('file-async-module') && file.endsWith('.js'))
    const builtFileAsyncPicked = files.find((file) => file.includes('file-async-picked') && file.endsWith('.js'))

    const getCode = (file) => fs.readFile(path.join(pathToDir, file), 'utf8')
    const builtIndexCode = await getCode(builtIndex)
    const builtFileAsyncAwaitCode = await getCode(builtFileAsyncAwait)
    const builtFileAsyncModuleCode = await getCode(builtFileAsyncModule)
    const builtFileAsyncPickedCode = await getCode(builtFileAsyncPicked)

    t.test("properly bundles important variables", () => {
        assert.match(builtIndexCode, /TO KEEP IN BUNDLE SYNC REQUIRE DESTRUCTURING/)
        assert.match(builtIndexCode, /TO KEEP IN BUNDLE SYNC REQUIRE MODULE/)
        assert.match(builtIndexCode, /TO KEEP IN BUNDLE SYNC REQUIRE CHAINING/)

        assert.match(builtIndexCode, /TO KEEP IN BUNDLE SYNC IMPORT/)
        assert.match(builtFileAsyncAwaitCode, /TO KEEP IN BUNDLE TOP LEVEL AWAITED/)
        assert.match(builtFileAsyncModuleCode, /TO KEEP IN BUNDLE ASYNC WHOLE MODULE/)
        assert.match(builtFileAsyncPickedCode, /TO KEEP IN BUNDLE ASYNC IMPORTED PICKED/)
    })

    t.test("tree shakes sync require destructuring", () => {
        assert.doesNotMatch(builtIndexCode, /SHOULD BE REMOVED FROM BUNDLE SYNC REQUIRE DESTRUCTURING/)
    })

    t.test("tree shakes sync require module", () => {
        assert.doesNotMatch(builtIndexCode, /SHOULD BE REMOVED FROM BUNDLE SYNC REQUIRE MODULE/)
    })

    t.test("tree shakes sync require chaining", () => {
        assert.doesNotMatch(builtIndexCode, /SHOULD BE REMOVED FROM BUNDLE SYNC REQUIRE CHAINING/)
    })

    t.test("tree shakes sync modules", () => {
        assert.doesNotMatch(builtIndexCode, /SHOULD BE REMOVED FROM BUNDLE SYNC IMPORT/)
    })

    t.test("tree shakes async modules top level awaited", () => {
        assert.doesNotMatch(builtFileAsyncAwaitCode, /SHOULD BE REMOVED FROM BUNDLE TOP LEVEL AWAITED/)
    })

    t.test("tree shakes async modules import() whole module", () => {
        assert.doesNotMatch(builtFileAsyncModuleCode, /SHOULD BE REMOVED FROM BUNDLE ASYNC WHOLE MODULE/)
    })

    t.test("tree shakes async modules import() + picked", () => {
        assert.doesNotMatch(builtFileAsyncPickedCode, /SHOULD BE REMOVED FROM BUNDLE ASYNC IMPORTED PICKED/)
    })
});

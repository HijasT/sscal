import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {APP_VERSION} from '../lib/config'

test('displayed application version matches package release version',()=>{
 const packageJson=JSON.parse(readFileSync('package.json','utf8')) as {version:string}
 assert.equal(APP_VERSION,packageJson.version)
})

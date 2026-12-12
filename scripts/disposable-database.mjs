/* global console, process */
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { createServer } from 'node:net'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import mysql from 'mysql2/promise'
// Dedicated, disposable process. Never read DATABASE_URL or use an existing instance.
export async function withDisposableDatabase(run) {
  const daemon = process.argv[2] || 'mysqld'
  const maria = /^mariadbd(\.exe)?$/i.test(path.basename(daemon))
  const probe = createServer().listen(0,'127.0.0.1')
  await once(probe,'listening')
  const port = probe.address().port
  probe.close()
  const dir = mkdtempSync(path.join(tmpdir(),'local-check-'))
  const args = ['--no-defaults','--datadir='+dir,'--skip-log-bin','--bind-address=127.0.0.1','--port='+port]
  if (maria) {
    const installer = path.join(path.dirname(daemon), process.platform==='win32'?'mariadb-install-db.exe':'mariadb-install-db')
    execFileSync(installer,[...(process.platform==='win32'?[]:['--no-defaults','--auth-root-authentication-method=normal']),'--datadir='+dir],{windowsHide:true})
    args.push('--secure-file-priv='+dir)
  } else {
    args.push('--secure-file-priv=NULL','--mysqlx=OFF')
    execFileSync(daemon,[...args,'--initialize-insecure'],{windowsHide:true})
  }
  const child = spawn(daemon,[...args,'--console'],{windowsHide:true,stdio:'inherit'})
  let connection
  let isolated = false
  try {
    for (let i=0;i<80 && child.exitCode===null;i++) {
      try {
        connection=await mysql.createConnection({host:'127.0.0.1',port,user:'root',timezone:'Z',charset:'UTF8MB4_UNICODE_CI'})
        break
      } catch(error) { if (error.code!=='ECONNREFUSED') throw error }
      await wait(250)
    }
    assert.ok(connection)
    const [[local]]=await connection.query('SELECT @@datadir AS dir')
    assert.equal(path.normalize(realpathSync(local.dir)).replace(/[\\/]$/, ''),realpathSync(dir))
    isolated = true
    await run({connection,port,maria})
  } finally {
    if (isolated) await connection.query('SHUTDOWN')
    await connection?.end()
    if (isolated && child.exitCode===null) await Promise.race([once(child,'exit'),wait(5000,undefined,{ref:false})])
    if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited}
    try { rmSync(dir,{recursive:true,force:true,maxRetries:6}) }
    catch (error) { console.warn('Temporary directory cleanup',error.code) }
  }
}

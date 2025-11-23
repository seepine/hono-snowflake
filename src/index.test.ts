import { Hono } from 'hono'
import { describe, expect, it } from 'vitest'
import { createSnowflakeMiddleware, type Snowflake } from './index'

declare global {
  var snowflake: Snowflake
}

describe('Base', () => {
  const app = new Hono()
  const { snowflake, snowflakeMiddleware } = createSnowflakeMiddleware({
    workerId: 1,
  })
  app.use(snowflakeMiddleware)
  // you can also set globally
  globalThis.snowflake = snowflake

  app.get('/test', c => {
    return c.text(`workerId:${c.var.snowflake.getWorkerId()},Id:${c.var.snowflake.nextId()}`)
  })

  it('Test', async () => {
    const req = new Request('http://localhost/test')
    const res = await app.request(req)
    expect(res).not.toBeNull()
    expect(res.status).toBe(200)
    const respText = await res.text()
    console.log(respText)
    expect(respText).toMatch(/^workerId:1,Id:\d+$/)
  })
})

describe('SyncWorkId', async () => {
  const app = new Hono()
  const getWorkerId = async () => {
    await new Promise(resolve => setTimeout(resolve, 1000))
    return Promise.resolve(2)
  }
  const workerId = await getWorkerId()
  const { snowflake, snowflakeMiddleware } = createSnowflakeMiddleware({
    workerId,
  })
  app.use(snowflakeMiddleware)
  globalThis.snowflake = snowflake

  app.get('/test', c => {
    return c.text(`workerId:${c.var.snowflake.getWorkerId()},Id:${c.var.snowflake.nextId()}`)
  })

  it('Test', async () => {
    const req = new Request('http://localhost/test')
    const res = await app.request(req)
    expect(res).not.toBeNull()
    expect(res.status).toBe(200)
    const respText = await res.text()
    console.log(respText)
    expect(respText).toMatch(/^workerId:2,Id:\d+$/)
  })
})

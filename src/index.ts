import { createMiddleware } from 'hono/factory'
import { SnowflakeIdv1 } from 'simple-flakeid'

export type SnowflakeOpts = {
  /**
   * 机器码，必须由外部设定，最大值 2^WorkerIdBitLength-1
   *  @default env.SNOWFLAKE_WORKER_ID || 1
   */
  workerId?: number | (() => Promise<number>)
  /**
   * 机器码位长，默认值 10，取值范围 [1, 15](要求：序列数位长+机器码位长不超过 22)
   *  @default env.SNOWFLAKE_WORKER_ID_BIT_LENGTH || 10
   */
  workerIdBitLength?: number
  /**
   * 序列数位长，默认值 10，取值范围 [3, 21](要求：序列数位长+机器码位长不超过 22)
   *  @default env.SNOWFLAKE_SEQ_BIT_LENGTH || 10
   */
  seqBitLength?: number
}

export type Snowflake = {
  getWorkerId: () => number
  nextBigId: () => bigint
  nextId: () => string
}

const getSnowflakeInstance = (
  workerId: number,
  workerIdBitLength: number,
  seqBitLength: number,
) => {
  return new SnowflakeIdv1({
    workerId,
    workerIdBitLength,
    seqBitLength,
  })
}

export const createSnowflakeMiddleware = (opts?: SnowflakeOpts) => {
  let inst: SnowflakeIdv1
  let workerId: number | undefined

  const { env = {} } = process || {}

  const workerIdBitLength =
    opts?.workerIdBitLength ?? parseInt(env['SNOWFLAKE_WORKER_ID_BIT_LENGTH'] || '10')
  const seqBitLength = opts?.seqBitLength ?? parseInt(env['SNOWFLAKE_SEQ_BIT_LENGTH'] || '10')

  if (typeof opts?.workerId === 'function') {
    opts.workerId().then(val => {
      workerId = val
      inst = getSnowflakeInstance(workerId, workerIdBitLength, seqBitLength)
    })
  } else {
    if (typeof opts?.workerId === 'number') {
      workerId = opts.workerId
    } else {
      workerId = parseInt(env['SNOWFLAKE_WORKER_ID'] || '1')
    }
    inst = getSnowflakeInstance(workerId, workerIdBitLength, seqBitLength)
  }

  const snowflake: Snowflake = {
    getWorkerId: () => {
      return workerId!
    },
    nextBigId: () => {
      return inst.NextBigId()
    },
    nextId: () => {
      return inst.NextBigId().toString()
    },
  }
  const snowflakeMiddleware = createMiddleware(async (c, next) => {
    c.set('snowflake', snowflake)
    await next()
  })
  return {
    snowflake,
    snowflakeMiddleware,
  }
}

declare module 'hono' {
  interface ContextVariableMap {
    snowflake: Snowflake
  }
}

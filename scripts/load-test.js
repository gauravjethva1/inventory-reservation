import autocannon from 'autocannon'
import crypto from 'node:crypto'

const TOTAL_USERS = 1000

const requests = Array.from({ length: TOTAL_USERS }, (_, index) => ({
  method: 'POST',
  path: '/api/v1/reservations/reserve-item',
  headers: {
    'Content-Type': 'application/json',
    'idempotency-key': crypto.randomUUID()
  },
  body: JSON.stringify({
    userId: index + 1,
    itemId: 1,
    quantity: 1
    // itemId: Math.floor(Math.random() * 5) + 1,
    // quantity: Math.floor(Math.random() * 3) + 1
  })
}))

const instance = autocannon({
  url: 'http://localhost:3001',
  connections: 100,
  duration: 20,
  pipelining: 1,
  requests
})

autocannon.track(instance, {
  renderProgressBar: true,
  renderLatencyTable: true,
  renderResultsTable: true
})

const statusCounts = {}

/**
 * Track every response status
 */
instance.on('response', (client, statusCode) => {
  statusCounts[statusCode] = (statusCounts[statusCode] || 0) + 1
})

/**
 * Final summary
 */
instance.on('done', (result) => {
  console.log('\n====================================')
  console.log('LOAD TEST FINISHED')
  console.log('====================================\n')

  console.log('Total Requests:', result.requests.total)

  console.log('Total Errors:', result.errors)

  console.log('Average Latency:', result.latency.average, 'ms')

  console.log('Requests/sec:', result.requests.average)

  console.log('Throughput:', result.throughput.average, 'bytes/sec')

  console.log('\n====================================')
  console.log('STATUS CODE BREAKDOWN')
  console.log('====================================\n')

  Object.entries(statusCounts)
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .forEach(([status, count]) => {
      console.log(`${status}: ${count}`)
    })

  console.log('\n====================================\n')
})

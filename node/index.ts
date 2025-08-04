// node/index.ts
import { Service, EventContext } from '@vtex/api'
import { Clients } from './clients'
import { orderPlaced } from './events/orderPlaced'
import { orderCancelled } from './events/orderCancelled'

console.log('Service starting up - subscription-activator')
console.log('Event handlers loaded:', { orderPlaced: !!orderPlaced, orderCancelled: !!orderCancelled })
// Event router function with proper typing
const eventRouter = async (ctx: EventContext<Clients>, next: () => Promise<void>) => {
  console.log('=== EVENT ROUTER ===')
  console.log('Event sender:', ctx.sender)
  console.log('Event key:', ctx.key)
  console.log('Event subject:', ctx.subject)

  // Safely log the body without circular references
  try {
    console.log('Event body:', JSON.stringify(ctx.body, null, 2))
  } catch (e) {
    console.log('Event body (circular ref safe):', ctx.body)
  }

  // Log account and workspace info
  console.log('Account:', ctx.vtex?.account)
  console.log('Workspace:', ctx.vtex?.workspace)

  // Log all properties of ctx to see what's available
  console.log('Available ctx properties:', Object.keys(ctx))

  // Check if there are alternative ways to identify the event type
  const body = ctx.body || {}
  console.log('Body keys:', Object.keys(body))

  // Safely log body content
  try {
    console.log('Body content:', JSON.stringify(body, null, 2))
  } catch (e) {
    console.log('Body content (safe):', body)
  }

  // Route based on the event key/subject to determine if it's order creation or cancellation
  const eventKey = ctx.key?.toLowerCase() || ''
  const eventSubject = ctx.subject?.toLowerCase() || ''

  console.log('Routing decision - eventKey:', eventKey, 'eventSubject:', eventSubject)

  // Since key/subject might be empty, let's also check the body for event type indicators
  let bodyStr = ''
  try {
    bodyStr = JSON.stringify(ctx.body).toLowerCase()
    console.log('Body string for analysis:', bodyStr)
  } catch (e) {
    console.log('Cannot stringify body, using direct property inspection')
    // Inspect specific properties instead
    if (ctx.body) {
      console.log('Body orderId:', ctx.body.orderId)
      console.log('Body status:', ctx.body.status)
      console.log('Body state:', ctx.body.state)
    }
  }

  // Try to determine event type from different sources
  let eventType = 'unknown'

  // Check currentState in body first
  const currentState = ctx.body?.currentState?.toLowerCase() || ''
  console.log('Current state from body:', currentState)

  if (currentState.includes('cancel') ||
      eventKey.includes('cancel') ||
      eventSubject.includes('cancel') ||
      bodyStr.includes('cancel')) {
    eventType = 'cancel'
  } else if (currentState.includes('ready-for-handling') ||
             currentState.includes('payment-approved') ||
             currentState.includes('order-created') ||
             eventKey.includes('order-created') ||
             eventKey.includes('created') ||
             eventSubject.includes('created') ||
             bodyStr.includes('created') ||
             bodyStr.includes('placed')) {
    eventType = 'created'
  }

  console.log('Determined event type:', eventType)

  if (eventType === 'cancel') {
    console.log('Routing to orderCancelled handler')
    return await orderCancelled(ctx, next)
  } else if (eventType === 'created') {
    console.log('Routing to orderPlaced handler')
    return await orderPlaced(ctx, next)
  } else {
    console.log('Unknown event type, defaulting to orderPlaced handler')
    return await orderPlaced(ctx, next)
  }
}

export default new Service({
  clients: {
    implementation: Clients,
    options: {
      default: {
        timeout: 10000,
      },
    },
  },
  events: {
    someStates: eventRouter,
  },
})

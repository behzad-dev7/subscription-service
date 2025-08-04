// node/events/orderCancelled.ts
import type { EventContext } from '@vtex/api'
import type { Clients } from '../clients'

const TARGET_SKU = '8'

export async function orderCancelled(
  ctx: EventContext<Clients>,
  next: () => Promise<void>
) {
  console.log('=== ORDER CANCELLED EVENT RECEIVED ===')
  console.log('Event sender:', ctx.sender)
  console.log('Event key:', ctx.key)
  console.log('Event subject:', ctx.subject)
  console.log('Event body:', JSON.stringify(ctx.body, null, 2))
  const { orderId } = ctx.body
  console.log('Extracted orderId:', orderId)

  if (!orderId) {
    console.error('No orderId found in event body')
    return await next()
  }

  try {
    // 1. Fetch order
    console.log(`Fetching order details for orderId: ${orderId}`)
    const order = await ctx.clients.oms.order(orderId)
    console.log('Order fetched successfully')

    // 2. Abort if no subscription SKU
    console.log(`Checking for target SKU: ${TARGET_SKU}`)
    const hasTargetSku = order.items.some((item: any) => item.id === TARGET_SKU)
    console.log(`Target SKU ${TARGET_SKU} found:`, hasTargetSku)

    if (!hasTargetSku) {
      console.log(`Order ${orderId} does not contain target SKU ${TARGET_SKU}`)
      return await next()
    }

    // 3. Get customer email
    console.log('Getting customer email from order.clientProfileData')
    const customerEmail = order.clientProfileData?.email
    console.log('Extracted customer email:', customerEmail)

    if (!customerEmail) {
      console.log(`Order ${orderId} has no customer email`)
      return await next()
    }

    // 4. Look up sellerId
    console.log(`Looking up seller for email: ${customerEmail}`)
    const sellerDocs = await ctx.clients.sellerSubscription.searchDocuments({
      dataEntity: 'SellerSubscription',
      fields: ['sellerId'],
      where: `email=${customerEmail}`,
      pagination: { page: 1, pageSize: 1 },
    })

    console.log('Seller lookup completed')
    console.log('sellerDocs response:', JSON.stringify(sellerDocs, null, 2))

    if (!sellerDocs || sellerDocs.length === 0 || !(sellerDocs[0] as any).sellerId) {
      console.log(`No seller found for email ${customerEmail}`)
      console.log('sellerDocs is null/undefined:', !sellerDocs)
      console.log('sellerDocs length:', sellerDocs?.length)
      console.log('sellerId in first doc:', (sellerDocs?.[0] as any)?.sellerId)
      return await next()
    }

    // 5. De-activate seller
    const sellerId = (sellerDocs[0] as any).sellerId
    console.log(`Attempting to deactivate seller: ${sellerId}`)

    await ctx.clients.seller.updateSellerStatus(sellerId, false)
    console.log(`Successfully deactivated seller ${sellerId} for cancelled order ${orderId}`)

    console.log(`Deactivated seller ${sellerId} for order ${orderId}`)
  } catch (err) {
    console.error('orderCancelled error:', err)
    console.error('Error stack:', err.stack)
    console.error('Error details:', JSON.stringify(err, null, 2))
  }

  console.log('orderCancelled function completed, calling next()')
  await next()
}

import type { EventContext } from '@vtex/api'
import type { Clients } from '../clients'

const TARGET_SKU = '8'

export async function orderPlaced(
  ctx: EventContext<Clients>,
  next: () => Promise<void>
) {
  console.log('orderPlaced function called')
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
    console.log('Order fetched successfully:', JSON.stringify(order, null, 2))

    // 2. Abort if no subscription SKU
    console.log(`Checking for target SKU: ${TARGET_SKU}`)
    console.log('Order items:', JSON.stringify(order.items, null, 2))

    const hasTargetSku = order.items.some((item: any) => item.id === TARGET_SKU)
    console.log(`Target SKU ${TARGET_SKU} found:`, hasTargetSku)

    if (!hasTargetSku) {
      console.log(`Order ${orderId} does not contain target SKU ${TARGET_SKU}`)
      return await next()
    }

    // 3. Get customer email
    console.log('Getting customer email from order.clientProfileData')
    console.log('clientProfileData:', JSON.stringify(order.clientProfileData, null, 2))

    const customerEmail = order.clientProfileData?.email
    console.log('Extracted customer email:', customerEmail)

    if (!customerEmail) {
      console.log(`Order ${orderId} has no customer email`)
      return await next()
    }

    // 4. Look up sellerId
    console.log(`Looking up seller for email: ${customerEmail}`)
    const normalizedEmail = (customerEmail || '').trim().toLowerCase()

    let sellerId: string | undefined

    try {
      // Primary lookup: SS by sellerContact
      const docsSS = await ctx.clients.sellerSubscription.searchDocuments({
        dataEntity: 'SS',
        fields: ['sellerId'],
        where: `sellerContact="${normalizedEmail}"`,
        pagination: { page: 1, pageSize: 1 },
      })
      console.log('SS lookup response:', JSON.stringify(docsSS, null, 2))
      if (docsSS && docsSS.length > 0 && (docsSS[0] as any).sellerId) {
        sellerId = (docsSS[0] as any).sellerId
      } else {
        // Fallback lookup: legacy SellerSubscription (SL) by Email
        console.log('Did not find in SS, looking in SL...')
        const docsLegacy = await ctx.clients.sellerSubscription.searchDocuments({
          dataEntity: 'SL',
          fields: ['sellerId'],
          where: `Email="${normalizedEmail}"`,
          pagination: { page: 1, pageSize: 1 },
        })
        console.log('Legacy SellerSubscription (SL) lookup response:', JSON.stringify(docsLegacy, null, 2))
        if (docsLegacy && docsLegacy.length > 0 && (docsLegacy[0] as any).sellerId) {
          sellerId = (docsLegacy[0] as any).sellerId
        }
      }
    } catch (lookupErr) {
      console.error('Seller lookup error:', lookupErr)
    }

    if (!sellerId) {
      console.error(`Seller not available for email ${normalizedEmail}`)
      return await next()
    }

    // 5. Activate seller
    console.log(`Attempting to activate seller: ${sellerId}`)

    await ctx.clients.seller.updateSellerStatus(sellerId, true)
    console.log(`Successfully activated seller ${sellerId} for order ${orderId}`)

    console.log(`Activated seller ${sellerId} for order ${orderId}`)
  } catch (err) {
    console.error('orderPlaced error:', err)
    console.error('Error stack:', err.stack)
    console.error('Error details:', JSON.stringify(err, null, 2))
  }

  console.log('orderPlaced function completed, calling next()')
  await next()
}

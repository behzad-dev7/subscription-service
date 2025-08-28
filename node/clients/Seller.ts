import { JanusClient, InstanceOptions, IOContext } from '@vtex/api'

export class Seller extends JanusClient {
  constructor(context: IOContext, options?: InstanceOptions) {
    super(context, {
      ...options,
      headers: {
        ...options?.headers,
        'VtexIdclientAutCookie': context.authToken,
      },
    })
    // Base is the account stable domain; JanusClient uses the router host, so set base on each call path
    ;(this.http as any).baseURL = `https://${context.account}.vtexcommercestable.com.br`
  }

  public async updateSellerStatus(sellerId: string, isActive: boolean): Promise<void> {
    const patchBody = [
      { op: 'replace', path: '/isActive', value: isActive },
    ]
    await this.http.patch(`/api/seller-register/pvt/sellers/${sellerId}`, patchBody, {
      headers: {
        'Content-Type': 'application/json-patch+json',
      },
    })
  }
}

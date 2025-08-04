import { ExternalClient, InstanceOptions, IOContext } from '@vtex/api'

export class Seller extends ExternalClient {
  constructor(context: IOContext, options?: InstanceOptions) {
    super('http://api.vtex.com', context, options)
  }

  public async updateSellerStatus(sellerId: string, isActive: boolean): Promise<void> {
    await this.http.patch(`/api/seller-register/pvt/sellers/${sellerId}`, {
      isActive,
    }, {
      headers: {
        'Content-Type': 'application/json',
      },
    })
  }
}

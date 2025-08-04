import { IOClients, IOContext, InstanceOptions, ExternalClient } from '@vtex/api'
import { Seller } from './Seller'

export class OMS extends ExternalClient {
  constructor(context: IOContext, options?: InstanceOptions) {
    super(`http://${context.account}.vtexcommercestable.com.br`, context, options)
  }

  public async order(orderId: string) {
    return this.http.get(`/api/oms/pvt/orders/${orderId}`)
  }
}

export class MasterDataV2 extends ExternalClient {
  constructor(context: IOContext, options?: InstanceOptions) {
    super(`http://api.vtex.com`, context, options)
  }

  public async searchDocuments(params: {
    dataEntity: string
    fields: string[]
    where: string
    pagination?: { page: number; pageSize: number }
  }) {
    const { dataEntity, fields, where, pagination } = params
    const fieldsParam = fields.join(',')
    let url = `/api/dataentities/${dataEntity}/search?_fields=${fieldsParam}&_where=${encodeURIComponent(where)}`

    if (pagination) {
      url += `&_page=${pagination.page}&_size=${pagination.pageSize}`
    }

    return this.http.get(url)
  }
}

export class Clients extends IOClients {
  public get oms() {
    return this.getOrSet('oms', OMS)
  }

  public get seller() {
    return this.getOrSet('seller', Seller)
  }

  public get sellerSubscription() {
    return this.getOrSet('sellerSubscription', MasterDataV2)
  }
}

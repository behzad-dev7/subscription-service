import { IOClients, IOContext, InstanceOptions, ExternalClient, JanusClient, Apps } from '@vtex/api'
import { Seller } from './Seller'

export class OMS extends JanusClient {
  constructor(context: IOContext, options?: InstanceOptions) {
    super(context, {
      ...options,
      headers: {
        ...options?.headers,
        'VtexIdclientAutCookie': context.authToken,
      },
    })
  }

  public async order(orderId: string) {
    return this.http.get(`/api/oms/pvt/orders/${orderId}`)
  }
}

export class MasterDataV2 extends ExternalClient {
  constructor(context: IOContext, options?: InstanceOptions) {
    const opts: InstanceOptions = {
      ...options,
      headers: {
        ...options?.headers,
        'VtexIdclientAutCookie': context.authToken,
      },
    }
    super(`https://${context.account}.vtexcommercestable.com.br`, context, opts)
  }

  public async searchDocuments(params: {
    dataEntity: string
    fields: string[]
    where?: string
    schema?: string
    pagination?: { page: number; pageSize: number }
    extraHeaders?: Record<string, string>
  }) {
    const { dataEntity, fields, where, schema, pagination, extraHeaders } = params
    const fieldsParam = fields.join(',')
    let url = `/api/dataentities/${dataEntity}/search?_fields=${fieldsParam}`

    if (where && where.trim().length > 0) {
      url += `&_where=${encodeURIComponent(where)}`
    }

    if (schema && schema.trim().length > 0) {
      url += `&_schema=${encodeURIComponent(schema)}`
    }

    if (pagination) {
      url += `&_page=${pagination.page}&_size=${pagination.pageSize}`
    }

    return this.http.get(url, extraHeaders ? { headers: extraHeaders } : undefined)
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

  public get apps() {
    return this.getOrSet('apps', Apps)
  }
}

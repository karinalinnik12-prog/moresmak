// Публічний API «Нової пошти»: пошук міст і список відділень.
// Ключ не потрібен. Якщо API недоступне, форма переходить на ручне введення.

const API = 'https://api.novaposhta.ua/v2.0/json/'

export interface NpOption {
  id: string // ref міста (для міст) або відділення
  label: string // що показуємо і зберігаємо в замовленні
}

interface NpResponse<T> {
  success: boolean
  data: T[]
  errors?: string[]
}

async function call<T>(modelName: string, calledMethod: string, methodProperties: Record<string, string>): Promise<T[]> {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ apiKey: '', modelName, calledMethod, methodProperties }),
  })
  if (!res.ok) throw new Error(`NP ${res.status}`)
  const json = (await res.json()) as NpResponse<T>
  if (!json.success) throw new Error(json.errors?.join('; ') || 'NP error')
  return json.data
}

interface SettlementAddress {
  Present: string
  DeliveryCity: string
  Warehouses: number
}

export async function searchCities(query: string): Promise<NpOption[]> {
  const data = await call<{ Addresses: SettlementAddress[] }>('Address', 'searchSettlements', {
    CityName: query,
    Limit: '10',
  })
  return (data[0]?.Addresses ?? [])
    .filter((a) => a.Warehouses > 0 && a.DeliveryCity)
    .map((a) => ({ id: a.DeliveryCity, label: a.Present }))
}

interface Warehouse {
  Ref: string
  Description: string
}

export async function getBranches(cityRef: string): Promise<NpOption[]> {
  const data = await call<Warehouse>('Address', 'getWarehouses', {
    CityRef: cityRef,
    Limit: '1000',
    Page: '1',
  })
  return data.map((w) => ({ id: w.Ref, label: w.Description }))
}

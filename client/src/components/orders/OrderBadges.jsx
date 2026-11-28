import { CreditCard, Banknote, Store, Truck } from 'lucide-react'
import Badge from '../ui/Badge.jsx'
import {
  FULFILLMENT_TYPES,
  ORDER_STATUS,
} from '../../utils/orderUtils.js'

const ORDER_STATUS_VARIANT = {
  [ORDER_STATUS.CONFIRMED]: 'indigo',
  [ORDER_STATUS.PROCESSING]: 'violet',
  [ORDER_STATUS.SHIPPED]: 'amber',
  [ORDER_STATUS.DELIVERED]: 'emerald',
  [ORDER_STATUS.CANCELLED]: 'slate',
}

export function OrderStatusBadge({ status }) {
  return (
    <Badge variant={ORDER_STATUS_VARIANT[status] || 'slate'} size="sm">
      {status}
    </Badge>
  )
}

export function PaymentMethodBadge({ method, status }) {
  const isCod = status && status !== 'Paid'
  return (
    <Badge variant={isCod ? 'amber' : 'emerald'} size="sm">
      {method === 'Card Payment' && <CreditCard className="w-3.5 h-3.5" />}
      {method === 'Bank Transfer' && <Banknote className="w-3.5 h-3.5" />}
      {method === 'Cash on Delivery' && <Banknote className="w-3.5 h-3.5" />}
      <span>{isCod ? `${method} (${status})` : method}</span>
    </Badge>
  )
}

export function FulfillmentBadge({ type }) {
  const isDelivery = type === FULFILLMENT_TYPES.DELIVERY
  return (
    <Badge variant={isDelivery ? 'indigo' : 'slate'} size="sm">
      {isDelivery ? (
        <Truck className="w-3.5 h-3.5" />
      ) : (
        <Store className="w-3.5 h-3.5" />
      )}
      <span>{type}</span>
    </Badge>
  )
}

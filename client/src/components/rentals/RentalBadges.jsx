import Badge from '../ui/Badge.jsx'
import {
  REQUEST_STATUS,
  LIFECYCLE_STATUS,
  DEPOSIT_STATUS,
} from '../../utils/rentalUtils.js'

const REQUEST_STATUS_VARIANT = {
  [REQUEST_STATUS.PENDING]: 'amber',
  [REQUEST_STATUS.APPROVED]: 'emerald',
  [REQUEST_STATUS.REJECTED]: 'slate',
  [REQUEST_STATUS.CANCELLED]: 'slate',
}

const LIFECYCLE_VARIANT = {
  [LIFECYCLE_STATUS.AWAITING_COLLECTION]: 'indigo',
  [LIFECYCLE_STATUS.COLLECTED]: 'violet',
  [LIFECYCLE_STATUS.RETURNED]: 'amber',
  [LIFECYCLE_STATUS.COMPLETED]: 'emerald',
}

const DEPOSIT_VARIANT = {
  [DEPOSIT_STATUS.PENDING_HOLD]: 'slate',
  [DEPOSIT_STATUS.HELD]: 'indigo',
  [DEPOSIT_STATUS.REFUNDED]: 'emerald',
  [DEPOSIT_STATUS.PARTIALLY_REFUNDED]: 'amber',
  [DEPOSIT_STATUS.FORFEITED]: 'slate',
  [DEPOSIT_STATUS.RELEASED_NOT_COLLECTED]: 'slate',
}

export function RequestStatusBadge({ status }) {
  return (
    <Badge variant={REQUEST_STATUS_VARIANT[status] || 'slate'} size="sm">
      {status}
    </Badge>
  )
}

export function LifecycleStatusBadge({ status }) {
  return (
    <Badge variant={LIFECYCLE_VARIANT[status] || 'slate'} size="sm">
      {status}
    </Badge>
  )
}

export function DepositStatusBadge({ status }) {
  return (
    <Badge variant={DEPOSIT_VARIANT[status] || 'slate'} size="sm">
      Deposit: {status}
    </Badge>
  )
}

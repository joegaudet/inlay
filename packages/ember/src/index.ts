// @inlay-ts/ember: the Inlay components, on Joinery. Work items I6, I8 and I9 of docs/plan.md add
// `<Inlay::Outline>`, the slides and `<Inlay::Poll>`.
export { default as PresenceRing } from './components/inlay/presence-ring.gts'
export type { PresenceRingSignature } from './components/inlay/presence-ring.gts'
export { default as Outline } from './components/inlay/outline.gts'
export type { OutlineSignature } from './components/inlay/outline.gts'
export { default as Poll } from './components/inlay/poll.gts'
export type { PollSignature } from './components/inlay/poll.gts'
export { default as Slides } from './components/inlay/slides.gts'
export type { SlidesSignature } from './components/inlay/slides.gts'
export { default as Code } from './components/inlay/code.gts'
export type { CodeSignature } from './components/inlay/code.gts'
export { default as MapFollow } from './components/inlay/map-follow.gts'
export type {
  MapFollowApi,
  MapFollowSignature,
  MapMoveEvent,
} from './components/inlay/map-follow.gts'
export { default as BookingPage } from './components/inlay/booking-page.gts'
export type { BookingPageSignature } from './components/inlay/booking-page.gts'
export { DEFAULT_BOOKING_TEXTS, bookingTexts } from './booking.ts'
export type {
  BookingConfirmation,
  BookingPageClient,
  BookingPageSummary,
  BookingSlot,
  BookingTexts,
  BookingVisitor,
  BookingVisitorField,
} from './booking.ts'
export { FollowMachine, FollowState } from './follow.ts'

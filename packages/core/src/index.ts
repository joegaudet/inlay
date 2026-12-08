// @inlay-ts/core: records with a string rank, the tree read rule, the kinds and presence, on
// structural types. It has no runtime dependency.
export { CapabilityError, createDoc, KIND_VERSION, KindError, KINDS, META, openDoc } from './kinds'
export type { Kind, KindHandle, KindModels } from './kinds'
export type { JsonObject, JsonValue, RecordMap } from './map'
export { MemoryAwareness, MemoryMap } from './memory'
export { Poll } from './poll'
export type { PollHandle, PollOption, PollState } from './poll'
export { FALLBACK_COLOR, selections, setSelection, setView, views } from './presence'
export type { Peer, PeerUser, PresenceAwareness, Selection } from './presence'
export { compareRanks, isRank, rankBetween } from './rank'
export { slideField } from './slides'
export { Records, records } from './records'
export type { DocRecord, NewRecord, Place } from './records'

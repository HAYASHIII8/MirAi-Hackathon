/** Browser-safe protocol. Keep answers and private state on the server. */
export const ROOMS = ['control','platform','archive','office'] as const
export const FURNITURE = ['sofa','table','plant','lamp','rug'] as const
export const LANGUAGES = ['en','zh'] as const
export const SAMPLE_RATE = 16000
export type Language = typeof LANGUAGES[number]
export type RoomId = typeof ROOMS[number]
export type Phase = 'lobby'|'home'|'station'|'split'|'reunion'|'solved'
export interface Profile {
  name: string
  country: string
  target: Language
  avatar: number
  cat: number
}
export interface Position { x: number; y: number }
export interface Player extends Profile, Position { id: string; online: boolean; preferences?: Preferences }
export interface ChatMessage { from: string; text: string; at: number; to?: string }
export interface Placement extends Position { id: string }
export interface Souvenir { id: string; name: string; earnedAt?: number; partners?: string[]; memory?: string }
export interface SceneItem extends Position { id: string; label: string; text: string }
export interface Scene { title: string; task: string; items: SceneItem[] }
export type Mode = 'quick'|'dynamic'|'story'
export type Ending = 'garden'|'station'
export interface HomeSummary {
  code: string
  names: string[]
  phase: Phase
  chapter: number
}
export interface StoryProgress {
  step: number
  buttons: string[]
  activated: boolean
  ending?: string
}
/** Public, optional lobby preferences. Never include the private learning history. */
export interface Preferences {
  skill?: 'beginner'|'intermediate'|'advanced'
  interest?: 'maps'|'trains'|'theatre'
  intent?: 'chat'|'adventure'|'both'
}
export interface Contact { id: string; name: string; online: boolean }
export interface Social {
  friends: Contact[]
  requests: Contact[]
  sent: string[]
  blocked: string[]
  invites: { from: string; name: string; code: string }[]
}
export interface GameState {
  social?: Social
  homes?: HomeSummary[]
  mode?: Mode
  story?: StoryProgress
  review?: string
  me: string
  phase: Phase
  players: Player[]
  code: string|null
  hostId: string|null
  matching: boolean
  chapter: number
  room: RoomId|null
  scene: Scene|null
  inspected: string[]
  prepared: string[]
  ready: string[]
  messages: ChatMessage[]
  souvenirs: Souvenir[]
  placements: Placement[]
}
export type ClientMessage =
  | { type: 'hello'; profile: Profile; token?: string }
  | { type: 'create'|'leave'|'cancelMatch'|'split'|'reunite'|'home' }
  | { type: 'start'; mode?: Mode }
  | { type: 'activate'; step: number; button: number }
  | { type: 'switchHome'; code: string|null }
  | { type: 'join'; code: string }
  | { type: 'match'; size?: 2|3|4 }
  | { type: 'preferences'; preferences: Preferences }
  | { type: 'social'; to: string; action: 'friend'|'decline'|'block'|'unblock'|'report'|'invite' }
  | { type: 'ready'; ready: boolean }
  | ({ type: 'move' } & Position)
  | { type: 'inspect'; id: string }
  | { type: 'answer'; answer: string; ending?: Ending }
  | ({ type: 'place' } & Placement)
  | { type: 'chat'; text: string; to?: string }
  | { type: 'hint'; level: 1|2|3 }
  | { type: 'voice'|'mic'; audio: string }
export type ServerMessage =
  | { type: 'welcome'; token: string; id: string }
  | { type: 'state'; state: GameState }
  | { type: 'error'; code: string; message: string }
  | { type: 'hint'; text: string }
  | { type: 'voice'|'mic'; from: string; audio: string }

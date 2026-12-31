/** Browser-safe protocol. Keep answers and private state on the server. */
export const ROOMS = ['control','platform','archive','office'] as const
export const FURNITURE = ['sofa','table','plant','lamp','rug','chair','shelf','vase'] as const
export const LANGUAGES = ['en','zh','yue','ja','ko'] as const
export const SAMPLE_RATE = 16000
export type Language = typeof LANGUAGES[number]
export type RoomId = typeof ROOMS[number]
export type Phase = 'lobby'|'home'|'station'|'split'|'reunion'|'solved'
export interface Profile {
  look?: import('./look.ts').Look
  name: string
  country: string
  target: Language
  avatar: number
  cat: number
}
export interface Position { x: number; y: number }
export type MotionSample={facing?:import('./path.ts').Face;serial?:number}
export interface Player extends Profile, Position, MotionSample { id: string; online: boolean; preferences?: Preferences }
export type SignalTopic={step:number;round:number;batch:string}
export interface ChatMessage { topic?:SignalTopic; id?:string; name?:string; voice?:number; from: string; text: string; at: number; to?: string }
export interface Placement extends Position { id: string; slot?:number }
export type Gesture = 'hug'|'hold'|'dance'
export type Pose = {actor:string; item:string; partner?:never; gesture?:never; accepted?:never}
  | {actor:string; item?:never; partner:string; gesture:Gesture; accepted:boolean; request:string}
export type VoiceCommand='listen'|'openMic'|'closeMic'|'mic'
export type Hearing = {scope:string; listenScope?:string; listenRequest?:number; ticket?:string; listeners:{id:string;name:string}[]; recipients:string[]}
export type SentNote = {id:string;at:number;until:number;seconds:number;home:boolean}
export interface Souvenir { signed?: boolean; id: string; name: string; earnedAt?: number; partners?: string[]; memory?: string }
export interface SceneItem extends Position { id: string; label: string; text: string }
export interface Scene { title: string; task: string; items: SceneItem[] }
export type Mode = 'quick'|'dynamic'|'story'
export type Ending = 'garden'|'station'
export interface HomeSummary {
  standby?:boolean
  code: string
  names: string[]
  phase: Phase
  chapter: number
}
export type RibbonView={batch:string;round:number;outgoing:number;mine?:number}
export interface StoryProgress {
  relayOnly?:boolean
  // Before manual inspection only the public topic survives. The relay
  // control is mounted after the personal stamp has been disclosed.
  ribbon?:Omit<RibbonView,'outgoing'>&{outgoing?:number}
  step: number
  buttons: string[]
  activated: boolean
  from?:string
  to?:string
  submitted?:boolean
  myButton?:number
  retry?:boolean
  signed?:boolean
  signedCount?:number
  missing?:string[]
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
export type RosterChange='left'|'expired'|'joined'
export interface GameState {
  cases?:import('./cases.ts').CaseView
  snapshotNo?:number
  investigating?:string[]
  /** Present only when every seat has completed this split. Echo on reunite. */
  voteRound?:string
  /** Ephemeral scene generation, available on motion-aware local servers. */
  walk?:number
  /** Private to this connection and reunion attempt. Never reuse on retry. */
  answerRound?:string
  gallery?:import('./gallery.ts').Gallery
  post?:import('./post.ts').PostView
  releasable?:Pick<Contact,'id'|'name'>[]
  squad?:Pick<Player,'id'|'name'|'country'|'target'>[]
  recap?:string[]
  personalNote?:string
  poses?:Pose[]
  decor?:{version:number; undo:boolean}
  party?:{size:number; online:number; grace:number; phase:Phase; chapter:number; step?:number; revision:number; change?:RosterChange}
  practiceLocked?: boolean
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
  discovered?:number
  prepared: string[]
  /** Host-only confirmation for this exact set of online and ready residents. */
  readyOffer?: string
  ready: string[]
  channel?:string
  hearing?:Hearing
  roster?: (Profile & {id:string;online:boolean})[]
  messages: ChatMessage[]
  souvenirs: Souvenir[]
  placements: Placement[]
}
export type ClientMessage =
  | import('./cases.ts').CaseAction
  | import('./post.ts').PostAction
  | { type:'dress'; profile:Profile }
  | { type: 'hello'; profile: Profile; token?: string; delta?:boolean }
  | { type: 'create'|'leave'|'cancelMatch'|'split'|'home' }
  | { type:'reunite'; revision?:number; voteRound?:string }
  | { type:'board'|'retreat'|'undo'|'release' }
  | { type:'acceptPose'; request:string }
  | { type:'freeSeat'; id:string }
  | { type:'use'; item:string;walk?:number }
  | { type:'gesture'; to:string; gesture:Gesture }
  | { type: 'start'; mode?: Mode; readyOffer?:string; plan?:string }
  | { type: 'activate'; step: number; button: number; revision?:number; stamp?:number; batch?:string }
  | { type: 'switchHome'; code: string|null }
  | { type: 'join'; code: string }
  | { type: 'match'; size?: 2|3|4 }
  | { type: 'preferences'; preferences: Preferences }
  | { type: 'social'; to: string; action: 'friend'|'decline'|'block'|'unblock'|'report'|'invite' }
  | { type: 'ready'; ready: boolean; plan?:string }
  | ({ type: 'move';walk?:number;halt?:boolean;facing?:import('./path.ts').Face } & Position)
  | { type: 'inspect'; id: string;walk?:number }
  | { type: 'answer'; answer: string; answerRound?:string; ending?: Ending; revision?:number }
  | ({ type: 'place'; version?:number } & Placement)
  | { type: 'checkText'; channel:string; nonces:string[] }
  | { type: 'chat'; topic?:SignalTopic; recipients?:string[]; nonce?:string; channel?:string; text: string; to?: string }
  | { type: 'hint'; level: 1|2|3 }
  | { type:'listen'; on:boolean; scope:string; request?:number }
  | { type:'openMic'; scope:string; request?:number }
  | { type:'closeMic'; scope?:string; request?:number }
  | { type:'myVoice'; offset:number }
  | { type:'removeSignature'; id:string }
  | { type:'mic'; audio:string; grant?:string; request?:number }
  | { type:'voice'; topic?:SignalTopic; audio:string; nonce?:string; channel?:string; recipients?:string[] }
  | {type:'recall'|'replay';id:string}
  | {type:'ping'}
  | {type:'read';mark:number}
export type ServerMessage =
  | {type:'clerk';walk:number}
  | {type:'armed';scope:string;grant:string;request?:number}
  | {type:'myVoice';offset:number;more:boolean;notes:SentNote[]}
  | {type:'pong'}
  | {type:'probe';mark:number}
  | {type:'textReceipts';channel:string;confirmed:string[]}
  | {type:'ack';nonce:string}
  | {type:'timeline';channel:string;entry?:ChatMessage;expired?:string}
  | ({type:'position';id:string;x:number;y:number}&MotionSample)
  | { type: 'welcome'; token: string; id: string }
  | { type: 'state'; state: GameState }
  | { type: 'error'; voiceCommand?:VoiceCommand; request?:number; nonce?:string; code: string; message: string }
  | { type: 'hint'; text: string }
  | { type:'voice';from:string;id:string;audio:string }
  | { type:'mic';from:string;ticket:string;audio:string }

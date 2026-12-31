import {stampFields} from './relay.ts'
import {caseList,caseScoped} from '../shared/cases.ts'
import {parsePost} from './post.ts'
import { LANGUAGES, SAMPLE_RATE, type ClientMessage, type Profile } from '../shared/index.ts';
import { check, object, plain, Rejection } from './guard.ts';

import {validLook} from '../shared/look.ts'
function profile(raw: unknown): Profile {
  object(raw, ['name','country','target','avatar','cat','look']);
  const {country,target,avatar,cat} = raw;
  check(typeof country === 'string' && /^[A-Z]{2}$/.test(country));
  check(typeof target==='string'&&LANGUAGES.some(lang=>lang===target));
  check(raw.look===undefined || validLook(raw.look));
  const style = (v: unknown) => {
    check(typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 3);
    return v;
  };
  return {...(raw.look?{look:raw.look}:{}),name:plain(raw.name, 24), country, target:target as Profile['target'], avatar:style(avatar), cat:style(cat)};
}

// Sender-side display metadata only. Never used for access or game decisions.
function topicOf(value:unknown){
  if(value===undefined)return {}
  object(value,['step','round','batch'])
  const {step,round,batch}=value
  check(typeof step==='number'&&Number.isInteger(step)&&step>=0&&step<12)
  check(typeof round==='number'&&Number.isSafeInteger(round)&&round>=1)
  check(typeof batch==='string'&&/^[A-Z]{24}$/.test(batch))
  return {topic:{step,round,batch}}
}

function versionOf(value:unknown){
  check(value===undefined||typeof value==='number'&&Number.isSafeInteger(value)&&value>=0)
  return value
}
function epoch(v:unknown){
  if(v===undefined)return {}
  check(typeof v==='number'&&Number.isSafeInteger(v)&&v>0)
  return {walk:v}
}
function voiceRequest(request:unknown){
 if(request===undefined)return {}
 check(typeof request==='number'&&Number.isSafeInteger(request)&&request>0)
 return {request}
}
function coordinate(v: unknown) {
  check(typeof v === 'number' && v >= 0 && v <= 100);
  return v;
}

function pcm(value: unknown, seconds: number) {
  const limit = SAMPLE_RATE * 2 * seconds;
  check(typeof value === 'string' && value.length > 0 && value.length <= Math.ceil(limit/3)*4, 'INVALID_AUDIO');
  check(!/^data:/i.test(value), 'IMAGE_FORBIDDEN');
  const bytes = Buffer.from(value, 'base64');
  check(bytes.toString('base64') === value, 'INVALID_AUDIO');
  const header = bytes.subarray(0, 128).toString('latin1');
  check(!/^(?:\x89PNG|\xff\xd8\xff|GIF8|BM|RIFF....WEBP|....ftyp|II\x2a\x00|MM\x00\x2a|\x00\x00\x01\x00)|<svg\b|data:image\//is.test(header), 'IMAGE_FORBIDDEN');
  check(bytes.length <= limit && bytes.length % 2 === 0, 'INVALID_AUDIO');
  return value;
}

export function parse(raw: string,onNonce?:(value:string)=>void): ClientMessage {
  let msg: unknown;
  try { msg = JSON.parse(raw); } catch { throw new Rejection('INVALID_JSON'); }
  check(msg && typeof msg === 'object' && 'type' in msg && typeof msg.type === 'string');
  const type = msg.type;
  if ('caseEpoch' in msg) {
    check(caseScoped(type)&&typeof msg.caseEpoch==='string'&&/^[0-9a-f-]{36}$/.test(msg.caseEpoch))
    const {caseEpoch,...body}=msg
    return Object.assign(parse(JSON.stringify(body),onNonce),{caseEpoch})
  }
  const planOf=(id:unknown)=>{
    if(id===undefined)return {}
    check(typeof id==='string'&&/^[0-9a-f-]{36}$/.test(id))
    return {plan:id}
  }
  if((type==='voice'||type==='chat')&&'nonce' in msg&&typeof msg.nonce==='string'&&/^[\w-]{8,64}$/.test(msg.nonce))
    onNonce?.(msg.nonce);
  const fields = (...keys: string[]): Record<string,unknown> => {
    object(msg, ['type', ...keys]);
    return msg;
  };
  const delivery=()=>{
    const {nonce,channel}=msg as Record<string,unknown>;
    if(nonce===undefined&&channel===undefined)return {};
    check(typeof nonce==='string' && /^[\w-]{8,64}$/.test(nonce) && typeof channel==='string' && channel.length<=200);
    return {nonce,channel};
  };
  switch (type) {
    case 'case':{
      const {ticket,op}=msg as Record<string,unknown>
      check(typeof ticket==='string'&&/^[0-9a-f-]{36}$/.test(ticket))
      if(op==='plan'){
        const {mode}=fields('ticket','op','mode')
        check(mode==='story'||mode==='quick'||mode==='dynamic')
        return {type,ticket,op,mode}
      }
      if(op==='offer'){
        const {stage,way}=fields('ticket','op','stage','way')
        check(typeof stage==='string'&&caseList.includes(stage))
        check(way==='begin'||way==='again'||way==='continue'||way==='previous')
        return {type,ticket,op,stage,way}
      }
      const {vote}=fields('ticket','op','vote')
      check((op==='yes'||op==='no')&&typeof vote==='string'&&/^[0-9a-f-]{36}$/.test(vote))
      return {type,ticket,op,vote}
    }
    case 'post':return parsePost(msg as Record<string,unknown>)
    case 'dress': return {type,profile:profile(fields('profile').profile)};
    case 'read':{
      const {mark}=fields('mark');
      check(typeof mark==='number'&&Number.isSafeInteger(mark)&&mark>0);
      return {type,mark};
    }
    case 'listen': {
      const {scope,on,request}=fields('scope','on','request')
      check(typeof on==='boolean')
      return {type,on,scope:plain(scope,64),...voiceRequest(request)}
    }
    case 'openMic':{
      const {scope,request}=fields('scope','request')
      return {type,scope:plain(scope,64),...voiceRequest(request)}
    }
    case 'closeMic':{
      const {scope,request}=fields('scope','request')
      if(request===undefined){check(scope===undefined);return {type}}
      return {type,scope:plain(scope,64),...voiceRequest(request)}
    }
    case 'myVoice':{
      const {offset}=fields('offset')
      check(typeof offset==='number'&&Number.isSafeInteger(offset)&&offset>=0)
      return {type,offset}
    }
    case 'removeSignature':return {type,id:plain(fields('id').id,64)}
    case 'ping':fields();return {type};
    case 'replay': case 'recall':{
      const id=plain(fields('id').id,64);
      if(type==='recall')onNonce?.(id);
      return {type,id};
    }
    case 'hello': {
      const {profile: p,token,delta} = fields('profile','token','delta');
      check(delta===undefined||typeof delta==='boolean');
      check(token === undefined || typeof token === 'string' && /^[\w-]{43}$/.test(token), 'INVALID_TOKEN');
      return {type,profile:profile(p),token,delta:delta};
    }
    case 'freeSeat': return {type,id:plain(fields('id').id,64)};
    case 'use': {const v=fields('item','walk');return {type,item:plain(v.item,80),...epoch(v.walk)}}
    case 'gesture': {
      const {to,gesture}=fields('to','gesture');
      check(gesture==='hug'||gesture==='hold'||gesture==='dance');
      return {type,to:plain(to,64),gesture};
    }
    case 'acceptPose': return {type,request:plain(fields('request').request,64)};
    case 'board': case 'retreat': case 'undo': case 'release':
    case 'create': case 'leave': case 'cancelMatch': case 'split': case 'home':
      fields();
      return {type};
    case 'start': {
      const {mode='quick',readyOffer,plan} = fields('mode','readyOffer','plan');
      check(mode === 'quick' || mode === 'story' || mode === 'dynamic');
      if(readyOffer===undefined)return {type,mode,...planOf(plan)}
      check(typeof readyOffer==='string'&&/^[a-f0-9-]{36}$/.test(readyOffer))
      return {type,mode,readyOffer,...planOf(plan)};
    }
    case 'reunite': {
      const {revision,voteRound}=fields('revision','voteRound')
      check(voteRound===undefined||typeof voteRound==='string'&&/^[a-f0-9]{32}$/.test(voteRound),'STALE_STEP')
      return {type,revision:versionOf(revision),voteRound}
    }
    case 'activate': {
      const {step,button,revision,stamp,batch} = fields('step','button','revision','stamp','batch');
      check(typeof step === 'number' && Number.isInteger(step) && step >= 0 && step < 12);
      check(typeof button === 'number' && Number.isInteger(button) && button >= 0 && button < 6);
      return {type,step,button,revision:versionOf(revision),...stampFields({stamp,batch})};
    }
    case 'switchHome': case 'join': {
      if (type === 'switchHome' && fields('code').code === null) return {type,code:null};
      const code = plain(fields('code').code, 6).toUpperCase();
      check(/^[A-Z0-9]{6}$/.test(code), 'INVALID_CODE');
      return {type,code};
    }
    case 'match': {
      const {size = 2} = fields('size');
      check(size === 2 || size === 3 || size === 4);
      return {type,size};
    }
    case 'ready': {
      const {ready,plan} = fields('ready','plan');
      check(typeof ready === 'boolean');
      return {type,ready,...planOf(plan)};
    }
    case 'preferences': {
      const {preferences} = fields('preferences');
      object(preferences,['skill','interest','intent']);
      const {skill,interest,intent} = preferences;
      check(skill === undefined || skill === 'beginner' || skill === 'intermediate' || skill === 'advanced');
      check(interest === undefined || interest === 'maps' || interest === 'trains' || interest === 'theatre');
      check(intent === undefined || intent === 'both' || intent === 'chat' || intent === 'adventure');
      return {type,preferences:{skill,interest,intent}};
    }
    case 'social': {
      const {action,to} = fields('action','to');
      check(action === 'friend' || action === 'decline' || action === 'block' || action === 'unblock' || action === 'report' || action === 'invite');
      return {type,action,to:plain(to,64)};
    }
    case 'move': case 'place': {
      const v = type === 'place' ? fields('id','x','y','slot','version') : fields('x','y','walk','facing','halt');
      const pos = {x:coordinate(v.x),y:coordinate(v.y)};
      if(type==='move'){
        const {facing:f,walk,halt}=v
        check(halt===undefined||typeof halt==='boolean')
        check(f===undefined||f==='N'||f==='NE'||f==='E'||f==='SE'||f==='S'||f==='SW'||f==='W'||f==='NW')
        return {type,...pos,...epoch(walk),...(halt===undefined?{}:{halt}),...(f?{facing:f}:{})}
      }
      const {slot,version}=v;
      check(version===undefined||typeof version==='number'&&Number.isSafeInteger(version)&&version>=0);
      check(slot===undefined||typeof slot==='number'&&Number.isInteger(slot)&&slot>=1&&slot<=99);
      return {type,...pos,id:plain(v.id,64),...(slot===undefined?{}:{slot}),...(version===undefined?{}:{version})};
    }
    case 'inspect': {const v=fields('id','walk');return {type,id:plain(v.id,64),...epoch(v.walk)}}
    case 'answer': {
      const {answer,ending,revision,answerRound} = fields('answer','ending','revision','answerRound');
      check(answerRound===undefined||typeof answerRound==='string'&&/^[a-f0-9]{32}$/.test(answerRound),'STALE_STEP');
      check(ending === undefined || ending === 'garden' || ending === 'station');
      return {type,answerRound,answer:plain(answer,32).replace(/[０-９：]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)),ending,revision:versionOf(revision)};
    }
    case 'hint': {
      const {level} = fields('level');
      check(level === 1 || level === 2 || level === 3);
      return {type,level};
    }
    case 'checkText': {
      const {channel,nonces}=fields('channel','nonces')
      check(Array.isArray(nonces)&&nonces.length>0&&nonces.length<=16)
      return {type,channel:plain(channel,200),nonces:nonces.map(n=>plain(n,64))}
    }
    case 'chat': {
      const {text,to,recipients,topic} = fields('text','to','nonce','channel','recipients','topic');
      check(recipients===undefined||Array.isArray(recipients)&&recipients.length<=4)
      return {type,...delivery(),...topicOf(topic),text:plain(text,300),to:to === undefined ? undefined : plain(to,64),
        ...(recipients?{recipients:recipients.map(id=>plain(id,64))}:{})};
    }
    case 'mic': {
      const {audio,grant,request}=fields('audio','grant','request')
      return {type,audio:pcm(audio,0.25),...voiceRequest(request),...(grant===undefined?{}:{grant:plain(grant,64)})}
    }
    case 'voice':{
      const {audio,recipients,topic}=fields('audio','nonce','channel','recipients','topic')
      check(recipients===undefined||Array.isArray(recipients)&&recipients.length<=4)
      return {type,...delivery(),...topicOf(topic),audio:pcm(audio,10),...(recipients?{recipients:recipients.map(id=>plain(id,64))}:{})}
    }
    default:
      if (/image|photo|file|upload|attachment|picture|video/i.test(type)) throw new Rejection('IMAGE_FORBIDDEN');
      throw new Rejection('UNKNOWN_EVENT');
  }
}

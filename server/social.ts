import type { ClientMessage, Social } from '../shared/index.ts';
import type { Member, Home } from './model.ts';
import { check } from './guard.ts';

export function blocked(a: Member,b: Member) {
  return !!(a.blocked?.includes(b.id) || b.blocked?.includes(a.id));
}

export function socialView(p: Member, members:Map<string,Member>, homes:Map<string,Home>, online: (id:string)=>boolean): Social {
  const contact = (id:string) => ({id,name:members.get(id)!.profile.name,online:online(id)});
  return {
    friends:(p.friends ?? []).map(contact),
    requests:(p.requests ?? []).map(contact),
    sent:[...members.values()].filter(q=>q.requests?.includes(p.id)).map(q=>q.id),
    blocked:p.blocked ?? [],
    invites:(p.invites ?? []).filter(i=>homes.get(i.code)?.members.includes(i.from) && p.friends?.includes(i.from))
      .map(i=>({...i,name:contact(i.from).name}))
  };
}

function add(ids:string[],id:string) {
  if (!ids.includes(id)) ids.push(id);
}
export function social(p:Member,q:Member,h:Home|undefined,visible:boolean,
  action:Extract<ClientMessage,{type:'social'}>['action']) {
  check(p !== q && (visible || p.friends?.includes(q.id) || p.requests?.includes(q.id)
    || q.requests?.includes(p.id) || p.blocked?.includes(q.id)),'INVALID_RECIPIENT');
  const cancel = () => {
    p.requests = p.requests?.filter(id=>id!==q.id);
    q.requests = q.requests?.filter(id=>id!==p.id);
  };
  switch (action) {
    case 'report':
      p.reports = [...(p.reports ?? []).slice(-99),{to:q.id,at:Date.now()}];
      break;
    case 'block':
      add(p.blocked ??= [],q.id);
      p.friends = p.friends?.filter(id=>id!==q.id);
      q.friends = q.friends?.filter(id=>id!==p.id);
      p.invites = p.invites?.filter(i=>i.from!==q.id);
      q.invites = q.invites?.filter(i=>i.from!==p.id);
      cancel();
      break;
    case 'unblock': p.blocked = p.blocked?.filter(id=>id!==q.id); break;
    case 'decline': cancel(); break;
    case 'friend':
      check(!blocked(p,q),'INVALID_RECIPIENT');
      if (p.friends?.includes(q.id)) return;
      if (p.requests?.includes(q.id)) {
        cancel();
        add(p.friends ??= [],q.id);
        add(q.friends ??= [],p.id);
      } else add(q.requests ??= [],p.id);
      break;
    case 'invite':
      check(h && h.members.length < 4 && !h.members.includes(q.id) && p.friends?.includes(q.id),'INVALID_RECIPIENT');
      q.invites = [...(q.invites ?? []).filter(i=>i.code!==h.code).slice(-19),{from:p.id,code:h.code}];
  }
}

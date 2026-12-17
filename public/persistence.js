"use strict";

const Persistence = (() => {
  const profiles = new Map();
  const onStatus = id => window.dispatchEvent(new CustomEvent("frostfire-save", {detail:id}));

  async function request(url, method = "GET", data, keepalive = false) {
    const body = data === undefined ? undefined : JSON.stringify(data);
    const response = await fetch(url,{
      method,cache:"no-store",body,headers:body?{"Content-Type":"application/json"}:undefined,
      keepalive:keepalive&&body&&new Blob([body]).size<58000
    });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error??"Opslaan of ophalen is niet gelukt.");
      error.status=response.status;
      throw error;
    }
    return result;
  }

  function apply(incoming) {
    for(const remote of incoming.profiles){
      const current=profiles.get(remote.id);
      if(!current?.pending&&!current?.saving)profiles.set(remote.id,remote);
    }
    return incoming.selected;
  }

  async function flush(id) {
    const entry=profiles.get(id);
    if(!entry) return true;
    if(entry.saving)return entry.saving;
    if(!entry.pending)return true;
    if(entry.conflict)return false;
    entry.saving=(async()=>{
      try{
        while(entry.pending){
          const record=entry.pending;
          const {revision}=await request("/api/profiles","PUT",{id,revision:entry.revision,record},true);
          entry.revision=revision;
          entry.error=null;
          if(entry.pending===record)entry.pending=null;
        }
        return true;
      }catch(error){
        entry.error=error.message;
        entry.conflict=error.status===409;
        return false;
      }finally{
        entry.saving=null;
        onStatus(id);
      }
    })();
    onStatus(id);
    return entry.saving;
  }

  async function daily(id, claim=false) {
    const state=claim?await request("/api/daily","POST",{id}):await request("/api/daily?id="+encodeURIComponent(id));
    if(profiles.has(id))profiles.get(id).daily=state;
    window.dispatchEvent(new CustomEvent("frostfire-daily",{detail:id}));
    return state;
  }

  return {
    profiles,
    refresh:async()=>apply(await request("/api/profiles")),
    save(id,record) {
      if(!profiles.has(id))profiles.set(id,{id,revision:0});
      const entry=profiles.get(id);
      entry.record=entry.pending=structuredClone(record);
      return flush(id);
    },
    flush,
    select:id=>request("/api/profiles","PATCH",{id}),
    import:async entries=>{
      const response=await request("/api/profiles","POST",{profiles:entries});
      apply(response);
      return response.added;
    },
    tempo:(id,level)=>request("/api/tempo?"+new URLSearchParams({id,level})),
    saveTempo:async attempt=>{
      const result=await request("/api/tempo","POST",attempt,true);
      daily(attempt.id).catch(()=>{});
      return result;
    },
    daily
  };
})();

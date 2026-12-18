export let pc,request;
export function setRequest(handler){request=handler;}
export class RTCPeerConnection {
  connectionState='new';
  handlers={};
  receivers=['audio','video'].map(kind=>({track:{kind,enabled:true}}));
  getReceivers(){return this.receivers;}
  constructor(config){pc=this;this.config=config;}
  setConfiguration(config){this.config=config;}
  addEventListener(name,fn){this.handlers[name]=fn;}
  change(state){this.connectionState=state;this.handlers.connectionstatechange();}
  addTransceiver(){return {sender:{async replaceTrack(track){this.track=track;}}};}
  async createOffer(){return {type:'offer',sdp:'demo'};}
  async setLocalDescription(){}
  close(){this.closed=true;}
}
export class MediaStream {
  track={enabled:true,stop(){this.stopped=true;}};
  getTracks(){return [this.track];}
  toURL(){return 'preview';}
  release(){this.released=true;}
}
export const mediaDevices={getUserMedia:options=>request(options)};

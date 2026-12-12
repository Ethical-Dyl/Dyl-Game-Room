import {createSession, trackView} from './session.cjs';

const [,slug,display] = location.pathname.split('/').filter(Boolean);
const tv = display === 'tv';
const game = slug && createSession(slug);
let source, remote, watching = false;
const current = () => remote ?? game.view(tv,Date.now());
const channel = slug && window.BroadcastChannel && new BroadcastChannel('gift-demo-' + slug);

// Only public snapshots cross tabs. Each controller owns its simulation and private input.
function share() {
  if (watching) channel.postMessage(game.view(true,Date.now()));
}
function emit() {
  source?.onmessage?.({data:JSON.stringify(current())});
}
if (channel) {
  channel.onmessage = ({data}) => {
    if (!tv) {
      if (data === 'watch') { watching = true; share(); }
    } else if (data.instance && (!remote || remote.instance === data.instance)) {
      remote = data.closed ? null : data;
      emit();
      if (!remote) channel.postMessage('watch');
    }
  };
  addEventListener('pageshow', () => {
    if (tv) channel.postMessage('watch');
    else share();
  });
  addEventListener('pagehide', () => {
    if (watching) channel.postMessage({instance:game.instance,closed:true});
  });
}

export const controller = channel ?
  '<p>Play in another tab in this browser. Keep the controller open to watch here.</p>' +
  '<p><a style="color:inherit;text-decoration:underline" target="_blank" rel="noopener" href="/try/' +
    slug + '">Open controller</a></p>' :
  '<p>This browser supports solo play only. Go back and choose Play.</p>';

export class EventSource {
  constructor() {
    source = this;
    queueMicrotask(emit);
    if (tv) channel?.postMessage('watch');
    else this.timer = setInterval(() => {
      if (game.tick(Date.now())) { emit(); share(); }
    }, game.interval);
  }
  close() {
    clearInterval(this.timer);
    if (source === this) source = null;
  }
}

// The same controllers can talk to the in-page game or to the LAN server.
export async function fetch(path, options={}) {
  const route = new URL(path,location.origin).pathname;
  if (route === '/api/pit-track') return Response.json(trackView);
  if (route === '/api/state') return Response.json(current());
  if (route !== '/api/action' || tv) return Response.json({error:'Read-only demo.'},{status:403});
  const action = JSON.parse(options.body);
  try {
    game.act(action, Date.now());
    if (action.type === 'drive' || action.type === 'draft') return new Response(null,{status:204});
    share();
    if (options.headers?.Prefer === 'return=minimal') return new Response(null,{status:204});
    return Response.json(current());
  } catch (error) {
    if (!error.status) throw error;
    return Response.json({error:error.message},{status:error.status});
  }
}

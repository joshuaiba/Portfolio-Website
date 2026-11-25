const kinds = new Set(['artists', 'tracks']);
const ranges = new Set(['short_term', 'medium_term', 'long_term']);

export class ProviderError extends Error {
  constructor(status, message, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}
export function validate(kind, range, offset) {
  return kinds.has(kind) && ranges.has(range) && Number.isSafeInteger(offset) && offset >= 0;
}
export async function fetchShelf(accessToken, kind, range, offset = 0, request = fetch) {
  if (!validate(kind, range, offset)) throw new ProviderError(400, 'Unknown collection or range.');
  const url = new URL('https://api.spotify.com/v1/me/top/' + kind);
  url.search = new URLSearchParams({time_range:range, limit:'50', offset:String(offset)});
  const response = await request(url, {headers:{Authorization:'Bearer ' + accessToken},signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new ProviderError(response.status, 'Spotify could not load this shelf.',response.headers.get('retry-after'));
  const page = await response.json();
  if (!Array.isArray(page.items)) throw new ProviderError(502, 'Incomplete Spotify response.');
  const items = page.items.flatMap((item, index) => {
    if (!item?.id || !item.name) return [];
    const link = item.external_urls?.spotify;
    const images = kind==='artists' ? item.images : item.album?.images;
    const imageURL = (images || []).find(image => image.url?.startsWith('https://'))?.url || null;
    return [{id:item.id,type:kind,name:item.name,artist:(item.artists || []).map(a=>a.name).join(', '),
      rank:offset+index+1,imageURL,url:typeof link==='string' && link.startsWith('https://open.spotify.com/') ? link : null}];
  });
  let next = null;
  if (page.next) {
    const candidate = new URL(page.next).searchParams.get('offset');
    if (candidate !== null && Number.isSafeInteger(Number(candidate)) && Number(candidate)>offset) next=Number(candidate);
  }
  return {source:'spotify',kind,range,items,next,fetchedAt:new Date().toISOString()};
}

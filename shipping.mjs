export const policy = Object.freeze({version:'2026-12-demo-v1', currency:'INR', freeShippingPaise:250000, codLimitPaise:1000000, codFeePaise:4900});
export class InputError extends Error {}
export function quote(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new InputError('Send a JSON object.');
  const {subtotalPaise,weightGrams,zone,payment} = input;
  if (!Number.isSafeInteger(subtotalPaise) || subtotalPaise < 1 || subtotalPaise > 100000000) throw new InputError('Subtotal must be an integer from 1 to 100000000 paise.');
  if (!Number.isSafeInteger(weightGrams) || weightGrams < 1 || weightGrams > 20000) throw new InputError('Weight must be an integer from 1 to 20000 grams.');
  if (!['local','national','remote'].includes(zone)) throw new InputError('Choose local, national or remote zone.');
  if (!['prepaid','cod'].includes(payment)) throw new InputError('Choose prepaid or cod payment.');
  const trace = [];
  const base = {local:6000,national:9000,remote:14000}[zone];
  trace.push({rule:'zone-base',message:`${zone} base shipping`,amountPaise:base});
  const blocks = Math.ceil(Math.max(0,weightGrams-500)/500);
  const weightFee = blocks*2500;
  trace.push({rule:'weight',message:`${blocks} additional 500 g blocks`,amountPaise:weightFee});
  const free = subtotalPaise >= policy.freeShippingPaise && zone !== 'remote';
  const shippingPaise = free ? 0 : base+weightFee;
  trace.push({rule:'free-shipping',message:free?'Threshold reached; shipping waived':zone==='remote'?'Remote zones excluded from free shipping':'Below free-shipping threshold',amountPaise:free?-(base+weightFee):0});
  const codAllowed = zone !== 'remote' && subtotalPaise <= policy.codLimitPaise;
  const eligible = payment !== 'cod' || codAllowed;
  const paymentFeePaise = eligible && payment === 'cod' ? policy.codFeePaise : 0;
  trace.push({rule:'payment',message:eligible?(payment==='cod'?'Cash-on-delivery handling fee':'Prepaid; no handling fee'):'Cash on delivery unavailable for this zone or subtotal',amountPaise:paymentFeePaise});
  return {policyVersion:policy.version,currency:'INR',eligible,shippingPaise,paymentFeePaise,totalPaise:eligible?subtotalPaise+shippingPaise+paymentFeePaise:null,remainingForFreeShippingPaise:zone==='remote'?null:Math.max(0,policy.freeShippingPaise-subtotalPaise),trace};
}
export async function handleApi(request) {
  const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
  const respond=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{...headers,...extra}});
  if (request.method !== 'POST') return respond({error:'Use POST with application/json.'},405,{allow:'POST'});
  if (!(request.headers.get('content-type')||'').toLowerCase().startsWith('application/json')) return respond({error:'Content-Type must be application/json.'},415);
  if (Number(request.headers.get('content-length')) > 4096) return respond({error:'Request body exceeds 4096 bytes.'},413);
  try {
    const reader=request.body?.getReader();
    let size=0; const chunks=[];
    if (reader) while(true) {const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return respond({error:'Request body exceeds 4096 bytes.'},413);}chunks.push(value);}
    const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
    let input;try {input=JSON.parse(new TextDecoder().decode(bytes));}catch{return respond({error:'Malformed JSON.'},400);}
    return respond(quote(input));
  } catch(error) {
    if (error instanceof InputError) return respond({error:error.message},422);
    return respond({error:'Unable to process request.'},500);
  }
}

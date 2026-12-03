import http from 'node:http';
import {handleApi} from './shipping.mjs';
http.createServer(async(req,res)=>{
 try {
  if(req.url!=='/api/shipping-quote'){res.writeHead(404);return res.end('Use POST /api/shipping-quote');}
  const request=new Request('http://127.0.0.1:8787'+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:req,duplex:'half'}:{})});
  const response=await handleApi(request);
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(500,{'content-type':'application/json'});res.end(JSON.stringify({error:'Unable to process request.'}));}
}).listen(8787,'127.0.0.1',()=>console.log('API ready: http://127.0.0.1:8787/api/shipping-quote'));
